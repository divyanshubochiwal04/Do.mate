import { describe, it, expect, beforeEach, vi } from 'vitest';
import { DependenciesService } from '../dependencies.service';
import { DependencyType } from '@domate/types';
import { BadRequestException } from '@nestjs/common';

describe('Deep DAG & Complex Dependency Graph Tests', () => {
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
        findMany: vi.fn(),
        deleteMany: vi.fn(),
      },
    };

    service = new DependenciesService(mockPrisma);
  });

  it('detects deep circular dependency in a 4-node chain A -> B -> C -> D -> A', async () => {
    // Current graph:
    // A (task-1) -> B (task-2)
    // B (task-2) -> C (task-3)
    // C (task-3) -> D (task-4)
    // Attempting to add: D (task-4) -> A (task-1)
    mockPrisma.task.findFirst.mockResolvedValue({ id: 'task-4', userId: 'user-1' });

    mockPrisma.taskDependency.findMany.mockImplementation((args: any) => {
      const source = args.where.sourceTaskId;
      if (source === 'task-1') return Promise.resolve([{ targetTaskId: 'task-2' }]);
      if (source === 'task-2') return Promise.resolve([{ targetTaskId: 'task-3' }]);
      if (source === 'task-3') return Promise.resolve([{ targetTaskId: 'task-4' }]);
      return Promise.resolve([]);
    });

    await expect(
      service.createDependency('user-1', {
        sourceTaskId: 'task-4',
        targetTaskId: 'task-1',
        type: DependencyType.BLOCKS,
      })
    ).rejects.toThrow(BadRequestException);
  });

  it('allows diamond DAG graph (A -> B -> D and A -> C -> D) without false positive cycle', async () => {
    // Current graph:
    // A (task-1) -> B (task-2) -> D (task-4)
    // Now adding: A (task-1) -> C (task-3) -> D (task-4)
    mockPrisma.task.findFirst.mockResolvedValue({ id: 'task-3', userId: 'user-1' });

    mockPrisma.taskDependency.findMany.mockImplementation((args: any) => {
      const source = args.where.sourceTaskId;
      if (source === 'task-1') return Promise.resolve([{ targetTaskId: 'task-2' }, { targetTaskId: 'task-3' }]);
      if (source === 'task-2') return Promise.resolve([{ targetTaskId: 'task-4' }]);
      if (source === 'task-3') return Promise.resolve([]); // Not yet pointing to 4
      return Promise.resolve([]);
    });

    mockPrisma.taskDependency.upsert.mockResolvedValue({
      id: 'dep-new',
      sourceTaskId: 'task-3',
      targetTaskId: 'task-4',
      type: DependencyType.BLOCKS,
    });
    mockPrisma.task.update.mockResolvedValue({});

    const result = await service.createDependency('user-1', {
      sourceTaskId: 'task-3',
      targetTaskId: 'task-4',
      type: DependencyType.BLOCKS,
    });

    expect(result.id).toBe('dep-new');
  });
});
