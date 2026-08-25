import React from 'react';
import {
  View,
  Text,
  Modal,
  TextInput,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { X, Check } from 'lucide-react-native';
import { TaskPriority } from '@domate/types';
import { theme } from '../theme';

interface CreateTaskModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: () => void;
  title: string;
  setTitle: (v: string) => void;
  description: string;
  setDescription: (v: string) => void;
  priority: TaskPriority;
  setPriority: (v: TaskPriority) => void;
  minutes: string;
  setMinutes: (v: string) => void;
  isPending: boolean;
}

const PRIORITIES: Array<{ key: TaskPriority; label: string; color: string }> = [
  { key: TaskPriority.LOW, label: 'Low', color: theme.colors.textMuted },
  { key: TaskPriority.MEDIUM, label: 'Medium', color: theme.colors.accentLight },
  { key: TaskPriority.HIGH, label: 'High', color: theme.colors.warning },
  { key: TaskPriority.URGENT, label: 'Urgent', color: theme.colors.danger },
];

const DURATION_PRESETS = ['15', '30', '45', '60', '90'];

export const CreateTaskModal: React.FC<CreateTaskModalProps> = ({
  visible, onClose, onSubmit,
  title, setTitle,
  description, setDescription,
  priority, setPriority,
  minutes, setMinutes,
  isPending,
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
          <Text style={styles.headerTitle}>Create New Task</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <X size={18} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
          <Text style={styles.label}>Task Title *</Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Implement authentication tests"
            placeholderTextColor={theme.colors.textMuted}
          />

          <Text style={styles.label}>Description (Optional)</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={description}
            onChangeText={setDescription}
            placeholder="Add details, links, or notes..."
            placeholderTextColor={theme.colors.textMuted}
            multiline
            numberOfLines={3}
          />

          <Text style={styles.label}>Priority</Text>
          <View style={styles.row}>
            {PRIORITIES.map((p) => (
              <TouchableOpacity
                key={p.key}
                onPress={() => setPriority(p.key)}
                style={[styles.chip, priority === p.key && styles.chipSelected]}
              >
                <Text style={[styles.chipText, { color: p.color }]}>{p.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Estimated Duration</Text>
          <View style={styles.row}>
            {DURATION_PRESETS.map((m) => (
              <TouchableOpacity
                key={m}
                onPress={() => setMinutes(m)}
                style={[styles.chip, minutes === m && styles.durationChipSelected]}
              >
                <Text style={[styles.chipText, minutes === m && styles.durationTextSelected]}>
                  {m}m
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity onPress={onClose} style={styles.cancelBtn}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onSubmit}
            disabled={!title.trim() || isPending}
            style={[styles.submitBtn, (!title.trim() || isPending) && styles.submitDisabled]}
          >
            {isPending ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <>
                <Check size={15} color="#fff" />
                <Text style={styles.submitText}>Create Task</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  </Modal>
);

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.radius.xl,
    borderTopRightRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    padding: 20,
    maxHeight: '85%',
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  headerTitle: { ...theme.typography.title, color: theme.colors.textPrimary },
  closeBtn: { padding: 4 },
  body: { marginBottom: 16 },
  label: { ...theme.typography.caption, color: theme.colors.textSecondary, marginBottom: 6, marginTop: 12 },
  input: {
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: theme.colors.textPrimary,
    fontSize: 14,
  },
  textArea: { height: 70, textAlignVertical: 'top' },
  row: { flexDirection: 'row', gap: 8 },
  chip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.sm,
  },
  chipSelected: { borderColor: theme.colors.accentLight, backgroundColor: theme.colors.surfaceHighlight },
  chipText: { ...theme.typography.caption, fontWeight: '700' },
  durationChipSelected: { backgroundColor: theme.colors.accent, borderColor: theme.colors.accentLight },
  durationTextSelected: { color: '#ffffff', fontWeight: '700' },
  footer: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  cancelBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    backgroundColor: theme.colors.surfaceHighlight,
    borderRadius: theme.radius.md,
  },
  cancelText: { ...theme.typography.caption, color: theme.colors.textSecondary, fontWeight: '600' },
  submitBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    backgroundColor: theme.colors.accent,
    borderRadius: theme.radius.md,
  },
  submitDisabled: { opacity: 0.5 },
  submitText: { ...theme.typography.caption, color: '#ffffff', fontWeight: '700' },
});
