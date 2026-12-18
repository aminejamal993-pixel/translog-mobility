import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppStoreProvider } from '@/store/AppStoreContext';
import { COLORS } from '@/theme/tokens';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppStoreProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: COLORS.background },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="auth/login" />
          <Stack.Screen name="auth/register" />
          <Stack.Screen name="(client)" />
          <Stack.Screen name="(driver)" />
          <Stack.Screen name="(admin)" />
          <Stack.Screen
            name="booking/[id]"
            options={{
              headerShown: true,
              title: 'Détails & Suivi',
              headerTintColor: COLORS.navy,
              headerStyle: { backgroundColor: COLORS.surface },
            }}
          />
          <Stack.Screen
            name="chat/[id]"
            options={{
              headerShown: true,
              title: 'Messagerie en direct',
              headerTintColor: COLORS.navy,
              headerStyle: { backgroundColor: COLORS.surface },
            }}
          />
        </Stack>
      </AppStoreProvider>
    </SafeAreaProvider>
  );
}
