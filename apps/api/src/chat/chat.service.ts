import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TasksService } from '../tasks/tasks.service';
import { DayPlansService } from '../day-plans/day-plans.service';
import { RemindersService } from '../reminders/reminders.service';
import { AlarmsService } from '../alarms/alarms.service';
import { ReportsService } from '../reports/reports.service';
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
} from '@domate/types';
import { SendChatMessageDto, CreateConversationDto } from '@domate/contracts';

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly tasksService: TasksService,
    private readonly dayPlansService: DayPlansService,
    private readonly remindersService: RemindersService,
    private readonly alarmsService: AlarmsService,
    private readonly reportsService: ReportsService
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
    const { responseText, actionCard } = await this.routeCommand(userId, parseResult);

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
    parseResult: ReturnType<typeof defaultNlpEngine.parse>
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

    switch (intent) {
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

        return {
          responseText: `Task created: "${task.title}". Priority: ${task.priority}${task.dueDate ? ` (Due: ${new Date(task.dueDate).toLocaleDateString()})` : ''}.`,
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

      default:
        return {
          responseText: `I processed your request: "${parseResult.rawMessage}".`,
        };
    }
  }
}
