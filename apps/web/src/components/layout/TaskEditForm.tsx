'use client';

import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Edit2, Check, X, Calendar, Clock, AlertTriangle } from 'lucide-react';
import { api } from '../../lib/api';
import { Task, TaskPriority, TaskStatus } from '@domate/types';

interface TaskEditFormProps {
  task: Task;
}

export const TaskEditForm: React.FC<TaskEditFormProps> = ({ task }) => {
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description || '');
  const [priority, setPriority] = useState<TaskPriority>(task.priority);
  const [dueDate, setDueDate] = useState(
    task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : ''
  );
  const [duration, setDuration] = useState(String(task.estimatedDurationMinutes || 30));

  const updateTaskMutation = useMutation({
    mutationFn: (dto: any) => api.patch(`/tasks/${task.id}`, dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task', task.id] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dayPlan'] });
      queryClient.invalidateQueries({ queryKey: ['calendar'] });
      setIsEditing(false);
    },
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || updateTaskMutation.isPending) return;

    updateTaskMutation.mutate({
      title: title.trim(),
      description: description.trim() || undefined,
      priority,
      dueDate: dueDate ? new Date(dueDate).toISOString() : null,
      estimatedDurationMinutes: parseInt(duration, 10) || 30,
    });
  };

  const handleCancel = () => {
    setTitle(task.title);
    setDescription(task.description || '');
    setPriority(task.priority);
    setDueDate(task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : '');
    setDuration(String(task.estimatedDurationMinutes || 30));
    setIsEditing(false);
  };

  if (!isEditing) {
    return (
      <div className="space-y-4">
        {/* Title & Status */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <span
                className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${
                  task.status === TaskStatus.COMPLETED
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : task.status === TaskStatus.BLOCKED
                    ? 'bg-rose-500/20 text-rose-400'
                    : task.status === TaskStatus.IN_PROGRESS
                    ? 'bg-amber-500/20 text-amber-400'
                    : 'bg-primary/20 text-primary'
                }`}
              >
                {task.status}
              </span>
              <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-secondary text-secondary-foreground">
                {task.priority} Priority
              </span>
            </div>

            <button
              onClick={() => setIsEditing(true)}
              className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-foreground text-xs flex items-center gap-1 font-semibold"
              title="Edit task details"
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>
          </div>

          <h2 className="text-base font-bold tracking-tight text-foreground">{task.title}</h2>
          {task.description && (
            <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">{task.description}</p>
          )}
        </div>

        {/* Blocker alert if blocked */}
        {task.isBlocked && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-rose-400">Blocked Task</p>
              <p className="text-[11px] text-rose-200/80 mt-0.5">
                {task.blockerReason || 'Waiting on prerequisite dependencies'}
              </p>
            </div>
          </div>
        )}

        {/* Attributes */}
        <div className="space-y-2.5 text-xs text-muted-foreground bg-secondary/30 p-3 rounded-lg border border-border">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" /> Due Date
            </span>
            <span className="text-foreground font-medium">
              {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No due date'}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" /> Est. Duration
            </span>
            <span className="text-foreground font-medium">
              {task.estimatedDurationMinutes ? `${task.estimatedDurationMinutes} mins` : '30 mins'}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-3 p-3 rounded-xl bg-secondary/40 border border-border">
      <div className="flex items-center justify-between border-b border-border/60 pb-2">
        <h4 className="text-xs font-bold text-foreground">Edit Task</h4>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleCancel}
            className="p-1 rounded hover:bg-secondary text-muted-foreground"
          >
            <X className="w-3.5 h-3.5" />
          </button>
          <button
            type="submit"
            disabled={!title.trim() || updateTaskMutation.isPending}
            className="p-1 rounded bg-primary hover:bg-primary/90 text-primary-foreground disabled:opacity-50"
          >
            <Check className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div>
        <label className="text-[10px] font-semibold text-muted-foreground uppercase block mb-1">Title *</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          className="w-full bg-background border border-border rounded-lg px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
        />
      </div>

      <div>
        <label className="text-[10px] font-semibold text-muted-foreground uppercase block mb-1">Description</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          className="w-full bg-background border border-border rounded-lg px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-none"
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-[10px] font-semibold text-muted-foreground uppercase block mb-1">Priority</label>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as TaskPriority)}
            className="w-full bg-background border border-border rounded-lg px-2 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          >
            <option value={TaskPriority.LOW}>Low</option>
            <option value={TaskPriority.MEDIUM}>Medium</option>
            <option value={TaskPriority.HIGH}>High</option>
            <option value={TaskPriority.URGENT}>Urgent</option>
          </select>
        </div>

        <div>
          <label className="text-[10px] font-semibold text-muted-foreground uppercase block mb-1">Est. Mins</label>
          <input
            type="number"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            min="5"
            max="480"
            className="w-full bg-background border border-border rounded-lg px-2 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
      </div>

      <div>
        <label className="text-[10px] font-semibold text-muted-foreground uppercase block mb-1">Due Date</label>
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          className="w-full bg-background border border-border rounded-lg px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
        />
      </div>

      <div className="flex gap-2 pt-1">
        <button
          type="button"
          onClick={handleCancel}
          className="flex-1 py-1.5 rounded-lg bg-secondary text-muted-foreground text-xs font-semibold hover:text-foreground"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!title.trim() || updateTaskMutation.isPending}
          className="flex-1 py-1.5 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold disabled:opacity-50"
        >
          {updateTaskMutation.isPending ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </form>
  );
};
