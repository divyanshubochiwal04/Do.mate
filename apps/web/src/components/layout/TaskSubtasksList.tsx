'use client';

import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Plus, Trash2, X } from 'lucide-react';
import { api } from '../../lib/api';
import { Subtask } from '@domate/types';

interface TaskSubtasksListProps {
  taskId: string;
  subtasks: Subtask[];
}

export const TaskSubtasksList: React.FC<TaskSubtasksListProps> = ({ taskId, subtasks }) => {
  const queryClient = useQueryClient();
  const [newTitle, setNewTitle] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const addSubtaskMutation = useMutation({
    mutationFn: (title: string) => api.post(`/tasks/${taskId}/subtasks`, { title }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task', taskId] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      setNewTitle('');
      setIsAdding(false);
    },
  });

  const toggleSubtaskMutation = useMutation({
    mutationFn: ({ subtaskId, isCompleted }: { subtaskId: string; isCompleted: boolean }) =>
      api.patch(`/tasks/subtasks/${subtaskId}`, { isCompleted }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task', taskId] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });

  const deleteSubtaskMutation = useMutation({
    mutationFn: (subtaskId: string) => api.delete(`/tasks/subtasks/${subtaskId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task', taskId] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || addSubtaskMutation.isPending) return;
    addSubtaskMutation.mutate(newTitle.trim());
  };

  const completedCount = subtasks.filter((s) => s.isCompleted).length;
  const progressPercent = subtasks.length > 0 ? Math.round((completedCount / subtasks.length) * 100) : 0;

  return (
    <div className="space-y-3 pt-2">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-primary" /> Subtasks
          {subtasks.length > 0 && (
            <span className="text-[10px] text-muted-foreground font-normal">
              ({completedCount}/{subtasks.length}) &bull; {progressPercent}%
            </span>
          )}
        </h4>
        {!isAdding && (
          <button
            onClick={() => setIsAdding(true)}
            className="text-[11px] font-semibold text-primary hover:text-primary/80 flex items-center gap-1"
          >
            <Plus className="w-3 h-3" /> Add
          </button>
        )}
      </div>

      {/* Progress bar if subtasks exist */}
      {subtasks.length > 0 && (
        <div className="w-full h-1.5 rounded-full bg-secondary overflow-hidden">
          <div
            className="h-full bg-emerald-500 transition-all duration-300 rounded-full"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      )}

      {/* List */}
      <div className="space-y-1.5">
        {subtasks.map((sub) => (
          <div
            key={sub.id}
            className="flex items-center justify-between gap-2 p-2 rounded-lg bg-secondary/30 hover:bg-secondary/60 text-xs transition-colors group"
          >
            <label className="flex items-center gap-2 flex-1 cursor-pointer truncate">
              <input
                type="checkbox"
                checked={sub.isCompleted}
                onChange={() =>
                  toggleSubtaskMutation.mutate({
                    subtaskId: sub.id,
                    isCompleted: !sub.isCompleted,
                  })
                }
                className="rounded border-border text-primary cursor-pointer focus:ring-0"
              />
              <span
                className={`truncate ${
                  sub.isCompleted ? 'line-through text-muted-foreground' : 'text-foreground font-medium'
                }`}
              >
                {sub.title}
              </span>
            </label>

            <button
              onClick={() => deleteSubtaskMutation.mutate(sub.id)}
              className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive p-1 rounded transition-opacity"
              title="Delete subtask"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        ))}

        {subtasks.length === 0 && !isAdding && (
          <p className="text-xs text-muted-foreground">No subtasks added yet.</p>
        )}
      </div>

      {/* Add Subtask Form */}
      {isAdding && (
        <form onSubmit={handleAdd} className="flex items-center gap-1.5 pt-1">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Subtask title..."
            autoFocus
            className="flex-1 bg-secondary border border-border rounded-lg px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
          <button
            type="submit"
            disabled={!newTitle.trim() || addSubtaskMutation.isPending}
            className="px-2.5 py-1.5 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold disabled:opacity-50"
          >
            Add
          </button>
          <button
            type="button"
            onClick={() => {
              setIsAdding(false);
              setNewTitle('');
            }}
            className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </form>
      )}
    </div>
  );
};
