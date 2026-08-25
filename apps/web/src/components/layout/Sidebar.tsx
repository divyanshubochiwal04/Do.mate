'use client';

import React from 'react';
import {
  MessageSquarePlus,
  Calendar,
  CheckSquare,
  Clock,
  AlarmClock,
  FileText,
  Shield,
  Layers,
  LogOut,
  User as UserIcon,
  Sparkles,
  Settings,
  X,
} from 'lucide-react';
import { useUIStore, AppView } from '../../store/ui.store';
import { useAuthStore } from '../../store/auth.store';
import { UserRole } from '@domate/types';

export const Sidebar: React.FC = () => {
  const { currentView, setView, setActiveConversation, isSidebarOpen, toggleSidebar, openAuthModal } =
    useUIStore();
  const { user, isAuthenticated, logout } = useAuthStore();

  const handleNewChat = () => {
    setActiveConversation(null);
    setView('chat');
  };

  const navItems: Array<{ id: AppView; label: string; icon: React.ReactNode }> = [
    { id: 'chat', label: 'Conversations', icon: <MessageSquarePlus className="w-4 h-4" /> },
    { id: 'today', label: 'Today (Day Plan)', icon: <Clock className="w-4 h-4" /> },
    { id: 'tasks', label: 'Tasks & Kanban', icon: <CheckSquare className="w-4 h-4" /> },
    { id: 'calendar', label: 'Calendar', icon: <Calendar className="w-4 h-4" /> },
    { id: 'reviews', label: 'Reviews', icon: <Layers className="w-4 h-4" /> },
    { id: 'reports', label: 'Reports', icon: <FileText className="w-4 h-4" /> },
    { id: 'alarms', label: 'Alarms & Reminders', icon: <AlarmClock className="w-4 h-4" /> },
    { id: 'settings', label: 'Preferences', icon: <Settings className="w-4 h-4" /> },
  ];

  if (user?.role === UserRole.SUPER_ADMIN) {
    navItems.push({ id: 'admin', label: 'Super Admin', icon: <Shield className="w-4 h-4" /> });
  }

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isSidebarOpen && (
        <div
          onClick={() => toggleSidebar(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 md:hidden"
        />
      )}

      <aside
        className={`fixed md:static inset-y-0 left-0 z-40 w-64 h-screen border-r border-border bg-card/95 md:bg-card/60 backdrop-blur flex flex-col justify-between p-4 select-none transition-transform duration-300 ease-in-out ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div>
          {/* Brand */}
          <div className="flex items-center justify-between px-2 py-3 mb-4">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-black text-lg shadow-lg shadow-primary/20">
                Do
              </div>
              <div>
                <h1 className="font-bold text-base tracking-tight flex items-center gap-1.5">
                  Do.mate
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/20 text-primary font-medium">OS</span>
                </h1>
                <p className="text-[11px] text-muted-foreground">Conversational Task OS</p>
              </div>
            </div>
            <button
              onClick={() => toggleSidebar(false)}
              className="p-1 rounded-md text-muted-foreground hover:bg-secondary md:hidden"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* New Chat Button */}
          <button
            onClick={handleNewChat}
            className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm py-2.5 px-4 rounded-lg shadow-md transition-all active:scale-[0.98] mb-6"
          >
            <Sparkles className="w-4 h-4" />
            <span>New Chat</span>
          </button>

          {/* Navigation Section */}
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground px-2.5 mb-2">
              Navigation
            </p>
            {navItems.map((item) => {
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setView(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-primary/15 text-primary border border-primary/20'
                      : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* User Footer */}
        <div className="border-t border-border pt-3">
          {isAuthenticated && user ? (
            <div className="flex items-center justify-between p-2 rounded-lg bg-secondary/40">
              <div className="flex items-center space-x-2.5 overflow-hidden">
                <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                  {user.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="truncate">
                  <p className="text-xs font-semibold truncate">{user.name}</p>
                  <p className="text-[10px] text-muted-foreground truncate">{user.email}</p>
                </div>
              </div>
              <button
                onClick={() => logout()}
                title="Logout"
                className="p-1.5 rounded-md hover:bg-destructive/20 text-muted-foreground hover:text-destructive transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => openAuthModal('login')}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-secondary hover:bg-secondary/80 text-foreground text-xs font-semibold transition-colors"
            >
              <UserIcon className="w-4 h-4" />
              <span>Sign In / Register</span>
            </button>
          )}
        </div>
      </aside>
    </>
  );
};
