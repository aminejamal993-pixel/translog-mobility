import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';
import { InteractiveMap } from '@/components/InteractiveMap';
import { useAppStore } from '@/store/AppStoreContext';
import { COLORS, RADIUS, SHADOWS } from '@/theme/tokens';
import { ServiceType } from '@/types/models';
import { formatMoney, SERVICE_META } from '@/utils/calculations';

export default function AdminDashboardScreen() {
  const router = useRouter();
  const {
    currentUser,
    bookings,
    drivers,
    payments,
    documents,
    complaints,
    users,
    vehicles,
  } = useAppStore();

  const totalRevenue = payments
    .filter((p) => p.status === 'paye')
    .reduce((s, p) => s + p.amountMad, 0);
  const totalCommissions = payments
    .filter((p) => p.status === 'paye')
    .reduce((s, p) => s + p.commissionMad, 0);
  const pendingDocsCount = documents.filter((d) => d.status === 'en_attente').length;
  const openComplaintsCount = complaints.filter((c) => c.status !== 'resolue').length;

  const services: ServiceType[] = ['voiture', 'moto', 'camion', 'demenagement'];
  const countsByService = services.map((s) => ({
    service: s,
    label: SERVICE_META[s].shortTitle,
    count: bookings.filter((b) => b.service === s).length,
    color: SERVICE_META[s].color,
  }));
  const maxCount = Math.max(1, ...countsByService.map((c) => c.count));

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>
              {currentUser?.role === 'logistics' ? 'Supervision Logistique' : 'Administration TransLog'}
            </Text>
            <Text style={styles.sub}>Tableau de bord temps réel & indicateurs clés</Text>
          </View>
          <View style={styles.rolePill}>
            <Text style={styles.roleText}>
              {currentUser?.role === 'logistics' ? 'LOGISTIQUE' : 'ADMIN'}
            </Text>
          </View>
        </View>

        {/* KPI Grid */}
        <View style={styles.kpiGrid}>
          <KpiCard label="Volume d’affaires" value={formatMoney(totalRevenue)} icon="cash" color="#10B981" />
          <KpiCard label="Commissions" value={formatMoney(totalCommissions)} icon="trending-up" color="#7C3AED" />
          <KpiCard label="Commandes" value={String(bookings.length)} icon="receipt" color="#2563EB" />
          <KpiCard
            label="Chauffeurs / Véhic."
            value={`${drivers.filter((d) => d.isOnline).length}/${drivers.length} • ${vehicles.length}`}
            icon="car"
            color="#F97316"
          />
        </View>

        {/* Alerts */}
        {(pendingDocsCount > 0 || openComplaintsCount > 0) && (
          <View style={styles.alertCard}>
            <Text style={styles.cardTitle}>Actions prioritaires</Text>
            {pendingDocsCount > 0 && (
              <Pressable style={styles.alertRow} onPress={() => router.push('/(admin)/operations')}>
                <Ionicons name="document-text" size={18} color={COLORS.warning} />
                <Text style={styles.alertText}>
                  {pendingDocsCount} document(s) chauffeur en attente de validation
                </Text>
                <Ionicons name="chevron-forward" size={16} color={COLORS.muted} />
              </Pressable>
            )}
            {openComplaintsCount > 0 && (
              <Pressable style={styles.alertRow} onPress={() => router.push('/(admin)/support')}>
                <Ionicons name="alert-circle" size={18} color={COLORS.danger} />
                <Text style={styles.alertText}>
                  {openComplaintsCount} réclamation(s) ouverte(s)
                </Text>
                <Ionicons name="chevron-forward" size={16} color={COLORS.muted} />
              </Pressable>
            )}
          </View>
        )}

        {/* SVG Chart: Réservations par service */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Statistiques par service</Text>
          <Svg width="100%" height={150} viewBox="0 0 320 150">
            {countsByService.map((item, idx) => {
              const barH = Math.max(14, (item.count / maxCount) * 85);
              const x = 26 + idx * 74;
              const y = 110 - barH;
              return (
                <React.Fragment key={item.service}>
                  <Rect x={x} y={y} width={44} height={barH} rx={8} fill={item.color} />
                  <SvgText
                    x={x + 22}
                    y={y - 6}
                    fontSize="12"
                    fontWeight="bold"
                    fill={COLORS.navy}
                    textAnchor="middle"
                  >
                    {item.count}
                  </SvgText>
                  <SvgText
                    x={x + 22}
                    y={132}
                    fontSize="11"
                    fill={COLORS.slate}
                    textAnchor="middle"
                  >
                    {item.label}
                  </SvgText>
                </React.Fragment>
              );
            })}
          </Svg>
        </View>

        {/* Live Fleet Supervision Map */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Carte de supervision flotte en direct</Text>
          <InteractiveMap
            origin={bookings[0]?.originCoord ?? { latitude: 33.5868, longitude: -7.6324 }}
            destination={bookings[0]?.destinationCoord}
            driverCoord={bookings[0]?.driverCurrentCoord}
            nearbyDrivers={drivers}
            service={bookings[0]?.service ?? 'voiture'}
            height={175}
          />
        </View>

        {/* System Summary */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Synthèse plateforme</Text>
          <Text style={styles.summaryLine}>• Utilisateurs enregistrés : {users.length}</Text>
          <Text style={styles.summaryLine}>
            • Chauffeurs vérifiés : {drivers.filter((d) => d.isVerified).length} / {drivers.length}
          </Text>
          <Text style={styles.summaryLine}>
            • Prestations terminées : {bookings.filter((b) => b.status === 'terminee').length}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const KpiCard: React.FC<{
  label: string;
  value: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
}> = ({ label, value, icon, color }) => (
  <View style={styles.kpiCard}>
    <View style={[styles.kpiIcon, { backgroundColor: `${color}1A` }]}>
      <Ionicons name={icon} size={18} color={color} />
    </View>
    <Text style={styles.kpiValue}>{value}</Text>
    <Text style={styles.kpiLabel}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  container: { padding: 16, gap: 14, paddingBottom: 32 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 21, fontWeight: '800', color: COLORS.navy },
  sub: { fontSize: 12, color: COLORS.muted },
  rolePill: {
    backgroundColor: '#F5F3FF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  roleText: { color: '#7C3AED', fontSize: 11, fontWeight: '800' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: {
    width: '48%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
    ...SHADOWS.sm,
  },
  kpiIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  kpiValue: { fontSize: 17, fontWeight: '900', color: COLORS.navy },
  kpiLabel: { fontSize: 12, color: COLORS.muted },
  alertCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: '#FDE68A',
    gap: 10,
  },
  alertRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  alertText: { flex: 1, fontSize: 13, fontWeight: '600', color: COLORS.navy },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  cardTitle: { fontSize: 15, fontWeight: '800', color: COLORS.navy },
  summaryLine: { fontSize: 13, color: COLORS.slate },
});
