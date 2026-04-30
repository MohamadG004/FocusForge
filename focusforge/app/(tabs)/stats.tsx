import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { BarChart } from 'react-native-chart-kit';
import dayjs from 'dayjs';
import { useStore } from '../../store/useStore';
import { fetchSessionsThisWeek, fetchDistractionsThisWeek } from '../../lib/helpers';
import StatCard from '../../components/StatCard';
import { COLORS, SPACING, RADIUS } from '../../components/theme';
import type { FocusSession } from '../../types';

const screenWidth = Dimensions.get('window').width;

export default function StatsScreen() {
  const { user, xp, level, streak } = useStore();
  const [sessions, setSessions] = useState<FocusSession[]>([]);
  const [distractionCount, setDistractionCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    loadStats();
  }, [user]);

  async function loadStats() {
    try {
      const [weekSessions, weekDistractions] = await Promise.all([
        fetchSessionsThisWeek(user!.id),
        fetchDistractionsThisWeek(user!.id),
      ]);
      setSessions(weekSessions);
      setDistractionCount(weekDistractions.length);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  // Build daily minutes data for the bar chart (last 7 days)
  const last7Days = Array.from({ length: 7 }, (_, i) =>
    dayjs().subtract(6 - i, 'day')
  );

  const dailyMinutes = last7Days.map((day) => {
    const daySessions = sessions.filter(
      (s) => dayjs(s.created_at).format('YYYY-MM-DD') === day.format('YYYY-MM-DD') && s.completed
    );
    return daySessions.reduce((acc, s) => acc + s.duration, 0);
  });

  const chartLabels = last7Days.map((d) => d.format('dd')); // Mon, Tue…

  const completedThisWeek = sessions.filter((s) => s.completed).length;
  const totalMinutesThisWeek = sessions.filter((s) => s.completed).reduce((acc, s) => acc + s.duration, 0);
  const avgMinutesPerSession =
    completedThisWeek > 0 ? Math.round(totalMinutesThisWeek / completedThisWeek) : 0;

  const chartData = {
    labels: chartLabels,
    datasets: [{ data: dailyMinutes.length > 0 ? dailyMinutes : [0] }],
  };

  const chartConfig = {
    backgroundGradientFrom: COLORS.surface,
    backgroundGradientTo: COLORS.surface,
    color: (opacity = 1) => `rgba(124, 92, 252, ${opacity})`,
    labelColor: () => COLORS.muted,
    barPercentage: 0.6,
    decimalPlaces: 0,
    propsForBackgroundLines: { stroke: COLORS.border },
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Your Stats</Text>

      {loading ? (
        <ActivityIndicator color={COLORS.primary} style={{ marginTop: 40 }} />
      ) : (
        <>
          {/* Overview cards */}
          <View style={styles.cardsRow}>
            <StatCard emoji="⭐" label="Total XP" value={String(xp)} />
            <StatCard emoji="🏆" label="Level" value={String(level)} />
          </View>
          <View style={styles.cardsRow}>
            <StatCard emoji="🔥" label="Streak" value={`${streak}d`} />
            <StatCard emoji="✅" label="This Week" value={`${completedThisWeek} sessions`} />
          </View>
          <View style={styles.cardsRow}>
            <StatCard emoji="⏱️" label="Week Focus" value={`${totalMinutesThisWeek}m`} />
            <StatCard emoji="😵" label="Distractions" value={String(distractionCount)} />
          </View>

          {/* Bar chart — daily focus minutes */}
          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>Daily Focus (minutes)</Text>
            <BarChart
              data={chartData}
              width={screenWidth - SPACING.lg * 2 - SPACING.md * 2}
              height={200}
              yAxisLabel=""
              yAxisSuffix="m"
              chartConfig={chartConfig}
              style={styles.chart}
              fromZero
              showValuesOnTopOfBars
            />
          </View>

          {/* Insights */}
          <View style={styles.insightsCard}>
            <Text style={styles.insightsTitle}>📈 Insights</Text>
            <InsightRow label="Avg session length" value={`${avgMinutesPerSession} min`} />
            <InsightRow label="Best day (this week)" value={getBestDay(last7Days, dailyMinutes)} />
            <InsightRow
              label="Distraction rate"
              value={
                completedThisWeek > 0
                  ? `${((distractionCount / completedThisWeek) * 100).toFixed(0)}% of sessions`
                  : 'N/A'
              }
            />
            <InsightRow
              label="XP to next level"
              value={`${100 - (xp % 100)} XP`}
            />
          </View>
        </>
      )}
    </ScrollView>
  );
}

function InsightRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={insightStyles.row}>
      <Text style={insightStyles.label}>{label}</Text>
      <Text style={insightStyles.value}>{value}</Text>
    </View>
  );
}

const insightStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  label: { color: COLORS.textSecondary, fontSize: 14 },
  value: { color: COLORS.text, fontSize: 14, fontWeight: '600' },
});

function getBestDay(days: dayjs.Dayjs[], minutes: number[]): string {
  if (minutes.every((m) => m === 0)) return 'No sessions yet';
  const maxIdx = minutes.indexOf(Math.max(...minutes));
  return `${days[maxIdx].format('dddd')} (${minutes[maxIdx]}m)`;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.lg, paddingTop: 60, paddingBottom: 100 },
  heading: { fontSize: 28, fontWeight: '800', color: COLORS.text, marginBottom: SPACING.lg },
  cardsRow: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.sm },
  chartCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginTop: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chartTitle: { color: COLORS.text, fontSize: 15, fontWeight: '700', marginBottom: SPACING.sm },
  chart: { borderRadius: RADIUS.md },
  insightsCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  insightsTitle: { color: COLORS.text, fontSize: 15, fontWeight: '700', marginBottom: SPACING.sm },
});
