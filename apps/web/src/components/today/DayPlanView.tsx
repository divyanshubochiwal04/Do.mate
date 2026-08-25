'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Play, CheckCircle2, Pause, RefreshCw, Clock, Plus, X, Search, AlertTriangle, Trash2 } from 'lucide-react';
import { api } from '../../lib/api';
import { useUIStore } from '../../store/ui.store';
import { DayPlan, DayPlanItemStatus, Task } from '@domate/types';
import { PaginatedResult } from '@domate/utils';

export const DayPlanView: React.FC = () => {
  const { setSelectedTaskId } = useUIStore();
  const queryClient = useQueryClient();
  const [isAddTaskOpen, setIsAddTaskOpen] = useState(false);
  const [taskSearch, setTaskSearch] = useState('');
  const [blockerAlert, setBlockerAlert] = useState<string | null>(null);

  const { data: plan, isLoading } = useQuery<DayPlan>({
    queryKey: ['dayPlan'],
    queryFn: () => api.get<DayPlan>('/day-plans/today'),
  });

  // Tasks to pick from when adding to today
  const { data: tasksData } = useQuery<PaginatedResult<Task>>({
    queryKey: ['tasks-picker', taskSearch],
    queryFn: () =>
      api.get<PaginatedResult<Task>>('/tasks', {
        search: taskSearch || undefined,
        status: 'TODO',
        limit: 30,
      }),
    enabled: isAddTaskOpen,
  });

  const updateItemMutation = useMutation({
    mutationFn: ({ itemId, status }: { itemId: string; status: DayPlanItemStatus }) =>
      api.patch(`/day-plans/items/${itemId}`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dayPlan'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });

  const deleteItemMutation = useMutation({
    mutationFn: (itemId: string) => api.delete(`/day-plans/items/${itemId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dayPlan'] });
    },
  });

  const addTaskToTodayMutation = useMutation({
    mutationFn: (taskId: string) =>
      api.post('/day-plans/items', {
        taskId,
        date: plan?.date || new Date().toISOString().split('T')[0],
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dayPlan'] });
      setIsAddTaskOpen(false);
      setTaskSearch('');
    },
  });

  const replanMutation = useMutation({
    mutationFn: () =>
      api.post('/day-plans/replan', {
        date: plan?.date || new Date().toISOString().split('T')[0],
        reason: 'Manual user replan trigger',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dayPlan'] });
    },
  });

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
        Loading today&apos;s execution plan...
      </div>
    );
  }

  const items = plan?.items || [];
  const completedCount = items.filter((i) => i.status === DayPlanItemStatus.COMPLETED).length;
  const progressPercent = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;
  const pickerTasks = tasksData?.data || [];

  // Filter out tasks already in today's plan
  const planTaskIds = new Set(items.map((i) => i.taskId));
  const availableTasks = pickerTasks.filter((t) => !planTaskIds.has(t.id));

  return (
    <div className="flex-1 h-screen overflow-y-auto p-8 bg-background/95 max-w-5xl mx-auto w-full">
      {/* Plan Header */}
      <div className="flex items-center justify-between pb-6 border-b border-border mb-6">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Today&apos;s Execution Plan</h2>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-primary/20 text-primary font-semibold">
              {plan?.date}
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Planned: {plan?.totalPlannedMinutes || 0} mins &bull; Completed: {plan?.totalCompletedMinutes || 0} mins
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsAddTaskOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold transition-all active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Task
          </button>
          <button
            onClick={() => replanMutation.mutate()}
            disabled={replanMutation.isPending}
            className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-secondary hover:bg-secondary/80 text-foreground text-xs font-semibold border border-border transition-all active:scale-95 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${replanMutation.isPending ? 'animate-spin' : ''}`} />
            <span>Re-plan Day</span>
          </button>
        </div>
      </div>

      {/* Blocker Alert Banner */}
      {blockerAlert && (
        <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-between gap-2 text-xs text-rose-300">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{blockerAlert}</span>
          </div>
          <button onClick={() => setBlockerAlert(null)} className="p-1 text-rose-400 hover:text-rose-200">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Progress Bar */}
      <div className="p-4 rounded-xl bg-card border border-border mb-6 shadow-sm">
        <div className="flex items-center justify-between text-xs font-semibold mb-2">
          <span>Daily Progress</span>
          <span className="text-primary">{progressPercent}%</span>
        </div>
        <div className="w-full h-2 rounded-full bg-secondary overflow-hidden">
          <div
            className="h-full bg-primary transition-all duration-500 rounded-full"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <div className="flex justify-between text-[10px] text-muted-foreground mt-1.5">
          <span>{completedCount} completed</span>
          <span>{items.length - completedCount} remaining</span>
        </div>
      </div>

      {/* Schedule Items List */}
      <div className="space-y-3">
        {items.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground text-sm">
            <Clock className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p>No tasks in your day plan yet.</p>
            <p className="text-xs mt-1">
              Click &ldquo;Add Task&rdquo; or ask in chat &ldquo;Plan my day&rdquo; to auto-schedule!
            </p>
          </div>
        ) : (
          items.map((item, idx) => {
            const isCompleted = item.status === DayPlanItemStatus.COMPLETED;
            const isInProgress = item.status === DayPlanItemStatus.IN_PROGRESS;
            const task = (item as any).task;
            const isBlocked = task?.isBlocked;

            return (
              <div
                key={item.id}
                onClick={() => setSelectedTaskId(item.taskId)}
                className={`p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between group ${
                  isCompleted
                    ? 'bg-card/40 border-border/50 opacity-70'
                    : isBlocked
                    ? 'bg-rose-500/5 border-rose-500/30'
                    : isInProgress
                    ? 'bg-primary/10 border-primary/40 shadow-md'
                    : 'bg-card border-border hover:border-primary/30'
                }`}
              >
                <div className="flex items-center gap-3 overflow-hidden flex-1 mr-3">
                  <span className="w-6 h-6 rounded-full bg-secondary text-muted-foreground flex items-center justify-center font-bold text-xs shrink-0">
                    {idx + 1}
                  </span>
                  <div className="truncate">
                    <div className="flex items-center gap-2">
                      <h4
                        className={`text-sm font-semibold truncate ${
                          isCompleted ? 'line-through text-muted-foreground' : 'text-foreground'
                        }`}
                      >
                        {task?.title || `Task #${idx + 1}`}
                      </h4>
                      {isBlocked && (
                        <span className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-400 flex items-center gap-1 shrink-0">
                          <AlertTriangle className="w-2.5 h-2.5" /> BLOCKED
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-muted-foreground mt-1">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {item.estimatedMinutes} mins
                      </span>
                      <span className="uppercase font-bold text-[10px] px-1.5 py-0.5 rounded bg-secondary text-secondary-foreground">
                        {item.status}
                      </span>
                      {isBlocked && task?.blockerReason && (
                        <span className="text-rose-400 text-[10px] truncate">
                          &bull; {task.blockerReason}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div
                  className="flex items-center gap-1.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  {!isCompleted && !isInProgress && (
                    <button
                      onClick={() => {
                        if (isBlocked) {
                          setBlockerAlert(`Cannot start "${task?.title}": ${task?.blockerReason || 'Unresolved prerequisite dependencies!'}`);
                          return;
                        }
                        updateItemMutation.mutate({ itemId: item.id, status: DayPlanItemStatus.IN_PROGRESS });
                      }}
                      title={isBlocked ? 'Task is blocked' : 'Start Task'}
                      className={`p-2 rounded-lg transition-all ${
                        isBlocked
                          ? 'bg-secondary text-muted-foreground cursor-not-allowed opacity-50'
                          : 'bg-primary hover:bg-primary/90 text-primary-foreground'
                      }`}
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                    </button>
                  )}
                  {isInProgress && (
                    <button
                      onClick={() =>
                        updateItemMutation.mutate({ itemId: item.id, status: DayPlanItemStatus.PAUSED })
                      }
                      title="Pause Task"
                      className="p-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white transition-all"
                    >
                      <Pause className="w-3.5 h-3.5 fill-current" />
                    </button>
                  )}
                  {!isCompleted && (
                    <button
                      onClick={() =>
                        updateItemMutation.mutate({ itemId: item.id, status: DayPlanItemStatus.COMPLETED })
                      }
                      title="Complete Task"
                      className="p-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-all"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    onClick={() => deleteItemMutation.mutate(item.id)}
                    title="Remove from Day Plan"
                    className="p-2 rounded-lg hover:bg-destructive/20 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add Task to Today Picker Modal */}
      {isAddTaskOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden flex flex-col max-h-[80vh]">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
              <h3 className="font-bold text-foreground text-sm">Add Task to Today</h3>
              <button
                onClick={() => { setIsAddTaskOpen(false); setTaskSearch(''); }}
                className="p-1 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 border-b border-border shrink-0">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={taskSearch}
                  onChange={(e) => setTaskSearch(e.target.value)}
                  placeholder="Search TODO tasks..."
                  autoFocus
                  className="w-full bg-secondary border border-border rounded-lg pl-8 pr-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {availableTasks.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  {taskSearch ? 'No matching TODO tasks found.' : 'All TODO tasks are already in your day plan!'}
                </div>
              ) : (
                availableTasks.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => addTaskToTodayMutation.mutate(t.id)}
                    disabled={addTaskToTodayMutation.isPending}
                    className="w-full text-left p-3 rounded-xl bg-secondary hover:bg-accent/40 border border-border hover:border-primary/30 transition-all flex items-center justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-foreground">{t.title}</p>
                        {t.isBlocked && (
                          <span className="text-[9px] font-bold text-rose-400 bg-rose-500/10 px-1 py-0.2 rounded">
                            BLOCKED
                          </span>
                        )}
                      </div>
                      {t.estimatedDurationMinutes && (
                        <p className="text-xs text-muted-foreground mt-0.5">
                          ~{t.estimatedDurationMinutes} min &bull; {t.priority}
                        </p>
                      )}
                    </div>
                    <Plus className="w-4 h-4 text-primary" />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
