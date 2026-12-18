import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Badge } from '@/components/Badge';
import { useAppStore } from '@/store/AppStoreContext';
import { COLORS, RADIUS, SHADOWS } from '@/theme/tokens';
import { STATUS_META } from '@/utils/calculations';

type OpTab = 'bookings' | 'drivers' | 'users';

export default function AdminOperationsScreen() {
  const router = useRouter();
  const {
    bookings,
    drivers,
    documents,
    users,
    assignDriverToBooking,
    validateDriverDocument,
    toggleUserSuspension,
  } = useAppStore();
  const [tab, setTab] = useState<OpTab>('bookings');
  const [search, setSearch] = useState('');

  const q = search.trim().toLowerCase();
  const filteredBookings = bookings.filter(
    (b) =>
      !q ||
      b.reference.toLowerCase().includes(q) ||
      b.clientName.toLowerCase().includes(q) ||
      b.service.toLowerCase().includes(q)
  );
  const filteredUsers = users.filter(
    (u) =>
      !q ||
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q)
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Opérations & Validation</Text>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={16} color={COLORS.muted} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Filtrer par référence, nom, e-mail..."
          />
        </View>
        <View style={styles.tabs}>
          {[
            { id: 'bookings' as const, label: 'Réservations' },
            { id: 'drivers' as const, label: 'Chauffeurs & Docs' },
            { id: 'users' as const, label: 'Utilisateurs' },
          ].map((t) => (
            <Pressable
              key={t.id}
              style={[styles.tab, tab === t.id && styles.tabActive]}
              onPress={() => setTab(t.id)}
            >
              <Text style={[styles.tabText, tab === t.id && styles.tabTextActive]}>
                {t.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        {tab === 'bookings' &&
          filteredBookings.map((b) => {
            const st = STATUS_META[b.status];
            return (
              <View key={b.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>
                    {b.reference} • {b.service.toUpperCase()}
                  </Text>
                  <Badge label={st.label} color={st.color} bg={st.bg} />
                </View>
                <Text style={styles.meta}>Client : {b.clientName}</Text>
                <Text style={styles.meta}>Chauffeur : {b.driverName ?? 'Non affecté'}</Text>

                {!b.driverId && b.status !== 'annulee' && (
                  <View style={styles.assignRow}>
                    <Text style={styles.assignLabel}>Affecter :</Text>
                    {drivers.map((d) => (
                      <Pressable
                        key={d.id}
                        style={styles.assignBtn}
                        onPress={() => assignDriverToBooking(b.id, d.id)}
                      >
                        <Text style={styles.assignBtnText}>{d.name.split(' ')[0]}</Text>
                      </Pressable>
                    ))}
                  </View>
                )}

                <Pressable onPress={() => router.push(`/booking/${b.id}`)}>
                  <Text style={styles.detailLink}>Voir détails & suivi →</Text>
                </Pressable>
              </View>
            );
          })}

        {tab === 'drivers' && (
          <>
            {drivers.map((d) => (
              <View key={d.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>{d.name}</Text>
                  <Badge
                    label={d.isVerified ? 'Vérifié' : 'À vérifier'}
                    color={d.isVerified ? COLORS.success : COLORS.warning}
                    bg={d.isVerified ? COLORS.successSoft : COLORS.warningSoft}
                  />
                </View>
                <Text style={styles.meta}>
                  {d.phone} • ★ {d.rating} • {d.totalTrips} courses
                </Text>
              </View>
            ))}

            <Text style={styles.subSectionTitle}>Validation des documents</Text>
            {documents.map((doc) => {
              const drv = drivers.find((d) => d.id === doc.driverId);
              return (
                <View key={doc.id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardTitle}>{doc.label}</Text>
                      <Text style={styles.meta}>
                        {drv?.name} • Réf : {doc.referenceNumber}
                      </Text>
                    </View>
                    <Badge
                      label={doc.status}
                      color={
                        doc.status === 'valide'
                          ? COLORS.success
                          : doc.status === 'rejete'
                            ? COLORS.danger
                            : COLORS.warning
                      }
                      bg={
                        doc.status === 'valide'
                          ? COLORS.successSoft
                          : doc.status === 'rejete'
                            ? COLORS.dangerSoft
                            : COLORS.warningSoft
                      }
                    />
                  </View>
                  <View style={styles.btnRow}>
                    <Pressable
                      style={[styles.actionBtn, { backgroundColor: COLORS.successSoft }]}
                      onPress={() => validateDriverDocument(doc.id, 'valide')}
                    >
                      <Text style={[styles.actionText, { color: COLORS.success }]}>Valider</Text>
                    </Pressable>
                    <Pressable
                      style={[styles.actionBtn, { backgroundColor: COLORS.dangerSoft }]}
                      onPress={() => validateDriverDocument(doc.id, 'rejete')}
                    >
                      <Text style={[styles.actionText, { color: COLORS.danger }]}>Rejeter</Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </>
        )}

        {tab === 'users' &&
          filteredUsers.map((u) => (
            <View key={u.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>
                    {u.name} ({u.role})
                  </Text>
                  <Text style={styles.meta}>{u.email}</Text>
                </View>
                <Pressable
                  style={[
                    styles.suspendBtn,
                    u.isSuspended && { backgroundColor: COLORS.successSoft },
                  ]}
                  onPress={() => toggleUserSuspension(u.id)}
                >
                  <Text
                    style={[
                      styles.suspendText,
                      u.isSuspended && { color: COLORS.success },
                    ]}
                  >
                    {u.isSuspended ? 'Réactiver' : 'Suspendre'}
                  </Text>
                </Pressable>
              </View>
            </View>
          ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  header: { padding: 16, paddingBottom: 8, gap: 10 },
  title: { fontSize: 21, fontWeight: '800', color: COLORS.navy },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchInput: { flex: 1, fontSize: 13, color: COLORS.navy },
  tabs: { flexDirection: 'row', gap: 8 },
  tab: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tabActive: { backgroundColor: '#7C3AED', borderColor: '#7C3AED' },
  tabText: { fontSize: 12, fontWeight: '700', color: COLORS.slate },
  tabTextActive: { color: '#FFF' },
  list: { padding: 16, gap: 10, paddingBottom: 32 },
  subSectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.navy, marginTop: 6 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 7,
    ...SHADOWS.sm,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: 14, fontWeight: '800', color: COLORS.navy },
  meta: { fontSize: 12, color: COLORS.muted },
  assignRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  assignLabel: { fontSize: 12, fontWeight: '700', color: COLORS.slate },
  assignBtn: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  assignBtnText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  detailLink: { fontSize: 12, fontWeight: '800', color: '#7C3AED', marginTop: 2 },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  actionBtn: { flex: 1, paddingVertical: 8, borderRadius: RADIUS.md, alignItems: 'center' },
  actionText: { fontSize: 12, fontWeight: '800' },
  suspendBtn: {
    backgroundColor: COLORS.dangerSoft,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.md,
  },
  suspendText: { color: COLORS.danger, fontSize: 12, fontWeight: '800' },
});
