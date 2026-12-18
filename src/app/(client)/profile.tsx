import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppStore } from '@/store/AppStoreContext';
import { COLORS, RADIUS, SHADOWS } from '@/theme/tokens';
import { showAlert, showConfirm } from '@/utils/alerts';
import { formatMoney } from '@/utils/calculations';

export default function ClientProfileScreen() {
  const router = useRouter();
  const {
    currentUser,
    currentCompany,
    invoices,
    updateCurrentUserProfile,
    addCompanyCollaborator,
    loginAsDemoRole,
    logout,
    deleteCurrentUserAccount,
  } = useAppStore();

  const [name, setName] = useState(currentUser?.name ?? '');
  const [phone, setPhone] = useState(currentUser?.phone ?? '');
  const [newCollab, setNewCollab] = useState('');

  const handleSave = () => {
    updateCurrentUserProfile({ name, phone });
    showAlert('Profil mis à jour', 'Vos informations personnelles ont été enregistrées.');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Mon Profil & Espace Pro</Text>

        {/* User Summary */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{currentUser?.avatarInitials ?? 'TR'}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.userName}>{currentUser?.name}</Text>
            <Text style={styles.userEmail}>{currentUser?.email}</Text>
            <View style={styles.verifiedRow}>
              <Ionicons name="checkmark-circle" size={14} color={COLORS.success} />
              <Text style={styles.verifiedText}>Téléphone vérifié • {currentUser?.loyaltyPoints ?? 0} pts fidélité</Text>
            </View>
          </View>
        </View>

        {/* Edit Info */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Informations personnelles</Text>
          <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Nom" />
          <TextInput style={styles.input} value={phone} onChangeText={setPhone} placeholder="Téléphone" />
          <Pressable style={styles.saveBtn} onPress={handleSave}>
            <Text style={styles.saveBtnText}>Enregistrer les modifications</Text>
          </Pressable>
        </View>

        {/* Espace Professionnel (Section 5.6) */}
        {currentCompany && (
          <View style={styles.card}>
            <View style={styles.proHeader}>
              <Ionicons name="business" size={20} color={COLORS.primaryLight} />
              <Text style={styles.cardTitle}>Espace Professionnel • {currentCompany.name}</Text>
            </View>
            <Text style={styles.metaText}>{currentCompany.taxId} • {currentCompany.address}</Text>
            <View style={styles.proStats}>
              <View style={styles.statBox}>
                <Text style={styles.statVal}>{formatMoney(currentCompany.spentThisMonthMad)}</Text>
                <Text style={styles.statLbl}>Dépensé ce mois</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statVal}>{formatMoney(currentCompany.monthlyBudgetMad)}</Text>
                <Text style={styles.statLbl}>Budget mensuel</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statVal}>{invoices.length}</Text>
                <Text style={styles.statLbl}>Factures</Text>
              </View>
            </View>

            <Text style={styles.subTitle}>Collaborateurs autorisés</Text>
            {currentCompany.collaborators.map((c, idx) => (
              <Text key={idx} style={styles.collabItem}>• {c}</Text>
            ))}

            <View style={styles.addCollabRow}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                value={newCollab}
                onChangeText={setNewCollab}
                placeholder="Nom collaborateur (ex : Sara - Finance)"
              />
              <Pressable
                style={styles.addBtn}
                onPress={() => {
                  addCompanyCollaborator(currentCompany.id, newCollab);
                  setNewCollab('');
                }}
              >
                <Ionicons name="add" size={20} color="#FFF" />
              </Pressable>
            </View>
          </View>
        )}

        {/* Role Switcher */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Changer d’interface (Démo multi-acteurs)</Text>
          <View style={styles.roleRow}>
            <Pressable
              style={styles.roleChip}
              onPress={() => {
                loginAsDemoRole('driver');
                router.replace('/(driver)');
              }}
            >
              <Text style={styles.roleChipText}>Passer en Chauffeur</Text>
            </Pressable>
            <Pressable
              style={styles.roleChip}
              onPress={() => {
                loginAsDemoRole('admin');
                router.replace('/(admin)');
              }}
            >
              <Text style={styles.roleChipText}>Passer en Admin / Logistique</Text>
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

        <Pressable
          style={styles.deleteBtn}
          onPress={() =>
            showConfirm({
              title: 'Supprimer le compte',
              message: 'Confirmez-vous la suppression du compte ?',
              confirmText: 'Supprimer',
              destructive: true,
              onConfirm: () => {
                deleteCurrentUserAccount();
                router.replace('/');
              },
            })
          }
        >
          <Text style={styles.deleteText}>Supprimer mon compte</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  container: { padding: 16, gap: 14, paddingBottom: 36 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.navy },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: COLORS.surface,
    padding: 16,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#FFF', fontSize: 18, fontWeight: '800' },
  userName: { fontSize: 17, fontWeight: '800', color: COLORS.navy },
  userEmail: { fontSize: 13, color: COLORS.muted },
  verifiedRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 },
  verifiedText: { fontSize: 12, color: COLORS.success, fontWeight: '700' },
  card: {
    backgroundColor: COLORS.surface,
    padding: 14,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  cardTitle: { fontSize: 15, fontWeight: '800', color: COLORS.navy },
  subTitle: { fontSize: 13, fontWeight: '700', color: COLORS.slate, marginTop: 4 },
  metaText: { fontSize: 12, color: COLORS.muted },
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
  saveBtn: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADIUS.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  saveBtnText: { color: '#FFF', fontWeight: '700', fontSize: 14 },
  proHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  proStats: { flexDirection: 'row', gap: 8 },
  statBox: {
    flex: 1,
    backgroundColor: COLORS.surfaceAlt,
    padding: 10,
    borderRadius: RADIUS.md,
  },
  statVal: { fontSize: 14, fontWeight: '800', color: COLORS.navy },
  statLbl: { fontSize: 11, color: COLORS.muted },
  collabItem: { fontSize: 13, color: COLORS.slate },
  addCollabRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  addBtn: {
    backgroundColor: COLORS.primaryLight,
    width: 42,
    height: 42,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleRow: { flexDirection: 'row', gap: 8 },
  roleChip: {
    flex: 1,
    backgroundColor: COLORS.primarySoft,
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  roleChipText: { color: COLORS.primary, fontSize: 12, fontWeight: '800', textAlign: 'center' },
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
  deleteBtn: { alignItems: 'center', paddingVertical: 8 },
  deleteText: { fontSize: 13, fontWeight: '700', color: COLORS.danger },
});
