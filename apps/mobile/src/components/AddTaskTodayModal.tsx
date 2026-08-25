import React from 'react';
import {
  View,
  Text,
  FlatList,
  Modal,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Plus, X } from 'lucide-react-native';
import { Task } from '@domate/types';
import { theme } from '../theme';

interface AddTaskModalProps {
  visible: boolean;
  onClose: () => void;
  tasks: Task[];
  onAdd: (task: Task) => void;
}

export const AddTaskTodayModal: React.FC<AddTaskModalProps> = ({
  visible,
  onClose,
  tasks,
  onAdd,
}) => (
  <Modal
    visible={visible}
    animationType="slide"
    transparent
    onRequestClose={onClose}
  >
    <View style={styles.overlay}>
      <View style={styles.sheet}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Add Task to Today</Text>
          <TouchableOpacity onPress={onClose}>
            <X size={18} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <FlatList
          data={tasks}
          keyExtractor={(t) => t.id}
          style={{ maxHeight: 320 }}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No backlog tasks available to schedule.</Text>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => onAdd(item)}
              style={styles.card}
              activeOpacity={0.75}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.taskTitle} numberOfLines={1}>{item.title}</Text>
                <Text style={styles.taskMeta}>
                  {item.priority} &bull; {item.estimatedDurationMinutes || 30}m
                </Text>
              </View>
              <View style={styles.addIconCircle}>
                <Plus size={14} color={theme.colors.signature} />
              </View>
            </TouchableOpacity>
          )}
        />
      </View>
    </View>
  </Modal>
);

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(28, 25, 23, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.radius.xl,
    borderTopRightRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 20,
    maxHeight: '70%',
    ...theme.shadows.card,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  headerTitle: { ...theme.typography.title, color: theme.colors.textPrimary },
  emptyText: { ...theme.typography.caption, color: theme.colors.textMuted, textAlign: 'center', padding: 20 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.surfaceMuted,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    borderRadius: theme.radius.md,
    padding: 12,
    marginBottom: 8,
  },
  taskTitle: { ...theme.typography.subtitle, color: theme.colors.textPrimary, fontWeight: '600' },
  taskMeta: { ...theme.typography.caption, color: theme.colors.textSecondary, marginTop: 2 },
  addIconCircle: {
    width: 28,
    height: 28,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.brandSignatureSurface,
    borderWidth: 1,
    borderColor: theme.colors.borderSignature,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
