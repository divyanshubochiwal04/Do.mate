'use client';

import React, { useEffect } from 'react';
import { Sidebar } from './Sidebar';
import { ContextPanel } from './ContextPanel';
import { ChatContainer } from '../chat/ChatContainer';
import { DayPlanView } from '../today/DayPlanView';
import { TasksView } from '../tasks/TasksView';
import { CalendarView } from '../calendar/CalendarView';
import { ReviewsView } from '../reviews/ReviewsView';
import { ReportsView } from '../reports/ReportsView';
import { AlarmsView } from '../alarms/AlarmsView';
import { AdminView } from '../admin/AdminView';
import { SettingsView } from '../settings/SettingsView';
import { AuthModal } from '../auth/AuthModal';
import { useUIStore } from '../../store/ui.store';
import { useAuthStore } from '../../store/auth.store';

export const AppLayout: React.FC = () => {
  const { currentView } = useUIStore();
  const { checkAuth } = useAuthStore();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const renderView = () => {
    switch (currentView) {
      case 'chat':
        return <ChatContainer />;
      case 'today':
        return <DayPlanView />;
      case 'tasks':
        return <TasksView />;
      case 'calendar':
        return <CalendarView />;
      case 'reviews':
        return <ReviewsView />;
      case 'reports':
        return <ReportsView />;
      case 'alarms':
        return <AlarmsView />;
      case 'admin':
        return <AdminView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <ChatContainer />;
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background text-foreground">
      {/* 1. Left Navigation Sidebar */}
      <Sidebar />

      {/* 2. Middle Main Operational / Chat View */}
      <main className="flex-1 flex overflow-hidden">{renderView()}</main>

      {/* 3. Right Context & Dependency Inspector Drawer */}
      <ContextPanel />

      {/* Global Modals */}
      <AuthModal />
    </div>
  );
};
