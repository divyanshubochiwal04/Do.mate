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
import { AlarmClock, Plus, Trash2, Bell, BellOff, X, Check } from 'lucide-react-native';
import { mobileApi } from '../services/api';
import { theme } from '../theme';

interface AlarmItem {
  id: string;
  title: string;
  time: string;
  isEnabled: boolean;
  isStrict?: boolean;
}

export const AlarmsScreen: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newTime, setNewTime] = useState('07:00');
  const [newTitle, setNewTitle] = useState('');
  const queryClient = useQueryClient();

  const { data: alarms, isLoading } = useQuery<AlarmItem[]>({
    queryKey: ['mobile-alarms'],
    queryFn: () => mobileApi.get<AlarmItem[]>('/alarms'),
  });

  const createAlarmMutation = useMutation({
    mutationFn: (data: { time: string; title: string; isStrict: boolean }) =>
      mobileApi.post('/alarms', data),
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
    mutationFn: (id: string) => mobileApi.delete(`/alarms/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mobile-alarms'] });
    },
  });

  const timePresets = ['06:30', '07:00', '08:30', '13:00', '17:30', '22:00'];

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
              <Text style={styles.title}>Alarms & Wakeups</Text>
              <Text style={styles.subtitle}>Strict Focus & Schedule Triggers</Text>
            </View>
            <TouchableOpacity
              onPress={() => setIsModalOpen(true)}
              style={styles.addBtn}
              activeOpacity={0.8}
            >
              <Plus size={15} color={theme.colors.textInverse} />
              <Text style={styles.addBtnText}>Set Alarm</Text>
            </TouchableOpacity>
          </View>
        </View>

        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="small" color={theme.colors.signature} />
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
                  <AlarmClock size={36} color={theme.colors.signature} />
                </View>
                <Text style={styles.emptyText}>No Active Alarms</Text>
                <Text style={styles.emptySubText}>
                  Tap &ldquo;Set Alarm&rdquo; to create a new wake-up timer or focus alert.
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const isEnabled = item.isEnabled !== false;
              return (
                <View style={[styles.card, !isEnabled && styles.cardDisabled]}>
                  <View style={styles.cardLeft}>
                    <View style={[styles.iconBox, !isEnabled && styles.iconBoxDisabled]}>
                      <AlarmClock
                        size={20}
                        color={isEnabled ? theme.colors.signature : theme.colors.textMuted}
                      />
                    </View>
                    <View>
                      <Text style={[styles.time, !isEnabled && styles.timeDisabled]}>{item.time}</Text>
                      <Text style={styles.alarmTitle}>{item.title || 'Scheduled Alarm'}</Text>
                    </View>
                  </View>

                  <View style={styles.cardActions}>
                    <TouchableOpacity
                      onPress={() => toggleAlarmMutation.mutate({ id: item.id, isEnabled: !isEnabled })}
                      disabled={toggleAlarmMutation.isPending}
                      style={[styles.toggleBtn, isEnabled ? styles.toggleBtnActive : styles.toggleBtnInactive]}
                      activeOpacity={0.75}
                    >
                      {isEnabled ? (
                        <Bell size={16} color={theme.colors.textInverse} />
                      ) : (
                        <BellOff size={16} color={theme.colors.textMuted} />
                      )}
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => deleteAlarmMutation.mutate(item.id)}
                      disabled={deleteAlarmMutation.isPending}
                      style={styles.deleteBtn}
                      activeOpacity={0.75}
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
                      activeOpacity={0.75}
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
                placeholder="07:00"
                placeholderTextColor={theme.colors.textMuted}
                autoCapitalize="none"
              />

              <Text style={styles.inputLabel}>Alarm Label / Title</Text>
              <TextInput
                style={styles.modalInput}
                value={newTitle}
                onChangeText={setNewTitle}
                placeholder="e.g. Morning Focus Standup"
                placeholderTextColor={theme.colors.textMuted}
              />

              <View style={styles.modalFooter}>
                <TouchableOpacity
                  onPress={() => setIsModalOpen(false)}
                  style={styles.cancelBtn}
                  activeOpacity={0.75}
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleCreate}
                  disabled={createAlarmMutation.isPending}
                  style={styles.submitBtn}
                  activeOpacity={0.85}
                >
                  {createAlarmMutation.isPending ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <>
                      <Check size={16} color="#ffffff" />
                      <Text style={styles.submitBtnText}>Save Alarm</Text>
                    </>
                  )}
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
    ...theme.shadows.subtle,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { ...theme.typography.title, color: theme.colors.textPrimary },
  subtitle: { ...theme.typography.caption, color: theme.colors.textSecondary, marginTop: 2 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.signature,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: theme.radius.sm,
  },
  addBtnText: { ...theme.typography.caption, color: theme.colors.textInverse, fontWeight: '700' },
  list: { padding: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  loadingText: { ...theme.typography.caption, color: theme.colors.textSecondary, marginTop: 8 },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.brandSignatureSurface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyText: { ...theme.typography.title, color: theme.colors.textPrimary },
  emptySubText: {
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
  cardDisabled: { opacity: 0.6, backgroundColor: theme.colors.surfaceMuted, borderColor: theme.colors.borderLight },
  cardLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.brandSignatureSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxDisabled: { backgroundColor: theme.colors.borderLight },
  time: { ...theme.typography.hero, color: theme.colors.textPrimary, fontWeight: '700' },
  timeDisabled: { color: theme.colors.textMuted },
  alarmTitle: { ...theme.typography.caption, color: theme.colors.textSecondary, marginTop: 2, fontWeight: '500' },
  cardActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  toggleBtn: {
    width: 36,
    height: 36,
    borderRadius: theme.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleBtnActive: { backgroundColor: theme.colors.signature },
  toggleBtnInactive: { backgroundColor: theme.colors.surfaceMuted, borderWidth: 1, borderColor: theme.colors.borderLight },
  deleteBtn: {
    padding: 8,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.dangerSurface,
    borderWidth: 1,
    borderColor: theme.colors.dangerBorder,
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(28, 25, 23, 0.45)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.radius.xl,
    borderTopRightRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 20,
    ...theme.shadows.card,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalTitle: { ...theme.typography.title, color: theme.colors.textPrimary },
  inputLabel: { ...theme.typography.caption, color: theme.colors.textSecondary, marginTop: 12, marginBottom: 6, fontWeight: '600' },
  presetsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: theme.colors.brandSignatureSurface,
    borderWidth: 1,
    borderColor: theme.colors.borderSignature,
    borderRadius: theme.radius.sm,
  },
  presetChipSelected: { backgroundColor: theme.colors.signature, borderColor: theme.colors.signature },
  presetText: { ...theme.typography.caption, color: theme.colors.signature, fontWeight: '600' },
  presetTextSelected: { color: theme.colors.textInverse, fontWeight: '700' },
  modalInput: {
    backgroundColor: theme.colors.surfaceMuted,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: theme.colors.textPrimary,
    fontSize: 14,
  },
  modalFooter: { flexDirection: 'row', gap: 12, marginTop: 20 },
  cancelBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    backgroundColor: theme.colors.surfaceMuted,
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
    backgroundColor: theme.colors.signature,
    borderRadius: theme.radius.md,
  },
  submitBtnText: { ...theme.typography.caption, color: '#ffffff', fontWeight: '700' },
});
