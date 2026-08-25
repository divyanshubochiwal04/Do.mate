import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ChatService } from '../chat.service';
import { ActionCardType, TaskPriority, TaskStatus } from '@domate/types';

describe('ChatService & Zero-Cost NLP Command Router Tests', () => {
  let service: ChatService;
  let mockPrisma: any;
  let mockTasksService: any;
  let mockDayPlansService: any;
  let mockRemindersService: any;
  let mockAlarmsService: any;
  let mockReportsService: any;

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
      findAll: vi.fn().mockResolvedValue({ data: [], meta: { total: 0 } }),
    };

    mockDayPlansService = {
      getTodayPlan: vi.fn().mockResolvedValue({ date: '2026-08-23', items: [], totalPlannedMinutes: 0 }),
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

    service = new ChatService(
      mockPrisma,
      mockTasksService,
      mockDayPlansService,
      mockRemindersService,
      mockAlarmsService,
      mockReportsService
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
