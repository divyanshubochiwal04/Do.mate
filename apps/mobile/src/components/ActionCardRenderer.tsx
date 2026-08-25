import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { ActionCardPayload, ActionCardType } from '@domate/types';
import { CheckCircle2, Calendar, AlertCircle, ArrowRight, Play, RotateCw, AlertTriangle } from 'lucide-react-native';
import { theme } from '../theme';

interface ActionCardRendererProps {
  actionCard: ActionCardPayload;
  onActionClick: (action: string) => void;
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
        return <CheckCircle2 size={16} color={theme.colors.success} />;
      case ActionCardType.DAY_PLAN:
      case ActionCardType.CALENDAR_EVENT:
        return <Calendar size={16} color={theme.colors.accentLight} />;
      case ActionCardType.BLOCKER_ALERT:
      case ActionCardType.ERROR_ALERT:
        return <AlertTriangle size={16} color={theme.colors.danger} />;
      case ActionCardType.CLARIFICATION_PROMPT:
      case ActionCardType.CONFIRMATION_PROMPT:
        return <AlertCircle size={16} color={theme.colors.warning} />;
      default:
        return <ArrowRight size={16} color={theme.colors.textSecondary} />;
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
            <Text style={styles.metaText}>Priority: {String(cardData.priority)}</Text>
          )}
        </View>
      )}

      {/* Quick Action Buttons */}
      {quickActions && quickActions.length > 0 && (
        <View style={styles.actionsContainer}>
          {quickActions.map((action, idx) => (
            <TouchableOpacity
              key={idx}
              onPress={() => onActionClick(action.action)}
              style={[
                styles.actionButton,
                idx === 0 && styles.primaryActionButton,
              ]}
            >
              {action.action.includes('start') && <Play size={12} color="#fff" />}
              {action.action.includes('replan') && <RotateCw size={12} color="#fff" />}
              <Text
                style={[
                  styles.actionButtonText,
                  idx === 0 && styles.primaryActionButtonText,
                ]}
              >
                {action.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 10,
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    padding: 12,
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
    backgroundColor: theme.colors.surfaceHighlight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...theme.typography.subtitle,
    color: theme.colors.textPrimary,
    flex: 1,
  },
  body: {
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  metaText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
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
    gap: 6,
    backgroundColor: theme.colors.surfaceHighlight,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.radius.sm,
  },
  primaryActionButton: {
    backgroundColor: theme.colors.accent,
    borderColor: theme.colors.accentLight,
  },
  actionButtonText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    fontWeight: '600',
  },
  primaryActionButtonText: {
    color: '#ffffff',
    fontWeight: '700',
  },
});
