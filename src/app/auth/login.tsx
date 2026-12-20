import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppStore } from '@/store/AppStoreContext';
import { COLORS, RADIUS } from '@/theme/tokens';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { showAlert } from '@/utils/alerts';
import type { UserRole } from '@/types/models';

const roles: { id: UserRole; label: string }[] = [
  { id: 'client', label: 'Client' },
  { id: 'driver', label: 'Chauffeur' },
  { id: 'logistics', label: 'Logistique' },
  { id: 'admin', label: 'Admin' },
];

export default function LoginScreen() {
  const router = useRouter();
  const { loginWithEmail, users, currentUser } = useAppStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('client');
  const [busy, setBusy] = useState(false);
  const [otpModal, setOtpModal] = useState(false);
  const [resetEmail, setResetEmail] = useState('');

  useEffect(() => {
    if (!currentUser || currentUser.isSuspended) return;
    if (currentUser.role === 'driver') router.replace('/(driver)');
    else if (currentUser.role === 'admin' || currentUser.role === 'logistics') router.replace('/(admin)');
    else router.replace('/(client)');
  }, [currentUser, router]);

  const handleLogin = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await loginWithEmail(email, password, role);
      if (!res.ok) { showAlert('Connexion impossible', res.error ?? 'Veuillez réessayer.'); return; }
    } catch {
      showAlert('Connexion impossible', 'Vérifiez votre connexion Internet.');
    } finally { setBusy(false); }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.container}>
          <Pressable style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color={COLORS.navy} />
          </Pressable>

          <Text style={styles.title}>Connexion sécurisée</Text>
          <Text style={styles.subtitle}>
            Authentification JWT / OTP — accédez à votre espace TransLog
          </Text>

          <View style={styles.form}>
            <Text style={styles.label}>Votre rôle</Text>
            <View style={styles.roleRow}>
              {roles.map((item) => (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: role === item.id }}
                  style={[styles.roleChip, role === item.id && styles.roleSelected]}
                  onPress={() => setRole(item.id)}
                >
                  <Text style={[styles.roleText, role === item.id && styles.roleSelectedText]}>{item.label}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.label}>Adresse e-mail</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="exemple@domaine.ma"
            />

            <Text style={styles.label}>Mot de passe</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="••••••••"
            />

            <Pressable onPress={() => setOtpModal(true)} style={styles.forgotLink}>
              <Text style={styles.forgotText}>Mot de passe oublié ? Réinitialiser</Text>
            </Pressable>

            <Pressable style={styles.submitBtn} onPress={handleLogin} disabled={busy}>
              <Text style={styles.submitText}>{busy ? 'Connexion…' : 'Se connecter'}</Text>
            </Pressable>
          </View>

          {!isSupabaseConfigured && <View style={styles.accountsHint}>
            <Text style={styles.hintTitle}>Comptes de démonstration · mot de passe : demo1234</Text>
            {users.map((u) => (
              <Pressable
                key={u.id}
                style={styles.hintItem}
                onPress={() => setEmail(u.email)}
              >
                <Text style={styles.hintRole}>{u.role.toUpperCase()}</Text>
                <Text style={styles.hintEmail}>{u.email}</Text>
              </Pressable>
            ))}
          </View>}

          <Pressable style={styles.footerLink} onPress={() => router.push('/auth/register')}>
            <Text style={styles.footerText}>
              Pas encore de compte ? <Text style={styles.footerBold}>S’inscrire</Text>
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={otpModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Réinitialisation du mot de passe</Text>
            <Text style={styles.modalDesc}>
              Saisissez votre e-mail pour recevoir un lien de réinitialisation.
            </Text>
            <TextInput
              style={styles.input}
              value={resetEmail}
              onChangeText={setResetEmail}
              placeholder="E-mail ou numéro +212..."
            />
            <View style={styles.modalActions}>
              <Pressable style={styles.modalCancel} onPress={() => setOtpModal(false)}>
                <Text style={styles.modalCancelText}>Annuler</Text>
              </Pressable>
              <Pressable
                style={styles.modalConfirm}
                onPress={() => {
                  if (!supabase || !resetEmail.trim()) {
                    showAlert('Réinitialisation', 'Saisissez votre e-mail. Supabase est requis.');
                    return;
                  }
                  void supabase.auth.resetPasswordForEmail(resetEmail.trim(), {
                    redirectTo: Linking.createURL('auth/recovery'),
                  }).then(({ error }) => {
                    if (error) showAlert('Réinitialisation', error.message);
                    else {
                      setOtpModal(false);
                      showAlert('Réinitialisation', 'Si ce compte existe, un lien a été envoyé.');
                    }
                  }).catch(() => showAlert('Réinitialisation', 'Vérifiez votre connexion Internet.'));
                }}
              >
                <Text style={styles.modalConfirmText}>Envoyer le lien</Text>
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
  container: { padding: 20, gap: 16 },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  title: { fontSize: 26, fontWeight: '800', color: COLORS.navy },
  subtitle: { fontSize: 14, color: COLORS.muted, marginTop: -8 },
  form: {
    backgroundColor: COLORS.surface,
    padding: 18,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  label: { fontSize: 13, fontWeight: '700', color: COLORS.slate },
  roleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  roleChip: { borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.md, paddingHorizontal: 12, paddingVertical: 8 },
  roleSelected: { backgroundColor: COLORS.primaryLight, borderColor: COLORS.primaryLight },
  roleText: { color: COLORS.navy, fontWeight: '600' },
  roleSelectedText: { color: '#FFF' },
  input: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORS.navy,
  },
  forgotLink: { alignSelf: 'flex-end', paddingVertical: 4 },
  forgotText: { color: COLORS.primaryLight, fontSize: 13, fontWeight: '600' },
  submitBtn: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADIUS.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 6,
  },
  submitText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  accountsHint: {
    backgroundColor: COLORS.primarySoft,
    padding: 14,
    borderRadius: RADIUS.md,
    gap: 8,
  },
  hintTitle: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  hintItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  hintRole: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFF',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  hintEmail: { fontSize: 13, color: COLORS.navy, fontWeight: '500' },
  footerLink: { alignItems: 'center', paddingVertical: 10 },
  footerText: { fontSize: 14, color: COLORS.muted },
  footerBold: { color: COLORS.primaryLight, fontWeight: '700' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 20,
    gap: 12,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: COLORS.navy },
  modalDesc: { fontSize: 13, color: COLORS.muted },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 6 },
  modalCancel: { paddingHorizontal: 14, paddingVertical: 10 },
  modalCancelText: { color: COLORS.muted, fontWeight: '700' },
  modalConfirm: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
  },
  modalConfirmText: { color: '#FFF', fontWeight: '700' },
});
