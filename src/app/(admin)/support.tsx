import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Badge } from '@/components/Badge';
import { useAppStore } from '@/store/AppStoreContext';
import { COLORS, RADIUS, SHADOWS } from '@/theme/tokens';
import { shareText, showAlert } from '@/utils/alerts';
import { formatMoney } from '@/utils/calculations';

export default function AdminSupportScreen() {
  const router = useRouter();
  const {
    bookings,
    payments,
    complaints,
    invoices,
    resolveComplaint,
    loginAsDemoRole,
    logout,
    resetDemoData,
  } = useAppStore();

  const handleExportReport = () => {
    const totalRev = payments
      .filter((p) => p.status === 'paye')
      .reduce((s, p) => s + p.amountMad, 0);
    const totalCom = payments
      .filter((p) => p.status === 'paye')
      .reduce((s, p) => s + p.commissionMad, 0);
    const summary = [
      `RAPPORT D'ACTIVITÉ TRANSLOG`,
      `Commandes totales : ${bookings.length}`,
      `Terminées : ${bookings.filter((b) => b.status === 'terminee').length}`,
      `Volume d'affaires : ${formatMoney(totalRev)}`,
      `Commissions plateforme : ${formatMoney(totalCom)}`,
      `Factures émises : ${invoices.length}`,
      `Réclamations ouvertes : ${complaints.filter((c) => c.status !== 'resolue').length}`,
    ].join('\n');
    shareText('Rapport TransLog', summary);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Réclamations & Rapports</Text>

        {complaints.map((c) => (
          <View key={c.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>
                {c.subject} ({c.bookingRef})
              </Text>
              <Badge
                label={c.status}
                color={c.status === 'resolue' ? COLORS.success : COLORS.danger}
                bg={c.status === 'resolue' ? COLORS.successSoft : COLORS.dangerSoft}
              />
            </View>
            <Text style={styles.meta}>Par : {c.userName}</Text>
            <Text style={styles.desc}>{c.description}</Text>
            {c.status !== 'resolue' && (
              <Pressable
                style={styles.resolveBtn}
                onPress={() =>
                  resolveComplaint(c.id, 'resolue', 'Traitée par le support TransLog')
                }
              >
                <Text style={styles.resolveText}>Marquer comme résolue</Text>
              </Pressable>
            )}
          </View>
        ))}

        {/* Facturation / Rapports */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Factures & Rapport d’activité ({invoices.length})</Text>
            <Pressable style={styles.exportBtn} onPress={handleExportReport}>
              <Ionicons name="download-outline" size={14} color="#7C3AED" />
              <Text style={styles.exportBtnTxt}>Exporter</Text>
            </Pressable>
          </View>
          {invoices.slice(0, 5).map((inv) => (
            <Text key={inv.id} style={styles.meta}>
              • {inv.invoiceNumber} — {inv.clientName} ({inv.amountTtcMad} DH TTC)
            </Text>
          ))}
        </View>

        {/* Role Switching & Demo Reset */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Navigation multi-acteurs</Text>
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
                loginAsDemoRole('driver');
                router.replace('/(driver)');
              }}
            >
              <Text style={styles.switchText}>Mode Chauffeur</Text>
            </Pressable>
          </View>
          <Pressable
            style={styles.resetBtn}
            onPress={() => {
              resetDemoData();
              showAlert('Données réinitialisées', 'Les données de démonstration ont été restaurées.');
            }}
          >
            <Text style={styles.resetText}>Réinitialiser les données de démo</Text>
          </Pressable>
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
  container: { padding: 16, gap: 12, paddingBottom: 32 },
  title: { fontSize: 21, fontWeight: '800', color: COLORS.navy },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
    ...SHADOWS.sm,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: 14, fontWeight: '800', color: COLORS.navy, flex: 1 },
  meta: { fontSize: 12, color: COLORS.muted },
  desc: { fontSize: 13, color: COLORS.slate },
  resolveBtn: {
    backgroundColor: COLORS.successSoft,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  resolveText: { color: COLORS.success, fontWeight: '800', fontSize: 12 },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F5F3FF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  exportBtnTxt: { fontSize: 12, fontWeight: '800', color: '#7C3AED' },
  row: { flexDirection: 'row', gap: 10 },
  switchBtn: {
    flex: 1,
    backgroundColor: '#F5F3FF',
    paddingVertical: 11,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  switchText: { color: '#7C3AED', fontWeight: '800', fontSize: 13 },
  resetBtn: { alignItems: 'center', paddingVertical: 6 },
  resetText: { color: COLORS.muted, fontSize: 12, fontWeight: '700' },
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
