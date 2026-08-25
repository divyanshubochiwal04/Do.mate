'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AlarmClock, Bell, Trash2, Power, Plus, Clock, Check } from 'lucide-react';
import { api } from '../../lib/api';
import { Alarm, Reminder } from '@domate/types';
import { CreateAlarmModal } from './CreateAlarmModal';
import { CreateReminderModal } from './CreateReminderModal';

export const AlarmsView: React.FC = () => {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'alarms' | 'reminders'>('alarms');

  // Create Alarm modal state
  const [isCreateAlarmOpen, setIsCreateAlarmOpen] = useState(false);
  const [newAlarmTime, setNewAlarmTime] = useState('07:30');
  const [newAlarmTitle, setNewAlarmTitle] = useState('');
  const [newAlarmRepeat, setNewAlarmRepeat] = useState('ONCE');

  // Create Reminder modal state
  const [isCreateReminderOpen, setIsCreateReminderOpen] = useState(false);
  const [newReminderTitle, setNewReminderTitle] = useState('');
  const [newReminderDesc, setNewReminderDesc] = useState('');
  const [newReminderAt, setNewReminderAt] = useState('');
  const [newReminderPriority, setNewReminderPriority] = useState('MEDIUM');

  const { data: alarms, isLoading: alarmsLoading } = useQuery<Alarm[]>({
    queryKey: ['alarms'],
    queryFn: () => api.get<Alarm[]>('/alarms'),
  });

  const { data: reminders, isLoading: remindersLoading } = useQuery<Reminder[]>({
    queryKey: ['reminders'],
    queryFn: () => api.get<Reminder[]>('/reminders'),
  });

  // Alarm Mutations
  const createAlarmMutation = useMutation({
    mutationFn: (dto: { time: string; title: string; repeat: string }) => {
      let daysOfWeek: number[] = [];
      if (dto.repeat === 'DAILY') daysOfWeek = [0, 1, 2, 3, 4, 5, 6];
      else if (dto.repeat === 'WEEKDAYS') daysOfWeek = [1, 2, 3, 4, 5];
      else if (dto.repeat === 'WEEKENDS') daysOfWeek = [0, 6];

      return api.post('/alarms', {
        time: dto.time,
        title: dto.title,
        daysOfWeek,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alarms'] });
      setIsCreateAlarmOpen(false);
      setNewAlarmTime('07:30');
      setNewAlarmTitle('');
      setNewAlarmRepeat('ONCE');
    },
  });

  const toggleAlarmMutation = useMutation({
    mutationFn: ({ id, isEnabled }: { id: string; isEnabled: boolean }) =>
      api.patch(`/alarms/${id}`, { isEnabled }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alarms'] });
    },
  });

  const deleteAlarmMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/alarms/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alarms'] });
    },
  });

  // Reminder Mutations
  const createReminderMutation = useMutation({
    mutationFn: (dto: { title: string; description?: string; remindAt: string; priority: string }) =>
      api.post('/reminders', dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
      queryClient.invalidateQueries({ queryKey: ['calendar'] });
      setIsCreateReminderOpen(false);
      setNewReminderTitle('');
      setNewReminderDesc('');
      setNewReminderAt('');
    },
  });

  const snoozeReminderMutation = useMutation({
    mutationFn: ({ id, minutes }: { id: string; minutes: number }) =>
      api.post(`/reminders/${id}/snooze`, { minutes }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
      queryClient.invalidateQueries({ queryKey: ['calendar'] });
    },
  });

  const dismissReminderMutation = useMutation({
    mutationFn: (id: string) => api.post(`/reminders/${id}/dismiss`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
      queryClient.invalidateQueries({ queryKey: ['calendar'] });
    },
  });

  const deleteReminderMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/reminders/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
      queryClient.invalidateQueries({ queryKey: ['calendar'] });
    },
  });

  const handleCreateAlarm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAlarmTitle.trim() || createAlarmMutation.isPending) return;
    createAlarmMutation.mutate({
      time: newAlarmTime,
      title: newAlarmTitle.trim(),
      repeat: newAlarmRepeat,
    });
  };

  const handleCreateReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReminderTitle.trim() || !newReminderAt || createReminderMutation.isPending) return;
    createReminderMutation.mutate({
      title: newReminderTitle.trim(),
      description: newReminderDesc.trim() || undefined,
      remindAt: new Date(newReminderAt).toISOString(),
      priority: newReminderPriority,
    });
  };

  return (
    <div className="flex-1 h-screen overflow-y-auto p-8 bg-background/95 max-w-4xl mx-auto w-full">
      <div className="flex items-center justify-between pb-4 border-b border-border mb-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">Alarms &amp; Reminders</h2>
          <p className="text-xs text-muted-foreground mt-1">Dedicated persistent alert and scheduling managers</p>
        </div>

        <div className="flex items-center gap-2">
          {tab === 'alarms' ? (
            <button
              onClick={() => setIsCreateAlarmOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold rounded-lg transition-all active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
              New Alarm
            </button>
          ) : (
            <button
              onClick={() => setIsCreateReminderOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold rounded-lg transition-all active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
              New Reminder
            </button>
          )}

          <div className="flex items-center gap-1.5 p-1 rounded-lg bg-card border border-border">
            <button
              onClick={() => setTab('alarms')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all ${
                tab === 'alarms'
                  ? 'bg-primary text-primary-foreground shadow'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <AlarmClock className="w-3.5 h-3.5" />
              <span>Alarms</span>
            </button>
            <button
              onClick={() => setTab('reminders')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all ${
                tab === 'reminders'
                  ? 'bg-primary text-primary-foreground shadow'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Reminders</span>
            </button>
          </div>
        </div>
      </div>

      {tab === 'alarms' ? (
        <div className="space-y-3">
          {alarmsLoading ? (
            <div className="text-center py-12 text-muted-foreground text-sm">Loading alarms...</div>
          ) : !alarms || alarms.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground text-sm">
              <AlarmClock className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p>No alarms set yet.</p>
              <p className="text-xs mt-1">Click &ldquo;New Alarm&rdquo; or tell Do.mate &ldquo;Set alarm for 07:30 AM&rdquo;</p>
            </div>
          ) : (
            alarms.map((alarm) => (
              <div
                key={alarm.id}
                className="p-4 rounded-xl bg-card border border-border/80 flex items-center justify-between shadow-sm hover:border-border transition-colors"
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold ${
                      alarm.isEnabled ? 'bg-purple-500/20 text-purple-400' : 'bg-secondary text-muted-foreground'
                    }`}
                  >
                    <AlarmClock className="w-5 h-5" />
                  </div>
                  <div>
                    <h4
                      className={`text-lg font-bold tracking-tight ${
                        alarm.isEnabled ? 'text-foreground' : 'text-muted-foreground'
                      }`}
                    >
                      {alarm.time}
                    </h4>
                    <p className="text-xs text-muted-foreground">
                      {alarm.title} &bull;{' '}
                      <span className="font-semibold">
                        {alarm.daysOfWeek && alarm.daysOfWeek.length === 7
                          ? 'Every Day'
                          : alarm.daysOfWeek && alarm.daysOfWeek.length === 5
                          ? 'Weekdays'
                          : alarm.daysOfWeek && alarm.daysOfWeek.length === 2
                          ? 'Weekends'
                          : 'Once'}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => toggleAlarmMutation.mutate({ id: alarm.id, isEnabled: !alarm.isEnabled })}
                    title={alarm.isEnabled ? 'Disable alarm' : 'Enable alarm'}
                    className={`p-2 rounded-lg border transition-all ${
                      alarm.isEnabled
                        ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400'
                        : 'bg-secondary border-border text-muted-foreground'
                    }`}
                  >
                    <Power className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => deleteAlarmMutation.mutate(alarm.id)}
                    className="p-2 rounded-lg hover:bg-destructive/20 text-muted-foreground hover:text-destructive transition-colors"
                    title="Delete alarm"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {remindersLoading ? (
            <div className="text-center py-12 text-muted-foreground text-sm">Loading reminders...</div>
          ) : !reminders || reminders.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground text-sm">
              <Bell className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p>No reminders scheduled.</p>
              <p className="text-xs mt-1">Click &ldquo;New Reminder&rdquo; or tell Do.mate &ldquo;Remind me to call Alex tomorrow at 5pm&rdquo;</p>
            </div>
          ) : (
            reminders.map((reminder) => {
              const isDismissed = reminder.status === 'DISMISSED';
              const isSnoozed = reminder.status === 'SNOOZED';

              return (
                <div
                  key={reminder.id}
                  className={`p-4 rounded-xl bg-card border border-border/80 flex items-center justify-between shadow-sm ${
                    isDismissed ? 'opacity-50' : ''
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
                      <Bell className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className={`text-sm font-bold ${isDismissed ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                          {reminder.title}
                        </h4>
                        <span
                          className={`text-[9px] uppercase font-bold px-1.5 py-0.5 rounded ${
                            isDismissed
                              ? 'bg-secondary text-muted-foreground'
                              : isSnoozed
                              ? 'bg-purple-500/20 text-purple-400'
                              : 'bg-amber-500/20 text-amber-400'
                          }`}
                        >
                          {reminder.status}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {new Date(reminder.remindAt).toLocaleString()}
                        {reminder.description && ` &bull; ${reminder.description}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {!isDismissed && (
                      <>
                        <button
                          onClick={() => snoozeReminderMutation.mutate({ id: reminder.id, minutes: 15 })}
                          className="px-2.5 py-1.5 rounded-lg bg-secondary hover:bg-secondary/80 text-foreground text-xs font-semibold flex items-center gap-1"
                          title="Snooze 15 minutes"
                        >
                          <Clock className="w-3 h-3" />
                          <span>Snooze</span>
                        </button>
                        <button
                          onClick={() => dismissReminderMutation.mutate(reminder.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 text-xs font-semibold flex items-center gap-1"
                          title="Dismiss reminder"
                        >
                          <Check className="w-3 h-3" />
                          <span>Dismiss</span>
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => deleteReminderMutation.mutate(reminder.id)}
                      className="p-2 rounded-lg hover:bg-destructive/20 text-muted-foreground hover:text-destructive transition-colors"
                      title="Delete reminder"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      <CreateAlarmModal
        isOpen={isCreateAlarmOpen}
        onClose={() => setIsCreateAlarmOpen(false)}
        onSubmit={handleCreateAlarm}
        time={newAlarmTime}
        setTime={setNewAlarmTime}
        title={newAlarmTitle}
        setTitle={setNewAlarmTitle}
        repeat={newAlarmRepeat}
        setRepeat={setNewAlarmRepeat}
        isPending={createAlarmMutation.isPending}
      />

      <CreateReminderModal
        isOpen={isCreateReminderOpen}
        onClose={() => setIsCreateReminderOpen(false)}
        onSubmit={handleCreateReminder}
        title={newReminderTitle}
        setTitle={setNewReminderTitle}
        description={newReminderDesc}
        setDescription={setNewReminderDesc}
        remindAt={newReminderAt}
        setRemindAt={setNewReminderAt}
        priority={newReminderPriority}
        setPriority={setNewReminderPriority}
        isPending={createReminderMutation.isPending}
      />
    </div>
  );
};
