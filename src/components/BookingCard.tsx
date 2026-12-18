import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS, SHADOWS } from '@/theme/tokens';
import { Booking } from '@/types/models';
import { formatMoney, SERVICE_META, STATUS_META } from '@/utils/calculations';
import { Badge } from './Badge';

interface BookingCardProps {
  booking: Booking;
  onPress: () => void;
}

export const BookingCard: React.FC<BookingCardProps> = ({ booking, onPress }) => {
  const svc = SERVICE_META[booking.service];
  const st = STATUS_META[booking.status];

  return (
    <Pressable style={styles.card} onPress={onPress}>
      <View style={styles.topRow}>
        <View style={styles.serviceRow}>
          <View style={[styles.iconBox, { backgroundColor: svc.softBg }]}>
            <Ionicons name={svc.icon as keyof typeof Ionicons.glyphMap} size={18} color={svc.color} />
          </View>
          <View>
            <Text style={styles.serviceTitle}>{svc.shortTitle} • {booking.vehicleTypeName}</Text>
            <Text style={styles.ref}>{booking.reference}</Text>
          </View>
        </View>
        <Badge label={st.label} color={st.color} bg={st.bg} />
      </View>

      <View style={styles.routeBox}>
        <View style={styles.routeLine}>
          <View style={[styles.dot, { backgroundColor: svc.color }]} />
          <Text style={styles.address} numberOfLines={1}>{booking.originAddress}</Text>
        </View>
        {booking.stops.length > 0 && (
          <Text style={styles.stopsHint}>+ {booking.stops.length} arrêt(s) intermédiaire(s)</Text>
        )}
        <View style={styles.routeLine}>
          <View style={[styles.dot, { backgroundColor: COLORS.danger }]} />
          <Text style={styles.address} numberOfLines={1}>{booking.destinationAddress}</Text>
        </View>
      </View>

      <View style={styles.footer}>
        <View style={styles.metaRow}>
          <Ionicons name="navigate-outline" size={14} color={COLORS.muted} />
          <Text style={styles.metaText}>{booking.distanceKm} km</Text>
          {booking.quoteOffers.length > 0 && booking.status === 'en_attente' && (
            <View style={styles.quotePill}>
              <Text style={styles.quotePillText}>{booking.quoteOffers.length} devis</Text>
            </View>
          )}
          {booking.cargoDetails?.isSharedTransport && (
            <View style={styles.sharedPill}>
              <Text style={styles.sharedPillText}>Partagé -28%</Text>
            </View>
          )}
        </View>
        <Text style={styles.price}>{formatMoney(booking.priceBreakdown.totalMad)}</Text>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
    ...SHADOWS.sm,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  serviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.navy,
  },
  ref: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 1,
  },
  routeBox: {
    gap: 5,
    paddingLeft: 4,
  },
  routeLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  address: {
    fontSize: 13,
    color: COLORS.slate,
    flex: 1,
  },
  stopsHint: {
    fontSize: 11,
    color: COLORS.warning,
    fontWeight: '600',
    paddingLeft: 16,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceAlt,
    paddingTop: 10,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 12,
    color: COLORS.muted,
    fontWeight: '600',
  },
  quotePill: {
    backgroundColor: '#F5F3FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  quotePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#7C3AED',
  },
  sharedPill: {
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  sharedPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0D9488',
  },
  price: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.navy,
  },
});
