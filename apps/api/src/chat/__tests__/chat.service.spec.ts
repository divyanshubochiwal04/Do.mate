import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ChatService } from '../chat.service';
import { ActionCardType, TaskPriority, TaskStatus } from '@domate/types';

describe('ChatService & Zero-Cost NLP Command Router Tests', () => {
  let service: ChatService;
  let mockPrisma: any;
  let mockTasksService: any;
  let mockDependenciesService: any;
  let mockDayPlansService: any;
  let mockRemindersService: any;
  let mockAlarmsService: any;
  let mockReportsService: any;
  let mockTaskResolver: any;

  beforeEach(() => {
    mockPrisma = {
      conversation: {
        findFirst: vi.fn().mockResolvedValue({ id: 'conv-1', userId: 'user-1', title: 'New Conversation' }),
        update: vi.fn().mockResolvedValue({}),
      },
      chatMessage: {
        create: vi.fn().mockImplementation((args) => Promise.resolve({ id: 'msg-1', ...args.data })),
      },
    };

    mockTasksService = {
      create: vi.fn().mockResolvedValue({
        id: 'task-1',
        title: 'Design landing page',
        priority: TaskPriority.HIGH,
        status: TaskStatus.TODO,
      }),
      update: vi.fn().mockImplementation((_userId, id, dto) =>
        Promise.resolve({
          id,
          title: 'Design landing page',
          status: dto.status || TaskStatus.TODO,
          priority: dto.priority || TaskPriority.HIGH,
          ...dto,
        })
      ),
      findAll: vi.fn().mockResolvedValue({ data: [], meta: { total: 0 } }),
    };

    mockDependenciesService = {
      addDependency: vi.fn().mockResolvedValue({}),
    };

    mockDayPlansService = {
      getTodayPlan: vi.fn().mockResolvedValue({ date: '2026-08-23', items: [], totalPlannedMinutes: 0 }),
      replanDay: vi.fn().mockResolvedValue({ date: '2026-08-23', items: [], totalPlannedMinutes: 0 }),
    };

    mockRemindersService = {
      create: vi.fn().mockResolvedValue({ id: 'rem-1', title: 'Meeting', remindAt: new Date() }),
    };

    mockAlarmsService = {
      create: vi.fn().mockResolvedValue({ id: 'alarm-1', title: 'Alarm', time: '07:30' }),
    };

    mockReportsService = {
      generateReport: vi.fn(),
    };

    mockTaskResolver = {
      resolveTask: vi.fn().mockResolvedValue({
        match: { id: 'task-1', title: 'Design landing page', status: TaskStatus.TODO, priority: TaskPriority.MEDIUM },
        candidates: [{ id: 'task-1', title: 'Design landing page' }],
        status: 'EXACT_MATCH',
      }),
    };

    const mockIntelligenceService: any = {
      getDailyIntelligence: vi.fn().mockResolvedValue({
        date: '2026-08-26',
        dayPlanHealth: { status: 'HEALTHY', score: 85, reasons: ['Balanced'], metrics: {} },
        signals: [],
        recommendations: [],
        summary: 'Schedule is balanced.',
      }),
    };

    const mockAdaptivePlanningService: any = {
      getTodayAssessment: vi.fn().mockResolvedValue({
        context: { remainingEstimatedMinutes: 180, availablePlanningCapacityMinutes: 240 },
        driftSignals: [],
        nextBestAction: {
          task: { id: 'task-1', title: 'Design landing page', priority: TaskPriority.HIGH },
          rationale: 'Top priority task',
          estimatedMinutes: 45,
          unblocksCount: 0,
          score: 80,
          actionPayload: { action: 'START_FOCUS_ON_TASK', taskId: 'task-1' },
        },
        proposal: null,
      }),
      planCarryover: vi.fn().mockResolvedValue([]),
    };

    service = new ChatService(
      mockPrisma,
      mockTasksService,
      mockDependenciesService,
      mockDayPlansService,
      mockRemindersService,
      mockAlarmsService,
      mockReportsService,
      mockTaskResolver,
      mockIntelligenceService,
      mockAdaptivePlanningService
    );
  });

  it('routes "Create task Design landing page high priority" to TasksService and produces ActionCard', async () => {
    const result = await service.processMessage('user-1', {
      conversationId: 'conv-1',
      content: 'Create task Design landing page high priority',
    });

    expect(mockTasksService.create).toHaveBeenCalled();
    const actionCard = result.actionCard as any;
    expect(actionCard?.type).toBe(ActionCardType.TASK_CREATED);
    expect(result.content).toContain('Task created: "Design landing page"');
  });

  it('routes "Mera kal ka task complete kar do" to TasksService.update and mutates status to COMPLETED', async () => {
    const result = await service.processMessage('user-1', {
      conversationId: 'conv-1',
      content: 'Mera kal ka task complete kar do',
    });

    expect(mockTasksService.create).not.toHaveBeenCalled();
    expect(mockTasksService.update).toHaveBeenCalledWith('user-1', 'task-1', {
      status: TaskStatus.COMPLETED,
    });
    const actionCard = result.actionCard as any;
    expect(actionCard?.type).toBe(ActionCardType.TASK_UPDATED);
    expect(result.content).toContain('marked as complete');
  });

  it('routes "Is task ki priority high kar do" to TasksService.update and updates priority', async () => {
    const result = await service.processMessage('user-1', {
      conversationId: 'conv-1',
      content: 'Is task ki priority high kar do',
    });

    expect(mockTasksService.create).not.toHaveBeenCalled();
    expect(mockTasksService.update).toHaveBeenCalledWith('user-1', 'task-1', {
      priority: TaskPriority.HIGH,
    });
    const actionCard = result.actionCard as any;
    expect(actionCard?.type).toBe(ActionCardType.TASK_UPDATED);
    expect(result.content).toContain('Priority for "Design landing page" updated to HIGH');
  });

  it('routes "What is my plan for today?" to DayPlansService', async () => {
    const result = await service.processMessage('user-1', {
      conversationId: 'conv-1',
      content: "What's my plan for today?",
    });

    expect(mockDayPlansService.getTodayPlan).toHaveBeenCalled();
    const actionCard = result.actionCard as any;
    expect(actionCard?.type).toBe(ActionCardType.DAY_PLAN);
  });
});
