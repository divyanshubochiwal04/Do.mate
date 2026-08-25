import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AlarmClock, Bell, BellOff, Plus, X, Trash2, Check } from 'lucide-react-native';
import { mobileApi } from '../services/api';
import { Alarm } from '@domate/types';
import { theme } from '../theme';

export const AlarmsScreen: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newTime, setNewTime] = useState('07:00');
  const [newTitle, setNewTitle] = useState('');

  const queryClient = useQueryClient();

  const { data: alarms, isLoading } = useQuery<Alarm[]>({
    queryKey: ['mobile-alarms'],
    queryFn: () => mobileApi.get<Alarm[]>('/alarms'),
  });

  const createAlarmMutation = useMutation({
    mutationFn: (dto: { time: string; title: string; isStrict?: boolean }) =>
      mobileApi.post<Alarm>('/alarms', dto),
    onSuccess: () => {
      setIsModalOpen(false);
      setNewTitle('');
      queryClient.invalidateQueries({ queryKey: ['mobile-alarms'] });
    },
  });

  const toggleAlarmMutation = useMutation({
    mutationFn: ({ id, isEnabled }: { id: string; isEnabled: boolean }) =>
      mobileApi.patch(`/alarms/${id}`, { isEnabled }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mobile-alarms'] });
    },
  });

  const deleteAlarmMutation = useMutation({
    mutationFn: (id: string) => mobileApi.patch(`/alarms/${id}`, { isEnabled: false }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mobile-alarms'] });
    },
  });

  const timePresets = ['07:00', '08:30', '13:00', '17:30', '21:00'];

  const handleCreate = () => {
    if (!newTime.trim() || createAlarmMutation.isPending) return;
    createAlarmMutation.mutate({
      time: newTime.trim(),
      title: newTitle.trim() || 'Scheduled Alarm',
      isStrict: true,
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.title}>Alarms & Reminders</Text>
              <Text style={styles.subtitle}>Strict Execution Wakeup & Focus Triggers</Text>
            </View>
            <TouchableOpacity onPress={() => setIsModalOpen(true)} style={styles.addBtn}>
              <Plus size={16} color="#ffffff" />
              <Text style={styles.addBtnText}>Set Alarm</Text>
            </TouchableOpacity>
          </View>
        </View>

        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="small" color={theme.colors.purple} />
            <Text style={styles.loadingText}>Loading alarms...</Text>
          </View>
        ) : (
          <FlatList
            data={alarms || []}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            ListEmptyComponent={
              <View style={styles.center}>
                <View style={styles.emptyIconCircle}>
                  <AlarmClock size={36} color={theme.colors.purple} />
                </View>
                <Text style={styles.emptyText}>No Active Alarms</Text>
                <Text style={styles.emptySubText}>
                  Tap &ldquo;Set Alarm&rdquo; to create a new reminder or wakeup timer.
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const isEnabled = item.isEnabled !== false;
              return (
                <View style={[styles.card, !isEnabled && styles.cardDisabled]}>
                  <View style={styles.cardLeft}>
                    <View style={[styles.iconBox, !isEnabled && styles.iconBoxDisabled]}>
                      <AlarmClock size={20} color={isEnabled ? theme.colors.purple : theme.colors.textMuted} />
                    </View>
                    <View>
                      <Text style={[styles.time, !isEnabled && styles.timeDisabled]}>{item.time}</Text>
                      <Text style={styles.alarmTitle}>{item.title || 'Scheduled Alarm'}</Text>
                    </View>
                  </View>

                  <View style={styles.cardActions}>
                    <TouchableOpacity
                      onPress={() => toggleAlarmMutation.mutate({ id: item.id, isEnabled: !isEnabled })}
                      style={[styles.toggleBtn, isEnabled ? styles.toggleBtnActive : styles.toggleBtnInactive]}
                    >
                      {isEnabled ? (
                        <Bell size={16} color="#ffffff" />
                      ) : (
                        <BellOff size={16} color={theme.colors.textMuted} />
                      )}
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => deleteAlarmMutation.mutate(item.id)}
                      style={styles.deleteBtn}
                    >
                      <Trash2 size={15} color={theme.colors.danger} />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            }}
          />
        )}

        {/* Set Alarm Modal */}
        <Modal
          visible={isModalOpen}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setIsModalOpen(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Set New Alarm</Text>
                <TouchableOpacity onPress={() => setIsModalOpen(false)}>
                  <X size={18} color={theme.colors.textSecondary} />
                </TouchableOpacity>
              </View>

              <Text style={styles.inputLabel}>Select Time Preset</Text>
              <View style={styles.presetsRow}>
                {timePresets.map((t) => {
                  const isSelected = newTime === t;
                  return (
                    <TouchableOpacity
                      key={t}
                      onPress={() => setNewTime(t)}
                      style={[styles.presetChip, isSelected && styles.presetChipSelected]}
                    >
                      <Text style={[styles.presetText, isSelected && styles.presetTextSelected]}>{t}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.inputLabel}>Custom Time (24h or 12h format)</Text>
              <TextInput
                style={styles.modalInput}
                value={newTime}
                onChangeText={setNewTime}
                placeholder="e.g. 07:00 or 14:30"
                placeholderTextColor={theme.colors.textMuted}
              />

              <Text style={styles.inputLabel}>Alarm Label / Reason</Text>
              <TextInput
                style={styles.modalInput}
                value={newTitle}
                onChangeText={setNewTitle}
                placeholder="e.g. Morning Standup & Planning"
                placeholderTextColor={theme.colors.textMuted}
              />

              <View style={styles.modalFooter}>
                <TouchableOpacity onPress={() => setIsModalOpen(false)} style={styles.cancelBtn}>
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleCreate}
                  disabled={!newTime.trim() || createAlarmMutation.isPending}
                  style={styles.submitBtn}
                >
                  <Check size={16} color="#ffffff" />
                  <Text style={styles.submitBtnText}>Save Alarm</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: theme.colors.bg },
  container: { flex: 1, backgroundColor: theme.colors.bg },
  header: {
    padding: 16,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { ...theme.typography.title, color: theme.colors.textPrimary },
  subtitle: { ...theme.typography.caption, color: theme.colors.textSecondary, marginTop: 2 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.purple,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: theme.radius.sm,
  },
  addBtnText: { ...theme.typography.caption, color: '#ffffff', fontWeight: '700' },
  list: { padding: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  loadingText: { ...theme.typography.caption, color: theme.colors.textSecondary, marginTop: 8 },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: theme.colors.purpleSurface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyText: { ...theme.typography.title, color: theme.colors.textPrimary },
  emptySubText: { ...theme.typography.caption, color: theme.colors.textSecondary, textAlign: 'center', marginTop: 4, maxWidth: 260 },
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
  },
  cardDisabled: { opacity: 0.5, backgroundColor: theme.colors.bg },
  cardLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.purpleSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxDisabled: { backgroundColor: theme.colors.surfaceHighlight },
  time: { ...theme.typography.hero, color: theme.colors.textPrimary },
  timeDisabled: { color: theme.colors.textMuted },
  alarmTitle: { ...theme.typography.caption, color: theme.colors.textSecondary, marginTop: 2 },
  cardActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  toggleBtn: {
    width: 36,
    height: 36,
    borderRadius: theme.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleBtnActive: { backgroundColor: theme.colors.purple },
  toggleBtnInactive: { backgroundColor: theme.colors.surfaceHighlight },
  deleteBtn: {
    padding: 8,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.dangerSurface,
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.radius.xl,
    borderTopRightRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalTitle: { ...theme.typography.title, color: theme.colors.textPrimary },
  inputLabel: { ...theme.typography.caption, color: theme.colors.textSecondary, marginTop: 12, marginBottom: 6 },
  presetsRow: { flexDirection: 'row', gap: 8 },
  presetChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.sm,
  },
  presetChipSelected: { backgroundColor: theme.colors.purple, borderColor: '#c084fc' },
  presetText: { ...theme.typography.caption, color: theme.colors.textSecondary, fontWeight: '600' },
  presetTextSelected: { color: '#ffffff', fontWeight: '800' },
  modalInput: {
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: theme.colors.textPrimary,
    fontSize: 14,
  },
  modalFooter: { flexDirection: 'row', gap: 12, marginTop: 18 },
  cancelBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    backgroundColor: theme.colors.surfaceHighlight,
    borderRadius: theme.radius.md,
  },
  cancelBtnText: { ...theme.typography.caption, color: theme.colors.textSecondary, fontWeight: '600' },
  submitBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    backgroundColor: theme.colors.purple,
    borderRadius: theme.radius.md,
  },
  submitBtnText: { ...theme.typography.caption, color: '#ffffff', fontWeight: '700' },
});
