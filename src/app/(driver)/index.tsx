import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Badge } from '@/components/Badge';
import { useAppStore } from '@/store/AppStoreContext';
import { COLORS, RADIUS, SHADOWS } from '@/theme/tokens';
import { ServiceType } from '@/types/models';
import { showAlert } from '@/utils/alerts';
import { formatMoney, SERVICE_META } from '@/utils/calculations';

export default function DriverRequestsScreen() {
  const router = useRouter();
  const {
    currentDriverProfile,
    bookings,
    toggleDriverAvailability,
    updateBookingStatus,
    submitQuoteOffer,
  } = useAppStore();

  const [quoteBookingId, setQuoteBookingId] = useState<string | null>(null);
  const [quotePrice, setQuotePrice] = useState('1200');
  const [quoteEta, setQuoteEta] = useState('20');
  const [quoteNote, setQuoteNote] = useState('Véhicule disponible et équipé pour chargement sécurisé.');
  const [serviceFilter, setServiceFilter] = useState<'all' | ServiceType>('all');

  if (!currentDriverProfile) return null;

  const openRequests = bookings.filter(
    (b) =>
      (b.status === 'recherche_chauffeur' || (b.status === 'en_attente' && b.isQuoteRequest)) &&
      (serviceFilter === 'all' || b.service === serviceFilter)
  );

  const myActive = bookings.filter(
    (b) =>
      b.driverId === currentDriverProfile.id &&
      b.status !== 'terminee' &&
      b.status !== 'annulee'
  );

  const handleSendQuote = () => {
    if (!quoteBookingId) return;
    submitQuoteOffer({
      bookingId: quoteBookingId,
      driverId: currentDriverProfile.id,
      proposedPriceMad: Number(quotePrice) || 950,
      estimatedArrivalMin: Number(quoteEta) || 20,
      note: quoteNote,
    });
    setQuoteBookingId(null);
    showAlert('Devis envoyé', 'Votre offre tarifaire a été transmise au client.');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Driver Header & Availability */}
        <View style={styles.driverBanner}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.driverName}>{currentDriverProfile.name}</Text>
            <View style={styles.badgeRow}>
              <Badge
                label={currentDriverProfile.isVerified ? 'Chauffeur vérifié' : 'Vérif. en attente'}
                color={currentDriverProfile.isVerified ? COLORS.success : COLORS.warning}
                bg={currentDriverProfile.isVerified ? COLORS.successSoft : COLORS.warningSoft}
              />
              <Text style={styles.ratingText}>★ {currentDriverProfile.rating.toFixed(1)}</Text>
            </View>
          </View>
          <View style={styles.availBox}>
            <Text style={styles.availLabel}>
              {currentDriverProfile.isOnline ? 'En ligne' : 'Hors ligne'}
            </Text>
            <Switch
              value={currentDriverProfile.isOnline}
              onValueChange={() => toggleDriverAvailability(currentDriverProfile.id)}
            />
          </View>
        </View>

        {/* Active assignments shortcut */}
        {myActive.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Mes missions en cours ({myActive.length})</Text>
            {myActive.map((b) => {
              const svc = SERVICE_META[b.service];
              return (
                <Pressable
                  key={b.id}
                  style={styles.missionCard}
                  onPress={() => router.push('/(driver)/active')}
                >
                  <View style={styles.rowBetween}>
                    <Text style={styles.refText}>{b.reference} • {svc.shortTitle}</Text>
                    <Text style={styles.priceText}>{formatMoney(b.priceBreakdown.totalMad)}</Text>
                  </View>
                  <Text style={styles.addrText} numberOfLines={1}>
                    {b.originAddress} → {b.destinationAddress}
                  </Text>
                  <Text style={styles.linkText}>Ouvrir la navigation & prestation →</Text>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* Incoming Requests & Quote Opportunities */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Demandes disponibles ({openRequests.length})</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
            {(['all', 'voiture', 'moto', 'camion', 'demenagement'] as const).map((f) => (
              <Pressable
                key={f}
                style={[styles.filterChip, serviceFilter === f && styles.filterChipActive]}
                onPress={() => setServiceFilter(f)}
              >
                <Text style={[styles.filterChipTxt, serviceFilter === f && styles.filterChipTxtActive]}>
                  {f === 'all' ? 'Tous' : SERVICE_META[f].shortTitle}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
          {openRequests.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons name="radio-outline" size={28} color={COLORS.muted} />
              <Text style={styles.emptyText}>Aucune nouvelle demande pour le moment.</Text>
            </View>
          ) : (
            openRequests.map((b) => {
              const svc = SERVICE_META[b.service];
              const alreadyQuoted = b.quoteOffers.some(
                (q) => q.driverId === currentDriverProfile.id
              );
              return (
                <View key={b.id} style={styles.requestCard}>
                  <View style={styles.rowBetween}>
                    <View style={styles.svcBadge}>
                      <Ionicons
                        name={svc.icon as keyof typeof Ionicons.glyphMap}
                        size={15}
                        color={svc.color}
                      />
                      <Text style={[styles.svcLabel, { color: svc.color }]}>
                        {svc.title} • {b.vehicleTypeName}
                      </Text>
                    </View>
                    <Text style={styles.priceText}>{formatMoney(b.priceBreakdown.totalMad)}</Text>
                  </View>

                  <Text style={styles.addrText}>Départ : {b.originAddress}</Text>
                  <Text style={styles.addrText}>Arrivée : {b.destinationAddress}</Text>
                  <Text style={styles.metaText}>
                    Distance : {b.distanceKm} km • Client : {b.clientName}
                  </Text>

                  {b.movingDetails && (
                    <Text style={styles.movingHint}>
                      Volume IA : {b.movingDetails.estimatedVolumeM3} m³ • {b.movingDetails.moversCount} déménageurs
                    </Text>
                  )}

                  {b.isQuoteRequest ? (
                    <Pressable
                      style={[styles.acceptBtn, alreadyQuoted && { backgroundColor: COLORS.slate }]}
                      onPress={() => setQuoteBookingId(b.id)}
                    >
                      <Text style={styles.acceptText}>
                        {alreadyQuoted ? 'Mettre à jour mon devis' : 'Proposer un devis'}
                      </Text>
                    </Pressable>
                  ) : (
                    <View style={styles.btnRow}>
                      <Pressable
                        style={[styles.acceptBtn, { flex: 1 }]}
                        onPress={() => {
                          updateBookingStatus(b.id, 'acceptee', currentDriverProfile.id);
                          router.push('/(driver)/active');
                        }}
                      >
                        <Text style={styles.acceptText}>Accepter la course</Text>
                      </Pressable>
                    </View>
                  )}
                </View>
              );
            })
          )}
        </View>
      </ScrollView>

      {/* Quote Submission Modal */}
      <Modal visible={Boolean(quoteBookingId)} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Soumettre une offre de devis</Text>
            <Text style={styles.fieldLbl}>Tarif proposé (DH)</Text>
            <TextInput
              style={styles.input}
              value={quotePrice}
              onChangeText={setQuotePrice}
              keyboardType="numeric"
            />
            <Text style={styles.fieldLbl}>Délai d’arrivée estimé (min)</Text>
            <TextInput
              style={styles.input}
              value={quoteEta}
              onChangeText={setQuoteEta}
              keyboardType="numeric"
            />
            <Text style={styles.fieldLbl}>Message au client</Text>
            <TextInput
              style={styles.input}
              value={quoteNote}
              onChangeText={setQuoteNote}
              multiline
            />
            <View style={styles.btnRow}>
              <Pressable
                style={styles.cancelModalBtn}
                onPress={() => setQuoteBookingId(null)}
              >
                <Text style={styles.cancelModalText}>Annuler</Text>
              </Pressable>
              <Pressable style={[styles.acceptBtn, { flex: 1 }]} onPress={handleSendQuote}>
                <Text style={styles.acceptText}>Envoyer le devis</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  container: { padding: 16, gap: 16, paddingBottom: 32 },
  driverBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.navy,
    padding: 16,
    borderRadius: RADIUS.lg,
    gap: 10,
  },
  driverName: { fontSize: 18, fontWeight: '800', color: '#FFF' },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  ratingText: { color: '#FBBF24', fontWeight: '800', fontSize: 13 },
  availBox: { alignItems: 'center', gap: 2 },
  availLabel: { color: '#E2E8F0', fontSize: 11, fontWeight: '700' },
  section: { gap: 10 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.navy },
  filterRow: { gap: 8 },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: { backgroundColor: '#F97316', borderColor: '#F97316' },
  filterChipTxt: { fontSize: 12, fontWeight: '700', color: COLORS.slate },
  filterChipTxtActive: { color: '#FFF' },
  missionCard: {
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: RADIUS.lg,
    padding: 14,
    gap: 6,
  },
  requestCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: 14,
    gap: 7,
    ...SHADOWS.sm,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  svcBadge: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  svcLabel: { fontSize: 13, fontWeight: '800' },
  refText: { fontSize: 13, fontWeight: '800', color: COLORS.navy },
  priceText: { fontSize: 16, fontWeight: '900', color: COLORS.navy },
  addrText: { fontSize: 13, color: COLORS.slate },
  metaText: { fontSize: 12, color: COLORS.muted },
  movingHint: { fontSize: 12, color: '#7C3AED', fontWeight: '700' },
  linkText: { fontSize: 12, fontWeight: '800', color: '#EA580C', marginTop: 2 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  acceptBtn: {
    backgroundColor: '#F97316',
    borderRadius: RADIUS.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  acceptText: { color: '#FFF', fontWeight: '800', fontSize: 14 },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 28,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyText: { color: COLORS.muted, fontSize: 13 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 18,
    gap: 10,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: COLORS.navy },
  fieldLbl: { fontSize: 12, fontWeight: '700', color: COLORS.slate },
  input: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.navy,
  },
  cancelModalBtn: { paddingHorizontal: 14, justifyContent: 'center' },
  cancelModalText: { color: COLORS.muted, fontWeight: '700' },
});
