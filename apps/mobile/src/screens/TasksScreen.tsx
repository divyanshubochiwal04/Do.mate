import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, Plus } from 'lucide-react-native';
import { mobileApi } from '../services/api';
import { Task, TaskPriority, TaskStatus } from '@domate/types';
import { PaginatedResult } from '@domate/utils';
import { theme } from '../theme';
import { TaskCard } from '../components/TaskCard';
import { CreateTaskModal } from '../components/CreateTaskModal';

type StatusFilter = 'ALL' | 'TODO' | 'IN_PROGRESS' | 'COMPLETED';

const FILTER_TABS: Array<{ key: StatusFilter; label: string }> = [
  { key: 'ALL', label: 'All Tasks' },
  { key: 'TODO', label: 'To Do' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'COMPLETED', label: 'Done' },
];

export const TasksScreen: React.FC = () => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newPriority, setNewPriority] = useState<TaskPriority>(TaskPriority.MEDIUM);
  const [newMinutes, setNewMinutes] = useState('30');
  const queryClient = useQueryClient();

  const { data: tasksData, isLoading } = useQuery<PaginatedResult<Task>>({
    queryKey: ['mobile-tasks', search, statusFilter],
    queryFn: () => {
      const params: Record<string, any> = { search, limit: 50 };
      if (statusFilter !== 'ALL') params.status = statusFilter;
      return mobileApi.get<PaginatedResult<Task>>('/tasks', params);
    },
  });

  const createMutation = useMutation({
    mutationFn: (dto: { title: string; description?: string; priority: TaskPriority; estimatedDurationMinutes: number }) =>
      mobileApi.post<Task>('/tasks', dto),
    onSuccess: () => {
      setIsModalOpen(false);
      setNewTitle(''); setNewDescription(''); setNewMinutes('30');
      queryClient.invalidateQueries({ queryKey: ['mobile-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['mobile-today'] });
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: TaskStatus }) =>
      mobileApi.patch<Task>(`/tasks/${id}`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mobile-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['mobile-today'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => mobileApi.delete(`/tasks/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mobile-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['mobile-today'] });
    },
  });

  const tasks = tasksData?.data || [];

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <Text style={styles.title}>Task Backlog</Text>
            <TouchableOpacity
              onPress={() => setIsModalOpen(true)}
              style={styles.addBtn}
              activeOpacity={0.8}
            >
              <Plus size={15} color={theme.colors.textInverse} />
              <Text style={styles.addBtnText}>New Task</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.searchBox}>
            <Search size={15} color={theme.colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              value={search}
              onChangeText={setSearch}
              placeholder="Search tasks..."
              placeholderTextColor={theme.colors.textMuted}
            />
          </View>

          <View style={styles.filterRow}>
            {FILTER_TABS.map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  onPress={() => setStatusFilter(tab.key)}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.filterText, active && styles.filterTextActive]}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* List */}
        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="small" color={theme.colors.signature} />
            <Text style={styles.loadingText}>Fetching tasks...</Text>
          </View>
        ) : (
          <FlatList
            data={tasks}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            ListEmptyComponent={
              <View style={styles.center}>
                <Text style={styles.emptyTitle}>No tasks found</Text>
                <Text style={styles.emptySub}>Tap "+ New Task" to create your first item.</Text>
              </View>
            }
            renderItem={({ item }) => (
              <TaskCard
                task={item}
                onToggleComplete={(id, isDone) =>
                  updateStatusMutation.mutate({ id, status: isDone ? TaskStatus.TODO : TaskStatus.COMPLETED })
                }
                onStartProgress={(id) =>
                  updateStatusMutation.mutate({ id, status: TaskStatus.IN_PROGRESS })
                }
                onDelete={(id) => deleteMutation.mutate(id)}
              />
            )}
          />
        )}
      </View>

      <CreateTaskModal
        visible={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={() => {
          if (!newTitle.trim() || createMutation.isPending) return;
          createMutation.mutate({
            title: newTitle.trim(),
            description: newDescription.trim() || undefined,
            priority: newPriority,
            estimatedDurationMinutes: parseInt(newMinutes, 10) || 30,
          });
        }}
        title={newTitle}
        setTitle={setNewTitle}
        description={newDescription}
        setDescription={setNewDescription}
        priority={newPriority}
        setPriority={setNewPriority}
        minutes={newMinutes}
        setMinutes={setNewMinutes}
        isPending={createMutation.isPending}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.bg },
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.signature,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: theme.radius.sm,
  },
  addBtnText: { ...theme.typography.caption, color: theme.colors.textInverse, fontWeight: '700' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.colors.surfaceMuted,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    borderRadius: theme.radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 12,
  },
  searchInput: { flex: 1, color: theme.colors.textPrimary, fontSize: 13, padding: 0 },
  filterRow: { flexDirection: 'row', gap: 6, marginTop: 12 },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.brandSignatureSurface,
    borderWidth: 1,
    borderColor: theme.colors.borderSignature,
  },
  filterChipActive: { backgroundColor: theme.colors.signature, borderColor: theme.colors.signature },
  filterText: { ...theme.typography.caption, color: theme.colors.signature, fontWeight: '600', fontSize: 11 },
  filterTextActive: { color: theme.colors.textInverse, fontWeight: '700' },
  list: { padding: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  loadingText: { ...theme.typography.caption, color: theme.colors.textSecondary, marginTop: 8 },
  emptyTitle: { ...theme.typography.title, color: theme.colors.textPrimary },
  emptySub: { ...theme.typography.caption, color: theme.colors.textSecondary, marginTop: 4 },
});
