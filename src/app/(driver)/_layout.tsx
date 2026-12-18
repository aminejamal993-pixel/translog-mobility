import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { COLORS } from '@/theme/tokens';

export default function DriverTabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#F97316',
        tabBarInactiveTintColor: COLORS.muted,
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Demandes',
          tabBarIcon: ({ color, size }) => <Ionicons name="flash" size={size} color={color as string} />,
        }}
      />
      <Tabs.Screen
        name="active"
        options={{
          title: 'Prestation',
          tabBarIcon: ({ color, size }) => <Ionicons name="navigate" size={size} color={color as string} />,
        }}
      />
      <Tabs.Screen
        name="fleet"
        options={{
          title: 'Véhicules',
          tabBarIcon: ({ color, size }) => <Ionicons name="car" size={size} color={color as string} />,
        }}
      />
      <Tabs.Screen
        name="earnings"
        options={{
          title: 'Revenus',
          tabBarIcon: ({ color, size }) => <Ionicons name="wallet" size={size} color={color as string} />,
        }}
      />
    </Tabs>
  );
}
