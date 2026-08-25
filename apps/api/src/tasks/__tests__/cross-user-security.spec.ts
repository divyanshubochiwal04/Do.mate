import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TasksService } from '../tasks.service';
import { NotFoundException } from '@nestjs/common';

describe('Cross-User Data Isolation Tests', () => {
  let tasksService: TasksService;
  let mockPrisma: any;
  let mockDependenciesService: any;

  beforeEach(() => {
    mockPrisma = {
      task: {
        findFirst: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      taskActivity: {
        create: vi.fn(),
      },
    };
    mockDependenciesService = {
      handleTaskCompletion: vi.fn(),
    };

    tasksService = new TasksService(mockPrisma, mockDependenciesService);
  });

  it('prevents User A from retrieving User B task', async () => {
    // Task belongs to user-B, user-A queries it
    mockPrisma.task.findFirst.mockResolvedValue(null);

    await expect(tasksService.findOne('user-A', 'task-belonging-to-B')).rejects.toThrow(
      NotFoundException
    );

    expect(mockPrisma.task.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'task-belonging-to-B', userId: 'user-A' },
      })
    );
  });

  it('prevents User A from updating User B task', async () => {
    mockPrisma.task.findFirst.mockResolvedValue(null);

    await expect(
      tasksService.update('user-A', 'task-belonging-to-B', { title: 'Hacked Title' })
    ).rejects.toThrow(NotFoundException);
  });

  it('prevents User A from deleting User B task', async () => {
    mockPrisma.task.findFirst.mockResolvedValue(null);

    await expect(
      tasksService.delete('user-A', 'task-belonging-to-B')
    ).rejects.toThrow(NotFoundException);
  });
});
