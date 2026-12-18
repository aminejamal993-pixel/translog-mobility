import {
  BookingOption,
  BookingStatus,
  BookingStop,
  LatLng,
  MovingItem,
  PriceBreakdown,
  PricingRule,
  Promotion,
  ServiceType,
  VehicleType,
} from '@/types/models';

export const STATUS_META: Record<
  BookingStatus,
  { label: string; color: string; bg: string; description: string }
> = {
  en_attente: {
    label: 'En attente',
    color: '#D97706',
    bg: '#FFFBEB',
    description: 'Commande créée, en attente de traitement',
  },
  recherche_chauffeur: {
    label: 'Recherche chauffeur',
    color: '#2563EB',
    bg: '#EFF6FF',
    description: 'Recherche d’un transporteur disponible à proximité',
  },
  acceptee: {
    label: 'Acceptée',
    color: '#0D9488',
    bg: '#F0FDFA',
    description: 'Commande acceptée par un chauffeur',
  },
  chauffeur_en_route: {
    label: 'Chauffeur en route',
    color: '#4F46E5',
    bg: '#EEF2FF',
    description: 'Le chauffeur se dirige vers le point de départ',
  },
  arrive: {
    label: 'Arrivé',
    color: '#7C3AED',
    bg: '#F5F3FF',
    description: 'Le chauffeur est arrivé au point de départ',
  },
  en_cours: {
    label: 'En cours',
    color: '#0284C7',
    bg: '#F0F9FF',
    description: 'Prestation en cours d’exécution',
  },
  chargement: {
    label: 'Chargement',
    color: '#9333EA',
    bg: '#FAF5FF',
    description: 'Chargement des meubles et colis en cours',
  },
  transport: {
    label: 'Transport',
    color: '#0284C7',
    bg: '#F0F9FF',
    description: 'Acheminement vers la destination finale',
  },
  dechargement: {
    label: 'Déchargement',
    color: '#D97706',
    bg: '#FFFBEB',
    description: 'Déchargement et installation à l’arrivée',
  },
  terminee: {
    label: 'Terminée',
    color: '#059669',
    bg: '#ECFDF5',
    description: 'Prestation achevée et validée',
  },
  annulee: {
    label: 'Annulée',
    color: '#DC2626',
    bg: '#FEF2F2',
    description: 'Commande annulée',
  },
};

export const SERVICE_META: Record<
  ServiceType,
  {
    title: string;
    shortTitle: string;
    subtitle: string;
    icon: string;
    color: string;
    softBg: string;
  }
> = {
  voiture: {
    title: 'Transport Voiture',
    shortTitle: 'Voiture',
    subtitle: 'Trajets urbains & interurbains',
    icon: 'car-sport',
    color: '#2563EB',
    softBg: '#EFF6FF',
  },
  moto: {
    title: 'Transport Moto',
    shortTitle: 'Moto',
    subtitle: 'Course & livraison express',
    icon: 'bicycle',
    color: '#F97316',
    softBg: '#FFF7ED',
  },
  camion: {
    title: 'Marchandises Camion',
    shortTitle: 'Camion',
    subtitle: 'Fret, palettes & colis lourds',
    icon: 'bus',
    color: '#0D9488',
    softBg: '#F0FDFA',
  },
  demenagement: {
    title: 'Déménagement',
    shortTitle: 'Déménagement',
    subtitle: 'Particuliers & entreprises clé en main',
    icon: 'cube',
    color: '#7C3AED',
    softBg: '#F5F3FF',
  },
};

export function formatMoney(amount: number): string {
  return `${Math.round(amount).toLocaleString('fr-FR')} DH`;
}

export function haversineKm(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return Math.max(0.8, 2 * R * Math.asin(Math.sqrt(h)));
}

/**
 * Optimise l'ordre des arrêts intermédiaires par heuristique du plus proche voisin
 * (Fonctionnalité 5.2 : Optimisation des itinéraires).
 */
export function optimizeStopsOrder(
  origin: LatLng,
  stops: BookingStop[],
  destination: LatLng
): { orderedStops: BookingStop[]; totalKm: number; savedKm: number } {
  if (stops.length === 0) {
    return {
      orderedStops: [],
      totalKm: Number(haversineKm(origin, destination).toFixed(1)),
      savedKm: 0,
    };
  }

  let rawKm = haversineKm(origin, stops[0].coordinate);
  for (let i = 0; i < stops.length - 1; i++) {
    rawKm += haversineKm(stops[i].coordinate, stops[i + 1].coordinate);
  }
  rawKm += haversineKm(stops[stops.length - 1].coordinate, destination);

  const remaining = [...stops];
  const ordered: BookingStop[] = [];
  let current = origin;
  let optKm = 0;

  while (remaining.length > 0) {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const d = haversineKm(current, remaining[i].coordinate);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    const chosen = remaining.splice(bestIdx, 1)[0];
    optKm += bestDist;
    current = chosen.coordinate;
    ordered.push({ ...chosen, order: ordered.length + 1 });
  }
  optKm += haversineKm(current, destination);

  return {
    orderedStops: ordered,
    totalKm: Number(optKm.toFixed(1)),
    savedKm: Number(Math.max(0, rawKm - optKm).toFixed(1)),
  };
}

export function estimateDurationMinutes(distanceKm: number, service: ServiceType): number {
  const avgSpeedKmH =
    service === 'moto' ? 38 : service === 'voiture' ? 34 : service === 'camion' ? 28 : 25;
  return Math.max(8, Math.round((distanceKm / avgSpeedKmH) * 60 + 5));
}

export function calculatePriceBreakdown(params: {
  rule: PricingRule;
  vehicleType: VehicleType;
  distanceKm: number;
  durationMin: number;
  options?: BookingOption[];
  moversCount?: number;
  isSharedTransport?: boolean;
  promo?: Promotion | null;
  loyaltyPointsToUse?: number;
}): PriceBreakdown {
  const {
    rule,
    vehicleType,
    distanceKm,
    durationMin,
    options = [],
    moversCount = 0,
    isSharedTransport = false,
    promo = null,
    loyaltyPointsToUse = 0,
  } = params;

  const baseFareMad = Math.round(rule.baseFareMad * vehicleType.baseMultiplier);
  const distanceFareMad = Math.round(distanceKm * rule.perKmMad * vehicleType.baseMultiplier);
  const durationFareMad = Math.round(durationMin * rule.perMinMad);
  const moversFee = moversCount > 0 ? moversCount * 140 : 0;
  const optionsFareMad =
    options.reduce((sum, opt) => sum + opt.priceMad, 0) + moversFee;

  const subtotal = baseFareMad + distanceFareMad + durationFareMad + optionsFareMad;
  const sharedDiscountMad = isSharedTransport ? Math.round(subtotal * 0.28) : 0;

  let promoDiscountMad = 0;
  if (promo && promo.isActive && promo.applicableServices.includes(rule.service)) {
    promoDiscountMad = Math.min(
      promo.maxDiscountMad,
      Math.round(((subtotal - sharedDiscountMad) * promo.discountPct) / 100)
    );
  }

  // 10 points = 5 DH
  const maxLoyaltyDiscount = Math.max(0, Math.round((subtotal - sharedDiscountMad - promoDiscountMad) * 0.2));
  const loyaltyDiscountMad = Math.min(maxLoyaltyDiscount, Math.floor(loyaltyPointsToUse / 10) * 5);

  const totalMad = Math.max(
    15,
    subtotal - sharedDiscountMad - promoDiscountMad - loyaltyDiscountMad
  );
  const commissionMad = Math.round((totalMad * rule.commissionPct) / 100);

  return {
    baseFareMad,
    distanceFareMad,
    durationFareMad,
    optionsFareMad,
    sharedDiscountMad,
    promoDiscountMad,
    loyaltyDiscountMad,
    totalMad,
    commissionMad,
  };
}

export function analyzeMovingInventory(items: MovingItem[], photoCount: number): {
  estimatedVolumeM3: number;
  estimatedWeightKg: number;
  recommendedTruckTypeId: string;
  recommendedTruckName: string;
  recommendedMovers: number;
  aiConfidencePct: number;
} {
  let vol = items.reduce((s, item) => s + item.quantity * item.unitVolumeM3, 0);
  let weight = items.reduce((s, item) => s + item.quantity * item.unitWeightKg, 0);

  if (photoCount > 0 && vol === 0) {
    vol = photoCount * 4.5;
    weight = photoCount * 220;
  }

  vol = Number(Math.max(2, vol).toFixed(1));
  weight = Math.round(Math.max(120, weight));

  let recommendedTruckTypeId = 'vt_dem_small';
  let recommendedTruckName = 'Fourgon Déménagement 12 m³';
  let recommendedMovers = 2;

  if (vol > 26) {
    recommendedTruckTypeId = 'vt_dem_xl';
    recommendedTruckName = 'Grand Camion Capitonne 35 m³';
    recommendedMovers = 4;
  } else if (vol > 13) {
    recommendedTruckTypeId = 'vt_dem_med';
    recommendedTruckName = 'Camion Déménagement 20 m³';
    recommendedMovers = 3;
  }

  return {
    estimatedVolumeM3: vol,
    estimatedWeightKg: weight,
    recommendedTruckTypeId,
    recommendedTruckName,
    recommendedMovers,
    aiConfidencePct: photoCount > 0 ? 94 : 86,
  };
}

export function getNextDriverStatus(
  current: BookingStatus,
  service: ServiceType
): BookingStatus | null {
  if (service === 'demenagement') {
    const flow: BookingStatus[] = [
      'acceptee',
      'chauffeur_en_route',
      'arrive',
      'chargement',
      'transport',
      'dechargement',
      'terminee',
    ];
    const idx = flow.indexOf(current);
    return idx >= 0 && idx < flow.length - 1 ? flow[idx + 1] : null;
  }

  const flow: BookingStatus[] = [
    'acceptee',
    'chauffeur_en_route',
    'arrive',
    'en_cours',
    'terminee',
  ];
  const idx = flow.indexOf(current);
  return idx >= 0 && idx < flow.length - 1 ? flow[idx + 1] : null;
}
