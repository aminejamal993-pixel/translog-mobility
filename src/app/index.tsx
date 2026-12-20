import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppStore } from '@/store/AppStoreContext';
import { isSupabaseConfigured } from '@/lib/supabase';
import { COLORS, RADIUS } from '@/theme/tokens';
import { UserRole } from '@/types/models';

export default function SplashScreen() {
  const router = useRouter();
  const { isHydrated, currentUser, loginAsDemoRole } = useAppStore();

  useEffect(() => {
    if (!isHydrated || !currentUser) return;
    if (currentUser.role === 'client') {
      router.replace('/(client)');
    } else if (currentUser.role === 'driver') {
      router.replace('/(driver)');
    } else {
      router.replace('/(admin)');
    }
  }, [isHydrated, currentUser, router]);

  const handleQuickRole = (role: UserRole) => {
    loginAsDemoRole(role);
  };

  return (
    <LinearGradient colors={['#0F172A', '#1E3A8A', '#1E40AF']} style={styles.gradient}>
      <SafeAreaView style={styles.container}>
        <View style={styles.brandBlock}>
          <View style={styles.logoCircle}>
            <Ionicons name="navigate" size={40} color="#FFF" />
          </View>
          <Text style={styles.brandName}>TransLog</Text>
          <Text style={styles.tagline}>
            Transport, livraison express, fret et déménagement intelligent en une seule app
          </Text>
        </View>

        <View style={styles.servicesRow}>
          {[
            { label: 'Voiture', icon: 'car-sport' as const, color: '#60A5FA' },
            { label: 'Moto', icon: 'bicycle' as const, color: '#FB923C' },
            { label: 'Camion', icon: 'bus' as const, color: '#2DD4BF' },
            { label: 'Déménag.', icon: 'cube' as const, color: '#C084FC' },
          ].map((s) => (
            <View key={s.label} style={styles.serviceChip}>
              <Ionicons name={s.icon} size={20} color={s.color} />
              <Text style={styles.serviceChipText}>{s.label}</Text>
            </View>
          ))}
        </View>

        {!isHydrated ? (
          <ActivityIndicator size="large" color="#FFF" />
        ) : (
          <View style={styles.actionsCard}>
            {!isSupabaseConfigured && <>
            <Text style={styles.cardTitle}>Accès rapide par acteur</Text>
            <Text style={styles.cardSub}>
              Testez immédiatement les 4 interfaces du cahier des charges
            </Text>

            <View style={styles.roleGrid}>
              <Pressable style={styles.roleBtn} onPress={() => handleQuickRole('client')}>
                <Ionicons name="person" size={20} color={COLORS.primaryLight} />
                <Text style={styles.roleTitle}>Client / Pro</Text>
                <Text style={styles.roleSub}>Réserver & suivre</Text>
              </Pressable>

              <Pressable style={styles.roleBtn} onPress={() => handleQuickRole('driver')}>
                <Ionicons name="car" size={20} color="#F97316" />
                <Text style={styles.roleTitle}>Chauffeur</Text>
                <Text style={styles.roleSub}>Courses & devis</Text>
              </Pressable>

              <Pressable style={styles.roleBtn} onPress={() => handleQuickRole('admin')}>
                <Ionicons name="shield-checkmark" size={20} color="#7C3AED" />
                <Text style={styles.roleTitle}>Admin</Text>
                <Text style={styles.roleSub}>Gestion globale</Text>
              </Pressable>

              <Pressable style={styles.roleBtn} onPress={() => handleQuickRole('logistics')}>
                <Ionicons name="git-network" size={20} color="#0D9488" />
                <Text style={styles.roleTitle}>Logistique</Text>
                <Text style={styles.roleSub}>Supervision flotte</Text>
              </Pressable>
            </View>

            </>}
            <Pressable style={styles.primaryBtn} onPress={() => router.push('/auth/login')}>
              <Text style={styles.primaryBtnText}>Se connecter avec identifiants</Text>
              <Ionicons name="arrow-forward" size={18} color="#FFF" />
            </Pressable>

            <Pressable style={styles.secondaryBtn} onPress={() => router.push('/auth/register')}>
              <Text style={styles.secondaryBtnText}>Créer un nouveau compte</Text>
            </Pressable>
          </View>
        )}
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    justifyContent: 'space-between',
    paddingVertical: 20,
  },
  brandBlock: {
    alignItems: 'center',
    marginTop: 18,
  },
  logoCircle: {
    width: 78,
    height: 78,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  brandName: {
    fontSize: 34,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  tagline: {
    marginTop: 8,
    textAlign: 'center',
    color: '#CBD5E1',
    fontSize: 14,
    lineHeight: 20,
    paddingHorizontal: 10,
  },
  servicesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  serviceChip: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: RADIUS.md,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  serviceChipText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  actionsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: RADIUS.xl,
    padding: 18,
    gap: 12,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.navy,
  },
  cardSub: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: -6,
  },
  roleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  roleBtn: {
    width: '48%',
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.md,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 3,
  },
  roleTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.navy,
    marginTop: 2,
  },
  roleSub: {
    fontSize: 11,
    color: COLORS.muted,
  },
  primaryBtn: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADIUS.md,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryBtn: {
    paddingVertical: 10,
    alignItems: 'center',
  },
  secondaryBtnText: {
    color: COLORS.primaryLight,
    fontSize: 14,
    fontWeight: '700',
  },
});
