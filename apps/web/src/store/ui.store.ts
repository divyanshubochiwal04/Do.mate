import { create } from 'zustand';

export type AppView =
  | 'chat'
  | 'today'
  | 'tasks'
  | 'calendar'
  | 'reviews'
  | 'reports'
  | 'alarms'
  | 'settings'
  | 'admin';

interface UIState {
  currentView: AppView;
  activeConversationId: string | null;
  selectedTaskId: string | null;
  isSidebarOpen: boolean;
  isContextPanelOpen: boolean;
  isAuthModalOpen: boolean;
  authModalMode: 'login' | 'register' | 'forgot_password' | 'reset_password';
  emailForOtpReset: string;

  setView: (view: AppView) => void;
  setActiveConversation: (conversationId: string | null) => void;
  setSelectedTaskId: (taskId: string | null) => void;
  toggleSidebar: (open?: boolean) => void;
  toggleContextPanel: (open?: boolean) => void;
  openAuthModal: (mode?: 'login' | 'register' | 'forgot_password' | 'reset_password') => void;
  closeAuthModal: () => void;
  setEmailForOtpReset: (email: string) => void;
}

export const useUIStore = create<UIState>((set) => ({
  currentView: 'chat',
  activeConversationId: null,
  selectedTaskId: null,
  isSidebarOpen: false,
  isContextPanelOpen: false,
  isAuthModalOpen: false,
  authModalMode: 'login',
  emailForOtpReset: '',

  setView: (currentView) => set({ currentView, isSidebarOpen: false }),
  setActiveConversation: (activeConversationId) =>
    set({ activeConversationId, currentView: 'chat', isSidebarOpen: false }),
  setSelectedTaskId: (selectedTaskId) =>
    set({ selectedTaskId, isContextPanelOpen: !!selectedTaskId }),
  toggleSidebar: (open) =>
    set((state) => ({ isSidebarOpen: open !== undefined ? open : !state.isSidebarOpen })),
  toggleContextPanel: (open) =>
    set((state) => ({ isContextPanelOpen: open !== undefined ? open : !state.isContextPanelOpen })),
  openAuthModal: (authModalMode = 'login') => set({ isAuthModalOpen: true, authModalMode }),
  closeAuthModal: () => set({ isAuthModalOpen: false }),
  setEmailForOtpReset: (emailForOtpReset) => set({ emailForOtpReset }),
}));
