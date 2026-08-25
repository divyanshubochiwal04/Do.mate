'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Send, Sparkles, Bot, User as UserIcon, Menu } from 'lucide-react';
import { useUIStore } from '../../store/ui.store';
import { useAuthStore } from '../../store/auth.store';
import { api } from '../../lib/api';
import { ActionCard } from './ActionCard';
import { ChatMessage, MessageSender } from '@domate/types';

export const ChatContainer: React.FC = () => {
  const { activeConversationId, setActiveConversation, openAuthModal, toggleSidebar } = useUIStore();
  const { isAuthenticated } = useAuthStore();
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  // Load conversations if no active conversation selected
  const { data: conversations } = useQuery<any[]>({
    queryKey: ['conversations'],
    queryFn: () => api.get<any[]>('/chat/conversations'),
    enabled: isAuthenticated,
  });

  useEffect(() => {
    if (!activeConversationId && conversations && conversations.length > 0 && conversations[0]) {
      setActiveConversation(conversations[0].id);
    }
  }, [conversations, activeConversationId, setActiveConversation]);

  // Load active conversation messages
  const { data: messages, isLoading } = useQuery<ChatMessage[]>({
    queryKey: ['messages', activeConversationId],
    queryFn: () => api.get<ChatMessage[]>(`/chat/conversations/${activeConversationId}/messages`),
    enabled: isAuthenticated && !!activeConversationId,
  });

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Send message mutation
  const sendMutation = useMutation({
    mutationFn: async (content: string) => {
      let convId = activeConversationId;
      if (!convId) {
        const newConv = await api.post<any>('/chat/conversations', {
          title: content.slice(0, 30),
        });
        convId = newConv.id;
        setActiveConversation(newConv.id);
        queryClient.invalidateQueries({ queryKey: ['conversations'] });
      }

      return api.post<ChatMessage>('/chat/messages', {
        conversationId: convId,
        content,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages', activeConversationId] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dayPlan'] });
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
      queryClient.invalidateQueries({ queryKey: ['alarms'] });
    },
  });

  const handleSend = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || sendMutation.isPending) return;

    if (!isAuthenticated) {
      openAuthModal('login');
      return;
    }

    const text = input;
    setInput('');
    sendMutation.mutate(text);
  };

  const quickPrompts = [
    'What is my plan for today?',
    'Create task Design UI high priority due tomorrow',
    'Set an alarm for 07:30 AM',
    'Show all pending tasks',
  ];

  return (
    <div className="flex-1 h-screen flex flex-col bg-background/95 relative overflow-hidden">
      {/* Top Header */}
      <div className="h-14 border-b border-border/70 px-4 md:px-6 flex items-center justify-between glass-panel">
        <div className="flex items-center gap-3">
          <button
            onClick={() => toggleSidebar(true)}
            className="p-1.5 rounded-lg text-muted-foreground hover:bg-secondary md:hidden"
            title="Open Menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-bold text-foreground tracking-tight">Do.mate Conversational OS</h2>
          </div>
        </div>
        <div className="text-[11px] text-muted-foreground hidden sm:block">Zero Paid AI Dependency &bull; Deterministic NLP</div>
      </div>

      {/* Messages Thread */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {isLoading ? (
          <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
            Loading conversation...
          </div>
        ) : messages && messages.length > 0 ? (
          messages.map((msg) => {
            const isUser = msg.sender === MessageSender.USER;
            return (
              <div key={msg.id} className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
                {!isUser && (
                  <div className="w-8 h-8 rounded-lg bg-primary/20 text-primary flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="w-4 h-4" />
                  </div>
                )}
                <div className={`max-w-[75%] ${isUser ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`p-3.5 rounded-2xl text-sm leading-relaxed ${
                      isUser
                        ? 'bg-primary text-primary-foreground font-medium rounded-tr-none'
                        : 'bg-card border border-border text-foreground rounded-tl-none shadow-sm'
                    }`}
                  >
                    {msg.content}
                  </div>
                  {msg.actionCard && (
                    <ActionCard
                      card={msg.actionCard}
                      onQuickAction={(action, payload) => {
                        if (action === 'complete_task' && payload?.taskId) {
                          sendMutation.mutate(`Mark task ${payload.taskId} complete`);
                        }
                      }}
                    />
                  )}
                </div>
                {isUser && (
                  <div className="w-8 h-8 rounded-lg bg-secondary text-foreground flex items-center justify-center shrink-0 mt-0.5">
                    <UserIcon className="w-4 h-4" />
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center max-w-lg mx-auto p-6">
            <div className="w-12 h-12 rounded-2xl bg-primary/20 text-primary flex items-center justify-center mb-4">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-foreground mb-1">What would you like to achieve today?</h3>
            <p className="text-xs text-muted-foreground mb-6">
              Manage your tasks, daily plans, reminders, alarms, and reviews simply by chatting naturally.
            </p>
            <div className="grid grid-cols-2 gap-2 w-full">
              {quickPrompts.map((prompt, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setInput(prompt);
                  }}
                  className="p-2.5 text-left text-xs bg-card hover:bg-accent/40 border border-border rounded-xl text-muted-foreground hover:text-foreground transition-all"
                >
                  &ldquo;{prompt}&rdquo;
                </button>
              ))}
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Bar */}
      <div className="p-4 border-t border-border/80 bg-card/60 backdrop-blur">
        <form onSubmit={handleSend} className="max-w-3xl mx-auto flex items-center gap-2 relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a task, command, or question (e.g. 'Plan my day', 'Website testing depends on Design')..."
            className="flex-1 bg-secondary/50 border border-border/90 rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 shadow-inner"
          />
          <button
            type="submit"
            disabled={!input.trim() || sendMutation.isPending}
            className="bg-primary hover:bg-primary/90 text-primary-foreground p-3 rounded-xl shadow-md transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
