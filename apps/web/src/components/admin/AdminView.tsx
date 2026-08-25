'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Shield, Users, CheckSquare, Clock, Bell, AlertTriangle } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import { UserRole } from '@domate/types';

export const AdminView: React.FC = () => {
  const { user } = useAuthStore();

  const { data: stats, isLoading: statsLoading } = useQuery<{
    totalUsers: number;
    totalTasks: number;
    totalPlans: number;
    totalReminders: number;
  }>({
    queryKey: ['admin-stats'],
    queryFn: () => api.get('/admin/stats'),
    enabled: user?.role === UserRole.SUPER_ADMIN,
  });

  const { data: users, isLoading: usersLoading } = useQuery<any[]>({
    queryKey: ['admin-users'],
    queryFn: () => api.get('/admin/users'),
    enabled: user?.role === UserRole.SUPER_ADMIN,
  });

  if (user?.role !== UserRole.SUPER_ADMIN) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-center">
        <div className="p-8 rounded-2xl bg-destructive/10 border border-destructive/30 max-w-md space-y-3">
          <AlertTriangle className="w-10 h-10 text-destructive mx-auto" />
          <h3 className="text-lg font-bold text-destructive">Access Denied</h3>
          <p className="text-xs text-muted-foreground">
            You are not authorized to view the Super Admin dashboard. This area requires SUPER_ADMIN privileges.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 h-screen overflow-y-auto p-8 bg-background/95 max-w-6xl mx-auto w-full space-y-6">
      {/* Header */}
      <div className="pb-4 border-b border-border">
        <div className="flex items-center gap-2">
          <Shield className="w-6 h-6 text-primary" />
          <h2 className="text-2xl font-bold tracking-tight text-foreground">Super Admin Control Center</h2>
        </div>
        <p className="text-xs text-muted-foreground mt-1">
          Platform-wide user management, operational metrics, and tenant governance
        </p>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-card border border-border shadow-sm">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Total Users</span>
            <Users className="w-4 h-4 text-primary" />
          </div>
          <p className="text-2xl font-bold text-foreground mt-2">
            {statsLoading ? '...' : stats?.totalUsers || 0}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-card border border-border shadow-sm">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Total Tasks</span>
            <CheckSquare className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-emerald-400 mt-2">
            {statsLoading ? '...' : stats?.totalTasks || 0}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-card border border-border shadow-sm">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Day Plans Created</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold text-amber-400 mt-2">
            {statsLoading ? '...' : stats?.totalPlans || 0}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-card border border-border shadow-sm">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Reminders Set</span>
            <Bell className="w-4 h-4 text-purple-400" />
          </div>
          <p className="text-2xl font-bold text-purple-400 mt-2">
            {statsLoading ? '...' : stats?.totalReminders || 0}
          </p>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
          <h3 className="font-bold text-foreground text-sm">Platform Registered Users</h3>
          <span className="text-xs text-muted-foreground font-semibold">
            {users?.length || 0} Total Accounts
          </span>
        </div>

        {usersLoading ? (
          <div className="text-center py-12 text-muted-foreground text-sm">Loading users...</div>
        ) : !users || users.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground text-sm">No registered users found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-secondary/40 text-muted-foreground uppercase text-[10px] tracking-wider border-b border-border">
                <tr>
                  <th className="py-3 px-4 font-semibold">Name &amp; Email</th>
                  <th className="py-3 px-4 font-semibold">Role</th>
                  <th className="py-3 px-4 font-semibold">Tasks</th>
                  <th className="py-3 px-4 font-semibold">Day Plans</th>
                  <th className="py-3 px-4 font-semibold">Reminders</th>
                  <th className="py-3 px-4 font-semibold">Joined Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-secondary/20 transition-colors">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-foreground">{u.name}</p>
                      <p className="text-[11px] text-muted-foreground">{u.email}</p>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-[9px] uppercase font-bold px-2 py-0.5 rounded ${
                          u.role === UserRole.SUPER_ADMIN
                            ? 'bg-purple-500/20 text-purple-400'
                            : 'bg-secondary text-foreground'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium text-foreground">{u._count?.tasksCreated || 0}</td>
                    <td className="py-3 px-4 font-medium text-foreground">{u._count?.dayPlans || 0}</td>
                    <td className="py-3 px-4 font-medium text-foreground">{u._count?.reminders || 0}</td>
                    <td className="py-3 px-4 text-muted-foreground">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
