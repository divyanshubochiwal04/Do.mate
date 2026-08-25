import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { ActionCardPayload, ActionCardType } from '@domate/types';
import {
  CheckCircle2,
  Calendar,
  AlertCircle,
  Play,
  RotateCw,
  AlertTriangle,
  Clock,
  Sparkles,
} from 'lucide-react-native';
import { theme } from '../theme';

interface ActionCardRendererProps {
  actionCard: ActionCardPayload;
  onActionClick: (action: string, payload?: Record<string, unknown>) => void;
}

export const ActionCardRenderer: React.FC<ActionCardRendererProps> = ({
  actionCard,
  onActionClick,
}) => {
  const { type, title, quickActions, data } = actionCard;

  const getIcon = () => {
    switch (type) {
      case ActionCardType.TASK_CREATED:
      case ActionCardType.TASK_UPDATED:
        return <CheckCircle2 size={15} color={theme.colors.success} />;
      case ActionCardType.DAY_PLAN:
      case ActionCardType.CALENDAR_EVENT:
        return <Calendar size={15} color={theme.colors.signature} />;
      case ActionCardType.ALARM_CREATED:
      case ActionCardType.REMINDER_CREATED:
        return <Clock size={15} color={theme.colors.signature} />;
      case ActionCardType.BLOCKER_ALERT:
      case ActionCardType.ERROR_ALERT:
        return <AlertTriangle size={15} color={theme.colors.danger} />;
      case ActionCardType.CLARIFICATION_PROMPT:
      case ActionCardType.CONFIRMATION_PROMPT:
        return <AlertCircle size={15} color={theme.colors.warning} />;
      default:
        return <Sparkles size={15} color={theme.colors.signature} />;
    }
  };

  const cardData = data as Record<string, any> | undefined;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.iconContainer}>{getIcon()}</View>
        <Text style={styles.title} numberOfLines={1}>
          {title || 'Action Required'}
        </Text>
      </View>

      {/* Card Body Info */}
      {cardData && (
        <View style={styles.body}>
          {cardData.totalPlannedMinutes !== undefined && (
            <Text style={styles.metaText}>
              Total Planned: {cardData.totalPlannedMinutes} mins &bull; {cardData.items ? cardData.items.length : 0} tasks
            </Text>
          )}
          {cardData.priority && (
            <View style={styles.priorityRow}>
              <Text style={styles.metaLabel}>Priority:</Text>
              <View style={styles.priorityPill}>
                <Text style={styles.priorityText}>{String(cardData.priority)}</Text>
              </View>
            </View>
          )}
          {cardData.time && (
            <Text style={styles.metaText}>Scheduled Time: {String(cardData.time)}</Text>
          )}
        </View>
      )}

      {/* Quick Action Buttons */}
      {quickActions && quickActions.length > 0 && (
        <View style={styles.actionsContainer}>
          {quickActions.map((action, idx) => {
            const isPrimary = idx === 0;
            return (
              <TouchableOpacity
                key={idx}
                onPress={() => onActionClick(action.action, action.payload)}
                style={[
                  styles.actionButton,
                  isPrimary ? styles.primaryActionButton : styles.secondaryActionButton,
                ]}
                activeOpacity={0.75}
              >
                {action.action.includes('start') && <Play size={11} color={theme.colors.textInverse} />}
                {action.action.includes('replan') && (
                  <RotateCw size={11} color={isPrimary ? theme.colors.textInverse : theme.colors.signature} />
                )}
                <Text
                  style={[
                    styles.actionButtonText,
                    isPrimary ? styles.primaryActionButtonText : styles.secondaryActionButtonText,
                  ]}
                >
                  {action.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 10,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    padding: 12,
    ...theme.shadows.subtle,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconContainer: {
    width: 28,
    height: 28,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.brandSignatureSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...theme.typography.subtitle,
    color: theme.colors.textPrimary,
    fontWeight: '600',
    flex: 1,
  },
  body: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderLight,
  },
  metaText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
  },
  priorityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  metaLabel: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
  },
  priorityPill: {
    backgroundColor: theme.colors.brandSignatureSurface,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: theme.radius.xs,
  },
  priorityText: {
    ...theme.typography.caption,
    color: theme.colors.signature,
    fontSize: 10,
    fontWeight: '700',
  },
  actionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.radius.sm,
  },
  primaryActionButton: {
    backgroundColor: theme.colors.signature,
  },
  secondaryActionButton: {
    backgroundColor: theme.colors.brandSignatureSurface,
    borderWidth: 1,
    borderColor: theme.colors.borderSignature,
  },
  actionButtonText: {
    ...theme.typography.caption,
    fontSize: 12,
    fontWeight: '600',
  },
  primaryActionButtonText: {
    color: theme.colors.textInverse,
    fontWeight: '700',
  },
  secondaryActionButtonText: {
    color: theme.colors.signature,
    fontWeight: '600',
  },
});
