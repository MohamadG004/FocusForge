import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useStore } from '../../store/useStore';
import { fetchSessionsToday } from '../../lib/helpers';
import { signOut } from '../../lib/helpers';
import XPBar from '../../components/XPBar';
import StatCard from '../../components/StatCard';
import { COLORS, SPACING, RADIUS } from '../../components/theme';

export default function DashboardScreen() {
  const router = useRouter();
  const { user, xp, level, streak } = useStore();

  const [todayMinutes, setTodayMinutes] = useState(0);
  const [completedToday, setCompletedToday] = useState(0);
  const [loading, setLoading] = useState(true);

  // Calculate XP needed to reach next level
  const xpForCurrentLevel = level * 100;
  const xpForNextLevel = (level + 1) * 100;
  const xpProgress = xp - xpForCurrentLevel;
  const xpNeeded = xpForNextLevel - xpForCurrentLevel; // always 100

  useEffect(() => {
    if (!user) return;
    loadTodayData();
  }, [user]);

  async function loadTodayData() {
    try {
      const sessions = await fetchSessionsToday(user!.id);
      const completed = sessions.filter((s) => s.completed);
      setCompletedToday(completed.length);
      const totalMins = completed.reduce((acc, s) => acc + s.duration, 0);
      setTodayMinutes(totalMins);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    await signOut();
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Good {getTimeOfDay()},</Text>
          <Text style={styles.email}>{user?.email?.split('@')[0]}</Text>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      {/* Level & XP */}
      <View style={styles.card}>
        <View style={styles.levelRow}>
          <Text style={styles.levelBadge}>Level {level}</Text>
          <Text style={styles.xpText}>{xp} XP total</Text>
        </View>
        <XPBar progress={xpProgress} total={xpNeeded} />
        <Text style={styles.xpCaption}>
          {xpProgress} / {xpNeeded} XP to Level {level + 1}
        </Text>
      </View>

      {/* Stats Row */}
      {loading ? (
        <ActivityIndicator color={COLORS.primary} style={{ marginTop: 20 }} />
      ) : (
        <View style={styles.statsRow}>
          <StatCard emoji="⏱️" label="Today's Focus" value={`${todayMinutes}m`} />
          <StatCard emoji="🔥" label="Streak" value={`${streak} days`} />
          <StatCard emoji="✅" label="Sessions" value={String(completedToday)} />
        </View>
      )}

      {/* Start Focus CTA */}
      <TouchableOpacity
        style={styles.ctaButton}
        onPress={() => router.push('/(tabs)/focus')}
        activeOpacity={0.85}
      >
        <Text style={styles.ctaEmoji}>⚡</Text>
        <Text style={styles.ctaText}>Start Focus Session</Text>
      </TouchableOpacity>

      {/* Tips */}
      <View style={styles.tipCard}>
        <Text style={styles.tipTitle}>💡 Tip of the day</Text>
        <Text style={styles.tipBody}>
          Complete a session without distractions to earn a +5 XP bonus. Stay in the zone!
        </Text>
      </View>
    </ScrollView>
  );
}

function getTimeOfDay(): string {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.lg, paddingTop: 60, paddingBottom: 100 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: SPACING.lg },
  greeting: { fontSize: 14, color: COLORS.muted },
  email: { fontSize: 22, fontWeight: '800', color: COLORS.text, marginTop: 2 },
  logoutBtn: { backgroundColor: COLORS.surface, borderRadius: RADIUS.sm, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: COLORS.border },
  logoutText: { color: COLORS.muted, fontSize: 13 },
  card: { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.md, borderWidth: 1, borderColor: COLORS.border },
  levelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  levelBadge: { backgroundColor: COLORS.primary, color: '#fff', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 100, fontSize: 13, fontWeight: '700' },
  xpText: { color: COLORS.textSecondary, fontSize: 13 },
  xpCaption: { color: COLORS.muted, fontSize: 12, marginTop: 6, textAlign: 'right' },
  statsRow: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.md },
  ctaButton: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginBottom: SPACING.md,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  ctaEmoji: { fontSize: 22 },
  ctaText: { color: '#fff', fontSize: 18, fontWeight: '800' },
  tipCard: { backgroundColor: COLORS.surfaceAlt, borderRadius: RADIUS.lg, padding: SPACING.md, borderWidth: 1, borderColor: COLORS.border },
  tipTitle: { color: COLORS.primary, fontWeight: '700', marginBottom: 6 },
  tipBody: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 20 },
});
