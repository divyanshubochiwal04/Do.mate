import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TasksService } from '../tasks.service';
import { TaskPriority, TaskStatus } from '@domate/types';

describe('TasksService Tests', () => {
  let service: TasksService;
  let mockPrisma: any;
  let mockDependenciesService: any;

  beforeEach(() => {
    mockPrisma = {
      task: {
        create: vi.fn(),
        findMany: vi.fn(),
        count: vi.fn(),
        findFirst: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      taskActivity: {
        create: vi.fn().mockResolvedValue({}),
      },
      dayPlanItem: {
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
    };
    mockDependenciesService = {
      handleTaskCompletion: vi.fn(),
    };

    service = new TasksService(mockPrisma, mockDependenciesService);
  });

  it('creates task and logs activity', async () => {
    const mockTask = {
      id: 'task-1',
      userId: 'user-1',
      title: 'Design UI',
      priority: TaskPriority.HIGH,
      status: TaskStatus.TODO,
    };
    mockPrisma.task.create.mockResolvedValue(mockTask);

    const result = await service.create('user-1', {
      title: 'Design UI',
      priority: TaskPriority.HIGH,
      status: TaskStatus.TODO,
      tags: [],
      labels: [],
    });

    expect(result.id).toBe('task-1');
    expect(mockPrisma.task.create).toHaveBeenCalled();
    expect(mockPrisma.taskActivity.create).toHaveBeenCalled();
  });

  it('triggers auto-unblock cascade when completing task', async () => {
    mockPrisma.task.findFirst.mockResolvedValue({
      id: 'task-1',
      userId: 'user-1',
      status: TaskStatus.IN_PROGRESS,
    });
    mockPrisma.task.update.mockResolvedValue({
      id: 'task-1',
      status: TaskStatus.COMPLETED,
    });

    await service.update('user-1', 'task-1', { status: TaskStatus.COMPLETED });

    expect(mockDependenciesService.handleTaskCompletion).toHaveBeenCalledWith('task-1');
  });
});
