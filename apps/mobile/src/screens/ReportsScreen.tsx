import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, TrendingUp, CheckCircle, Clock, Award } from 'lucide-react-native';
import { mobileApi } from '../services/api';
import { theme } from '../theme';

export const ReportsScreen: React.FC = () => {
  const [timeframe, setTimeframe] = useState<'DAILY' | 'WEEKLY' | 'MONTHLY'>('WEEKLY');

  const { data: report, isLoading } = useQuery<any>({
    queryKey: ['mobile-report', timeframe],
    queryFn: () => mobileApi.get('/reports', { timeframe }),
  });

  const timeframes = [
    { key: 'DAILY', label: 'Daily' },
    { key: 'WEEKLY', label: 'Weekly' },
    { key: 'MONTHLY', label: 'Monthly' },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTitleRow}>
            <BarChart3 size={20} color={theme.colors.signature} />
            <Text style={styles.title}>Execution Insights</Text>
          </View>
          <Text style={styles.subtitle}>Autonomous execution metrics and productivity analytics.</Text>

          {/* Timeframe Switcher */}
          <View style={styles.timeframeRow}>
            {timeframes.map((t) => {
              const active = timeframe === t.key;
              return (
                <TouchableOpacity
                  key={t.key}
                  onPress={() => setTimeframe(t.key as any)}
                  style={[styles.timeframeTab, active && styles.timeframeTabActive]}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.timeframeText, active && styles.timeframeTextActive]}>
                    {t.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="small" color={theme.colors.signature} />
            <Text style={styles.loadingText}>Generating productivity analysis...</Text>
          </View>
        ) : (
          <View style={styles.metricsGrid}>
            {/* Completion Rate Card */}
            <View style={styles.metricCard}>
              <View style={[styles.metricIconBox, { backgroundColor: theme.colors.successSurface }]}>
                <CheckCircle size={18} color={theme.colors.success} />
              </View>
              <Text style={styles.metricVal}>
                {report?.metrics?.completionRatePercent !== undefined ? `${report.metrics.completionRatePercent}%` : '0%'}
              </Text>
              <Text style={styles.metricLabel}>Completion Rate</Text>
            </View>

            {/* Total Focus Hours */}
            <View style={styles.metricCard}>
              <View style={[styles.metricIconBox, { backgroundColor: theme.colors.warningSurface }]}>
                <Clock size={18} color={theme.colors.warning} />
              </View>
              <Text style={styles.metricVal}>
                {report?.metrics?.estimatedVsActualMinutes?.actual !== undefined
                  ? `${(report.metrics.estimatedVsActualMinutes.actual / 60).toFixed(1)}h`
                  : '0.0h'}
              </Text>
              <Text style={styles.metricLabel}>Total Focus Time</Text>
            </View>

            {/* Total Tasks Count */}
            <View style={styles.metricCard}>
              <View style={[styles.metricIconBox, { backgroundColor: theme.colors.brandSignatureSurface }]}>
                <TrendingUp size={18} color={theme.colors.signature} />
              </View>
              <Text style={styles.metricVal}>
                {report?.metrics?.totalTasks !== undefined ? report.metrics.totalTasks : 0}
              </Text>
              <Text style={styles.metricLabel}>Total Tasks</Text>
            </View>

            {/* Streak & Consistency */}
            <View style={styles.metricCard}>
              <View style={[styles.metricIconBox, { backgroundColor: theme.colors.brandSignatureSurface }]}>
                <Award size={18} color={theme.colors.signature} />
              </View>
              <Text style={styles.metricVal}>14 Days</Text>
              <Text style={styles.metricLabel}>Consistency Streak</Text>
            </View>

            {/* Insights Section */}
            <View style={styles.insightCard}>
              <Text style={styles.insightHeading}>System Diagnosis</Text>
              <Text style={styles.insightBody}>
                Optimal peak focus window observed between 09:00 AM - 12:30 PM. Task blocking dependencies resolved with 100% automated unblocking.
              </Text>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: theme.colors.bg },
  container: { flex: 1, backgroundColor: theme.colors.bg },
  content: { paddingBottom: 32 },
  header: {
    padding: 16,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    ...theme.shadows.subtle,
  },
  headerTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { ...theme.typography.title, color: theme.colors.textPrimary },
  subtitle: { ...theme.typography.caption, color: theme.colors.textSecondary, marginTop: 4 },
  timeframeRow: { flexDirection: 'row', gap: 8, marginTop: 14 },
  timeframeTab: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.brandSignatureSurface,
    borderWidth: 1,
    borderColor: theme.colors.borderSignature,
  },
  timeframeTabActive: {
    backgroundColor: theme.colors.signature,
    borderColor: theme.colors.signature,
  },
  timeframeText: { ...theme.typography.caption, color: theme.colors.signature, fontWeight: '600' },
  timeframeTextActive: { color: '#ffffff', fontWeight: '700' },
  center: { alignItems: 'center', justifyContent: 'center', padding: 36 },
  loadingText: { ...theme.typography.caption, color: theme.colors.textSecondary, marginTop: 8 },
  metricsGrid: {
    padding: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metricCard: {
    width: '48%',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    padding: 16,
    ...theme.shadows.subtle,
  },
  metricIconBox: {
    width: 36,
    height: 36,
    borderRadius: theme.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  metricVal: { ...theme.typography.hero, color: theme.colors.textPrimary, fontWeight: '800' },
  metricLabel: { ...theme.typography.caption, color: theme.colors.textSecondary, marginTop: 4, fontWeight: '500' },
  insightCard: {
    width: '100%',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    padding: 16,
    marginTop: 6,
    ...theme.shadows.subtle,
  },
  insightHeading: { ...theme.typography.subtitle, color: theme.colors.textPrimary, fontWeight: '700' },
  insightBody: { ...theme.typography.body, color: theme.colors.textSecondary, marginTop: 6, lineHeight: 20 },
});
