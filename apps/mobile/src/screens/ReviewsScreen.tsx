import React from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, X, ShieldAlert, Sparkles, Clock } from 'lucide-react-native';
import { mobileApi } from '../services/api';
import { theme } from '../theme';

export const ReviewsScreen: React.FC = () => {
  const queryClient = useQueryClient();

  const { data: queue, isLoading } = useQuery<any[]>({
    queryKey: ['mobile-reviews'],
    queryFn: () => mobileApi.get<any[]>('/reviews/queue'),
  });

  const verdictMutation = useMutation({
    mutationFn: ({ id, verdict }: { id: string; verdict: 'APPROVED' | 'REJECTED' }) =>
      mobileApi.post(`/reviews/${id}/verdict`, { status: verdict }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mobile-reviews'] });
      queryClient.invalidateQueries({ queryKey: ['mobile-today'] });
      queryClient.invalidateQueries({ queryKey: ['mobile-tasks'] });
    },
  });

  const items = queue || [];

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTitleRow}>
            <ShieldAlert size={18} color={theme.colors.accentLight} />
            <Text style={styles.title}>AI Decision Reviews</Text>
          </View>
          <Text style={styles.subtitle}>
            Human-in-the-loop verification of autonomous schedule shifts & replans.
          </Text>
        </View>

        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="small" color={theme.colors.accentLight} />
            <Text style={styles.loadingText}>Checking pending review items...</Text>
          </View>
        ) : (
          <FlatList
            data={items}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            ListEmptyComponent={
              <View style={styles.center}>
                <View style={styles.emptyIconCircle}>
                  <Sparkles size={32} color={theme.colors.success} />
                </View>
                <Text style={styles.emptyTitle}>Queue is Clean</Text>
                <Text style={styles.emptySub}>
                  No autonomous changes currently require human approval.
                </Text>
              </View>
            }
            renderItem={({ item }) => (
              <View style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.tag}>
                    <Text style={styles.tagText}>{item.actionType || 'SCHEDULE_UPDATE'}</Text>
                  </View>
                  <View style={styles.timeTag}>
                    <Clock size={10} color={theme.colors.textMuted} />
                    <Text style={styles.timeText}>
                      {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                  </View>
                </View>

                <Text style={styles.reasonText}>{item.reason || 'Autonomous agent proposed adjustments.'}</Text>

                <View style={styles.actionsRow}>
                  <TouchableOpacity
                    onPress={() => verdictMutation.mutate({ id: item.id, verdict: 'REJECTED' })}
                    style={styles.rejectBtn}
                  >
                    <X size={14} color={theme.colors.danger} />
                    <Text style={styles.rejectText}>Reject</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => verdictMutation.mutate({ id: item.id, verdict: 'APPROVED' })}
                    style={styles.approveBtn}
                  >
                    <Check size={14} color="#ffffff" />
                    <Text style={styles.approveText}>Approve</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          />
        )}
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
  headerTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { ...theme.typography.title, color: theme.colors.textPrimary },
  subtitle: { ...theme.typography.caption, color: theme.colors.textSecondary, marginTop: 4 },
  list: { padding: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  loadingText: { ...theme.typography.caption, color: theme.colors.textSecondary, marginTop: 8 },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: theme.colors.successSurface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: { ...theme.typography.title, color: theme.colors.textPrimary },
  emptySub: { ...theme.typography.caption, color: theme.colors.textSecondary, textAlign: 'center', marginTop: 4, maxWidth: 260 },
  card: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    padding: 14,
    marginBottom: 12,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tag: {
    backgroundColor: theme.colors.surfaceHighlight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.sm,
  },
  tagText: { ...theme.typography.mono, color: theme.colors.accentLight },
  timeTag: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  timeText: { ...theme.typography.caption, color: theme.colors.textMuted },
  reasonText: { ...theme.typography.body, color: theme.colors.textPrimary, marginTop: 10 },
  actionsRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  rejectBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    backgroundColor: theme.colors.dangerSurface,
    borderWidth: 1,
    borderColor: theme.colors.dangerBorder,
    borderRadius: theme.radius.sm,
  },
  rejectText: { ...theme.typography.caption, color: theme.colors.danger, fontWeight: '700' },
  approveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    backgroundColor: theme.colors.accent,
    borderRadius: theme.radius.sm,
  },
  approveText: { ...theme.typography.caption, color: '#ffffff', fontWeight: '700' },
});
