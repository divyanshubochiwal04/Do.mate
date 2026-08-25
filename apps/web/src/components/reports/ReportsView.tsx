'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle, Clock, AlertTriangle, TrendingUp } from 'lucide-react';
import { api } from '../../lib/api';
import { ReportTimeframe, ReportSummary } from '@domate/types';

export const ReportsView: React.FC = () => {
  const [timeframe, setTimeframe] = useState<ReportTimeframe>(ReportTimeframe.WEEKLY);

  const { data: report, isLoading } = useQuery<ReportSummary>({
    queryKey: ['reports', timeframe],
    queryFn: () => api.get<ReportSummary>('/reports', { timeframe }),
  });

  const m = report?.metrics;

  return (
    <div className="flex-1 h-screen overflow-y-auto p-8 bg-background/95 max-w-5xl mx-auto w-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-6 border-b border-border mb-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">Productivity & Work Reports</h2>
          <p className="text-xs text-muted-foreground mt-1">
            Real metrics derived from your operational task activity and execution history
          </p>
        </div>

        <div className="flex items-center gap-1.5 p-1 rounded-lg bg-card border border-border">
          {[ReportTimeframe.DAILY, ReportTimeframe.WEEKLY, ReportTimeframe.MONTHLY].map((tf) => (
            <button
              key={tf}
              onClick={() => setTimeframe(tf)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold uppercase tracking-wider transition-all ${
                timeframe === tf ? 'bg-primary text-primary-foreground shadow' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64 text-muted-foreground text-sm">
          Calculating report metrics...
        </div>
      ) : !m ? (
        <div className="text-center py-16 text-muted-foreground text-sm">No report data available.</div>
      ) : (
        <div className="space-y-6">
          {/* Top Metric Cards */}
          <div className="grid grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-card border border-border/80 shadow-sm">
              <span className="text-xs text-muted-foreground font-semibold">Total Tasks</span>
              <p className="text-2xl font-bold text-foreground mt-1">{m.totalTasks}</p>
            </div>

            <div className="p-4 rounded-xl bg-card border border-border/80 shadow-sm">
              <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
                <CheckCircle className="w-3.5 h-3.5" /> Completed
              </span>
              <p className="text-2xl font-bold text-emerald-400 mt-1">{m.completedTasks}</p>
            </div>

            <div className="p-4 rounded-xl bg-card border border-border/80 shadow-sm">
              <span className="text-xs text-rose-400 font-semibold flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" /> Blocked / Overdue
              </span>
              <p className="text-2xl font-bold text-rose-400 mt-1">{m.blockedTasks + m.overdueTasks}</p>
            </div>

            <div className="p-4 rounded-xl bg-card border border-border/80 shadow-sm">
              <span className="text-xs text-primary font-semibold flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" /> Completion Rate
              </span>
              <p className="text-2xl font-bold text-primary mt-1">{m.completionRatePercent}%</p>
            </div>
          </div>

          {/* Time & Durations */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-5 rounded-xl bg-card border border-border shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Clock className="w-4 h-4 text-primary" /> Estimated vs Actual Time
              </h3>
              <div className="flex justify-between items-center text-xs py-2 border-b border-border/60">
                <span className="text-muted-foreground">Estimated Planned Time</span>
                <span className="text-foreground font-semibold">{m.estimatedVsActualMinutes.estimated} mins</span>
              </div>
              <div className="flex justify-between items-center text-xs py-2">
                <span className="text-muted-foreground">Actual Executed Time</span>
                <span className="text-foreground font-semibold">{m.estimatedVsActualMinutes.actual} mins</span>
              </div>
            </div>

            {/* Top Blockers */}
            <div className="p-5 rounded-xl bg-card border border-border shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400" /> Frequent Blockers
              </h3>
              {m.topBlockers.length > 0 ? (
                m.topBlockers.map((b, i) => (
                  <div key={i} className="flex justify-between items-center text-xs py-1.5">
                    <span className="text-rose-200 truncate">{b.reason}</span>
                    <span className="font-bold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded">{b.count}x</span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-muted-foreground pt-4">No recurring blockers detected! Great job.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
