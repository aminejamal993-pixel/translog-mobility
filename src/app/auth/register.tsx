import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppStore } from '@/store/AppStoreContext';
import { COLORS, RADIUS } from '@/theme/tokens';
import { UserRole } from '@/types/models';
import { showAlert } from '@/utils/alerts';

export default function RegisterScreen() {
  const router = useRouter();
  const { registerUser } = useAppStore();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+212 6 ');
  const [role, setRole] = useState<UserRole>('client');
  const [isCompany, setIsCompany] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('4920');

  const handleRegister = () => {
    if (!name.trim() || !email.trim() || phone.trim().length < 8) {
      showAlert('Champs requis', 'Veuillez renseigner votre nom, e-mail et téléphone.');
      return;
    }
    if (!otpSent) {
      setOtpSent(true);
      showAlert(
        'Vérification SMS',
        `Un code OTP de vérification (4920) a été envoyé au ${phone}.`
      );
      return;
    }
    if (otpCode.trim().length < 4) {
      showAlert('Code OTP', 'Veuillez saisir le code à 4 chiffres.');
      return;
    }

    const created = registerUser({
      name,
      email,
      phone,
      role,
      companyName: isCompany ? companyName : undefined,
    });

    if (created.role === 'driver') router.replace('/(driver)');
    else if (created.role === 'admin' || created.role === 'logistics') router.replace('/(admin)');
    else router.replace('/(client)');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={COLORS.navy} />
        </Pressable>

        <Text style={styles.title}>Créer un compte</Text>
        <Text style={styles.subtitle}>
          Inscription avec vérification du numéro de téléphone et choix du profil
        </Text>

        <View style={styles.form}>
          <Text style={styles.label}>Type de profil</Text>
          <View style={styles.roleRow}>
            {[
              { id: 'client' as const, label: 'Client' },
              { id: 'driver' as const, label: 'Chauffeur / Transp.' },
            ].map((item) => (
              <Pressable
                key={item.id}
                style={[styles.roleChip, role === item.id && styles.roleChipActive]}
                onPress={() => setRole(item.id)}
              >
                <Text style={[styles.roleText, role === item.id && styles.roleTextActive]}>
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Nom complet</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Ex : Mehdi El Idrissi"
          />

          <Text style={styles.label}>Adresse e-mail</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="mehdi@exemple.ma"
          />

          <Text style={styles.label}>Numéro de téléphone</Text>
          <TextInput
            style={styles.input}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="+212 6 XX XX XX XX"
          />

          {role === 'client' && (
            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Compte professionnel (Entreprise)</Text>
                <Text style={styles.helper}>Facturation TVA, collaborateurs & commandes multiples</Text>
              </View>
              <Switch value={isCompany} onValueChange={setIsCompany} />
            </View>
          )}

          {isCompany && role === 'client' && (
            <>
              <Text style={styles.label}>Raison sociale de l’entreprise</Text>
              <TextInput
                style={styles.input}
                value={companyName}
                onChangeText={setCompanyName}
                placeholder="Ex : Maghreb Logistique SARL"
              />
            </>
          )}

          {otpSent && (
            <View style={styles.otpBox}>
              <Text style={styles.label}>Code OTP de vérification téléphone</Text>
              <TextInput
                style={styles.input}
                value={otpCode}
                onChangeText={setOtpCode}
                keyboardType="number-pad"
                maxLength={6}
              />
            </View>
          )}

          <Pressable style={styles.submitBtn} onPress={handleRegister}>
            <Text style={styles.submitText}>
              {otpSent ? 'Valider l’inscription' : 'Vérifier le téléphone (OTP)'}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  container: { padding: 20, gap: 14 },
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
  subtitle: { fontSize: 13, color: COLORS.muted, marginTop: -6 },
  form: {
    backgroundColor: COLORS.surface,
    padding: 18,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  label: { fontSize: 13, fontWeight: '700', color: COLORS.slate },
  helper: { fontSize: 11, color: COLORS.muted },
  roleRow: { flexDirection: 'row', gap: 10 },
  roleChip: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  roleChipActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primaryLight,
  },
  roleText: { fontSize: 13, fontWeight: '700', color: COLORS.slate },
  roleTextActive: { color: COLORS.primaryLight },
  input: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: COLORS.navy,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    gap: 12,
  },
  otpBox: {
    backgroundColor: COLORS.successSoft,
    padding: 12,
    borderRadius: RADIUS.md,
    gap: 6,
  },
  submitBtn: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADIUS.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 6,
  },
  submitText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
});
