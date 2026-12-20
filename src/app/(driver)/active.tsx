import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import * as Linking from 'expo-linking';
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
import { SafeAreaView } from 'react-native-safe-area-context';
import { InteractiveMap } from '@/components/InteractiveMap';
import { SignaturePad } from '@/components/SignaturePad';
import { StatusStepper } from '@/components/StatusStepper';
import { useAppStore } from '@/store/AppStoreContext';
import { useDriverTracking } from '@/hooks/useDriverTracking';
import { COLORS, RADIUS } from '@/theme/tokens';
import { showAlert } from '@/utils/alerts';
import { formatMoney, getNextDriverStatus, STATUS_META } from '@/utils/calculations';

export default function DriverActiveScreen() {
  const router = useRouter();
  const {
    currentDriverProfile,
    bookings,
    updateBookingStatus,
    completeDeliveryWithProof,
    publishDriverLocation,
  } = useAppStore();

  const [proofModal, setProofModal] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [signerName, setSignerName] = useState('');
  const [photoUri, setPhotoUri] = useState<string | undefined>(undefined);
  const [signatureSvg, setSignatureSvg] = useState('');

  const activeBooking = bookings.find(
    (b) =>
      b.driverId === currentDriverProfile?.id &&
      b.status !== 'terminee' &&
      b.status !== 'annulee'
  );
  const tracking = useDriverTracking(activeBooking?.id, publishDriverLocation);

  if (!activeBooking) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.emptyBox}>
          <Ionicons name="navigate-circle-outline" size={52} color={COLORS.muted} />
          <Text style={styles.emptyTitle}>Aucune prestation active</Text>
          <Text style={styles.emptySub}>
            Acceptez une demande dans l’onglet Demandes pour démarrer la navigation GPS.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const nextStatus = getNextDriverStatus(activeBooking.status, activeBooking.service);

  const handlePickProofPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.6,
    });
    if (!res.canceled && res.assets[0]?.uri) {
      setPhotoUri(res.assets[0].uri);
    }
  };

  const handleAdvance = () => {
    if (!nextStatus) return;
    if (nextStatus === 'terminee') {
      setOtpInput(activeBooking.proofOfDelivery.otpCode);
      setSignerName(activeBooking.clientName);
      setProofModal(true);
      return;
    }
    updateBookingStatus(activeBooking.id, nextStatus);
  };

  const handleSubmitProof = () => {
    const res = completeDeliveryWithProof({
      bookingId: activeBooking.id,
      otpInput,
      photoUri,
      signatureSvgPath: signatureSvg,
      signerName,
    });
    if (!res.ok) {
      showAlert('Validation refusée', res.error);
      return;
    }
    setProofModal(false);
    showAlert('Prestation terminée !', 'Preuve de livraison enregistrée avec succès.');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>Navigation & Prestation</Text>
            <Text style={styles.ref}>{activeBooking.reference} • {activeBooking.clientName}</Text>
          </View>
          <Pressable
            style={styles.chatBtn}
            onPress={() => router.push(`/chat/${activeBooking.id}`)}
          >
            <Ionicons name="chatbubble-ellipses" size={18} color="#FFF" />
            <Text style={styles.chatBtnText}>Client</Text>
          </Pressable>
        </View>

        <InteractiveMap
          origin={activeBooking.originCoord}
          destination={activeBooking.destinationCoord}
          stops={activeBooking.stops}
          driverCoord={activeBooking.driverCurrentCoord}
          service={activeBooking.service}
          distanceKm={activeBooking.distanceKm}
          etaMinutes={activeBooking.estimatedDurationMin}
          height={215}
        />

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Partage de position</Text>
          <Text style={styles.addr}>{tracking.status}</Text>
          <Pressable onPress={tracking.toggle} accessibilityRole="button">
            <Text style={styles.cardTitle}>
              {tracking.enabled ? 'Arrêter le partage GPS' : 'Activer le GPS pour cette prestation'}
            </Text>
          </Pressable>
          <Text style={styles.addr}>Le partage s’arrête en quittant cet écran ou en arrière-plan.</Text>
          <Pressable accessibilityRole="button" onPress={() => {
            const target = activeBooking.status === 'chauffeur_en_route'
              ? activeBooking.originCoord : activeBooking.destinationCoord;
            const url = `https://www.google.com/maps/dir/?api=1&destination=${target.latitude},${target.longitude}&travelmode=driving`;
            void Linking.openURL(url).catch(() => showAlert('Navigation', 'Impossible d’ouvrir la carte.'));
          }}>
            <Text style={styles.cardTitle}>Ouvrir la navigation</Text>
          </Pressable>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Feuille de route</Text>
          <Text style={styles.addr}>Départ : {activeBooking.originAddress}</Text>
          <Text style={styles.addr}>Arrivée : {activeBooking.destinationAddress}</Text>
          <Text style={styles.amount}>
            Montant : {formatMoney(activeBooking.priceBreakdown.totalMad)} ({activeBooking.paymentMethod})
          </Text>
          <Text style={styles.otpHint}>
            Code OTP client : {activeBooking.proofOfDelivery.otpCode}
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Progression des étapes</Text>
          <StatusStepper status={activeBooking.status} service={activeBooking.service} />
          {nextStatus && (
            <Pressable style={styles.nextBtn} onPress={handleAdvance}>
              <Text style={styles.nextBtnText}>
                {nextStatus === 'terminee'
                  ? 'Finaliser avec Preuve de livraison'
                  : `Passer à : ${STATUS_META[nextStatus].label}`}
              </Text>
              <Ionicons name="arrow-forward" size={18} color="#FFF" />
            </Pressable>
          )}
        </View>
      </ScrollView>

      {/* Proof of Delivery Modal (Section 5.5) */}
      <Modal visible={proofModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <ScrollView contentContainerStyle={styles.modalCard}>
            <Text style={styles.modalTitle}>Preuve de livraison sécurisée</Text>
            <Text style={styles.modalSub}>
              Validation par code OTP, photo et signature électronique
            </Text>

            <Text style={styles.fieldLbl}>Code OTP communiqué par le client</Text>
            <TextInput
              style={styles.input}
              value={otpInput}
              onChangeText={setOtpInput}
              keyboardType="number-pad"
              placeholder="Code à 4 chiffres"
            />

            <Text style={styles.fieldLbl}>Nom du réceptionnaire</Text>
            <TextInput
              style={styles.input}
              value={signerName}
              onChangeText={setSignerName}
              placeholder="Nom complet"
            />

            <Pressable style={styles.photoBtn} onPress={handlePickProofPhoto}>
              <Ionicons name="camera" size={18} color={COLORS.primaryLight} />
              <Text style={styles.photoBtnText}>
                {photoUri ? 'Photo ajoutée (modifier)' : 'Capturer / joindre photo de livraison'}
              </Text>
            </Pressable>
            {photoUri && <Image source={{ uri: photoUri }} style={styles.previewImg} />}

            <SignaturePad onChange={setSignatureSvg} />

            <View style={styles.modalActions}>
              <Pressable style={styles.cancelBtn} onPress={() => setProofModal(false)}>
                <Text style={styles.cancelText}>Annuler</Text>
              </Pressable>
              <Pressable style={styles.confirmBtn} onPress={handleSubmitProof}>
                <Text style={styles.confirmText}>Valider la livraison</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  container: { padding: 16, gap: 14, paddingBottom: 32 },
  emptyBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 10 },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: COLORS.navy },
  emptySub: { fontSize: 13, color: COLORS.muted, textAlign: 'center' },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 20, fontWeight: '800', color: COLORS.navy },
  ref: { fontSize: 12, color: COLORS.muted },
  chatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  chatBtnText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  cardTitle: { fontSize: 15, fontWeight: '800', color: COLORS.navy },
  addr: { fontSize: 13, color: COLORS.slate },
  amount: { fontSize: 14, fontWeight: '800', color: COLORS.navy },
  otpHint: { fontSize: 12, color: COLORS.primaryLight, fontWeight: '700' },
  nextBtn: {
    backgroundColor: '#F97316',
    borderRadius: RADIUS.md,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 6,
  },
  nextBtnText: { color: '#FFF', fontWeight: '800', fontSize: 14 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.6)',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 18,
    gap: 10,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: COLORS.navy },
  modalSub: { fontSize: 12, color: COLORS.muted },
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
  photoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.primaryLight,
    backgroundColor: COLORS.primarySoft,
  },
  photoBtnText: { color: COLORS.primaryLight, fontWeight: '700', fontSize: 13 },
  previewImg: { width: '100%', height: 120, borderRadius: RADIUS.md },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  cancelBtn: { paddingHorizontal: 16, justifyContent: 'center' },
  cancelText: { color: COLORS.muted, fontWeight: '700' },
  confirmBtn: {
    flex: 1,
    backgroundColor: COLORS.success,
    paddingVertical: 13,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  confirmText: { color: '#FFF', fontWeight: '800', fontSize: 14 },
});
