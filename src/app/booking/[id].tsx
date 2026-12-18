import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Badge } from '@/components/Badge';
import { InteractiveMap } from '@/components/InteractiveMap';
import { StatusStepper } from '@/components/StatusStepper';
import { useAppStore } from '@/store/AppStoreContext';
import { COLORS, RADIUS, SHADOWS } from '@/theme/tokens';
import { PaymentMethod } from '@/types/models';
import { shareText, showAlert, showConfirm } from '@/utils/alerts';
import { formatMoney, SERVICE_META, STATUS_META } from '@/utils/calculations';

const REVIEW_TAGS = ['Ponctuel', 'Véhicule propre', 'Soigneux', 'Sympathique', 'Rapide'];

export default function BookingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const {
    bookings,
    invoices,
    reviews,
    acceptQuoteOffer,
    processBookingPayment,
    submitReview,
    createComplaint,
    cancelBooking,
    simulateDriverStepProgress,
    triggerSosAlert,
  } = useAppStore();

  const booking = bookings.find((b) => b.id === id);
  const invoice = invoices.find((inv) => inv.bookingId === id);
  const existingReview = reviews.find((r) => r.bookingId === id);

  const [payModal, setPayModal] = useState(false);
  const [invoiceModal, setInvoiceModal] = useState(false);
  const [selectedPayMethod, setSelectedPayMethod] = useState<PaymentMethod>('carte');
  const [reviewModal, setReviewModal] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>(['Ponctuel', 'Professionnel']);
  const [complaintModal, setComplaintModal] = useState(false);
  const [cmpSubject, setCmpSubject] = useState('');
  const [cmpDesc, setCmpDesc] = useState('');

  if (!booking) {
    return (
      <View style={styles.center}>
        <Text style={styles.notFound}>Commande introuvable.</Text>
      </View>
    );
  }

  const svc = SERVICE_META[booking.service];
  const st = STATUS_META[booking.status];

  const handlePay = () => {
    const inv = processBookingPayment(booking.id, selectedPayMethod);
    setPayModal(false);
    showAlert('Paiement confirmé', `Facture ${inv.invoiceNumber} générée (${inv.amountTtcMad} DH TTC).`);
  };

  const handleReview = () => {
    submitReview({
      bookingId: booking.id,
      rating,
      comment: comment || 'Très bon service.',
      tags: selectedTags,
    });
    setReviewModal(false);
    showAlert('Merci !', 'Votre évaluation (+15 pts fidélité) a été enregistrée.');
  };

  const handleComplaint = () => {
    if (!cmpSubject.trim()) {
      showAlert('Objet requis', 'Précisez l’objet de votre réclamation.');
      return;
    }
    createComplaint({
      bookingId: booking.id,
      subject: cmpSubject,
      description: cmpDesc || 'Demande d’assistance client.',
    });
    setComplaintModal(false);
    setCmpSubject('');
    setCmpDesc('');
    showAlert('Réclamation envoyée', 'Notre équipe support va traiter votre demande.');
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Top Banner */}
      <View style={styles.headerCard}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.ref}>{booking.reference}</Text>
            <Text style={styles.svcTitle}>
              {svc.title} • {booking.vehicleTypeName}
            </Text>
          </View>
          <Badge label={st.label} color={st.color} bg={st.bg} />
        </View>

        <View style={styles.otpBanner}>
          <Ionicons name="key" size={16} color={COLORS.primary} />
          <Text style={styles.otpText}>
            Code OTP de confirmation livraison : {booking.proofOfDelivery.otpCode}
          </Text>
        </View>

        <View style={styles.quickUtilityRow}>
          <Pressable
            style={styles.utilityBtn}
            onPress={() =>
              shareText(
                `Suivi TransLog ${booking.reference}`,
                `Trajet ${svc.title}\nDépart : ${booking.originAddress}\nArrivée : ${booking.destinationAddress}\nStatut : ${st.label}\nChauffeur : ${booking.driverName ?? 'En affectation'}\nETA : ${booking.estimatedDurationMin} min`
              )
            }
          >
            <Ionicons name="share-social-outline" size={15} color={COLORS.primaryLight} />
            <Text style={styles.utilityBtnText}>Partager le suivi</Text>
          </Pressable>

          {booking.status !== 'terminee' && booking.status !== 'annulee' && (
            <Pressable
              style={[styles.utilityBtn, { backgroundColor: COLORS.dangerSoft }]}
              onPress={() =>
                showConfirm({
                  title: 'Alerte SOS Urgence',
                  message: 'Signaler un incident prioritaire à l’équipe sécurité et logistique ?',
                  confirmText: 'Déclencher SOS',
                  destructive: true,
                  onConfirm: () => {
                    triggerSosAlert(booking.id);
                    showAlert('SOS envoyé', 'Le centre logistique a été alerté.');
                  },
                })
              }
            >
              <Ionicons name="warning" size={15} color={COLORS.danger} />
              <Text style={[styles.utilityBtnText, { color: COLORS.danger }]}>SOS Urgence</Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Live GPS Map */}
      <InteractiveMap
        origin={booking.originCoord}
        destination={booking.destinationCoord}
        stops={booking.stops}
        driverCoord={booking.driverCurrentCoord}
        service={booking.service}
        distanceKm={booking.distanceKm}
        etaMinutes={booking.estimatedDurationMin}
        height={210}
      />

      {/* Route & Driver Info */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Trajet & intervenant</Text>
        <Text style={styles.addr}>Départ : {booking.originAddress}</Text>
        {booking.stops.map((s, idx) => (
          <Text key={s.id} style={styles.stopTxt}>
            Arrêt {idx + 1} : {s.address}
          </Text>
        ))}
        <Text style={styles.addr}>Arrivée : {booking.destinationAddress}</Text>

        {booking.driverName && (
          <View style={styles.driverRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.driverLabel}>Chauffeur / Transporteur</Text>
              <Text style={styles.driverName}>{booking.driverName}</Text>
            </View>
            <Pressable
              style={styles.chatBtn}
              onPress={() => router.push(`/chat/${booking.id}`)}
            >
              <Ionicons name="chatbubble-ellipses" size={16} color="#FFF" />
              <Text style={styles.chatBtnText}>Message</Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* Quote Offers Comparison (Section 5.4) */}
      {booking.isQuoteRequest && booking.quoteOffers.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            Offres de devis reçues ({booking.quoteOffers.length})
          </Text>
          {booking.quoteOffers.map((q) => (
            <View
              key={q.id}
              style={[
                styles.quoteBox,
                q.status === 'accepte' && { borderColor: COLORS.success, backgroundColor: COLORS.successSoft },
              ]}
            >
              <View style={styles.rowBetween}>
                <Text style={styles.quoteDriver}>
                  {q.driverName} (★ {q.driverRating})
                </Text>
                <Text style={styles.quotePrice}>{formatMoney(q.proposedPriceMad)}</Text>
              </View>
              <Text style={styles.meta}>
                {q.vehicleLabel} • Arrivée est. {q.estimatedArrivalMin} min
              </Text>
              <Text style={styles.quoteNote}>{q.note}</Text>
              {booking.status === 'en_attente' && q.status === 'propose' && (
                <Pressable
                  style={styles.acceptQuoteBtn}
                  onPress={() => acceptQuoteOffer(booking.id, q.id)}
                >
                  <Text style={styles.acceptQuoteText}>Accepter cette offre</Text>
                </Pressable>
              )}
              {q.status === 'accepte' && (
                <Text style={styles.acceptedLabel}>✓ Offre retenue</Text>
              )}
            </View>
          ))}
        </View>
      )}

      {/* Status Stepper */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>Suivi des étapes</Text>
          {booking.driverId &&
            booking.status !== 'terminee' &&
            booking.status !== 'annulee' && (
              <Pressable onPress={() => simulateDriverStepProgress(booking.id)}>
                <Text style={styles.simLink}>Simuler étape →</Text>
              </Pressable>
            )}
        </View>
        <StatusStepper status={booking.status} service={booking.service} />
      </View>

      {/* Moving / Cargo extra details */}
      {booking.movingDetails && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Détails du déménagement</Text>
          <Text style={styles.meta}>
            Volume estimé : {booking.movingDetails.estimatedVolumeM3} m³ •{' '}
            {booking.movingDetails.estimatedWeightKg} kg • {booking.movingDetails.moversCount} déménageurs
          </Text>
          {booking.movingDetails.items.map((it) => (
            <Text key={it.id} style={styles.addr}>
              • {it.quantity}× {it.name}
            </Text>
          ))}
        </View>
      )}

      {/* Proof of Delivery Display */}
      {booking.proofOfDelivery.otpVerified && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Preuve de livraison enregistrée</Text>
          <Text style={styles.meta}>
            Signataire : {booking.proofOfDelivery.signerName} • Code OTP vérifié
          </Text>
          {booking.proofOfDelivery.photoUri && (
            <Image source={{ uri: booking.proofOfDelivery.photoUri }} style={styles.proofImg} />
          )}
          {booking.proofOfDelivery.signatureSvgPath ? (
            <View style={styles.sigPreview}>
              <Svg width="100%" height={80}>
                <Path
                  d={booking.proofOfDelivery.signatureSvgPath}
                  stroke={COLORS.navy}
                  strokeWidth={2}
                  fill="none"
                />
              </Svg>
            </View>
          ) : null}
        </View>
      )}

      {/* Payment & Invoice */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>Paiement & facturation</Text>
          <Badge
            label={booking.paymentStatus === 'paye' ? 'Payé' : booking.paymentStatus === 'rembourse' ? 'Remboursé' : 'En attente'}
            color={booking.paymentStatus === 'paye' ? COLORS.success : COLORS.warning}
            bg={booking.paymentStatus === 'paye' ? COLORS.successSoft : COLORS.warningSoft}
          />
        </View>
        <Text style={styles.totalAmount}>
          Total : {formatMoney(booking.priceBreakdown.totalMad)}
        </Text>
        {invoice && (
          <Pressable style={styles.invoiceBox} onPress={() => setInvoiceModal(true)}>
            <View style={styles.rowBetween}>
              <Text style={styles.invoiceTitle}>Facture {invoice.invoiceNumber}</Text>
              <Text style={styles.simLink}>Voir le reçu →</Text>
            </View>
            <Text style={styles.meta}>
              HT : {formatMoney(invoice.amountHtMad)} • TVA : {formatMoney(invoice.tvaMad)} • TTC :{' '}
              {formatMoney(invoice.amountTtcMad)}
            </Text>
          </Pressable>
        )}
        {booking.paymentStatus === 'en_attente' && booking.status !== 'annulee' && (
          <Pressable style={styles.payBtn} onPress={() => setPayModal(true)}>
            <Text style={styles.payBtnText}>Régler maintenant</Text>
          </Pressable>
        )}
      </View>

      {/* Actions: Review, Complaint, Cancel */}
      <View style={styles.actionsRow}>
        {booking.status === 'terminee' && !existingReview && booking.driverId && (
          <Pressable style={styles.actionCard} onPress={() => setReviewModal(true)}>
            <Ionicons name="star" size={18} color="#F59E0B" />
            <Text style={styles.actionTxt}>Évaluer</Text>
          </Pressable>
        )}
        <Pressable style={styles.actionCard} onPress={() => setComplaintModal(true)}>
          <Ionicons name="alert-circle-outline" size={18} color={COLORS.slate} />
          <Text style={styles.actionTxt}>Réclamation</Text>
        </Pressable>
        {booking.status !== 'terminee' && booking.status !== 'annulee' && (
          <Pressable
            style={[styles.actionCard, { borderColor: COLORS.dangerSoft }]}
            onPress={() =>
              showConfirm({
                title: 'Annuler la commande',
                message: 'Confirmer l’annulation ?',
                confirmText: 'Oui, annuler',
                cancelText: 'Non',
                destructive: true,
                onConfirm: () => cancelBooking(booking.id),
              })
            }
          >
            <Ionicons name="close-circle-outline" size={18} color={COLORS.danger} />
            <Text style={[styles.actionTxt, { color: COLORS.danger }]}>Annuler</Text>
          </Pressable>
        )}
        {(booking.status === 'terminee' || booking.status === 'annulee') && (
          <Pressable
            style={[styles.actionCard, { borderColor: COLORS.primarySoft, backgroundColor: COLORS.primarySoft }]}
            onPress={() =>
              router.push({
                pathname: '/(client)/book',
                params: {
                  service: booking.service,
                  origin: booking.originAddress,
                  dest: booking.destinationAddress,
                },
              })
            }
          >
            <Ionicons name="refresh" size={18} color={COLORS.primaryLight} />
            <Text style={[styles.actionTxt, { color: COLORS.primaryLight }]}>Recommander</Text>
          </Pressable>
        )}
      </View>

      {/* Detailed Invoice Modal */}
      <Modal visible={invoiceModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>Reçu officiel TransLog</Text>
              <Ionicons name="receipt" size={22} color={COLORS.primaryLight} />
            </View>
            {invoice && (
              <View style={styles.receiptPaper}>
                <Text style={styles.invoiceTitle}>N° {invoice.invoiceNumber}</Text>
                <Text style={styles.meta}>Client : {invoice.clientName}</Text>
                {invoice.companyName && <Text style={styles.meta}>Entreprise : {invoice.companyName}</Text>}
                <Text style={styles.meta}>Réf. commande : {invoice.bookingRef}</Text>
                <View style={styles.receiptDivider} />
                <Text style={styles.addr}>Montant HT : {formatMoney(invoice.amountHtMad)}</Text>
                <Text style={styles.addr}>TVA (20%) : {formatMoney(invoice.tvaMad)}</Text>
                <Text style={styles.totalAmount}>Total TTC : {formatMoney(invoice.amountTtcMad)}</Text>
              </View>
            )}
            <View style={styles.modalBtns}>
              <Pressable onPress={() => setInvoiceModal(false)} style={styles.cancelModal}>
                <Text style={styles.cancelModalTxt}>Fermer</Text>
              </Pressable>
              {invoice && (
                <Pressable
                  onPress={() =>
                    shareText(
                      `Facture ${invoice.invoiceNumber}`,
                      `TransLog Reçu ${invoice.invoiceNumber}\nCommande : ${invoice.bookingRef}\nClient : ${invoice.clientName}\nTotal TTC : ${formatMoney(invoice.amountTtcMad)}`
                    )
                  }
                  style={styles.confirmModal}
                >
                  <Text style={styles.confirmModalTxt}>Partager la facture</Text>
                </Pressable>
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* Payment Modal */}
      <Modal visible={payModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Paiement sécurisé</Text>
            <Text style={styles.meta}>Montant à régler : {formatMoney(booking.priceBreakdown.totalMad)}</Text>
            {(['carte', 'mobile_money', 'especes', 'facture_pro'] as PaymentMethod[]).map((m) => (
              <Pressable
                key={m}
                style={[styles.payOption, selectedPayMethod === m && styles.payOptionActive]}
                onPress={() => setSelectedPayMethod(m)}
              >
                <Text style={styles.payOptionTxt}>{m.replace('_', ' ').toUpperCase()}</Text>
              </Pressable>
            ))}
            <View style={styles.modalBtns}>
              <Pressable onPress={() => setPayModal(false)} style={styles.cancelModal}>
                <Text style={styles.cancelModalTxt}>Fermer</Text>
              </Pressable>
              <Pressable onPress={handlePay} style={styles.confirmModal}>
                <Text style={styles.confirmModalTxt}>Confirmer le paiement</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Review Modal */}
      <Modal visible={reviewModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Évaluer la prestation</Text>
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Pressable key={n} onPress={() => setRating(n)}>
                  <Ionicons
                    name={n <= rating ? 'star' : 'star-outline'}
                    size={30}
                    color="#F59E0B"
                  />
                </Pressable>
              ))}
            </View>
            <View style={styles.tagsWrap}>
              {REVIEW_TAGS.map((tag) => {
                const active = selectedTags.includes(tag);
                return (
                  <Pressable
                    key={tag}
                    style={[styles.tagChip, active && styles.tagChipActive]}
                    onPress={() =>
                      setSelectedTags((p) =>
                        p.includes(tag) ? p.filter((x) => x !== tag) : [...p, tag]
                      )
                    }
                  >
                    <Text style={[styles.tagTxt, active && { color: COLORS.primary }]}>{tag}</Text>
                  </Pressable>
                );
              })}
            </View>
            <TextInput
              style={styles.input}
              value={comment}
              onChangeText={setComment}
              placeholder="Votre commentaire..."
              multiline
            />
            <View style={styles.modalBtns}>
              <Pressable onPress={() => setReviewModal(false)} style={styles.cancelModal}>
                <Text style={styles.cancelModalTxt}>Annuler</Text>
              </Pressable>
              <Pressable onPress={handleReview} style={styles.confirmModal}>
                <Text style={styles.confirmModalTxt}>Publier l’avis</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Complaint Modal */}
      <Modal visible={complaintModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Ouvrir une réclamation</Text>
            <TextInput
              style={styles.input}
              value={cmpSubject}
              onChangeText={setCmpSubject}
              placeholder="Objet de la réclamation"
            />
            <TextInput
              style={styles.input}
              value={cmpDesc}
              onChangeText={setCmpDesc}
              placeholder="Décrivez votre problème..."
              multiline
            />
            <View style={styles.modalBtns}>
              <Pressable onPress={() => setComplaintModal(false)} style={styles.cancelModal}>
                <Text style={styles.cancelModalTxt}>Annuler</Text>
              </Pressable>
              <Pressable onPress={handleComplaint} style={styles.confirmModal}>
                <Text style={styles.confirmModalTxt}>Envoyer</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  notFound: { fontSize: 16, color: COLORS.muted },
  container: { padding: 16, gap: 12, paddingBottom: 36 },
  headerCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  ref: { fontSize: 12, color: COLORS.muted, fontWeight: '700' },
  svcTitle: { fontSize: 16, fontWeight: '800', color: COLORS.navy },
  otpBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primarySoft,
    padding: 10,
    borderRadius: RADIUS.md,
  },
  otpText: { fontSize: 13, fontWeight: '800', color: COLORS.primary },
  quickUtilityRow: { flexDirection: 'row', gap: 8 },
  utilityBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primarySoft,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
  },
  utilityBtnText: { fontSize: 12, fontWeight: '800', color: COLORS.primaryLight },
  receiptPaper: {
    backgroundColor: COLORS.surfaceAlt,
    padding: 14,
    borderRadius: RADIUS.md,
    gap: 5,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  receiptDivider: { height: 1, backgroundColor: COLORS.border, marginVertical: 4 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
    ...SHADOWS.sm,
  },
  cardTitle: { fontSize: 15, fontWeight: '800', color: COLORS.navy },
  addr: { fontSize: 13, color: COLORS.slate },
  stopTxt: { fontSize: 12, color: COLORS.warning, fontWeight: '700' },
  meta: { fontSize: 12, color: COLORS.muted },
  driverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceAlt,
    paddingTop: 10,
    marginTop: 4,
  },
  driverLabel: { fontSize: 11, color: COLORS.muted },
  driverName: { fontSize: 15, fontWeight: '800', color: COLORS.navy },
  chatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  chatBtnText: { color: '#FFF', fontWeight: '700', fontSize: 12 },
  quoteBox: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 12,
    gap: 6,
  },
  quoteDriver: { fontSize: 14, fontWeight: '800', color: COLORS.navy },
  quotePrice: { fontSize: 16, fontWeight: '900', color: '#7C3AED' },
  quoteNote: { fontSize: 12, color: COLORS.slate },
  acceptQuoteBtn: {
    backgroundColor: '#7C3AED',
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    marginTop: 4,
  },
  acceptQuoteText: { color: '#FFF', fontWeight: '800', fontSize: 13 },
  acceptedLabel: { color: COLORS.success, fontWeight: '800', fontSize: 12 },
  simLink: { fontSize: 12, fontWeight: '800', color: COLORS.primaryLight },
  proofImg: { width: '100%', height: 140, borderRadius: RADIUS.md },
  sigPreview: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  totalAmount: { fontSize: 18, fontWeight: '900', color: COLORS.navy },
  invoiceBox: {
    backgroundColor: COLORS.surfaceAlt,
    padding: 10,
    borderRadius: RADIUS.md,
    gap: 2,
  },
  invoiceTitle: { fontSize: 13, fontWeight: '800', color: COLORS.navy },
  payBtn: {
    backgroundColor: COLORS.success,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  payBtnText: { color: '#FFF', fontWeight: '800', fontSize: 14 },
  actionsRow: { flexDirection: 'row', gap: 10 },
  actionCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
  },
  actionTxt: { fontSize: 13, fontWeight: '700', color: COLORS.navy },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: 18, gap: 12 },
  modalTitle: { fontSize: 17, fontWeight: '800', color: COLORS.navy },
  payOption: {
    padding: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  payOptionActive: { borderColor: COLORS.primaryLight, backgroundColor: COLORS.primarySoft },
  payOptionTxt: { fontSize: 13, fontWeight: '700', color: COLORS.navy },
  starsRow: { flexDirection: 'row', gap: 10, justifyContent: 'center', paddingVertical: 4 },
  tagsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tagChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceAlt,
  },
  tagChipActive: { backgroundColor: COLORS.primarySoft },
  tagTxt: { fontSize: 12, fontWeight: '700', color: COLORS.slate },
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
  modalBtns: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  cancelModal: { paddingHorizontal: 14, paddingVertical: 10 },
  cancelModalTxt: { color: COLORS.muted, fontWeight: '700' },
  confirmModal: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
  },
  confirmModalTxt: { color: '#FFF', fontWeight: '800' },
});
