import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '@/lib/supabase';
import { COLORS, RADIUS } from '@/theme/tokens';

export default function AuthCallbackScreen() {
  const url = Linking.useLinkingURL();
  const router = useRouter();
  const handled = useRef<string | null>(null);
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('Lien invalide ou expiré. Demandez un nouveau lien.');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!url || handled.current === url) return;
    handled.current = url;
    const params = new URLSearchParams(url.split('#')[1] ?? '');
    const access = params.get('access_token');
    const refresh = params.get('refresh_token');
    if (!supabase || !access || !refresh) {
      return;
    }
    void supabase.auth.setSession({ access_token: access, refresh_token: refresh }).then(async ({ error }) => {
      if (error) {
        setMessage('Lien invalide ou expiré.');
      } else if (params.get('type') === 'recovery') {
        setReady(true);
        setMessage('Choisissez un nouveau mot de passe.');
      } else {
        await supabase?.auth.signOut();
        setMessage('E-mail confirmé. Vous pouvez vous connecter.');
      }
    }).catch(() => setMessage('Connexion impossible. Réessayez.'));
  }, [url]);

  const save = async () => {
    if (!supabase || busy) return;
    if (password.length < 8) {
      setMessage('Saisissez au moins 8 caractères.');
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) { setMessage(error.message); return; }
      await supabase.auth.signOut();
      setReady(false);
      setPassword('');
      setMessage('Mot de passe modifié. Connectez-vous.');
    } catch {
      setMessage('Modification impossible. Réessayez.');
    } finally { setBusy(false); }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.card}>
        <Text style={styles.title}>Compte TransLog</Text>
        <Text style={styles.text}>{message}</Text>
        {ready && <>
          <TextInput style={styles.input} secureTextEntry value={password} onChangeText={setPassword}
            placeholder="Nouveau mot de passe" />
          <Pressable style={styles.button} onPress={save} disabled={busy}>
            <Text style={styles.buttonText}>Enregistrer</Text>
          </Pressable>
        </>}
        {!ready && <Pressable style={styles.button} onPress={() => router.replace('/auth/login')}>
          <Text style={styles.buttonText}>Retour à la connexion</Text>
        </Pressable>}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background, justifyContent: 'center', padding: 20 },
  card: { padding: 20, gap: 14, backgroundColor: COLORS.surface, borderRadius: RADIUS.lg },
  title: { fontSize: 24, fontWeight: '800', color: COLORS.navy },
  text: { color: COLORS.slate },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.md, padding: 12 },
  button: { backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.md, padding: 14, alignItems: 'center' },
  buttonText: { color: '#FFF', fontWeight: '700' },
});
