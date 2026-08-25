import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TasksService } from '../tasks/tasks.service';
import { DependenciesService } from '../tasks/dependencies.service';
import { DayPlansService } from '../day-plans/day-plans.service';
import { RemindersService } from '../reminders/reminders.service';
import { AlarmsService } from '../alarms/alarms.service';
import { ReportsService } from '../reports/reports.service';
import { TaskCommandResolverService } from './task-command-resolver.service';
import { IntelligenceService } from '../intelligence/intelligence.service';
import { AdaptivePlanningService } from '../adaptive-planning/adaptive-planning.service';
import { defaultNlpEngine } from '@domate/nlp';
import {
  CoreIntent,
  MessageSender,
  ActionCardType,
  ActionCardPayload,
  TaskStatus,
  TaskPriority,
  ReminderPriority,
  ReportTimeframe,
  DependencyType,
  Recommendation,
} from '@domate/types';
import { SendChatMessageDto, CreateConversationDto } from '@domate/contracts';

// Chat service handling conversational NLP command dispatch
@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly tasksService: TasksService,
    private readonly dependenciesService: DependenciesService,
    private readonly dayPlansService: DayPlansService,
    private readonly remindersService: RemindersService,
    private readonly alarmsService: AlarmsService,
    private readonly reportsService: ReportsService,
    private readonly taskResolver: TaskCommandResolverService,
    private readonly intelligenceService: IntelligenceService,
    private readonly adaptivePlanningService: AdaptivePlanningService
  ) {}

  async createConversation(userId: string, dto: CreateConversationDto) {
    return this.prisma.conversation.create({
      data: {
        userId,
        title: dto.title || 'New Conversation',
        contextTaskId: dto.contextTaskId,
        contextProjectId: dto.contextProjectId,
      },
    });
  }

  async getConversations(userId: string) {
    return this.prisma.conversation.findMany({
      where: { userId },
      orderBy: { lastMessageAt: 'desc' },
      include: {
        messages: {
          take: 1,
          orderBy: { createdAt: 'desc' },
        },
      },
    });
  }

  async getMessages(userId: string, conversationId: string) {
    const conversation = await this.prisma.conversation.findFirst({
      where: { id: conversationId, userId },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    return this.prisma.chatMessage.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async processMessage(userId: string, dto: SendChatMessageDto) {
    const conversation = await this.prisma.conversation.findFirst({
      where: { id: dto.conversationId, userId },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    // 1. Save user message
    await this.prisma.chatMessage.create({
      data: {
        conversationId: dto.conversationId,
        sender: MessageSender.USER,
        content: dto.content,
      },
    });

    // 2. Parse message with Zero-Cost NLP
    const parseResult = defaultNlpEngine.parse(dto.content);
    this.logger.log(`NLP Parsed Intent: ${parseResult.intent} (Confidence: ${parseResult.confidence})`);

    // 3. Route to domain and build Agent response
    const { responseText, actionCard } = await this.routeCommand(
      userId,
      parseResult,
      conversation.contextTaskId
    );

    // 4. Save agent message
    const agentMessage = await this.prisma.chatMessage.create({
      data: {
        conversationId: dto.conversationId,
        sender: MessageSender.AGENT,
        content: responseText,
        actionCard: actionCard as any,
      },
    });

    // Update conversation timestamp and title if first message
    await this.prisma.conversation.update({
      where: { id: dto.conversationId },
      data: {
        lastMessageAt: new Date(),
        title: conversation.title === 'New Conversation' ? dto.content.slice(0, 30) : undefined,
      },
    });

    return agentMessage;
  }

  private async routeCommand(
    userId: string,
    parseResult: ReturnType<typeof defaultNlpEngine.parse>,
    contextTaskId?: string | null
  ): Promise<{ responseText: string; actionCard?: ActionCardPayload }> {
    const { intent, entities, isAmbiguous, clarificationPrompt } = parseResult;

    if (isAmbiguous || clarificationPrompt) {
      return {
        responseText: clarificationPrompt || 'Could you please clarify what you would like to do?',
        actionCard: {
          type: ActionCardType.CLARIFICATION_PROMPT,
          title: 'Quick Suggestions',
          data: {},
          quickActions: [
            { label: "Today's Plan", action: 'get_today_plan' },
            { label: 'Create Task', action: 'create_task' },
            { label: 'Set Alarm 7:00 AM', action: 'set_alarm' },
          ],
        },
      };
    }

    // Multi-Action sequential execution
    const subActions = parseResult.subActions;
    if (subActions && subActions.length >= 2) {
      const responses: string[] = [];
      let finalCard: ActionCardPayload | undefined;

      for (const sa of subActions) {
        const subParseResult = {
          ...parseResult,
          intent: sa.intent,
          confidence: sa.confidence,
          entities: sa.entities,
          isAmbiguous: false,
          clarificationPrompt: undefined,
          subActions: undefined,
        };
        const subRes = await this.routeCommand(userId, subParseResult, contextTaskId);
        responses.push(subRes.responseText);
        if (subRes.actionCard) {
          finalCard = subRes.actionCard;
        }
      }

      return {
        responseText: responses.join('\n\n'),
        actionCard: finalCard,
      };
    }

    switch (intent) {
      // 1. Task Creation
      case CoreIntent.CREATE_TASK: {
        const task = await this.tasksService.create(userId, {
          title: entities.taskTitle || 'New Task',
          status: TaskStatus.TODO,
          priority: (entities.priority as TaskPriority) || TaskPriority.MEDIUM,
          dueDate: entities.dueDate ?? undefined,
          estimatedDurationMinutes: entities.durationMinutes,
          tags: entities.tags || [],
          labels: [],
        });

        const dueFormatted = task.dueDate ? ` (Due: ${new Date(task.dueDate).toLocaleDateString()})` : '';
        return {
          responseText: `Task created: "${task.title}". Priority: ${task.priority}${dueFormatted}.`,
          actionCard: {
            type: ActionCardType.TASK_CREATED,
            title: task.title,
            data: task as any,
            quickActions: [
              { label: 'Mark Complete', action: 'complete_task', payload: { taskId: task.id } },
              { label: 'View Details', action: 'view_task', payload: { taskId: task.id } },
            ],
          },
        };
      }

      // 2. Task Completion (Mutates Existing Task)
      case CoreIntent.COMPLETE_TASK: {
        const resolution = await this.taskResolver.resolveTask(userId, {
          taskTitle: entities.taskTitle,
          dueDate: entities.dueDate,
          contextTaskId,
        });

        if (resolution.status === 'EXACT_MATCH' || resolution.status === 'SINGLE_ACTIVE_MATCH') {
          const matchedTask = resolution.match!;
          const updated = await this.tasksService.update(userId, matchedTask.id, {
            status: TaskStatus.COMPLETED,
          });

          return {
            responseText: `Task "${updated.title}" has been marked as complete! 🎉`,
            actionCard: {
              type: ActionCardType.TASK_UPDATED,
              title: `Completed: ${updated.title}`,
              data: updated as any,
              quickActions: [
                { label: 'View Tasks', action: 'view_tasks' },
                { label: 'Re-plan Day', action: 'replan_day' },
              ],
            },
          };
        }

        if (resolution.status === 'AMBIGUOUS') {
          return {
            responseText: 'I found multiple matching tasks. Which one would you like to mark as complete?',
            actionCard: {
              type: ActionCardType.CLARIFICATION_PROMPT,
              title: 'Select Task to Complete',
              data: { candidates: resolution.candidates },
              quickActions: resolution.candidates.map((c) => ({
                label: `Done: ${c.title.slice(0, 20)}`,
                action: 'complete_task',
                payload: { taskId: c.id },
              })),
            },
          };
        }

        return {
          responseText: `Could not find an active task matching "${entities.taskTitle || 'your request'}". Would you like to view your tasks?`,
          actionCard: {
            type: ActionCardType.CLARIFICATION_PROMPT,
            title: 'Task Not Found',
            data: {},
            quickActions: [{ label: 'View Tasks', action: 'view_tasks' }],
          },
        };
      }

      // 3. Set Priority (Mutates Existing Task)
      case CoreIntent.SET_PRIORITY: {
        const resolution = await this.taskResolver.resolveTask(userId, {
          taskTitle: entities.taskTitle,
          dueDate: entities.dueDate,
          contextTaskId,
        });

        const targetPriority = (entities.priority as TaskPriority) || TaskPriority.HIGH;

        if (resolution.status === 'EXACT_MATCH' || resolution.status === 'SINGLE_ACTIVE_MATCH') {
          const matchedTask = resolution.match!;
          const updated = await this.tasksService.update(userId, matchedTask.id, {
            priority: targetPriority,
          });

          return {
            responseText: `Priority for "${updated.title}" updated to ${updated.priority}.`,
            actionCard: {
              type: ActionCardType.TASK_UPDATED,
              title: `${updated.title} (${updated.priority})`,
              data: updated as any,
              quickActions: [
                { label: 'View Task', action: 'view_task', payload: { taskId: updated.id } },
              ],
            },
          };
        }

        if (resolution.status === 'AMBIGUOUS') {
          return {
            responseText: `I found multiple matching tasks. Which one should be set to ${targetPriority} priority?`,
            actionCard: {
              type: ActionCardType.CLARIFICATION_PROMPT,
              title: 'Select Task',
              data: { candidates: resolution.candidates },
              quickActions: resolution.candidates.map((c) => ({
                label: `${c.title.slice(0, 20)}`,
                action: 'set_priority',
                payload: { taskId: c.id, priority: targetPriority },
              })),
            },
          };
        }

        return {
          responseText: `Could not find an active task to set priority. Would you like to view your tasks?`,
          actionCard: {
            type: ActionCardType.CLARIFICATION_PROMPT,
            title: 'Task Not Found',
            data: {},
            quickActions: [{ label: 'View Tasks', action: 'view_tasks' }],
          },
        };
      }

      // 4. Update Task / Reschedule
      case CoreIntent.UPDATE_TASK:
      case CoreIntent.SET_DEADLINE: {
        const resolution = await this.taskResolver.resolveTask(userId, {
          taskTitle: entities.taskTitle,
          dueDate: entities.dueDate,
          contextTaskId,
        });

        if (resolution.status === 'EXACT_MATCH' || resolution.status === 'SINGLE_ACTIVE_MATCH') {
          const matchedTask = resolution.match!;
          const updateDto: Record<string, any> = {};
          if (entities.dueDate) updateDto.dueDate = entities.dueDate;
          if (entities.durationMinutes) updateDto.estimatedDurationMinutes = entities.durationMinutes;

          const updated = await this.tasksService.update(userId, matchedTask.id, updateDto);
          const dueFormatted = updated.dueDate ? ` (Due: ${new Date(updated.dueDate).toLocaleDateString()})` : '';

          return {
            responseText: `Task "${updated.title}" has been updated${dueFormatted}.`,
            actionCard: {
              type: ActionCardType.TASK_UPDATED,
              title: updated.title,
              data: updated as any,
              quickActions: [
                { label: 'View Task', action: 'view_task', payload: { taskId: updated.id } },
              ],
            },
          };
        }

        if (resolution.status === 'AMBIGUOUS') {
          return {
            responseText: 'I found multiple matching tasks to update. Which task did you mean?',
            actionCard: {
              type: ActionCardType.CLARIFICATION_PROMPT,
              title: 'Select Task to Update',
              data: { candidates: resolution.candidates },
              quickActions: resolution.candidates.map((c) => ({
                label: `${c.title.slice(0, 20)}`,
                action: 'view_task',
                payload: { taskId: c.id },
              })),
            },
          };
        }

        return {
          responseText: `Could not find an active task to update. Would you like to view your tasks?`,
          actionCard: {
            type: ActionCardType.CLARIFICATION_PROMPT,
            title: 'Task Not Found',
            data: {},
            quickActions: [{ label: 'View Tasks', action: 'view_tasks' }],
          },
        };
      }

      // 5. Create Dependency
      case CoreIntent.CREATE_DEPENDENCY: {
        if (entities.taskTitle && entities.dependencyTargetTitle) {
          const sourceRes = await this.taskResolver.resolveTask(userId, { taskTitle: entities.taskTitle });
          const targetRes = await this.taskResolver.resolveTask(userId, { taskTitle: entities.dependencyTargetTitle });

          const sourceTask = sourceRes.match;
          const targetTask = targetRes.match;

          if (sourceTask && targetTask) {
            await this.dependenciesService.createDependency(userId, {
              sourceTaskId: sourceTask.id,
              targetTaskId: targetTask.id,
              type: DependencyType.BLOCKS,
            });

            return {
              responseText: `Dependency established: "${sourceTask.title}" is now blocked by "${targetTask.title}".`,
              actionCard: {
                type: ActionCardType.TASK_UPDATED,
                title: 'Dependency Linked',
                data: { source: sourceTask, target: targetTask },
              },
            };
          }
        }

        return {
          responseText: 'Could not resolve the specified tasks to establish dependency. Please check your task names.',
        };
      }

      // 6. Day Planning
      case CoreIntent.GET_TODAY_PLAN:
      case CoreIntent.CREATE_DAY_PLAN: {
        const plan = await this.dayPlansService.getTodayPlan(userId);
        return {
          responseText: `Here is your day plan (${plan?.items.length || 0} scheduled tasks, ${plan?.totalPlannedMinutes || 0} mins planned).`,
          actionCard: {
            type: ActionCardType.DAY_PLAN,
            title: `Day Plan - ${plan?.date}`,
            data: plan as any,
            quickActions: [
              { label: 'Re-plan Day', action: 'replan_day' },
              { label: 'Start First Task', action: 'start_task' },
            ],
          },
        };
      }

      case CoreIntent.REPLAN_DAY: {
        const replanResult = await this.dayPlansService.replan(userId, {
          date: new Date().toISOString().split('T')[0]!,
          reason: 'Autonomous NLP replan request',
        });
        return {
          responseText: `Day schedule has been recalculated and replanned (${replanResult?.items?.length || 0} tasks scheduled).`,
          actionCard: {
            type: ActionCardType.DAY_PLAN,
            title: 'Day Replanned',
            data: replanResult as any,
            quickActions: [
              { label: 'View Today Plan', action: 'get_today_plan' },
            ],
          },
        };
      }

      // 7. Alarms
      case CoreIntent.CREATE_ALARM: {
        const alarm = await this.alarmsService.create(userId, {
          title: entities.taskTitle || 'Alarm',
          time: entities.alarmTime || '07:00',
          daysOfWeek: [],
          vibrate: true,
          snoozeDurationMinutes: 5,
          autoStopMinutes: 10,
        });

        return {
          responseText: `Alarm set for ${alarm.time}.`,
          actionCard: {
            type: ActionCardType.ALARM_CREATED,
            title: alarm.title,
            data: alarm as any,
          },
        };
      }

      // 8. Reminders
      case CoreIntent.CREATE_REMINDER: {
        const reminder = await this.remindersService.create(userId, {
          title: entities.taskTitle || 'Reminder',
          remindAt: entities.dueDate || new Date(Date.now() + 60 * 60 * 1000),
          priority: ReminderPriority.MEDIUM,
        });

        return {
          responseText: `Reminder created: "${reminder.title}" for ${new Date(reminder.remindAt).toLocaleTimeString()}.`,
          actionCard: {
            type: ActionCardType.REMINDER_CREATED,
            title: reminder.title,
            data: reminder as any,
          },
        };
      }

      // 9. Reports
      case CoreIntent.GET_REPORT: {
        const report = await this.reportsService.generateReport(userId, {
          timeframe: ReportTimeframe.WEEKLY,
        });
        return {
          responseText: `Productivity Report: ${report.metrics.completedTasks}/${report.metrics.totalTasks} completed (${report.metrics.completionRatePercent}% completion rate).`,
          actionCard: {
            type: ActionCardType.REPORT_SUMMARY,
            title: `${report.timeframe} Productivity Report`,
            data: report as any,
          },
        };
      }

      // 10. Query Tasks
      case CoreIntent.GET_PENDING_TASKS:
      case CoreIntent.GET_OVERDUE_TASKS: {
        const tasks = await this.tasksService.findAll(userId, { page: 1, limit: 10 });
        return {
          responseText: `You have ${tasks.meta.total} tasks.`,
          actionCard: {
            type: ActionCardType.TASK_LIST,
            title: 'Your Tasks',
            data: { tasks: tasks.data },
          },
        };
      }

      // 11. Intelligence & Workload Queries
      case CoreIntent.GET_WORKLOAD_STATUS:
      case CoreIntent.GET_INTELLIGENCE_INSIGHTS: {
        const intel = await this.intelligenceService.getDailyIntelligence(userId);
        const health = intel.dayPlanHealth;
        const recsText =
          intel.recommendations.length > 0
            ? '\n\nKey Recommendations:\n' +
              intel.recommendations
                .map((r: Recommendation, i: number) => `${i + 1}. **${r.title}**: ${r.message}`)
                .join('\n')
            : '';

        return {
          responseText: `Plan Health: **${health.status}** (Score: ${health.score}/100).\n${intel.summary}${recsText}`,
          actionCard: {
            type: ActionCardType.DAY_PLAN,
            title: `Intelligence - ${health.status} (${health.score}/100)`,
            data: intel as any,
            quickActions: intel.recommendations.slice(0, 2).map((r: Recommendation) => ({
              label: r.title.slice(0, 24),
              action: r.type.toLowerCase(),
              payload: r.suggestedAction?.payload,
            })),
          },
        };
      }

      // 12. Adaptive Planning & Next Best Action
      case CoreIntent.GET_NEXT_BEST_ACTION: {
        const assessment = await this.adaptivePlanningService.getTodayAssessment(userId);
        const next = assessment.nextBestAction;

        if (!next.task) {
          return {
            responseText: 'All scheduled tasks are completed or no tasks are currently ready for execution. You are all caught up!',
          };
        }

        return {
          responseText: `**Next Best Action**: "${next.task.title}" (${next.task.priority} Priority • ~${next.estimatedMinutes}m).\n\n${next.rationale}`,
          actionCard: {
            type: ActionCardType.TASK_UPDATED,
            title: `Next Task: ${next.task.title}`,
            data: next as any,
            quickActions: [
              {
                label: 'Start Focus',
                action: 'start_focus',
                payload: next.actionPayload,
              },
            ],
          },
        };
      }

      case CoreIntent.REPLAN_REMAINING_DAY: {
        const assessment = await this.adaptivePlanningService.getTodayAssessment(userId);
        const prop = assessment.proposal;
        const ctx = assessment.context;

        const remainingHrs = Math.floor(ctx.remainingEstimatedMinutes / 60);
        const remainingMins = ctx.remainingEstimatedMinutes % 60;
        const capHrs = Math.floor(ctx.availablePlanningCapacityMinutes / 60);
        const capMins = ctx.availablePlanningCapacityMinutes % 60;

        const summary = `Your remaining workload is ~${remainingHrs}h ${remainingMins}m, but available planning capacity is ~${capHrs}h ${capMins}m.\n\nStrategy: **${prop?.recoveryStrategy.title}**\n${prop?.recoveryStrategy.explanation}`;

        return {
          responseText: summary,
          actionCard: {
            type: ActionCardType.DAY_PLAN,
            title: `Adaptive Plan Proposal (${prop?.proposedPlan.selectedTaskIds.length} tasks kept)`,
            data: prop as any,
            quickActions: prop
              ? [
                  {
                    label: 'Apply Recovery Plan',
                    action: 'apply_proposal',
                    payload: { proposalId: prop.proposalId },
                  },
                ]
              : undefined,
          },
        };
      }

      case CoreIntent.GET_RECOVERY_PLAN: {
        const tomorrowStr = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0]!;
        const carryovers = await this.adaptivePlanningService.planCarryover(userId, tomorrowStr);

        return {
          responseText: `Generated carryover plan for tomorrow (${tomorrowStr}) with ${carryovers.length} unfinished tasks assessed.`,
          actionCard: {
            type: ActionCardType.DAY_PLAN,
            title: 'Tomorrow Carryover Plan',
            data: { carryovers } as any,
          },
        };
      }

      default:
        return {
          responseText: `I processed your request: "${parseResult.rawMessage}".`,
        };
    }
  }
}
