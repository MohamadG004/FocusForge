import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, RADIUS, SPACING } from './theme';

interface Props {
  emoji: string;
  label: string;
  value: string;
}

/**
 * Small stats display card — emoji + label + big value.
 * Used on Dashboard and Stats screens.
 */
export default function StatCard({ emoji, label, value }: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.emoji}>{emoji}</Text>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    minHeight: 90,
    justifyContent: 'center',
  },
  emoji: { fontSize: 22, marginBottom: 4 },
  value: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  label: { fontSize: 11, color: COLORS.muted, marginTop: 2, textAlign: 'center' },
});
