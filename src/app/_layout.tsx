import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppStoreProvider, useAppStore } from '@/store/AppStoreContext';
import { COLORS } from '@/theme/tokens';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppStoreProvider>
        <StatusBar style="dark" />
        <AppNavigation />
      </AppStoreProvider>
    </SafeAreaProvider>
  );
}

function AppNavigation() {
  const { currentUser, isHydrated } = useAppStore();
  const role = isHydrated && !currentUser?.isSuspended ? currentUser?.role : undefined;
  return (
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: COLORS.background },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="auth/login" />
          <Stack.Screen name="auth/register" />
          <Stack.Screen name="auth/recovery" />
          <Stack.Protected guard={role === 'client'}><Stack.Screen name="(client)" /></Stack.Protected>
          <Stack.Protected guard={role === 'driver'}><Stack.Screen name="(driver)" /></Stack.Protected>
          <Stack.Protected guard={role === 'admin' || role === 'logistics'}><Stack.Screen name="(admin)" /></Stack.Protected>
          <Stack.Protected guard={Boolean(role)}>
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
          </Stack.Protected>
        </Stack>
  );
}
