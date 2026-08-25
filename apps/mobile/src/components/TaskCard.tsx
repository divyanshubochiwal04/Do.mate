import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { AlertTriangle, CheckCircle2, Circle, Clock, Play, Trash2 } from 'lucide-react-native';
import { Task, TaskPriority, TaskStatus } from '@domate/types';
import { theme } from '../theme';

interface TaskCardProps {
  task: Task;
  onToggleComplete: (id: string, isDone: boolean) => void;
  onStartProgress: (id: string) => void;
  onDelete: (id: string) => void;
}

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  onToggleComplete,
  onStartProgress,
  onDelete,
}) => {
  const isDone = task.status === TaskStatus.COMPLETED;
  const isInProgress = task.status === TaskStatus.IN_PROGRESS;

  return (
    <View style={[styles.card, isDone && styles.cardDone, isInProgress && styles.cardActive]}>
      <View style={styles.cardHeader}>
        <TouchableOpacity
          onPress={() => onToggleComplete(task.id, isDone)}
          style={styles.titleRow}
          activeOpacity={0.75}
        >
          {isDone ? (
            <CheckCircle2 size={18} color={theme.colors.success} />
          ) : (
            <Circle size={18} color={isInProgress ? theme.colors.signature : theme.colors.borderStrong} />
          )}
          <Text style={[styles.title, isDone && styles.titleDone]} numberOfLines={1}>
            {task.title}
          </Text>
        </TouchableOpacity>

        {task.isBlocked && (
          <View style={styles.blockedBadge}>
            <AlertTriangle size={11} color={theme.colors.danger} />
            <Text style={styles.blockedText}>BLOCKED</Text>
          </View>
        )}
      </View>

      {task.description ? (
        <Text style={styles.description} numberOfLines={2}>{task.description}</Text>
      ) : null}

      <View style={styles.meta}>
        <View style={styles.pills}>
          <View style={[styles.priorityPill, priorityPillStyle(task.priority)]}>
            <Text style={[styles.priorityText, priorityTextStyle(task.priority)]}>
              {task.priority}
            </Text>
          </View>
          {task.estimatedDurationMinutes ? (
            <View style={styles.timeTag}>
              <Clock size={11} color={theme.colors.textSecondary} />
              <Text style={styles.timeText}>{task.estimatedDurationMinutes}m</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.actions}>
          {!isDone && !isInProgress && !task.isBlocked && (
            <TouchableOpacity
              onPress={() => onStartProgress(task.id)}
              style={styles.actionBtn}
              activeOpacity={0.75}
            >
              <Play size={12} color={theme.colors.signature} />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={() => onDelete(task.id)}
            style={styles.deleteActionBtn}
            activeOpacity={0.75}
          >
            <Trash2 size={12} color={theme.colors.danger} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

function priorityPillStyle(priority: TaskPriority) {
  switch (priority) {
    case TaskPriority.URGENT:
      return { backgroundColor: theme.colors.dangerSurface, borderColor: theme.colors.dangerBorder, borderWidth: 1 };
    case TaskPriority.HIGH:
      return { backgroundColor: theme.colors.warningSurface, borderColor: theme.colors.warningBorder, borderWidth: 1 };
    case TaskPriority.MEDIUM:
      return { backgroundColor: theme.colors.brandSignatureSurface, borderColor: theme.colors.borderSignature, borderWidth: 1 };
    default:
      return { backgroundColor: theme.colors.surfaceMuted, borderColor: theme.colors.borderLight, borderWidth: 1 };
  }
}

function priorityTextStyle(priority: TaskPriority) {
  switch (priority) {
    case TaskPriority.URGENT: return { color: theme.colors.danger };
    case TaskPriority.HIGH: return { color: theme.colors.warning };
    case TaskPriority.MEDIUM: return { color: theme.colors.signature };
    default: return { color: theme.colors.textSecondary };
  }
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    padding: 14,
    marginBottom: 10,
    ...theme.shadows.subtle,
  },
  cardDone: { backgroundColor: theme.colors.surfaceMuted, opacity: 0.65, borderColor: theme.colors.borderLight },
  cardActive: { borderColor: theme.colors.signature, backgroundColor: '#FCFAFF' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  title: { ...theme.typography.subtitle, color: theme.colors.textPrimary, flex: 1, fontWeight: '600' },
  titleDone: { textDecorationLine: 'line-through', color: theme.colors.textMuted },
  description: { ...theme.typography.body, color: theme.colors.textSecondary, marginTop: 6, fontSize: 12 },
  blockedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.dangerSurface,
    borderWidth: 1,
    borderColor: theme.colors.dangerBorder,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: theme.radius.xs,
  },
  blockedText: { ...theme.typography.mono, color: theme.colors.danger, fontSize: 10 },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderLight,
  },
  pills: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  priorityPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: theme.radius.xs },
  priorityText: { ...theme.typography.mono, fontSize: 10, fontWeight: '700' },
  timeTag: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  timeText: { ...theme.typography.caption, color: theme.colors.textSecondary },
  actions: { flexDirection: 'row', gap: 8 },
  actionBtn: {
    padding: 6,
    backgroundColor: theme.colors.brandSignatureSurface,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.borderSignature,
  },
  deleteActionBtn: {
    padding: 6,
    backgroundColor: theme.colors.dangerSurface,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.dangerBorder,
  },
});
