'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, AlertTriangle, Plus, X } from 'lucide-react';
import { api } from '../../lib/api';
import { useUIStore } from '../../store/ui.store';
import { Task, TaskStatus, TaskPriority } from '@domate/types';
import { PaginatedResult } from '@domate/utils';

export const TasksView: React.FC = () => {
  const { setSelectedTaskId } = useUIStore();
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<string>('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newPriority, setNewPriority] = useState<TaskPriority>(TaskPriority.MEDIUM);
  const [newMinutes, setNewMinutes] = useState('30');
  const [newDueDate, setNewDueDate] = useState('');
  const queryClient = useQueryClient();

  const { data: tasksData, isLoading } = useQuery<PaginatedResult<Task>>({
    queryKey: ['tasks', search, priorityFilter],
    queryFn: () =>
      api.get<PaginatedResult<Task>>('/tasks', {
        search: search || undefined,
        priority: priorityFilter || undefined,
        limit: 50,
      }),
  });

  const createMutation = useMutation({
    mutationFn: (dto: {
      title: string;
      description?: string;
      priority: TaskPriority;
      estimatedDurationMinutes: number;
      dueDate?: string;
    }) => api.post('/tasks', dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dayPlan'] });
      setIsCreateOpen(false);
      setNewTitle('');
      setNewDescription('');
      setNewPriority(TaskPriority.MEDIUM);
      setNewMinutes('30');
      setNewDueDate('');
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ taskId, status }: { taskId: string; status: TaskStatus }) =>
      api.patch(`/tasks/${taskId}`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dayPlan'] });
    },
  });

  const deleteTaskMutation = useMutation({
    mutationFn: (taskId: string) => api.delete(`/tasks/${taskId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || createMutation.isPending) return;
    createMutation.mutate({
      title: newTitle.trim(),
      description: newDescription.trim() || undefined,
      priority: newPriority,
      estimatedDurationMinutes: parseInt(newMinutes, 10) || 30,
      dueDate: newDueDate || undefined,
    });
  };

  const columns: Array<{ status: TaskStatus; label: string; color: string }> = [
    { status: TaskStatus.TODO, label: 'To Do', color: 'border-blue-500/40 text-blue-400' },
    { status: TaskStatus.IN_PROGRESS, label: 'In Progress', color: 'border-amber-500/40 text-amber-400' },
    { status: TaskStatus.BLOCKED, label: 'Blocked', color: 'border-rose-500/40 text-rose-400' },
    { status: TaskStatus.READY_FOR_REVIEW, label: 'Review', color: 'border-purple-500/40 text-purple-400' },
    { status: TaskStatus.COMPLETED, label: 'Completed', color: 'border-emerald-500/40 text-emerald-400' },
  ];

  const tasks = tasksData?.data || [];

  return (
    <div className="flex-1 h-screen flex flex-col p-6 overflow-hidden bg-background/95">
      {/* Header & Filters */}
      <div className="flex items-center justify-between pb-4 border-b border-border mb-4">
        <div>
          <h2 className="text-xl font-bold text-foreground tracking-tight">Tasks &amp; Kanban Board</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Manage tasks, dependencies, and blocker states</p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..."
              className="bg-card border border-border text-xs rounded-lg pl-8 pr-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-primary w-48 text-foreground"
            />
          </div>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="bg-card border border-border text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-primary text-foreground"
          >
            <option value="">All Priorities</option>
            <option value={TaskPriority.URGENT}>Urgent</option>
            <option value={TaskPriority.HIGH}>High</option>
            <option value={TaskPriority.MEDIUM}>Medium</option>
            <option value={TaskPriority.LOW}>Low</option>
          </select>

          <button
            onClick={() => setIsCreateOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold rounded-lg transition-all active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            New Task
          </button>
        </div>
      </div>

      {/* Kanban Board Columns */}
      {isLoading ? (
        <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
          Loading tasks...
        </div>
      ) : (
        <div className="flex-1 grid grid-cols-5 gap-3.5 overflow-x-auto pb-2">
          {columns.map((col) => {
            const columnTasks = tasks.filter((t) => t.status === col.status);

            return (
              <div key={col.status} className="bg-card/40 border border-border/80 rounded-xl flex flex-col p-3 h-full overflow-hidden">
                {/* Column Header */}
                <div className={`flex items-center justify-between pb-2.5 border-b mb-3 ${col.color}`}>
                  <span className="text-xs font-bold uppercase tracking-wider">{col.label}</span>
                  <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-secondary/80 text-foreground">
                    {columnTasks.length}
                  </span>
                </div>

                {/* Task Cards Container */}
                <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
                  {columnTasks.map((task) => (
                    <div
                      key={task.id}
                      onClick={() => setSelectedTaskId(task.id)}
                      className="p-3 rounded-lg bg-card border border-border/90 hover:border-primary/40 shadow-sm cursor-pointer transition-all active:scale-95 space-y-2 group"
                    >
                      <div className="flex items-start justify-between gap-1">
                        <h4 className="text-xs font-bold text-foreground leading-snug line-clamp-2 flex-1">{task.title}</h4>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          {task.isBlocked && <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (confirm('Delete this task?')) deleteTaskMutation.mutate(task.id);
                            }}
                            className="w-5 h-5 flex items-center justify-center text-muted-foreground hover:text-destructive rounded"
                            title="Delete task"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {task.description && (
                        <p className="text-[11px] text-muted-foreground line-clamp-2">{task.description}</p>
                      )}

                      <div className="flex items-center justify-between text-[10px] pt-1">
                        <select
                          value={task.status}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) =>
                            updateStatusMutation.mutate({
                              taskId: task.id,
                              status: e.target.value as TaskStatus,
                            })
                          }
                          className="bg-secondary text-foreground text-[10px] rounded px-1 py-0.5 border border-border"
                        >
                          <option value={TaskStatus.TODO}>TODO</option>
                          <option value={TaskStatus.IN_PROGRESS}>IN_PROGRESS</option>
                          <option value={TaskStatus.BLOCKED}>BLOCKED</option>
                          <option value={TaskStatus.READY_FOR_REVIEW}>REVIEW</option>
                          <option value={TaskStatus.COMPLETED}>COMPLETED</option>
                        </select>

                        {task.dueDate && (
                          <span className="text-muted-foreground">
                            {new Date(task.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}

                  {/* Drop zone hint */}
                  {columnTasks.length === 0 && (
                    <div className="text-center py-6 text-muted-foreground text-[11px] border-2 border-dashed border-border/40 rounded-lg">
                      No tasks
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Task Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <h3 className="font-bold text-foreground text-sm">Create New Task</h3>
              <button
                onClick={() => setIsCreateOpen(false)}
                className="p-1 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleCreate} className="p-5 space-y-4">
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
                  Task Title <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Design authentication flow"
                  required
                  autoFocus
                  className="w-full bg-secondary border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1.5">Description</label>
                <textarea
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Optional notes or context..."
                  rows={2}
                  className="w-full bg-secondary border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1.5">Priority</label>
                  <select
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
                    className="w-full bg-secondary border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  >
                    <option value={TaskPriority.LOW}>Low</option>
                    <option value={TaskPriority.MEDIUM}>Medium</option>
                    <option value={TaskPriority.HIGH}>High</option>
                    <option value={TaskPriority.URGENT}>Urgent</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1.5">Est. Duration (min)</label>
                  <input
                    type="number"
                    value={newMinutes}
                    onChange={(e) => setNewMinutes(e.target.value)}
                    min="5"
                    max="480"
                    className="w-full bg-secondary border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1.5">Due Date (optional)</label>
                <input
                  type="date"
                  value={newDueDate}
                  onChange={(e) => setNewDueDate(e.target.value)}
                  className="w-full bg-secondary border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="flex-1 py-2 rounded-lg bg-secondary hover:bg-secondary/80 text-foreground text-sm font-semibold border border-border transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newTitle.trim() || createMutation.isPending}
                  className="flex-1 py-2 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-semibold transition-all active:scale-95 disabled:opacity-50"
                >
                  {createMutation.isPending ? 'Creating...' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
