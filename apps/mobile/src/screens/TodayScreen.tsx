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
  Flame,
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
    mutationFn: () => mobileApi.post('/day-plans/replan', { reason: 'Mobile user replan' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mobile-today'] });
      queryClient.invalidateQueries({ queryKey: ['mobile-tasks'] });
    },
  });

  const updateItemMutation = useMutation({
    mutationFn: ({ itemId, status }: { itemId: string; status: DayPlanItemStatus }) =>
      mobileApi.patch(`/day-plans/today/items/${itemId}`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mobile-today'] });
      queryClient.invalidateQueries({ queryKey: ['mobile-tasks'] });
    },
  });

  const addTaskMutation = useMutation({
    mutationFn: (task: Task) => {
      const currentItems = plan?.items || [];
      const newItems = [
        ...currentItems.map((it, idx) => ({
          taskId: it.taskId,
          order: idx,
          estimatedMinutes: it.estimatedMinutes || 30,
        })),
        {
          taskId: task.id,
          order: currentItems.length,
          estimatedMinutes: task.estimatedDurationMinutes || 30,
        },
      ];
      return mobileApi.post('/day-plans/replan', { reason: `Added task ${task.title}`, items: newItems });
    },
    onSuccess: () => {
      setIsAddModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['mobile-today'] });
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
                <Calendar size={15} color={theme.colors.accentLight} />
                <Text style={styles.dateText}>
                  {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                </Text>
              </View>
              <Text style={styles.title}>Execution Plan</Text>
            </View>

            <View style={styles.headerBtns}>
              <TouchableOpacity onPress={() => setIsAddModalOpen(true)} style={styles.addBtn}>
                <Plus size={14} color="#fff" />
                <Text style={styles.addBtnText}>Add</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => replanMutation.mutate()}
                disabled={replanMutation.isPending}
                style={styles.replanBtn}
              >
                <RotateCw size={14} color={theme.colors.accentLight} />
                <Text style={styles.replanBtnText}>Re-Plan</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Stats */}
          <View style={styles.stats}>
            <View style={styles.statBox}>
              <Text style={styles.statVal}>{items.length}</Text>
              <Text style={styles.statLabel}>Tasks</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.statBox}>
              <Text style={styles.statVal}>{plan?.totalPlannedMinutes || 0}m</Text>
              <Text style={styles.statLabel}>Planned</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.statBox}>
              <Text style={[styles.statVal, { color: theme.colors.success }]}>{progress}%</Text>
              <Text style={styles.statLabel}>Done</Text>
            </View>
          </View>

          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progress}%` as any }]} />
          </View>
        </View>

        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="small" color={theme.colors.accentLight} />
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
                  <Flame size={36} color={theme.colors.accentLight} />
                </View>
                <Text style={styles.emptyTitle}>No Tasks Scheduled</Text>
                <Text style={styles.emptySub}>
                  Tap "Re-Plan" to auto-generate from backlog, or tap "+ Add" to pick tasks.
                </Text>
              </View>
            }
            renderItem={({ item, index }) => {
              const isDone = item.status === DayPlanItemStatus.COMPLETED;
              const isActive = item.status === DayPlanItemStatus.IN_PROGRESS;
              const task = (item as any).task;
              const isBlocked = task?.isBlocked;

              return (
                <View style={[styles.card, isDone && styles.cardDone, isActive && styles.cardActive, isBlocked && { borderColor: theme.colors.dangerBorder }]}>
                  <View style={styles.cardLeft}>
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>#{index + 1}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.taskTitle, isDone && styles.taskDone]} numberOfLines={1}>
                        {task?.title || `Task #${index + 1}`}
                      </Text>
                      <View style={styles.timeRow}>
                        <Clock size={11} color={theme.colors.textMuted} />
                        <Text style={styles.timeText}>{item.estimatedMinutes || 30} mins</Text>
                        {isBlocked && (
                          <Text style={{ color: theme.colors.danger, fontSize: 10, fontWeight: '700', marginLeft: 4 }}>
                            BLOCKED
                          </Text>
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
                        style={[styles.actionBtn, isActive && styles.actionBtnActive]}
                      >
                        {isActive ? <Pause size={14} color="#fff" /> : <Play size={14} color={theme.colors.accentLight} />}
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      onPress={() =>
                        updateItemMutation.mutate({
                          itemId: item.id,
                          status: isDone ? DayPlanItemStatus.SCHEDULED : DayPlanItemStatus.COMPLETED,
                        })
                      }
                      style={[styles.actionBtn, isDone && { backgroundColor: 'transparent' }]}
                    >
                      {isDone
                        ? <CheckCircle2 size={16} color={theme.colors.success} />
                        : <Circle size={16} color={theme.colors.textMuted} />
                      }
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
  header: { padding: 16, backgroundColor: theme.colors.surface, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dateText: { ...theme.typography.caption, color: theme.colors.accentLight, fontWeight: '700' },
  title: { ...theme.typography.title, color: theme.colors.textPrimary, marginTop: 2 },
  headerBtns: { flexDirection: 'row', gap: 8 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: theme.colors.accent, paddingHorizontal: 10, paddingVertical: 6, borderRadius: theme.radius.sm },
  addBtnText: { ...theme.typography.caption, color: '#fff', fontWeight: '700' },
  replanBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: theme.colors.accentGlow, borderWidth: 1, borderColor: theme.colors.accentLight, paddingHorizontal: 10, paddingVertical: 6, borderRadius: theme.radius.sm },
  replanBtnText: { ...theme.typography.caption, color: theme.colors.accentLight, fontWeight: '700' },
  stats: { flexDirection: 'row', backgroundColor: theme.colors.surfaceElevated, borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radius.md, padding: 12, marginTop: 14 },
  statBox: { flex: 1, alignItems: 'center' },
  statVal: { ...theme.typography.subtitle, color: theme.colors.textPrimary },
  statLabel: { ...theme.typography.caption, color: theme.colors.textMuted, marginTop: 2 },
  divider: { width: 1, backgroundColor: theme.colors.border },
  progressTrack: { height: 4, backgroundColor: theme.colors.surfaceHighlight, borderRadius: 2, marginTop: 12, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: theme.colors.success },
  list: { padding: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  loadingText: { ...theme.typography.caption, color: theme.colors.textSecondary, marginTop: 8 },
  emptyCircle: { width: 64, height: 64, borderRadius: 20, backgroundColor: theme.colors.accentGlow, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  emptyTitle: { ...theme.typography.title, color: theme.colors.textPrimary },
  emptySub: { ...theme.typography.caption, color: theme.colors.textSecondary, textAlign: 'center', marginTop: 4, maxWidth: 260 },
  card: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radius.md, padding: 14, marginBottom: 10 },
  cardDone: { opacity: 0.6, backgroundColor: theme.colors.bg },
  cardActive: { borderColor: theme.colors.accentLight },
  cardLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  badge: { width: 30, height: 30, borderRadius: theme.radius.sm, backgroundColor: theme.colors.surfaceHighlight, alignItems: 'center', justifyContent: 'center' },
  badgeText: { ...theme.typography.mono, color: theme.colors.accentLight },
  taskTitle: { ...theme.typography.subtitle, color: theme.colors.textPrimary },
  taskDone: { textDecorationLine: 'line-through', color: theme.colors.textMuted },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  timeText: { ...theme.typography.caption, color: theme.colors.textMuted },
  cardActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  actionBtn: { padding: 8, borderRadius: theme.radius.sm, backgroundColor: theme.colors.surfaceHighlight },
  actionBtnActive: { backgroundColor: theme.colors.accent },
});
