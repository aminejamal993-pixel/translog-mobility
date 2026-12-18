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
import { Badge } from '@/components/Badge';
import { useAppStore } from '@/store/AppStoreContext';
import { COLORS, RADIUS, SHADOWS } from '@/theme/tokens';
import { showAlert } from '@/utils/alerts';
import { formatMoney } from '@/utils/calculations';

export default function AdminFinanceScreen() {
  const {
    pricingRules,
    payments,
    promotions,
    updatePricingRule,
    refundPayment,
    addPromotion,
    togglePromotionActive,
  } = useAppStore();

  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoPct, setNewPromoPct] = useState('10');

  const handleCreatePromo = () => {
    if (!newPromoCode.trim()) return;
    addPromotion({
      code: newPromoCode.trim().toUpperCase(),
      title: `-${newPromoPct}% code ${newPromoCode.trim().toUpperCase()}`,
      description: 'Promotion créée par l’administrateur',
      discountPct: Number(newPromoPct) || 10,
      maxDiscountMad: 150,
      applicableServices: ['voiture', 'moto', 'camion', 'demenagement'],
      isActive: true,
      expiresAt: '2027-12-31',
    });
    setNewPromoCode('');
    showAlert('Code promo créé');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Tarifs, Paiements & Promotions</Text>

        {/* Tarification */}
        <Text style={styles.sectionTitle}>Grille tarifaire par service</Text>
        {pricingRules.map((rule) => (
          <View key={rule.service} style={styles.card}>
            <Text style={styles.cardTitle}>{rule.label}</Text>
            <View style={styles.tariffRow}>
              <View style={styles.tariffBox}>
                <Text style={styles.lbl}>Base (DH)</Text>
                <TextInput
                  style={styles.input}
                  value={String(rule.baseFareMad)}
                  keyboardType="numeric"
                  onChangeText={(t) =>
                    updatePricingRule(rule.service, { baseFareMad: Number(t) || 0 })
                  }
                />
              </View>
              <View style={styles.tariffBox}>
                <Text style={styles.lbl}>Par km</Text>
                <TextInput
                  style={styles.input}
                  value={String(rule.perKmMad)}
                  keyboardType="numeric"
                  onChangeText={(t) =>
                    updatePricingRule(rule.service, { perKmMad: Number(t) || 0 })
                  }
                />
              </View>
              <View style={styles.tariffBox}>
                <Text style={styles.lbl}>Comm. %</Text>
                <TextInput
                  style={styles.input}
                  value={String(rule.commissionPct)}
                  keyboardType="numeric"
                  onChangeText={(t) =>
                    updatePricingRule(rule.service, { commissionPct: Number(t) || 0 })
                  }
                />
              </View>
            </View>
          </View>
        ))}

        {/* Promotions */}
        <Text style={styles.sectionTitle}>Codes promotionnels</Text>
        <View style={styles.card}>
          <View style={styles.addPromoRow}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              value={newPromoCode}
              onChangeText={setNewPromoCode}
              placeholder="Nouveau code (ex : ETE25)"
              autoCapitalize="characters"
            />
            <TextInput
              style={[styles.input, { width: 58 }]}
              value={newPromoPct}
              onChangeText={setNewPromoPct}
              keyboardType="numeric"
              placeholder="%"
            />
            <Pressable style={styles.addBtn} onPress={handleCreatePromo}>
              <Text style={styles.addBtnText}>Créer</Text>
            </Pressable>
          </View>
          {promotions.map((p) => (
            <View key={p.id} style={styles.promoRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>
                  {p.code} (-{p.discountPct}%)
                </Text>
                <Text style={styles.meta}>{p.description}</Text>
              </View>
              <Switch value={p.isActive} onValueChange={() => togglePromotionActive(p.id)} />
            </View>
          ))}
        </View>

        {/* Payments */}
        <Text style={styles.sectionTitle}>Transactions & remboursements</Text>
        {payments.map((pay) => (
          <View key={pay.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <View>
                <Text style={styles.cardTitle}>
                  {pay.bookingRef} • {formatMoney(pay.amountMad)}
                </Text>
                <Text style={styles.meta}>
                  Méthode : {pay.method} • Commission : {formatMoney(pay.commissionMad)}
                </Text>
              </View>
              <Badge
                label={pay.status}
                color={pay.status === 'paye' ? COLORS.success : COLORS.warning}
                bg={pay.status === 'paye' ? COLORS.successSoft : COLORS.warningSoft}
              />
            </View>
            {pay.status === 'paye' && (
              <Pressable style={styles.refundBtn} onPress={() => refundPayment(pay.id)}>
                <Text style={styles.refundText}>Rembourser cette transaction</Text>
              </Pressable>
            )}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  container: { padding: 16, gap: 12, paddingBottom: 32 },
  title: { fontSize: 21, fontWeight: '800', color: COLORS.navy },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.navy, marginTop: 4 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
    ...SHADOWS.sm,
  },
  cardTitle: { fontSize: 14, fontWeight: '800', color: COLORS.navy },
  meta: { fontSize: 12, color: COLORS.muted },
  tariffRow: { flexDirection: 'row', gap: 8 },
  tariffBox: { flex: 1, gap: 4 },
  lbl: { fontSize: 11, fontWeight: '700', color: COLORS.slate },
  input: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    color: COLORS.navy,
  },
  addPromoRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  addBtn: {
    backgroundColor: '#7C3AED',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
  },
  addBtnText: { color: '#FFF', fontWeight: '800', fontSize: 13 },
  promoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceAlt,
    paddingTop: 8,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  refundBtn: {
    backgroundColor: COLORS.dangerSoft,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  refundText: { color: COLORS.danger, fontSize: 12, fontWeight: '800' },
});
