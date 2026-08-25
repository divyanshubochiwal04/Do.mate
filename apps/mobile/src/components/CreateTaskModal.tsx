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

const PRIORITIES: Array<{ key: TaskPriority; label: string; color: string; bg: string; border: string }> = [
  { key: TaskPriority.LOW, label: 'Low', color: theme.colors.textSecondary, bg: theme.colors.surfaceMuted, border: theme.colors.borderLight },
  { key: TaskPriority.MEDIUM, label: 'Medium', color: theme.colors.signature, bg: theme.colors.brandSignatureSurface, border: theme.colors.borderSignature },
  { key: TaskPriority.HIGH, label: 'High', color: theme.colors.warning, bg: theme.colors.warningSurface, border: theme.colors.warningBorder },
  { key: TaskPriority.URGENT, label: 'Urgent', color: theme.colors.danger, bg: theme.colors.dangerSurface, border: theme.colors.dangerBorder },
];

const DURATION_PRESETS = ['15', '30', '45', '60', '90'];

export const CreateTaskModal: React.FC<CreateTaskModalProps> = ({
  visible,
  onClose,
  onSubmit,
  title,
  setTitle,
  description,
  setDescription,
  priority,
  setPriority,
  minutes,
  setMinutes,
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
            placeholder="Add details, notes, or dependencies..."
            placeholderTextColor={theme.colors.textMuted}
            multiline
            numberOfLines={3}
          />

          <Text style={styles.label}>Priority Level</Text>
          <View style={styles.row}>
            {PRIORITIES.map((p) => {
              const isSelected = priority === p.key;
              return (
                <TouchableOpacity
                  key={p.key}
                  onPress={() => setPriority(p.key)}
                  style={[
                    styles.chip,
                    { backgroundColor: isSelected ? p.bg : theme.colors.surfaceMuted },
                    isSelected && { borderColor: p.color, borderWidth: 1.5 },
                  ]}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.chipText, { color: isSelected ? p.color : theme.colors.textSecondary }]}>
                    {p.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.label}>Estimated Duration</Text>
          <View style={styles.row}>
            {DURATION_PRESETS.map((m) => {
              const isSelected = minutes === m;
              return (
                <TouchableOpacity
                  key={m}
                  onPress={() => setMinutes(m)}
                  style={[styles.chip, isSelected && styles.durationChipSelected]}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.chipText, isSelected && styles.durationTextSelected]}>
                    {m}m
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity onPress={onClose} style={styles.cancelBtn} activeOpacity={0.75}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onSubmit}
            disabled={!title.trim() || isPending}
            style={[styles.submitBtn, (!title.trim() || isPending) && styles.submitDisabled]}
            activeOpacity={0.85}
          >
            {isPending ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <>
                <Check size={16} color="#fff" />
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
    maxHeight: '85%',
    ...theme.shadows.card,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  headerTitle: { ...theme.typography.title, color: theme.colors.textPrimary },
  closeBtn: { padding: 4 },
  body: { marginBottom: 16 },
  label: { ...theme.typography.caption, color: theme.colors.textSecondary, marginBottom: 6, marginTop: 12, fontWeight: '600' },
  input: {
    backgroundColor: theme.colors.surfaceMuted,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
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
    backgroundColor: theme.colors.surfaceMuted,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    borderRadius: theme.radius.sm,
  },
  chipText: { ...theme.typography.caption, fontWeight: '700', fontSize: 11 },
  durationChipSelected: { backgroundColor: theme.colors.signature, borderColor: theme.colors.signature },
  durationTextSelected: { color: '#ffffff', fontWeight: '700' },
  footer: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderLight,
  },
  cancelBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    backgroundColor: theme.colors.surfaceMuted,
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
    backgroundColor: theme.colors.signature,
    borderRadius: theme.radius.md,
  },
  submitDisabled: { opacity: 0.5 },
  submitText: { ...theme.typography.caption, color: '#ffffff', fontWeight: '700' },
});
