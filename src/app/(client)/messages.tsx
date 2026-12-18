import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppStore } from '@/store/AppStoreContext';
import { COLORS, RADIUS, SHADOWS } from '@/theme/tokens';

export default function ClientMessagesScreen() {
  const router = useRouter();
  const {
    notifications,
    bookings,
    messages,
    markNotificationRead,
    markAllNotificationsRead,
  } = useAppStore();
  const [tab, setTab] = useState<'notifs' | 'chat'>('notifs');

  const chatBookings = bookings.filter((b) => b.driverId);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>Notifications & Messages</Text>
          {tab === 'notifs' && (
            <Pressable onPress={markAllNotificationsRead}>
              <Text style={styles.markAll}>Tout marquer lu</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.switcher}>
          <Pressable
            style={[styles.switchBtn, tab === 'notifs' && styles.switchActive]}
            onPress={() => setTab('notifs')}
          >
            <Text style={[styles.switchText, tab === 'notifs' && styles.switchTextActive]}>
              Notifications ({notifications.filter((n) => !n.read).length})
            </Text>
          </Pressable>
          <Pressable
            style={[styles.switchBtn, tab === 'chat' && styles.switchActive]}
            onPress={() => setTab('chat')}
          >
            <Text style={[styles.switchText, tab === 'chat' && styles.switchTextActive]}>
              Messagerie chauffeurs ({chatBookings.length})
            </Text>
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        {tab === 'notifs'
          ? notifications.map((n) => (
              <Pressable
                key={n.id}
                style={[styles.card, !n.read && styles.unreadCard]}
                onPress={() => {
                  markNotificationRead(n.id);
                  if (n.bookingId) router.push(`/booking/${n.bookingId}`);
                }}
              >
                <View style={styles.iconWrap}>
                  <Ionicons
                    name={n.type === 'promo' ? 'pricetag' : 'notifications'}
                    size={18}
                    color={COLORS.primaryLight}
                  />
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={styles.cardTitle}>{n.title}</Text>
                  <Text style={styles.cardBody}>{n.body}</Text>
                </View>
                {!n.read && <View style={styles.unreadDot} />}
              </Pressable>
            ))
          : chatBookings.map((b) => {
              const bMsgs = messages.filter((m) => m.bookingId === b.id);
              const last = bMsgs[bMsgs.length - 1];
              return (
                <Pressable
                  key={b.id}
                  style={styles.card}
                  onPress={() => router.push(`/chat/${b.id}`)}
                >
                  <View style={[styles.iconWrap, { backgroundColor: '#EFF6FF' }]}>
                    <Ionicons name="chatbubble-ellipses" size={18} color={COLORS.primaryLight} />
                  </View>
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={styles.cardTitle}>
                      {b.driverName} • {b.reference}
                    </Text>
                    <Text style={styles.cardBody} numberOfLines={1}>
                      {last ? last.text : 'Démarrer la discussion avec le chauffeur'}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={COLORS.muted} />
                </Pressable>
              );
            })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  header: { padding: 16, paddingBottom: 8, gap: 12 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.navy },
  markAll: { fontSize: 12, fontWeight: '700', color: COLORS.primaryLight },
  switcher: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.md,
    padding: 4,
    gap: 4,
  },
  switchBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: RADIUS.sm },
  switchActive: { backgroundColor: COLORS.surface, ...SHADOWS.sm },
  switchText: { fontSize: 12, fontWeight: '700', color: COLORS.muted },
  switchTextActive: { color: COLORS.navy },
  list: { padding: 16, gap: 10 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surface,
    padding: 14,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  unreadCard: { borderColor: COLORS.primaryLight, backgroundColor: '#F8FAFF' },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { fontSize: 14, fontWeight: '700', color: COLORS.navy },
  cardBody: { fontSize: 12, color: COLORS.muted },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.primaryLight },
});
