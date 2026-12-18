import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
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
import { showAlert } from '@/utils/alerts';

export default function LoginScreen() {
  const router = useRouter();
  const { loginWithEmail, users } = useAppStore();
  const [email, setEmail] = useState('salma.bennani@atlas-pro.ma');
  const [password, setPassword] = useState('********');
  const [otpModal, setOtpModal] = useState(false);
  const [resetEmail, setResetEmail] = useState('');

  const handleLogin = () => {
    const res = loginWithEmail(email);
    if (!res.ok) {
      showAlert('Connexion impossible', res.error);
      return;
    }
    const u = users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
    if (u?.role === 'driver') router.replace('/(driver)');
    else if (u?.role === 'admin' || u?.role === 'logistics') router.replace('/(admin)');
    else router.replace('/(client)');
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

            <Pressable style={styles.submitBtn} onPress={handleLogin}>
              <Text style={styles.submitText}>Se connecter</Text>
            </Pressable>
          </View>

          <View style={styles.accountsHint}>
            <Text style={styles.hintTitle}>Comptes de démonstration disponibles :</Text>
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
          </View>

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
              Saisissez votre e-mail ou téléphone pour recevoir un code de vérification OTP.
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
                  setOtpModal(false);
                  showAlert('Code OTP envoyé', 'Un lien de réinitialisation a été envoyé.');
                }}
              >
                <Text style={styles.modalConfirmText}>Envoyer OTP</Text>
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
