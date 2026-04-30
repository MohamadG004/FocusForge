import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { useStore } from '../../store/useStore';
import {
  fetchTasks,
  createTask,
  updateTask as updateTaskAPI,
  deleteTask,
} from '../../lib/helpers';
import { COLORS, SPACING, RADIUS } from '../../components/theme';
import type { Task } from '../../types';

export default function TasksScreen() {
  const { user, tasks, setTasks, addTask, updateTask, removeTask } = useStore();

  const [newTitle, setNewTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  // Edit modal state
  const [editTask, setEditTask] = useState<Task | null>(null);
  const [editTitle, setEditTitle] = useState('');

  useEffect(() => {
    loadTasks();
  }, []);

  async function loadTasks() {
    if (!user) return;
    try {
      const data = await fetchTasks(user.id);
      setTasks(data);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleAdd() {
    const title = newTitle.trim();
    if (!title || !user) return;
    try {
      setAdding(true);
      const task = await createTask(user.id, title);
      addTask(task);
      setNewTitle('');
    } catch (e: any) {
      Alert.alert('Error adding task', e.message);
    } finally {
      setAdding(false);
    }
  }

  async function handleToggleComplete(task: Task) {
    try {
      const updated = await updateTaskAPI(task.id, { completed: !task.completed });
      updateTask(updated);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  }

  async function handleDelete(id: string) {
    Alert.alert('Delete Task', 'Are you sure you want to delete this task?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteTask(id);
            removeTask(id);
          } catch (e: any) {
            Alert.alert('Error', e.message);
          }
        },
      },
    ]);
  }

  async function handleEdit() {
    if (!editTask || !editTitle.trim()) return;
    try {
      const updated = await updateTaskAPI(editTask.id, { title: editTitle.trim() });
      updateTask(updated);
      setEditTask(null);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  }

  const pending = tasks.filter((t) => !t.completed);
  const completed = tasks.filter((t) => t.completed);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.heading}>Tasks</Text>
        <Text style={styles.subheading}>
          {pending.length} pending · {completed.length} done
        </Text>
      </View>

      {/* Add Task Input */}
      <View style={styles.addRow}>
        <TextInput
          style={styles.input}
          placeholder="Add a new task…"
          placeholderTextColor={COLORS.muted}
          value={newTitle}
          onChangeText={setNewTitle}
          onSubmitEditing={handleAdd}
          returnKeyType="done"
        />
        <TouchableOpacity style={styles.addBtn} onPress={handleAdd} disabled={adding}>
          {adding ? <ActivityIndicator color="#fff" /> : <Text style={styles.addBtnText}>+</Text>}
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color={COLORS.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={[...pending, ...completed]}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <TaskRow
              task={item}
              onToggle={() => handleToggleComplete(item)}
              onDelete={() => handleDelete(item.id)}
              onEdit={() => {
                setEditTask(item);
                setEditTitle(item.title);
              }}
            />
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyEmoji}>📋</Text>
              <Text style={styles.emptyText}>No tasks yet. Add one above!</Text>
            </View>
          }
          ItemSeparatorComponent={() => <View style={{ height: SPACING.sm }} />}
        />
      )}

      {/* Edit Modal */}
      <Modal visible={!!editTask} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Edit Task</Text>
            <TextInput
              style={styles.modalInput}
              value={editTitle}
              onChangeText={setEditTitle}
              autoFocus
              placeholderTextColor={COLORS.muted}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setEditTask(null)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSaveBtn} onPress={handleEdit}>
                <Text style={styles.modalSaveText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ── Task Row Component ─────────────────────────────────────────

function TaskRow({
  task,
  onToggle,
  onDelete,
  onEdit,
}: {
  task: Task;
  onToggle: () => void;
  onDelete: () => void;
  onEdit: () => void;
}) {
  return (
    <View style={[rowStyles.container, task.completed && rowStyles.completedContainer]}>
      {/* Checkbox */}
      <TouchableOpacity style={rowStyles.checkbox} onPress={onToggle}>
        <View style={[rowStyles.checkboxInner, task.completed && rowStyles.checkboxChecked]}>
          {task.completed && <Text style={rowStyles.checkmark}>✓</Text>}
        </View>
      </TouchableOpacity>

      {/* Title */}
      <Text style={[rowStyles.title, task.completed && rowStyles.titleCompleted]} numberOfLines={2}>
        {task.title}
      </Text>

      {/* Actions */}
      <View style={rowStyles.actions}>
        {!task.completed && (
          <TouchableOpacity style={rowStyles.editBtn} onPress={onEdit}>
            <Text style={rowStyles.editText}>✏️</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={rowStyles.deleteBtn} onPress={onDelete}>
          <Text style={rowStyles.deleteText}>🗑️</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const rowStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.sm,
  },
  completedContainer: { opacity: 0.55 },
  checkbox: { padding: 2 },
  checkboxInner: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.muted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: { backgroundColor: COLORS.success, borderColor: COLORS.success },
  checkmark: { color: '#fff', fontSize: 13, fontWeight: '800' },
  title: { flex: 1, color: COLORS.text, fontSize: 15 },
  titleCompleted: { textDecorationLine: 'line-through', color: COLORS.muted },
  actions: { flexDirection: 'row', gap: SPACING.xs },
  editBtn: { padding: 4 },
  editText: { fontSize: 16 },
  deleteBtn: { padding: 4 },
  deleteText: { fontSize: 16 },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { paddingHorizontal: SPACING.lg, paddingTop: 60, paddingBottom: SPACING.md },
  heading: { fontSize: 28, fontWeight: '800', color: COLORS.text },
  subheading: { color: COLORS.muted, fontSize: 13, marginTop: 2 },
  addRow: { flexDirection: 'row', paddingHorizontal: SPACING.lg, gap: SPACING.sm, marginBottom: SPACING.md },
  input: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    color: COLORS.text,
    fontSize: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  addBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    width: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnText: { color: '#fff', fontSize: 28, fontWeight: '300', lineHeight: 36 },
  listContent: { paddingHorizontal: SPACING.lg, paddingBottom: 100 },
  empty: { alignItems: 'center', marginTop: 60 },
  emptyEmoji: { fontSize: 48, marginBottom: SPACING.md },
  emptyText: { color: COLORS.muted, fontSize: 15 },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' },
  modalBox: { backgroundColor: COLORS.surface, borderRadius: RADIUS.xl, padding: SPACING.lg, width: '85%', borderWidth: 1, borderColor: COLORS.border },
  modalTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginBottom: SPACING.md },
  modalInput: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    color: COLORS.text,
    fontSize: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  modalActions: { flexDirection: 'row', gap: SPACING.sm },
  modalCancelBtn: { flex: 1, padding: SPACING.md, alignItems: 'center', borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.border },
  modalCancelText: { color: COLORS.muted },
  modalSaveBtn: { flex: 1, backgroundColor: COLORS.primary, padding: SPACING.md, alignItems: 'center', borderRadius: RADIUS.md },
  modalSaveText: { color: '#fff', fontWeight: '700' },
});
