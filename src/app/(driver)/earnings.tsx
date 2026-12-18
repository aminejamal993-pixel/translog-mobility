import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BookingCard } from '@/components/BookingCard';
import { useAppStore } from '@/store/AppStoreContext';
import { COLORS, RADIUS, SHADOWS } from '@/theme/tokens';
import { formatMoney } from '@/utils/calculations';

export default function DriverEarningsScreen() {
  const router = useRouter();
  const {
    currentDriverProfile,
    bookings,
    reviews,
    loginAsDemoRole,
    logout,
  } = useAppStore();

  if (!currentDriverProfile) return null;

  const myHistory = bookings.filter(
    (b) => b.driverId === currentDriverProfile.id && b.status === 'terminee'
  );
  const myReviews = reviews.filter((r) => r.driverId === currentDriverProfile.id);
  const dailyGoalMad = 600;
  const recentNetMad = myHistory.reduce(
    (sum, b) => sum + (b.priceBreakdown.totalMad - b.priceBreakdown.commissionMad),
    0
  );
  const goalPct = Math.min(100, Math.round((recentNetMad / dailyGoalMad) * 100));

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Revenus, historique & avis</Text>

        {/* KPIs */}
        <View style={styles.kpiCard}>
          <View style={styles.kpiItem}>
            <Text style={styles.kpiVal}>{formatMoney(currentDriverProfile.totalEarningsMad)}</Text>
            <Text style={styles.kpiLbl}>Revenus nets cumulés</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.kpiItem}>
            <Text style={styles.kpiVal}>{currentDriverProfile.totalTrips}</Text>
            <Text style={styles.kpiLbl}>Courses réalisées</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.kpiItem}>
            <Text style={styles.kpiVal}>{currentDriverProfile.commissionRate}%</Text>
            <Text style={styles.kpiLbl}>Commission</Text>
          </View>
        </View>

        {/* Daily Goal Progress */}
        <View style={styles.goalCard}>
          <View style={styles.reviewHeader}>
            <Text style={styles.sectionTitle}>Objectif journalier ({formatMoney(dailyGoalMad)})</Text>
            <Text style={styles.goalPct}>{goalPct}%</Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${goalPct}%` }]} />
          </View>
          <Text style={styles.goalSub}>
            Revenu net récent : {formatMoney(recentNetMad)} • Détail par prestation ci-dessous
          </Text>
        </View>

        {/* Reviews */}
        <Text style={styles.sectionTitle}>Évaluations clients ({myReviews.length})</Text>
        {myReviews.map((rev) => (
          <View key={rev.id} style={styles.reviewCard}>
            <View style={styles.reviewHeader}>
              <Text style={styles.reviewer}>{rev.clientName}</Text>
              <Text style={styles.stars}>{'★'.repeat(rev.rating)}</Text>
            </View>
            <Text style={styles.comment}>{rev.comment}</Text>
          </View>
        ))}

        {/* Completed History */}
        <Text style={styles.sectionTitle}>Historique des prestations ({myHistory.length})</Text>
        {myHistory.map((b) => (
          <BookingCard
            key={b.id}
            booking={b}
            onPress={() => router.push(`/booking/${b.id}`)}
          />
        ))}

        {/* Role Switch */}
        <View style={styles.switchCard}>
          <Text style={styles.sectionTitle}>Navigation multi-acteurs</Text>
          <View style={styles.row}>
            <Pressable
              style={styles.switchBtn}
              onPress={() => {
                loginAsDemoRole('client');
                router.replace('/(client)');
              }}
            >
              <Text style={styles.switchText}>Mode Client</Text>
            </Pressable>
            <Pressable
              style={styles.switchBtn}
              onPress={() => {
                loginAsDemoRole('admin');
                router.replace('/(admin)');
              }}
            >
              <Text style={styles.switchText}>Mode Admin</Text>
            </Pressable>
          </View>
        </View>

        <Pressable
          style={styles.logoutBtn}
          onPress={() => {
            logout();
            router.replace('/');
          }}
        >
          <Ionicons name="log-out-outline" size={18} color={COLORS.navy} />
          <Text style={styles.logoutText}>Déconnexion</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  container: { padding: 16, gap: 14, paddingBottom: 32 },
  title: { fontSize: 21, fontWeight: '800', color: COLORS.navy },
  kpiCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.navy,
    borderRadius: RADIUS.lg,
    padding: 16,
    alignItems: 'center',
  },
  kpiItem: { flex: 1, alignItems: 'center', gap: 4 },
  kpiVal: { color: '#FFF', fontSize: 17, fontWeight: '900' },
  kpiLbl: { color: '#CBD5E1', fontSize: 11, textAlign: 'center' },
  divider: { width: 1, height: 34, backgroundColor: 'rgba(255,255,255,0.18)' },
  goalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
    ...SHADOWS.sm,
  },
  goalPct: { fontSize: 13, fontWeight: '900', color: '#F97316' },
  progressTrack: {
    height: 10,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.pill,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: '#F97316', borderRadius: RADIUS.pill },
  goalSub: { fontSize: 12, color: COLORS.muted },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.navy },
  reviewCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 4,
    ...SHADOWS.sm,
  },
  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  reviewer: { fontSize: 13, fontWeight: '700', color: COLORS.navy },
  stars: { color: '#F59E0B', fontSize: 13 },
  comment: { fontSize: 13, color: COLORS.slate },
  switchCard: {
    backgroundColor: COLORS.surface,
    padding: 14,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  row: { flexDirection: 'row', gap: 10 },
  switchBtn: {
    flex: 1,
    backgroundColor: COLORS.primarySoft,
    paddingVertical: 11,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  switchText: { color: COLORS.primary, fontWeight: '800', fontSize: 13 },
  logoutBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 13,
    borderRadius: RADIUS.md,
  },
  logoutText: { fontSize: 14, fontWeight: '700', color: COLORS.navy },
});
