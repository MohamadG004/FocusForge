import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  Alert,
  TextInput,
  FlatList,
} from 'react-native';
import { useStore } from '../../store/useStore';
import {
  insertFocusSession,
  insertDistraction,
  awardXP,
  fetchUserStats,
  fetchTasks,
} from '../../lib/helpers';
import { COLORS, SPACING, RADIUS } from '../../components/theme';
import type { ActiveSession, Task } from '../../types';

const PRESETS = [
  { label: '25 min', seconds: 25 * 60 },
  { label: '50 min', seconds: 50 * 60 },
];

export default function FocusScreen() {
  const { user, xp, level, streak, lastActiveDate, activeSession, setActiveSession, updateActiveSession, setStats, tasks, setTasks } = useStore();

  // Interval ref for the countdown
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Local UI state
  const [taskModalVisible, setTaskModalVisible] = useState(false);
  const [completedSessionId, setCompletedSessionId] = useState<string | null>(null);

  // Load tasks when screen mounts
  useEffect(() => {
    if (user && tasks.length === 0) {
      fetchTasks(user.id).then(setTasks).catch(console.error);
    }
  }, [user]);

  // ── Timer tick ────────────────────────────────────────────────
  useEffect(() => {
    if (activeSession?.status === 'running') {
      intervalRef.current = setInterval(() => {
        updateActiveSession({ remaining: Math.max(0, (activeSession.remaining ?? 0) - 1) });
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [activeSession?.status, activeSession?.remaining]);

  // ── Auto-complete when timer hits 0 ──────────────────────────
  useEffect(() => {
    if (activeSession?.status === 'running' && activeSession.remaining === 0) {
      handleComplete();
    }
  }, [activeSession?.remaining]);

  // ── Controls ──────────────────────────────────────────────────
  function startSession(seconds: number) {
    const session: ActiveSession = {
      taskId: null,
      taskTitle: null,
      duration: seconds,
      remaining: seconds,
      status: 'running',
      distractionCount: 0,
      startedAt: new Date().toISOString(),
    };
    setActiveSession(session);
  }

  function togglePause() {
    if (!activeSession) return;
    updateActiveSession({
      status: activeSession.status === 'running' ? 'paused' : 'running',
    });
  }

  function resetSession() {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setActiveSession(null);
  }

  function logDistraction() {
    if (!activeSession) return;
    updateActiveSession({ distractionCount: activeSession.distractionCount + 1 });
    Alert.alert('Distraction logged', 'Stay strong! -XP bonus risk.');
  }

  async function handleComplete() {
    if (!activeSession || !user) return;
    if (intervalRef.current) clearInterval(intervalRef.current);
    updateActiveSession({ status: 'completed' });

    try {
      const durationMinutes = Math.round((activeSession.duration - activeSession.remaining) / 60);
      // Save the session
      const session = await insertFocusSession(
        user.id,
        activeSession.taskId,
        Math.max(1, durationMinutes),
        true
      );
      setCompletedSessionId(session.id);

      // Log distractions if any
      if (activeSession.distractionCount > 0) {
        for (let i = 0; i < activeSession.distractionCount; i++) {
          await insertDistraction(session.id, 'general');
        }
      }

      // Award XP
      const currentStats = await fetchUserStats(user.id);
      if (currentStats) {
        const updatedStats = await awardXP(user.id, currentStats, activeSession.distractionCount);
        setStats({
          xp: updatedStats.xp,
          level: updatedStats.level,
          streak: updatedStats.streak,
          lastActiveDate: updatedStats.last_active_date,
        });

        const earned = 10 + (activeSession.distractionCount === 0 ? 5 : 0);
        Alert.alert(
          '🎉 Session Complete!',
          `You earned +${earned} XP${activeSession.distractionCount === 0 ? ' (including +5 no-distraction bonus!)' : ''}`,
          [{ text: 'Awesome!', onPress: () => setActiveSession(null) }]
        );
      }
    } catch (err: any) {
      Alert.alert('Error saving session', err.message);
      setActiveSession(null);
    }
  }

  // ── Helpers ───────────────────────────────────────────────────
  function formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  const progress = activeSession
    ? 1 - activeSession.remaining / activeSession.duration
    : 0;

  // ── Render ────────────────────────────────────────────────────
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Focus Timer</Text>

      {/* Timer Display */}
      <View style={styles.timerCard}>
        {/* Circular progress indicator */}
        <View style={styles.timerRing}>
          <Text style={styles.timerText}>
            {activeSession ? formatTime(activeSession.remaining) : '25:00'}
          </Text>
          <Text style={styles.timerStatus}>
            {!activeSession ? 'Ready' : activeSession.status === 'running' ? '● Recording' : activeSession.status === 'paused' ? '⏸ Paused' : '✓ Done'}
          </Text>
        </View>

        {/* Progress bar */}
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${Math.round(progress * 100)}%` as any }]} />
        </View>

        {/* Task selection */}
        <TouchableOpacity
          style={styles.taskSelector}
          onPress={() => setTaskModalVisible(true)}
          disabled={activeSession?.status === 'running'}
        >
          <Text style={styles.taskSelectorText}>
            {activeSession?.taskTitle ?? '+ Select a task (optional)'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Controls */}
      {!activeSession ? (
        <View style={styles.presetsRow}>
          {PRESETS.map((p) => (
            <TouchableOpacity
              key={p.label}
              style={styles.presetBtn}
              onPress={() => startSession(p.seconds)}
            >
              <Text style={styles.presetText}>{p.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : (
        <View style={styles.controls}>
          <TouchableOpacity style={styles.controlBtn} onPress={togglePause}>
            <Text style={styles.controlBtnText}>
              {activeSession.status === 'running' ? '⏸  Pause' : '▶  Resume'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.controlBtn, styles.controlBtnSecondary]} onPress={resetSession}>
            <Text style={[styles.controlBtnText, { color: COLORS.muted }]}>↺  Reset</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Distraction button — visible while running */}
      {activeSession?.status === 'running' && (
        <TouchableOpacity style={styles.distractionBtn} onPress={logDistraction}>
          <Text style={styles.distractionBtnText}>
            😵  Log Distraction ({activeSession.distractionCount})
          </Text>
        </TouchableOpacity>
      )}

      {/* Finish early */}
      {activeSession && activeSession.status !== 'completed' && (
        <TouchableOpacity style={styles.finishBtn} onPress={handleComplete}>
          <Text style={styles.finishBtnText}>✓  Finish Early</Text>
        </TouchableOpacity>
      )}

      {/* Task Selection Modal */}
      <Modal visible={taskModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Select Task</Text>
            <FlatList
              data={tasks.filter((t) => !t.completed)}
              keyExtractor={(t) => t.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.taskItem}
                  onPress={() => {
                    updateActiveSession({ taskId: item.id, taskTitle: item.title });
                    setTaskModalVisible(false);
                  }}
                >
                  <Text style={styles.taskItemText}>{item.title}</Text>
                </TouchableOpacity>
              )}
              ListEmptyComponent={
                <Text style={styles.emptyText}>No open tasks. Add tasks on the Tasks tab!</Text>
              }
            />
            <TouchableOpacity
              style={styles.modalClose}
              onPress={() => {
                // Clear task selection
                updateActiveSession({ taskId: null, taskTitle: null });
                setTaskModalVisible(false);
              }}
            >
              <Text style={styles.modalCloseText}>Clear & Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.lg, paddingTop: 60, paddingBottom: 100 },
  heading: { fontSize: 28, fontWeight: '800', color: COLORS.text, marginBottom: SPACING.lg },
  timerCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.lg,
  },
  timerRing: {
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 4,
    borderColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.md,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
  timerText: { fontSize: 48, fontWeight: '800', color: COLORS.text, letterSpacing: 2 },
  timerStatus: { fontSize: 13, color: COLORS.muted, marginTop: 4 },
  progressTrack: { width: '100%', height: 6, backgroundColor: COLORS.border, borderRadius: 3, marginBottom: SPACING.md },
  progressFill: { height: 6, backgroundColor: COLORS.primary, borderRadius: 3 },
  taskSelector: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.md,
    padding: 12,
    width: '100%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
  },
  taskSelectorText: { color: COLORS.muted, fontSize: 14 },
  presetsRow: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.md },
  presetBtn: {
    flex: 1,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  presetText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  controls: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.md },
  controlBtn: {
    flex: 1,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    alignItems: 'center',
  },
  controlBtnSecondary: { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
  controlBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  distractionBtn: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.accent,
  },
  distractionBtnText: { color: COLORS.accent, fontWeight: '600' },
  finishBtn: {
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.success,
    marginBottom: SPACING.sm,
  },
  finishBtnText: { color: COLORS.success, fontWeight: '600' },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: SPACING.lg,
    maxHeight: '70%',
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginBottom: SPACING.md },
  taskItem: {
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceAlt,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  taskItemText: { color: COLORS.text, fontSize: 15 },
  emptyText: { color: COLORS.muted, textAlign: 'center', marginTop: 20 },
  modalClose: {
    marginTop: SPACING.md,
    padding: SPACING.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
  },
  modalCloseText: { color: COLORS.muted },
});
