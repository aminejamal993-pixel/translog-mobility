import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BookingCard } from '@/components/BookingCard';
import { InteractiveMap } from '@/components/InteractiveMap';
import { useAppStore } from '@/store/AppStoreContext';
import { COLORS, RADIUS, SHADOWS } from '@/theme/tokens';
import { ServiceType } from '@/types/models';
import { SERVICE_META } from '@/utils/calculations';

const SERVICE_LIST: ServiceType[] = ['voiture', 'moto', 'camion', 'demenagement'];

export default function ClientHomeScreen() {
  const router = useRouter();
  const { currentUser, currentCompany, bookings, drivers, promotions } = useAppStore();

  const clientBookings = bookings.filter(
    (b) => !currentUser || b.clientId === currentUser.id
  );
  const activeBooking = clientBookings.find(
    (b) => b.status !== 'terminee' && b.status !== 'annulee'
  );
  const activePromo = promotions.find((p) => p.isActive);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Bonjour, {currentUser?.name.split(' ')[0] ?? 'Client'}</Text>
            <Text style={styles.subGreeting}>
              {currentCompany ? `${currentCompany.name} • Espace Pro` : 'Où souhaitez-vous aller ou expédier ?'}
            </Text>
          </View>
          <View style={styles.loyaltyPill}>
            <Ionicons name="star" size={14} color="#D97706" />
            <Text style={styles.loyaltyText}>{currentUser?.loyaltyPoints ?? 0} pts</Text>
          </View>
        </View>

        {/* Promo Banner */}
        {activePromo && (
          <LinearGradient
            colors={['#1E3A8A', '#2563EB']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.promoBanner}
          >
            <View style={{ flex: 1, gap: 4 }}>
              <View style={styles.promoTag}>
                <Text style={styles.promoTagText}>CODE : {activePromo.code}</Text>
              </View>
              <Text style={styles.promoTitle}>{activePromo.title}</Text>
              <Text style={styles.promoDesc}>{activePromo.description}</Text>
            </View>
            <Ionicons name="pricetag" size={34} color="rgba(255,255,255,0.85)" />
          </LinearGradient>
        )}

        {/* 4 Core Services */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Nos 4 services de transport</Text>
        </View>

        <View style={styles.servicesGrid}>
          {SERVICE_LIST.map((svcKey) => {
            const svc = SERVICE_META[svcKey];
            return (
              <Pressable
                key={svcKey}
                style={styles.serviceCard}
                onPress={() =>
                  router.push({ pathname: '/(client)/book', params: { service: svcKey } })
                }
              >
                <View style={[styles.serviceIcon, { backgroundColor: svc.softBg }]}>
                  <Ionicons
                    name={svc.icon as keyof typeof Ionicons.glyphMap}
                    size={24}
                    color={svc.color}
                  />
                </View>
                <Text style={styles.serviceTitle}>{svc.title}</Text>
                <Text style={styles.serviceSub}>{svc.subtitle}</Text>
                <View style={styles.serviceCta}>
                  <Text style={[styles.serviceCtaText, { color: svc.color }]}>Réserver</Text>
                  <Ionicons name="chevron-forward" size={14} color={svc.color} />
                </View>
              </Pressable>
            );
          })}
        </View>

        {/* Active Order Live Tracking */}
        {activeBooking && (
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Commande en cours</Text>
              <Pressable onPress={() => router.push(`/booking/${activeBooking.id}`)}>
                <Text style={styles.seeAll}>Suivi GPS →</Text>
              </Pressable>
            </View>
            <BookingCard
              booking={activeBooking}
              onPress={() => router.push(`/booking/${activeBooking.id}`)}
            />
          </View>
        )}

        {/* Live Nearby Fleet Map */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Véhicules disponibles autour de vous</Text>
            <Text style={styles.onlineCount}>
              {drivers.filter((d) => d.isOnline).length} en ligne
            </Text>
          </View>
          <InteractiveMap
            origin={activeBooking?.originCoord ?? { latitude: 33.5868, longitude: -7.6324 }}
            destination={activeBooking?.destinationCoord}
            stops={activeBooking?.stops}
            driverCoord={activeBooking?.driverCurrentCoord}
            nearbyDrivers={drivers}
            service={activeBooking?.service ?? 'voiture'}
            distanceKm={activeBooking?.distanceKm}
            etaMinutes={activeBooking?.estimatedDurationMin}
            height={190}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  container: { padding: 18, gap: 16, paddingBottom: 28 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  greeting: { fontSize: 22, fontWeight: '800', color: COLORS.navy },
  subGreeting: { fontSize: 13, color: COLORS.muted, marginTop: 2 },
  loyaltyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  loyaltyText: { fontSize: 13, fontWeight: '800', color: '#B45309' },
  promoBanner: {
    borderRadius: RADIUS.lg,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...SHADOWS.md,
  },
  promoTag: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  promoTagText: { color: '#FFF', fontSize: 11, fontWeight: '800' },
  promoTitle: { color: '#FFF', fontSize: 16, fontWeight: '800' },
  promoDesc: { color: '#DBEAFE', fontSize: 12 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.navy },
  seeAll: { fontSize: 13, fontWeight: '700', color: COLORS.primaryLight },
  onlineCount: { fontSize: 12, fontWeight: '700', color: COLORS.success },
  servicesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  serviceCard: {
    width: '48%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
    ...SHADOWS.sm,
  },
  serviceIcon: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  serviceTitle: { fontSize: 15, fontWeight: '800', color: COLORS.navy },
  serviceSub: { fontSize: 12, color: COLORS.muted, minHeight: 32 },
  serviceCta: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 4 },
  serviceCtaText: { fontSize: 12, fontWeight: '700' },
  sectionBlock: { gap: 10 },
});
