'use client';

import React from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Clock,
  AlarmClock,
  Bell,
  FileText,
  HelpCircle,
  ExternalLink,
} from 'lucide-react';
import { ActionCardPayload, ActionCardType } from '@domate/types';
import { useUIStore } from '../../store/ui.store';

interface ActionCardProps {
  card: ActionCardPayload;
  onQuickAction?: (action: string, payload?: Record<string, unknown>) => void;
}

export const ActionCard: React.FC<ActionCardProps> = ({ card, onQuickAction }) => {
  const { setSelectedTaskId, setView } = useUIStore();

  const getIcon = () => {
    switch (card.type) {
      case ActionCardType.TASK_CREATED:
      case ActionCardType.TASK_UPDATED:
      case ActionCardType.TASK_LIST:
        return <CheckCircle2 className="w-4 h-4 text-primary" />;
      case ActionCardType.DAY_PLAN:
        return <Clock className="w-4 h-4 text-emerald-400" />;
      case ActionCardType.ALARM_CREATED:
        return <AlarmClock className="w-4 h-4 text-purple-400" />;
      case ActionCardType.REMINDER_CREATED:
        return <Bell className="w-4 h-4 text-amber-400" />;
      case ActionCardType.REPORT_SUMMARY:
        return <FileText className="w-4 h-4 text-blue-400" />;
      case ActionCardType.BLOCKER_ALERT:
        return <AlertTriangle className="w-4 h-4 text-rose-400" />;
      default:
        return <HelpCircle className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const handleActionClick = (action: string, payload?: Record<string, unknown>) => {
    if (action === 'view_task' && payload?.taskId) {
      setSelectedTaskId(String(payload.taskId));
      return;
    }
    if (action === 'get_today_plan' || action === 'replan_day') {
      setView('today');
      return;
    }
    onQuickAction?.(action, payload);
  };

  return (
    <div className="mt-3 p-3.5 rounded-xl bg-card border border-border/80 shadow-md max-w-md w-full">
      {/* Header */}
      <div className="flex items-center gap-2 mb-2 pb-2 border-b border-border/50">
        {getIcon()}
        <h4 className="text-xs font-bold text-foreground tracking-tight truncate">{card.title}</h4>
      </div>

      {/* Dynamic Body Content */}
      <div className="text-xs text-muted-foreground mb-3 space-y-1.5">
        {card.type === ActionCardType.TASK_CREATED && (
          <div>
            <p className="text-foreground font-semibold">{(card.data as any)?.title}</p>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/20 text-primary font-bold">
                {(card.data as any)?.priority} Priority
              </span>
              {(card.data as any)?.dueDate && (
                <span className="text-[10px] text-muted-foreground">
                  Due: {new Date((card.data as any).dueDate).toLocaleDateString()}
                </span>
              )}
            </div>
          </div>
        )}

        {card.type === ActionCardType.DAY_PLAN && (
          <div>
            <p className="text-[11px] text-muted-foreground mb-1.5">
              Total Duration: {(card.data as any)?.totalPlannedMinutes || 0} mins
            </p>
            {(card.data as any)?.items && (card.data as any).items.length > 0 ? (
              <div className="space-y-1">
                {(card.data as any).items.slice(0, 3).map((item: any, idx: number) => (
                  <div key={item.id || idx} className="flex items-center justify-between p-1.5 rounded bg-secondary/30 text-[11px]">
                    <span className="truncate text-foreground font-medium">{item.task?.title || `Task #${idx + 1}`}</span>
                    <span className="text-muted-foreground">{item.estimatedMinutes}m</span>
                  </div>
                ))}
                {(card.data as any).items.length > 3 && (
                  <p className="text-[10px] text-muted-foreground text-center pt-1">
                    + {(card.data as any).items.length - 3} more tasks
                  </p>
                )}
              </div>
            ) : null}
          </div>
        )}

        {card.type === ActionCardType.ALARM_CREATED && (
          <div className="flex items-center justify-between p-2 rounded bg-purple-500/10 border border-purple-500/20">
            <span className="font-semibold text-purple-200">{(card.data as any)?.title}</span>
            <span className="text-sm font-bold text-purple-400">{(card.data as any)?.time}</span>
          </div>
        )}

        {card.type === ActionCardType.REMINDER_CREATED && (
          <div className="p-2 rounded bg-amber-500/10 border border-amber-500/20">
            <p className="font-semibold text-amber-200">{(card.data as any)?.title}</p>
            <p className="text-[11px] text-amber-400/90 mt-0.5">
              At: {new Date((card.data as any)?.remindAt).toLocaleTimeString()}
            </p>
          </div>
        )}
      </div>

      {/* Quick Action Chips */}
      {card.quickActions && card.quickActions.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {card.quickActions.map((qa, index) => (
            <button
              key={index}
              onClick={() => handleActionClick(qa.action, qa.payload)}
              className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-secondary hover:bg-primary/20 hover:text-primary text-foreground border border-border/80 transition-all active:scale-95 flex items-center gap-1"
            >
              <span>{qa.label}</span>
              <ExternalLink className="w-2.5 h-2.5 opacity-60" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
