import { describe, it, expect, beforeEach, vi } from 'vitest';
import { DependenciesService } from '../dependencies.service';
import { DependencyType, TaskStatus } from '@domate/types';
import { BadRequestException } from '@nestjs/common';

describe('DependenciesService Tests', () => {
  let service: DependenciesService;
  let mockPrisma: any;

  beforeEach(() => {
    mockPrisma = {
      task: {
        findFirst: vi.fn(),
        update: vi.fn(),
      },
      taskDependency: {
        upsert: vi.fn(),
        findMany: vi.fn().mockResolvedValue([]),
        deleteMany: vi.fn(),
      },
    };

    service = new DependenciesService(mockPrisma);
  });

  it('rejects self-dependency', async () => {
    await expect(
      service.createDependency('user-1', {
        sourceTaskId: 'task-1',
        targetTaskId: 'task-1',
        type: DependencyType.BLOCKS,
      })
    ).rejects.toThrow(BadRequestException);
  });

  it('detects circular dependency and blocks it', async () => {
    // task-1 -> task-2, now attempting task-2 -> task-1
    mockPrisma.task.findFirst.mockResolvedValue({ id: 'task-2', userId: 'user-1' });
    mockPrisma.taskDependency.findMany.mockImplementation((args: any) => {
      if (args.where.sourceTaskId === 'task-1') {
        return Promise.resolve([{ targetTaskId: 'task-2' }]);
      }
      return Promise.resolve([]);
    });

    await expect(
      service.createDependency('user-1', {
        sourceTaskId: 'task-2',
        targetTaskId: 'task-1',
        type: DependencyType.BLOCKS,
      })
    ).rejects.toThrow(/circular dependency/);
  });

  it('auto-unblocks target task when blocking task completes', async () => {
    mockPrisma.taskDependency.findMany
      .mockResolvedValueOnce([{ targetTaskId: 'task-b', type: DependencyType.BLOCKS }]) // find dependent tasks
      .mockResolvedValueOnce([]); // find remaining active blockers for task-b (0 remaining)

    mockPrisma.task.update.mockResolvedValue({ id: 'task-b', isBlocked: false });

    await service.handleTaskCompletion('task-a');

    expect(mockPrisma.task.update).toHaveBeenCalledWith({
      where: { id: 'task-b' },
      data: {
        isBlocked: false,
        blockerReason: null,
        status: TaskStatus.TODO,
      },
    });
  });
});
