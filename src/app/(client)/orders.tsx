import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BookingCard } from '@/components/BookingCard';
import { useAppStore } from '@/store/AppStoreContext';
import { COLORS, RADIUS } from '@/theme/tokens';

type FilterTab = 'all' | 'active' | 'quotes' | 'done';

export default function ClientOrdersScreen() {
  const router = useRouter();
  const { bookings, currentUser } = useAppStore();
  const [filter, setFilter] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const mine = bookings.filter((b) => {
      if (currentUser && b.clientId !== currentUser.id) return false;
      if (!q) return true;
      return (
        b.reference.toLowerCase().includes(q) ||
        b.originAddress.toLowerCase().includes(q) ||
        b.destinationAddress.toLowerCase().includes(q) ||
        (b.driverName?.toLowerCase().includes(q) ?? false)
      );
    });
    if (filter === 'active') {
      return mine.filter((b) => b.status !== 'terminee' && b.status !== 'annulee');
    }
    if (filter === 'quotes') {
      return mine.filter((b) => b.isQuoteRequest);
    }
    if (filter === 'done') {
      return mine.filter((b) => b.status === 'terminee' || b.status === 'annulee');
    }
    return mine;
  }, [bookings, currentUser, filter, searchQuery]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Mes commandes & devis</Text>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={16} color={COLORS.muted} />
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Rechercher par réf., adresse, chauffeur..."
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={16} color={COLORS.muted} />
            </Pressable>
          )}
        </View>
        <View style={styles.tabs}>
          {[
            { id: 'all' as const, label: 'Toutes' },
            { id: 'active' as const, label: 'En cours' },
            { id: 'quotes' as const, label: 'Devis' },
            { id: 'done' as const, label: 'Historique' },
          ].map((t) => (
            <Pressable
              key={t.id}
              style={[styles.tab, filter === t.id && styles.tabActive]}
              onPress={() => setFilter(t.id)}
            >
              <Text style={[styles.tabText, filter === t.id && styles.tabTextActive]}>
                {t.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        {filtered.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>Aucune commande dans cette catégorie.</Text>
          </View>
        ) : (
          filtered.map((b) => (
            <BookingCard
              key={b.id}
              booking={b}
              onPress={() => router.push(`/booking/${b.id}`)}
            />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  header: { padding: 16, paddingBottom: 8, gap: 12 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.navy },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchInput: { flex: 1, fontSize: 13, color: COLORS.navy },
  tabs: { flexDirection: 'row', gap: 8 },
  tab: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tabActive: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  tabText: { fontSize: 12, fontWeight: '700', color: COLORS.slate },
  tabTextActive: { color: '#FFF' },
  list: { padding: 16, gap: 12, paddingBottom: 32 },
  empty: { padding: 40, alignItems: 'center' },
  emptyText: { color: COLORS.muted, fontSize: 14 },
});
