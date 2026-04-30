import React from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { COLORS, RADIUS } from './theme';

interface Props {
  progress: number; // current XP within current level (0–total)
  total: number;    // XP needed per level (100)
}

/**
 * Animated XP progress bar.
 * Shows how far the user is through the current level.
 */
export default function XPBar({ progress, total }: Props) {
  const pct = Math.min(1, Math.max(0, progress / total));

  return (
    <View style={styles.track}>
      <View style={[styles.fill, { width: `${Math.round(pct * 100)}%` as any }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 10,
    backgroundColor: COLORS.border,
    borderRadius: RADIUS.sm,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.sm,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
  },
});
