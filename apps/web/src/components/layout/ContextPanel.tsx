'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { X, Tag } from 'lucide-react';
import { useUIStore } from '../../store/ui.store';
import { api } from '../../lib/api';
import { Task } from '@domate/types';
import { TaskEditForm } from './TaskEditForm';
import { TaskSubtasksList } from './TaskSubtasksList';
import { TaskDependenciesList } from './TaskDependenciesList';

export const ContextPanel: React.FC = () => {
  const { selectedTaskId, isContextPanelOpen, toggleContextPanel } = useUIStore();

  const { data: task, isLoading } = useQuery<Task>({
    queryKey: ['task', selectedTaskId],
    queryFn: () => api.get<Task>(`/tasks/${selectedTaskId}`),
    enabled: !!selectedTaskId && isContextPanelOpen,
  });

  if (!isContextPanelOpen || !selectedTaskId) {
    return null;
  }

  return (
    <>
      {/* Mobile backdrop */}
      <div
        onClick={() => toggleContextPanel(false)}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 lg:hidden"
      />
      <aside className="fixed lg:static inset-y-0 right-0 z-40 w-84 h-screen border-l border-border bg-card/95 lg:bg-card/70 backdrop-blur flex flex-col p-4 shadow-2xl lg:shadow-xl overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-border mb-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Task Details &amp; Graph</h3>
          <button
            onClick={() => toggleContextPanel(false)}
            className="p-1 rounded-md hover:bg-secondary text-muted-foreground hover:text-foreground"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">
            Loading task details...
          </div>
        ) : !task ? (
          <div className="text-sm text-muted-foreground text-center py-8">Task not found</div>
        ) : (
          <div className="space-y-5">
            {/* Task Form & Details */}
            <TaskEditForm task={task} />

            {/* Tags */}
            {task.tags && task.tags.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <Tag className="w-3.5 h-3.5 text-muted-foreground" />
                {task.tags.map((tag) => (
                  <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded bg-secondary text-foreground font-medium">
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            {/* Subtasks Section */}
            <div className="border-t border-border/60">
              <TaskSubtasksList taskId={task.id} subtasks={(task as any).subtasks || []} />
            </div>

            {/* Dependencies Section */}
            <div className="border-t border-border/60">
              <TaskDependenciesList
                taskId={task.id}
                incomingDependencies={(task as any).incomingDependencies || []}
                outgoingDependencies={(task as any).outgoingDependencies || []}
              />
            </div>
          </div>
        )}
      </aside>
    </>
  );
};
