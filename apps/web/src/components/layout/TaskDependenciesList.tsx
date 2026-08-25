'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link2, Plus, Trash2, AlertTriangle } from 'lucide-react';
import { api } from '../../lib/api';
import { Task, DependencyType } from '@domate/types';
import { PaginatedResult } from '@domate/utils';

interface TaskDependenciesListProps {
  taskId: string;
  incomingDependencies: any[];
  outgoingDependencies?: any[];
}

export const TaskDependenciesList: React.FC<TaskDependenciesListProps> = ({
  taskId,
  incomingDependencies,
  outgoingDependencies,
}) => {
  const queryClient = useQueryClient();
  const [isAdding, setIsAdding] = useState(false);
  const [selectedSourceId, setSelectedSourceId] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Fetch candidate tasks to depend on
  const { data: tasksData } = useQuery<PaginatedResult<Task>>({
    queryKey: ['tasks-dependency-candidates'],
    queryFn: () => api.get<PaginatedResult<Task>>('/tasks', { limit: 50 }),
    enabled: isAdding,
  });

  const addDependencyMutation = useMutation({
    mutationFn: (sourceTaskId: string) =>
      api.post('/tasks/dependencies', {
        sourceTaskId,
        targetTaskId: taskId,
        type: DependencyType.BLOCKS,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task', taskId] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dayPlan'] });
      setIsAdding(false);
      setSelectedSourceId('');
      setErrorMessage(null);
    },
    onError: (err: any) => {
      setErrorMessage(err.message || 'Failed to add dependency.');
    },
  });

  const removeDependencyMutation = useMutation({
    mutationFn: ({ sourceId, targetId }: { sourceId: string; targetId: string }) =>
      api.delete(`/tasks/dependencies/${sourceId}/${targetId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task', taskId] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dayPlan'] });
    },
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSourceId || addDependencyMutation.isPending) return;
    setErrorMessage(null);
    addDependencyMutation.mutate(selectedSourceId);
  };

  const candidateTasks = (tasksData?.data || []).filter(
    (t) => t.id !== taskId && !incomingDependencies.some((d) => d.sourceTaskId === t.id)
  );

  return (
    <div className="space-y-3 pt-2">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
          <Link2 className="w-3.5 h-3.5 text-primary" /> Blocked By (Dependencies)
        </h4>
        {!isAdding && (
          <button
            onClick={() => setIsAdding(true)}
            className="text-[11px] font-semibold text-primary hover:text-primary/80 flex items-center gap-1"
          >
            <Plus className="w-3 h-3" /> Add Blocker
          </button>
        )}
      </div>

      {errorMessage && (
        <div className="p-2 rounded bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-1.5">
          <AlertTriangle className="w-3 h-3 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Incoming Dependencies (Tasks that block this task) */}
      <div className="space-y-1.5">
        {incomingDependencies.map((dep) => (
          <div
            key={dep.id}
            className="p-2.5 rounded-lg bg-secondary/40 border border-border/70 flex items-center justify-between gap-2 text-xs group"
          >
            <div className="truncate flex-1">
              <span className="text-[9px] uppercase font-bold text-rose-400 bg-rose-500/10 px-1.5 py-0.5 rounded">
                Prerequisite
              </span>
              <p className="text-foreground font-medium truncate mt-1">
                {dep.sourceTask?.title || 'Unknown Task'}
              </p>
              <span className="text-[10px] text-muted-foreground">
                Status: {dep.sourceTask?.status || 'UNKNOWN'}
              </span>
            </div>

            <button
              onClick={() =>
                removeDependencyMutation.mutate({
                  sourceId: dep.sourceTaskId,
                  targetId: dep.targetTaskId,
                })
              }
              className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive p-1 rounded transition-opacity"
              title="Remove dependency"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}

        {incomingDependencies.length === 0 && !isAdding && (
          <p className="text-xs text-muted-foreground">No blocker dependencies configured.</p>
        )}
      </div>

      {/* Outgoing Dependencies (Tasks this task blocks) */}
      {outgoingDependencies && outgoingDependencies.length > 0 && (
        <div className="pt-2">
          <h5 className="text-[11px] font-semibold text-muted-foreground mb-1.5">This Task Blocks:</h5>
          <div className="space-y-1">
            {outgoingDependencies.map((dep) => (
              <div key={dep.id} className="p-2 rounded bg-secondary/20 text-xs text-muted-foreground truncate">
                &bull; {dep.targetTask?.title || 'Unknown Task'}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Dependency Form */}
      {isAdding && (
        <form onSubmit={handleAdd} className="space-y-2 p-2.5 rounded-lg bg-secondary/50 border border-border">
          <p className="text-[11px] font-semibold text-muted-foreground">Select prerequisite task:</p>
          <select
            value={selectedSourceId}
            onChange={(e) => setSelectedSourceId(e.target.value)}
            required
            className="w-full bg-background border border-border rounded-lg px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          >
            <option value="">-- Select Prerequisite Task --</option>
            {candidateTasks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title} ({t.status})
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5 justify-end pt-1">
            <button
              type="button"
              onClick={() => {
                setIsAdding(false);
                setSelectedSourceId('');
                setErrorMessage(null);
              }}
              className="px-2.5 py-1 rounded bg-secondary text-muted-foreground text-xs hover:text-foreground"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!selectedSourceId || addDependencyMutation.isPending}
              className="px-2.5 py-1 rounded bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold disabled:opacity-50"
            >
              {addDependencyMutation.isPending ? 'Linking...' : 'Add Dependency'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
