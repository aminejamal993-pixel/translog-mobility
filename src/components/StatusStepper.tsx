import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '@/theme/tokens';
import { BookingStatus, ServiceType } from '@/types/models';
import { STATUS_META } from '@/utils/calculations';

interface StatusStepperProps {
  status: BookingStatus;
  service: ServiceType;
}

export const StatusStepper: React.FC<StatusStepperProps> = ({ status, service }) => {
  if (status === 'annulee') {
    return (
      <View style={styles.cancelledBox}>
        <Ionicons name="close-circle" size={20} color={COLORS.danger} />
        <Text style={styles.cancelledText}>Commande annulée</Text>
      </View>
    );
  }

  const steps: BookingStatus[] =
    service === 'demenagement'
      ? [
          'en_attente',
          'acceptee',
          'chauffeur_en_route',
          'arrive',
          'chargement',
          'transport',
          'dechargement',
          'terminee',
        ]
      : ['en_attente', 'acceptee', 'chauffeur_en_route', 'arrive', 'en_cours', 'terminee'];

  const activeIndex = Math.max(
    0,
    status === 'recherche_chauffeur' ? 0 : steps.indexOf(status)
  );

  return (
    <View style={styles.container}>
      {steps.map((step, index) => {
        const isDone = index < activeIndex || status === 'terminee';
        const isCurrent = index === activeIndex && status !== 'terminee';
        const meta = STATUS_META[step];
        return (
          <View key={step} style={styles.row}>
            <View style={styles.indicatorCol}>
              <View
                style={[
                  styles.circle,
                  isDone && styles.circleDone,
                  isCurrent && styles.circleCurrent,
                ]}
              >
                {isDone ? (
                  <Ionicons name="checkmark" size={12} color="#FFF" />
                ) : (
                  <View
                    style={[
                      styles.innerDot,
                      isCurrent && { backgroundColor: COLORS.primaryLight },
                    ]}
                  />
                )}
              </View>
              {index < steps.length - 1 && (
                <View style={[styles.line, isDone && styles.lineDone]} />
              )}
            </View>
            <View style={styles.textCol}>
              <Text
                style={[
                  styles.stepTitle,
                  (isDone || isCurrent) && { color: COLORS.navy, fontWeight: '700' },
                ]}
              >
                {meta.label}
              </Text>
              {isCurrent && <Text style={styles.stepDesc}>{meta.description}</Text>}
            </View>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 4,
  },
  row: {
    flexDirection: 'row',
    minHeight: 34,
  },
  indicatorCol: {
    width: 24,
    alignItems: 'center',
  },
  circle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleDone: {
    backgroundColor: COLORS.success,
    borderColor: COLORS.success,
  },
  circleCurrent: {
    borderColor: COLORS.primaryLight,
    backgroundColor: COLORS.primarySoft,
  },
  innerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.muted,
  },
  line: {
    width: 2,
    flex: 1,
    backgroundColor: COLORS.border,
    marginVertical: 2,
  },
  lineDone: {
    backgroundColor: COLORS.success,
  },
  textCol: {
    flex: 1,
    paddingLeft: 10,
    paddingBottom: 8,
  },
  stepTitle: {
    fontSize: 13,
    color: COLORS.muted,
    fontWeight: '500',
  },
  stepDesc: {
    fontSize: 12,
    color: COLORS.primaryLight,
    marginTop: 2,
  },
  cancelledBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 10,
    backgroundColor: COLORS.dangerSoft,
  },
  cancelledText: {
    color: COLORS.danger,
    fontWeight: '700',
    fontSize: 14,
  },
});
