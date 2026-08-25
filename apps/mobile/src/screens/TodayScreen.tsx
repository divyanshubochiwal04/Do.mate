import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Calendar,
  RotateCw,
  CheckCircle2,
  Circle,
  Play,
  Pause,
  Clock,
  Plus,
  Sparkles,
} from 'lucide-react-native';
import { mobileApi } from '../services/api';
import { DayPlan, DayPlanItemStatus, Task } from '@domate/types';
import { PaginatedResult } from '@domate/utils';
import { theme } from '../theme';
import { AddTaskTodayModal } from '../components/AddTaskTodayModal';

export const TodayScreen: React.FC = () => {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: plan, isLoading } = useQuery<DayPlan>({
    queryKey: ['mobile-today'],
    queryFn: () => mobileApi.get<DayPlan>('/day-plans/today'),
  });

  const { data: backlogTasks } = useQuery<PaginatedResult<Task>>({
    queryKey: ['mobile-backlog-tasks'],
    queryFn: () => mobileApi.get<PaginatedResult<Task>>('/tasks', { status: 'TODO', limit: 50 }),
    enabled: isAddModalOpen,
  });

  const replanMutation = useMutation({
    mutationFn: () =>
      mobileApi.post('/day-plans/replan', {
        date: new Date().toISOString().split('T')[0],
        reason: 'Mobile user replan',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mobile-today'] });
      queryClient.invalidateQueries({ queryKey: ['mobile-tasks'] });
    },
  });

  const updateItemMutation = useMutation({
    mutationFn: ({ itemId, status }: { itemId: string; status: DayPlanItemStatus }) =>
      mobileApi.patch(`/day-plans/items/${itemId}`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mobile-today'] });
      queryClient.invalidateQueries({ queryKey: ['mobile-tasks'] });
    },
  });

  const addTaskMutation = useMutation({
    mutationFn: (task: Task) =>
      mobileApi.post('/day-plans/items', {
        taskId: task.id,
        estimatedMinutes: task.estimatedDurationMinutes || 30,
      }),
    onSuccess: () => {
      setIsAddModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['mobile-today'] });
      queryClient.invalidateQueries({ queryKey: ['mobile-tasks'] });
    },
  });

  const items = plan?.items || [];
  const completed = items.filter((i) => i.status === DayPlanItemStatus.COMPLETED).length;
  const progress = items.length > 0 ? Math.round((completed / items.length) * 100) : 0;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View>
              <View style={styles.dateRow}>
                <Calendar size={14} color={theme.colors.signature} />
                <Text style={styles.dateText}>
                  {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                </Text>
              </View>
              <Text style={styles.title}>Today's Focus</Text>
            </View>

            <View style={styles.headerBtns}>
              <TouchableOpacity
                onPress={() => setIsAddModalOpen(true)}
                style={styles.addBtn}
                activeOpacity={0.8}
              >
                <Plus size={14} color={theme.colors.textInverse} />
                <Text style={styles.addBtnText}>Add Task</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => replanMutation.mutate()}
                disabled={replanMutation.isPending}
                style={styles.replanBtn}
                activeOpacity={0.8}
              >
                <RotateCw size={13} color={theme.colors.signature} />
                <Text style={styles.replanBtnText}>Re-Plan</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Stats Bar */}
          <View style={styles.stats}>
            <View style={styles.statBox}>
              <Text style={styles.statVal}>{items.length}</Text>
              <Text style={styles.statLabel}>Scheduled</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.statBox}>
              <Text style={styles.statVal}>{plan?.totalPlannedMinutes || 0}m</Text>
              <Text style={styles.statLabel}>Est. Time</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.statBox}>
              <Text style={[styles.statVal, { color: theme.colors.success }]}>{progress}%</Text>
              <Text style={styles.statLabel}>Completed</Text>
            </View>
          </View>

          {/* Progress Bar */}
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progress}%` as any }]} />
          </View>
        </View>

        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="small" color={theme.colors.signature} />
            <Text style={styles.loadingText}>Loading day plan...</Text>
          </View>
        ) : (
          <FlatList
            data={items}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            ListEmptyComponent={
              <View style={styles.center}>
                <View style={styles.emptyCircle}>
                  <Sparkles size={32} color={theme.colors.signature} />
                </View>
                <Text style={styles.emptyTitle}>No Tasks Scheduled Today</Text>
                <Text style={styles.emptySub}>
                  Tap "Re-Plan" to intelligently schedule tasks from your backlog, or tap "+ Add Task" to select.
                </Text>
              </View>
            }
            renderItem={({ item, index }) => {
              const isDone = item.status === DayPlanItemStatus.COMPLETED;
              const isActive = item.status === DayPlanItemStatus.IN_PROGRESS;
              const task = (item as any).task;
              const isBlocked = task?.isBlocked;

              return (
                <View
                  style={[
                    styles.card,
                    isDone && styles.cardDone,
                    isActive && styles.cardActive,
                    isBlocked && styles.cardBlocked,
                  ]}
                >
                  <View style={styles.cardLeft}>
                    <View style={[styles.badge, isActive && styles.badgeActive, isDone && styles.badgeDone]}>
                      <Text style={[styles.badgeText, isActive && styles.badgeTextActive]}>
                        #{index + 1}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.taskTitle, isDone && styles.taskDone]} numberOfLines={1}>
                        {task?.title || `Task #${index + 1}`}
                      </Text>
                      <View style={styles.timeRow}>
                        <Clock size={11} color={theme.colors.textMuted} />
                        <Text style={styles.timeText}>{item.estimatedMinutes || 30} mins</Text>
                        {isActive && (
                          <View style={styles.inProgressPill}>
                            <Text style={styles.inProgressText}>IN PROGRESS</Text>
                          </View>
                        )}
                        {isBlocked && (
                          <View style={styles.blockedPill}>
                            <Text style={styles.blockedText}>BLOCKED</Text>
                          </View>
                        )}
                      </View>
                    </View>
                  </View>

                  <View style={styles.cardActions}>
                    {!isDone && !isBlocked && (
                      <TouchableOpacity
                        onPress={() =>
                          updateItemMutation.mutate({
                            itemId: item.id,
                            status: isActive ? DayPlanItemStatus.SCHEDULED : DayPlanItemStatus.IN_PROGRESS,
                          })
                        }
                        disabled={updateItemMutation.isPending}
                        style={[styles.actionBtn, isActive && styles.actionBtnActive]}
                        activeOpacity={0.7}
                      >
                        {isActive ? (
                          <Pause size={14} color={theme.colors.textInverse} />
                        ) : (
                          <Play size={14} color={theme.colors.signature} />
                        )}
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      onPress={() =>
                        updateItemMutation.mutate({
                          itemId: item.id,
                          status: isDone ? DayPlanItemStatus.SCHEDULED : DayPlanItemStatus.COMPLETED,
                        })
                      }
                      disabled={updateItemMutation.isPending}
                      style={[styles.actionBtn, isDone && { backgroundColor: 'transparent' }]}
                      activeOpacity={0.7}
                    >
                      {isDone ? (
                        <CheckCircle2 size={18} color={theme.colors.success} />
                      ) : (
                        <Circle size={18} color={theme.colors.borderStrong} />
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              );
            }}
          />
        )}
      </View>

      <AddTaskTodayModal
        visible={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        tasks={backlogTasks?.data || []}
        onAdd={(task) => addTaskMutation.mutate(task)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.bg },
  container: { flex: 1, backgroundColor: theme.colors.bg },
  header: {
    padding: 16,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    ...theme.shadows.subtle,
  },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dateText: { ...theme.typography.caption, color: theme.colors.signature, fontWeight: '700' },
  title: { ...theme.typography.title, color: theme.colors.textPrimary, marginTop: 2 },
  headerBtns: { flexDirection: 'row', gap: 8 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.signature,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: theme.radius.sm,
  },
  addBtnText: { ...theme.typography.caption, color: theme.colors.textInverse, fontWeight: '700' },
  replanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.brandSignatureSurface,
    borderWidth: 1,
    borderColor: theme.colors.borderSignature,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: theme.radius.sm,
  },
  replanBtnText: { ...theme.typography.caption, color: theme.colors.signature, fontWeight: '700' },
  stats: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surfaceMuted,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    borderRadius: theme.radius.md,
    padding: 12,
    marginTop: 14,
  },
  statBox: { flex: 1, alignItems: 'center' },
  statVal: { ...theme.typography.subtitle, color: theme.colors.textPrimary, fontWeight: '700' },
  statLabel: { ...theme.typography.caption, color: theme.colors.textSecondary, marginTop: 2 },
  divider: { width: 1, backgroundColor: theme.colors.border },
  progressTrack: {
    height: 5,
    backgroundColor: theme.colors.borderLight,
    borderRadius: 3,
    marginTop: 12,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: theme.colors.success, borderRadius: 3 },
  list: { padding: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  loadingText: { ...theme.typography.caption, color: theme.colors.textSecondary, marginTop: 8 },
  emptyCircle: {
    width: 64,
    height: 64,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.brandSignatureSurface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: { ...theme.typography.title, color: theme.colors.textPrimary },
  emptySub: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    maxWidth: 280,
    lineHeight: 18,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    padding: 14,
    marginBottom: 10,
    ...theme.shadows.subtle,
  },
  cardDone: {
    opacity: 0.65,
    backgroundColor: theme.colors.surfaceMuted,
    borderColor: theme.colors.borderLight,
  },
  cardActive: {
    borderColor: theme.colors.signature,
    backgroundColor: '#FCFAFF',
  },
  cardBlocked: {
    borderColor: theme.colors.dangerBorder,
    backgroundColor: theme.colors.dangerSurface,
  },
  cardLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  badge: {
    width: 32,
    height: 32,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.brandSignatureSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeActive: { backgroundColor: theme.colors.signature },
  badgeDone: { backgroundColor: theme.colors.borderLight },
  badgeText: { ...theme.typography.mono, color: theme.colors.signature, fontSize: 11 },
  badgeTextActive: { color: theme.colors.textInverse },
  taskTitle: { ...theme.typography.subtitle, color: theme.colors.textPrimary, fontWeight: '600' },
  taskDone: { textDecorationLine: 'line-through', color: theme.colors.textMuted },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  timeText: { ...theme.typography.caption, color: theme.colors.textSecondary },
  inProgressPill: {
    backgroundColor: theme.colors.brandSignatureSurface,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: theme.radius.xs,
  },
  inProgressText: { ...theme.typography.caption, color: theme.colors.signature, fontSize: 9, fontWeight: '700' },
  blockedPill: {
    backgroundColor: theme.colors.dangerSurface,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: theme.radius.xs,
  },
  blockedText: { ...theme.typography.caption, color: theme.colors.danger, fontSize: 9, fontWeight: '700' },
  cardActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  actionBtn: {
    padding: 8,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.brandSignatureSurface,
  },
  actionBtnActive: { backgroundColor: theme.colors.signature },
});
