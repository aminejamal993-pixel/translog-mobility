import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Badge } from '@/components/Badge';
import { useAppStore } from '@/store/AppStoreContext';
import { COLORS, RADIUS, SHADOWS } from '@/theme/tokens';
import { DriverDocument, ServiceType } from '@/types/models';
import { showAlert } from '@/utils/alerts';
import { SERVICE_META } from '@/utils/calculations';

export default function DriverFleetScreen() {
  const {
    currentDriverProfile,
    vehicles,
    vehicleTypes,
    documents,
    addDriverVehicle,
    addOrUpdateDriverDocument,
  } = useAppStore();

  const [vehModal, setVehModal] = useState(false);
  const [brandModel, setBrandModel] = useState('');
  const [plate, setPlate] = useState('');
  const [service, setService] = useState<ServiceType>('voiture');

  const [docModal, setDocModal] = useState(false);
  const [docType, setDocType] = useState<DriverDocument['type']>('permis');
  const [docRef, setDocRef] = useState('');

  if (!currentDriverProfile) return null;

  const myVehicles = vehicles.filter((v) => v.driverId === currentDriverProfile.id);
  const myDocs = documents.filter((d) => d.driverId === currentDriverProfile.id);

  const handleAddVehicle = () => {
    if (!brandModel.trim() || !plate.trim()) {
      showAlert('Champs requis', 'Saisissez le modèle et l’immatriculation.');
      return;
    }
    const vt = vehicleTypes.find((t) => t.service === service) ?? vehicleTypes[0];
    addDriverVehicle({
      driverId: currentDriverProfile.id,
      typeId: vt.id,
      service,
      brandModel: brandModel.trim(),
      plateNumber: plate.trim().toUpperCase(),
      color: 'Blanc',
      maxWeightKg: vt.maxWeightKg,
      maxVolumeM3: vt.maxVolumeM3,
      isActive: true,
    });
    setBrandModel('');
    setPlate('');
    setVehModal(false);
  };

  const handleSaveDoc = () => {
    if (!docRef.trim()) {
      showAlert('Référence requise', 'Saisissez le numéro du document.');
      return;
    }
    const labels: Record<DriverDocument['type'], string> = {
      permis: 'Permis de conduire',
      carte_grise: 'Carte grise du véhicule',
      assurance: 'Attestation d’assurance',
      visite_technique: 'Visite technique',
    };
    addOrUpdateDriverDocument({
      driverId: currentDriverProfile.id,
      type: docType,
      label: labels[docType],
      referenceNumber: docRef.trim().toUpperCase(),
      expiryDate: '2028-12-31',
    });
    setDocRef('');
    setDocModal(false);
    showAlert('Document soumis', 'En attente de validation par l’administrateur.');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.sectionHeader}>
          <Text style={styles.title}>Mes véhicules ({myVehicles.length})</Text>
          <Pressable style={styles.addBtn} onPress={() => setVehModal(true)}>
            <Ionicons name="add" size={16} color="#FFF" />
            <Text style={styles.addBtnText}>Ajouter</Text>
          </Pressable>
        </View>

        {myVehicles.map((v) => {
          const svc = SERVICE_META[v.service];
          return (
            <View key={v.id} style={styles.card}>
              <View style={styles.row}>
                <View style={[styles.iconBox, { backgroundColor: svc.softBg }]}>
                  <Ionicons
                    name={svc.icon as keyof typeof Ionicons.glyphMap}
                    size={20}
                    color={svc.color}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{v.brandModel}</Text>
                  <Text style={styles.meta}>
                    {svc.shortTitle} • Immat. {v.plateNumber}
                  </Text>
                  <Text style={styles.meta}>
                    Capacité : {v.maxWeightKg} kg • {v.maxVolumeM3} m³
                  </Text>
                </View>
                <Badge label="Actif" color={COLORS.success} bg={COLORS.successSoft} />
              </View>
            </View>
          );
        })}

        <View style={[styles.sectionHeader, { marginTop: 10 }]}>
          <Text style={styles.title}>Documents administratifs</Text>
          <Pressable style={styles.addBtn} onPress={() => setDocModal(true)}>
            <Ionicons name="document-attach" size={15} color="#FFF" />
            <Text style={styles.addBtnText}>Soumettre</Text>
          </Pressable>
        </View>

        {myDocs.map((d) => {
          const stColor =
            d.status === 'valide'
              ? COLORS.success
              : d.status === 'rejete'
                ? COLORS.danger
                : COLORS.warning;
          const stBg =
            d.status === 'valide'
              ? COLORS.successSoft
              : d.status === 'rejete'
                ? COLORS.dangerSoft
                : COLORS.warningSoft;
          return (
            <View key={d.id} style={styles.card}>
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{d.label}</Text>
                  <Text style={styles.meta}>
                    N° {d.referenceNumber} • Expire le {d.expiryDate}
                  </Text>
                </View>
                <Badge label={d.status.replace('_', ' ')} color={stColor} bg={stBg} />
              </View>
            </View>
          );
        })}
      </ScrollView>

      {/* Add Vehicle Modal */}
      <Modal visible={vehModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Nouveau véhicule</Text>
            <View style={styles.chipsRow}>
              {(['voiture', 'moto', 'camion', 'demenagement'] as ServiceType[]).map((s) => (
                <Pressable
                  key={s}
                  style={[styles.chip, service === s && styles.chipActive]}
                  onPress={() => setService(s)}
                >
                  <Text style={[styles.chipText, service === s && styles.chipTextActive]}>
                    {SERVICE_META[s].shortTitle}
                  </Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              style={styles.input}
              value={brandModel}
              onChangeText={setBrandModel}
              placeholder="Marque & modèle (ex : Renault Master 15 m³)"
            />
            <TextInput
              style={styles.input}
              value={plate}
              onChangeText={setPlate}
              placeholder="Immatriculation (ex : 12345-A-6)"
            />
            <View style={styles.modalActions}>
              <Pressable style={styles.cancelBtn} onPress={() => setVehModal(false)}>
                <Text style={styles.cancelText}>Annuler</Text>
              </Pressable>
              <Pressable style={styles.confirmBtn} onPress={handleAddVehicle}>
                <Text style={styles.confirmText}>Enregistrer</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Submit Document Modal */}
      <Modal visible={docModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Soumettre un document</Text>
            <View style={styles.chipsRow}>
              {(
                [
                  { id: 'permis', label: 'Permis' },
                  { id: 'carte_grise', label: 'Carte grise' },
                  { id: 'assurance', label: 'Assurance' },
                  { id: 'visite_technique', label: 'Visite tech.' },
                ] as const
              ).map((t) => (
                <Pressable
                  key={t.id}
                  style={[styles.chip, docType === t.id && styles.chipActive]}
                  onPress={() => setDocType(t.id)}
                >
                  <Text style={[styles.chipText, docType === t.id && styles.chipTextActive]}>
                    {t.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              style={styles.input}
              value={docRef}
              onChangeText={setDocRef}
              placeholder="Numéro de référence du document"
            />
            <View style={styles.modalActions}>
              <Pressable style={styles.cancelBtn} onPress={() => setDocModal(false)}>
                <Text style={styles.cancelText}>Annuler</Text>
              </Pressable>
              <Pressable style={styles.confirmBtn} onPress={handleSaveDoc}>
                <Text style={styles.confirmText}>Envoyer</Text>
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
  container: { padding: 16, gap: 12, paddingBottom: 32 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 19, fontWeight: '800', color: COLORS.navy },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F97316',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  addBtnText: { color: '#FFF', fontSize: 12, fontWeight: '800' },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: { width: 40, height: 40, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 14, fontWeight: '800', color: COLORS.navy },
  meta: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: 18, gap: 12 },
  modalTitle: { fontSize: 17, fontWeight: '800', color: COLORS.navy },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: '#FFF7ED', borderColor: '#F97316' },
  chipText: { fontSize: 12, fontWeight: '700', color: COLORS.slate },
  chipTextActive: { color: '#EA580C' },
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
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12 },
  cancelBtn: { paddingVertical: 10, paddingHorizontal: 12 },
  cancelText: { color: COLORS.muted, fontWeight: '700' },
  confirmBtn: {
    backgroundColor: '#F97316',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
  },
  confirmText: { color: '#FFF', fontWeight: '800' },
});
