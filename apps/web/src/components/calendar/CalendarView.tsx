'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Plus, X, Calendar as CalendarIcon, Clock, Trash2 } from 'lucide-react';
import { api } from '../../lib/api';
import { useUIStore } from '../../store/ui.store';
import { CalendarItem, CalendarEventType } from '@domate/types';

export const CalendarView: React.FC = () => {
  const { setSelectedTaskId } = useUIStore();
  const queryClient = useQueryClient();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<number | null>(new Date().getDate());

  // Create Event state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [eventTitle, setEventTitle] = useState('');
  const [eventDesc, setEventDesc] = useState('');
  const [eventStart, setEventStart] = useState('');
  const [eventEnd, setEventEnd] = useState('');
  const [eventColor, setEventColor] = useState('#818cf8');

  const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
  const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0, 23, 59, 59);

  const { data: items, isLoading } = useQuery<CalendarItem[]>({
    queryKey: ['calendar', startOfMonth.toISOString(), endOfMonth.toISOString()],
    queryFn: () =>
      api.get<CalendarItem[]>('/calendar', {
        start: startOfMonth.toISOString(),
        end: endOfMonth.toISOString(),
      }),
  });

  const createEventMutation = useMutation({
    mutationFn: (dto: any) => api.post('/calendar/events', dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['calendar'] });
      setIsCreateOpen(false);
      setEventTitle('');
      setEventDesc('');
      setEventStart('');
      setEventEnd('');
    },
  });

  const deleteEventMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/calendar/events/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['calendar'] });
    },
  });

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    setSelectedDay(null);
  };

  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    setSelectedDay(null);
  };

  const daysInMonth = endOfMonth.getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventTitle.trim() || !eventStart || !eventEnd || createEventMutation.isPending) return;

    createEventMutation.mutate({
      title: eventTitle.trim(),
      description: eventDesc.trim() || undefined,
      type: CalendarEventType.EVENT,
      start: new Date(eventStart).toISOString(),
      end: new Date(eventEnd).toISOString(),
      color: eventColor,
    });
  };

  // Selected Day Items
  const selectedDateStr = selectedDay
    ? new Date(currentDate.getFullYear(), currentDate.getMonth(), selectedDay).toISOString().split('T')[0]
    : null;

  const selectedDayItems = (items || []).filter((item) => {
    if (!selectedDateStr) return false;
    const itemDate = new Date(item.start).toISOString().split('T')[0];
    return itemDate === selectedDateStr;
  });

  return (
    <div className="flex-1 h-screen overflow-y-auto p-6 bg-background/95 max-w-6xl mx-auto w-full">
      {/* Calendar Header */}
      <div className="flex items-center justify-between pb-4 border-b border-border mb-6">
        <div>
          <h2 className="text-xl font-bold text-foreground tracking-tight">Unified Calendar</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Tasks, deadlines, reminders, and scheduled events</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsCreateOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold rounded-lg transition-all active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            New Event
          </button>

          <div className="flex items-center gap-1.5 p-1 rounded-lg bg-card border border-border">
            <button
              onClick={prevMonth}
              className="p-1 rounded bg-secondary hover:bg-secondary/80 text-foreground"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-bold text-foreground min-w-28 text-center">
              {currentDate.toLocaleString('default', { month: 'short', year: 'numeric' })}
            </span>
            <button
              onClick={nextMonth}
              className="p-1 rounded bg-secondary hover:bg-secondary/80 text-foreground"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Calendar Grid (3 cols) */}
        <div className="lg:col-span-3">
          {isLoading ? (
            <div className="flex items-center justify-center h-64 text-muted-foreground text-sm">
              Loading calendar items...
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="text-center text-[11px] font-bold uppercase tracking-wider text-muted-foreground py-1">
                  {d}
                </div>
              ))}

              {days.map((day) => {
                const dateObj = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
                const dateStr = dateObj.toISOString().split('T')[0];
                const isSelected = selectedDay === day;

                const dayItems = (items || []).filter((item) => {
                  const itemDate = new Date(item.start).toISOString().split('T')[0];
                  return itemDate === dateStr;
                });

                return (
                  <div
                    key={day}
                    onClick={() => setSelectedDay(day)}
                    className={`min-h-20 p-2 rounded-xl border flex flex-col justify-between cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-primary/10 border-primary shadow-sm'
                        : 'bg-card border-border/80 hover:border-primary/40'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className={`text-xs font-bold ${isSelected ? 'text-primary' : 'text-foreground'}`}>
                        {day}
                      </span>
                      {dayItems.length > 0 && (
                        <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-primary/20 text-primary">
                          {dayItems.length}
                        </span>
                      )}
                    </div>

                    <div className="space-y-0.5 overflow-hidden">
                      {dayItems.slice(0, 2).map((item) => (
                        <div
                          key={item.id}
                          className="text-[9px] px-1 py-0.5 rounded truncate font-medium bg-secondary text-foreground"
                          style={{ borderLeft: `2px solid ${item.color || '#818cf8'}` }}
                        >
                          {item.title}
                        </div>
                      ))}
                      {dayItems.length > 2 && (
                        <span className="text-[9px] text-muted-foreground font-semibold">
                          +{dayItems.length - 2} more
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Day Details Sidebar (1 col) */}
        <div className="p-4 rounded-xl bg-card border border-border space-y-3">
          <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <CalendarIcon className="w-3.5 h-3.5 text-primary" />
              {selectedDateStr ? new Date(selectedDateStr).toLocaleDateString(undefined, { month: 'short', day: 'numeric', weekday: 'short' }) : 'Select Day'}
            </h3>
            <span className="text-[11px] font-semibold text-foreground">
              {selectedDayItems.length} items
            </span>
          </div>

          <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
            {selectedDayItems.map((item) => {
              const isTask = item.type === CalendarEventType.TASK;
              const isCustomEvent = !item.id.startsWith('task-') && !item.id.startsWith('reminder-');

              return (
                <div
                  key={item.id}
                  onClick={() => isTask && item.referenceId && setSelectedTaskId(item.referenceId)}
                  className={`p-2.5 rounded-lg border border-border/80 bg-secondary/30 text-xs space-y-1 transition-all ${
                    isTask ? 'cursor-pointer hover:border-primary/40' : ''
                  }`}
                  style={{ borderLeftWidth: '3px', borderLeftColor: item.color || '#818cf8' }}
                >
                  <div className="flex items-start justify-between gap-1">
                    <p className="font-semibold text-foreground truncate flex-1">{item.title}</p>
                    {isCustomEvent && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteEventMutation.mutate(item.id);
                        }}
                        className="text-muted-foreground hover:text-destructive p-0.5"
                        title="Delete custom event"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                    <Clock className="w-2.5 h-2.5" />
                    <span>{new Date(item.start).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</span>
                    <span className="uppercase text-[9px] px-1 rounded bg-secondary ml-1 font-bold">
                      {item.type}
                    </span>
                  </div>

                  {item.description && (
                    <p className="text-[11px] text-muted-foreground line-clamp-2">{item.description}</p>
                  )}
                </div>
              );
            })}

            {selectedDayItems.length === 0 && (
              <p className="text-xs text-muted-foreground text-center py-6">No items on this date.</p>
            )}
          </div>
        </div>
      </div>

      {/* Create Custom Event Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-sm mx-4 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <h3 className="font-bold text-foreground text-sm">New Calendar Event</h3>
              <button
                onClick={() => setIsCreateOpen(false)}
                className="p-1 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-5 space-y-3.5">
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  Event Title <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  placeholder="e.g. Birthday, Quarterly Review"
                  required
                  autoFocus
                  className="w-full bg-secondary border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">Description</label>
                <textarea
                  value={eventDesc}
                  onChange={(e) => setEventDesc(e.target.value)}
                  rows={2}
                  placeholder="Optional details..."
                  className="w-full bg-secondary border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1">Start Time *</label>
                  <input
                    type="datetime-local"
                    value={eventStart}
                    onChange={(e) => setEventStart(e.target.value)}
                    required
                    className="w-full bg-secondary border border-border rounded-lg px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1">End Time *</label>
                  <input
                    type="datetime-local"
                    value={eventEnd}
                    onChange={(e) => setEventEnd(e.target.value)}
                    required
                    className="w-full bg-secondary border border-border rounded-lg px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">Highlight Color</label>
                <div className="flex items-center gap-2">
                  {['#818cf8', '#38bdf8', '#34d399', '#fbbf24', '#f43f5e', '#a855f7'].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setEventColor(c)}
                      className={`w-6 h-6 rounded-full border-2 transition-transform ${
                        eventColor === c ? 'scale-125 border-foreground' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="flex-1 py-2 rounded-lg bg-secondary hover:bg-secondary/80 text-foreground text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!eventTitle.trim() || !eventStart || !eventEnd || createEventMutation.isPending}
                  className="flex-1 py-2 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold disabled:opacity-50"
                >
                  {createEventMutation.isPending ? 'Saving...' : 'Create Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
