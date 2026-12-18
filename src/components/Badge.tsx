import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { RADIUS } from '@/theme/tokens';

interface BadgeProps {
  label: string;
  color: string;
  bg: string;
}

export const Badge: React.FC<BadgeProps> = ({ label, color, bg }) => (
  <View style={[styles.badge, { backgroundColor: bg }]}>
    <View style={[styles.dot, { backgroundColor: color }]} />
    <Text style={[styles.text, { color }]} numberOfLines={1}>
      {label}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    alignSelf: 'flex-start',
    gap: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  text: {
    fontSize: 12,
    fontWeight: '700',
  },
});
