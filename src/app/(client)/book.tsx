import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { InteractiveMap } from '@/components/InteractiveMap';
import { useAppStore } from '@/store/AppStoreContext';
import { MOVING_CATALOG, MOVING_EXTRA_OPTIONS, PRESET_LOCATIONS } from '@/store/seedData';
import { COLORS, RADIUS, SHADOWS } from '@/theme/tokens';
import {
  BookingOption,
  BookingStop,
  MovingItem,
  PaymentMethod,
  ServiceType,
} from '@/types/models';
import { showAlert } from '@/utils/alerts';
import {
  analyzeMovingInventory,
  calculatePriceBreakdown,
  estimateDurationMinutes,
  formatMoney,
  optimizeStopsOrder,
  SERVICE_META,
} from '@/utils/calculations';

const SERVICES: ServiceType[] = ['voiture', 'moto', 'camion', 'demenagement'];

export default function BookScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ service?: string; origin?: string; dest?: string }>();
  const {
    currentUser,
    vehicleTypes,
    pricingRules,
    promotions,
    drivers,
    savedAddresses,
    addSavedAddress,
    createBooking,
  } = useAppStore();

  const paramService: ServiceType =
    params.service && SERVICES.includes(params.service as ServiceType)
      ? (params.service as ServiceType)
      : 'voiture';
  const [serviceChoice, setServiceChoice] = useState<{
    forParam: string | undefined;
    value: ServiceType;
  } | null>(null);
  const service: ServiceType =
    serviceChoice && serviceChoice.forParam === params.service
      ? serviceChoice.value
      : paramService;
  const setService = (next: ServiceType) =>
    setServiceChoice({ forParam: params.service, value: next });

  // Locations & Stops
  const [originLoc, setOriginLoc] = useState(() =>
    params.origin
      ? { id: 'rebook_orig', label: params.origin, coord: PRESET_LOCATIONS[0].coord }
      : PRESET_LOCATIONS[0]
  );
  const [destLoc, setDestLoc] = useState(() =>
    params.dest
      ? { id: 'rebook_dest', label: params.dest, coord: PRESET_LOCATIONS[3].coord }
      : PRESET_LOCATIONS[3]
  );
  const [customOriginMode, setCustomOriginMode] = useState(false);
  const [customDestMode, setCustomDestMode] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [stops, setStops] = useState<BookingStop[]>([]);
  const [optimizeRoute, setOptimizeRoute] = useState(true);
  const [isImmediate, setIsImmediate] = useState(true);
  const [scheduledLabel, setScheduledLabel] = useState('Demain, 09:30');

  // Vehicle category
  const availableVehicleTypes = useMemo(
    () => vehicleTypes.filter((v) => v.service === service),
    [vehicleTypes, service]
  );
  const [selectedVehicleTypeId, setSelectedVehicleTypeId] = useState<string>('');

  const selectedVehicleType =
    availableVehicleTypes.find((v) => v.id === selectedVehicleTypeId) ?? availableVehicleTypes[0];

  // Moto state
  const [motoNature, setMotoNature] = useState<'course' | 'colis_urgent' | 'documents'>('colis_urgent');
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');

  // Camion state
  const [cargoDesc, setCargoDesc] = useState('Palettes marchandises conditionnées');
  const [cargoWeightKg, setCargoWeightKg] = useState('850');
  const [cargoVolumeM3, setCargoVolumeM3] = useState('8');
  const [isSharedTransport, setIsSharedTransport] = useState(false);

  // Déménagement state
  const [movingItems, setMovingItems] = useState<MovingItem[]>([
    { ...MOVING_CATALOG[0], id: 'mi_init_1', quantity: 1 },
    { ...MOVING_CATALOG[2], id: 'mi_init_2', quantity: 1 },
    { ...MOVING_CATALOG[6], id: 'mi_init_3', quantity: 3 },
  ]);
  const [moversCount, setMoversCount] = useState(2);
  const [selectedOptions, setSelectedOptions] = useState<BookingOption[]>([MOVING_EXTRA_OPTIONS[0]]);
  const [floorDep, setFloorDep] = useState('2');
  const [floorArr, setFloorArr] = useState('1');
  const [elevatorDep, setElevatorDep] = useState(true);
  const [elevatorArr, setElevatorArr] = useState(false);
  const [isQuoteRequest, setIsQuoteRequest] = useState(false);

  // Shared photos (Camion & Déménagement)
  const [photos, setPhotos] = useState<string[]>([]);
  const [aiResultText, setAiResultText] = useState<string | null>(null);

  // Promo, Loyalty & Payment
  const [promoInput, setPromoInput] = useState('');
  const [useLoyaltyPoints, setUseLoyaltyPoints] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('carte');

  const routeMetrics = useMemo(() => {
    if (optimizeRoute) {
      return optimizeStopsOrder(originLoc.coord, stops, destLoc.coord);
    }
    const raw = optimizeStopsOrder(originLoc.coord, stops, destLoc.coord);
    return { orderedStops: stops, totalKm: raw.totalKm, savedKm: 0 };
  }, [originLoc, destLoc, stops, optimizeRoute]);

  const durationMin = useMemo(
    () => estimateDurationMinutes(routeMetrics.totalKm, service),
    [routeMetrics.totalKm, service]
  );

  const activePromo = useMemo(() => {
    const code = promoInput.trim().toUpperCase();
    if (!code) return null;
    return promotions.find((p) => p.code.toUpperCase() === code && p.isActive) ?? null;
  }, [promoInput, promotions]);

  const pricingRule = useMemo(
    () => pricingRules.find((r) => r.service === service) ?? pricingRules[0],
    [pricingRules, service]
  );

  const priceBreakdown = useMemo(() => {
    return calculatePriceBreakdown({
      rule: pricingRule,
      vehicleType: selectedVehicleType,
      distanceKm: routeMetrics.totalKm,
      durationMin,
      options: service === 'demenagement' ? selectedOptions : [],
      moversCount: service === 'demenagement' ? moversCount : 0,
      isSharedTransport: service === 'camion' ? isSharedTransport : false,
      promo: activePromo,
      loyaltyPointsToUse: useLoyaltyPoints ? (currentUser?.loyaltyPoints ?? 0) : 0,
    });
  }, [
    pricingRule,
    selectedVehicleType,
    routeMetrics.totalKm,
    durationMin,
    service,
    selectedOptions,
    moversCount,
    isSharedTransport,
    activePromo,
    useLoyaltyPoints,
    currentUser?.loyaltyPoints,
  ]);

  const handleUseGpsOrigin = async () => {
    setGpsLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        showAlert('GPS refusé', 'Autorisez la localisation pour utiliser votre position actuelle.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const coord = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
      let label = `Ma position (${coord.latitude.toFixed(4)}, ${coord.longitude.toFixed(4)})`;
      try {
        const rev = await Location.reverseGeocodeAsync(coord);
        if (rev[0]) {
          const parts = [rev[0].street, rev[0].district, rev[0].city].filter(Boolean);
          if (parts.length > 0) label = parts.join(', ');
        }
      } catch {
        // Keep coordinate label fallback
      }
      setOriginLoc({ id: 'gps_origin', label, coord });
    } catch {
      showAlert('GPS indisponible', 'Vérifiez les services de localisation et réessayez.');
    } finally {
      setGpsLoading(false);
    }
  };

  const handleAddStop = () => {
    const candidates = PRESET_LOCATIONS.filter(
      (l) =>
        l.id !== originLoc.id &&
        l.id !== destLoc.id &&
        !stops.some((s) => s.address === l.label)
    );
    if (candidates.length === 0) {
      showAlert('Info', 'Tous les arrêts de démonstration ont déjà été ajoutés.');
      return;
    }
    const pick = candidates[0];
    setStops((prev) => [
      ...prev,
      { id: `stp_${Date.now()}`, address: pick.label, coordinate: pick.coord, order: prev.length + 1 },
    ]);
  };

  const handlePickPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showAlert('Permission requise', 'Autorisez l’accès à la galerie pour ajouter une photo.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
    });
    if (!res.canceled && res.assets[0]?.uri) {
      setPhotos((prev) => [...prev, res.assets[0].uri]);
    }
  };

  const handleRunAiVolumeAnalysis = () => {
    const ai = analyzeMovingInventory(movingItems, photos.length);
    setSelectedVehicleTypeId(ai.recommendedTruckTypeId);
    setMoversCount(ai.recommendedMovers);
    setAiResultText(
      `IA (${ai.aiConfidencePct}% confiance) : Volume estimé ${ai.estimatedVolumeM3} m³ (~${ai.estimatedWeightKg} kg). Recommandation : ${ai.recommendedTruckName} avec ${ai.recommendedMovers} déménageurs.`
    );
  };

  const toggleMovingItemQty = (template: Omit<MovingItem, 'id' | 'quantity'>, delta: number) => {
    setMovingItems((prev) => {
      const idx = prev.findIndex((i) => i.name === template.name);
      if (idx === -1 && delta > 0) {
        return [...prev, { ...template, id: `mi_${Date.now()}`, quantity: 1 }];
      }
      if (idx === -1) return prev;
      const nextQty = prev[idx].quantity + delta;
      if (nextQty <= 0) return prev.filter((_, i) => i !== idx);
      return prev.map((it, i) => (i === idx ? { ...it, quantity: nextQty } : it));
    });
  };

  const toggleOption = (opt: BookingOption) => {
    setSelectedOptions((prev) =>
      prev.some((o) => o.id === opt.id) ? prev.filter((o) => o.id !== opt.id) : [...prev, opt]
    );
  };

  const handleConfirmBooking = () => {
    if (!currentUser) {
      showAlert('Connexion requise', 'Veuillez vous connecter pour confirmer.');
      return;
    }

    const ai = analyzeMovingInventory(movingItems, photos.length);

    const created = createBooking({
      clientId: currentUser.id,
      clientName: currentUser.name,
      companyId: paymentMethod === 'facture_pro' ? currentUser.companyId : undefined,
      vehicleTypeId: selectedVehicleType.id,
      vehicleTypeName: selectedVehicleType.name,
      service,
      originAddress: originLoc.label,
      originCoord: originLoc.coord,
      destinationAddress: destLoc.label,
      destinationCoord: destLoc.coord,
      stops: routeMetrics.orderedStops,
      routeOptimized: optimizeRoute,
      distanceKm: routeMetrics.totalKm,
      estimatedDurationMin: durationMin,
      scheduledAt: isImmediate ? new Date().toISOString() : scheduledLabel,
      isImmediate,
      isQuoteRequest: (service === 'demenagement' || service === 'camion') && isQuoteRequest,
      priceBreakdown,
      promoCodeUsed: activePromo?.code,
      paymentMethod,
      paymentStatus: paymentMethod === 'carte' || paymentMethod === 'mobile_money' ? 'paye' : 'en_attente',
      motoDetails:
        service === 'moto'
          ? {
              nature: motoNature,
              recipientName: recipientName || 'Destinataire',
              recipientPhone: recipientPhone || '+212 6 00 00 00 00',
            }
          : undefined,
      cargoDetails:
        service === 'camion'
          ? {
              description: cargoDesc,
              weightKg: Number(cargoWeightKg) || 500,
              volumeM3: Number(cargoVolumeM3) || 5,
              isSharedTransport,
              sharedDiscountPct: isSharedTransport ? 28 : 0,
              photos,
            }
          : undefined,
      movingDetails:
        service === 'demenagement'
          ? {
              items: movingItems,
              estimatedVolumeM3: ai.estimatedVolumeM3,
              estimatedWeightKg: ai.estimatedWeightKg,
              recommendedTruckName: ai.recommendedTruckName,
              moversCount,
              floorDeparture: Number(floorDep) || 0,
              floorArrival: Number(floorArr) || 0,
              hasElevatorDeparture: elevatorDep,
              hasElevatorArrival: elevatorArr,
              aiPhotoAnalyzed: Boolean(aiResultText) || photos.length > 0,
              photos,
              selectedOptions,
            }
          : undefined,
    });

    showAlert(
      created.isQuoteRequest ? 'Demande de devis envoyée !' : 'Réservation confirmée !',
      `Référence : ${created.reference}\nCode OTP de validation : ${created.proofOfDelivery.otpCode}`,
      () => router.push(`/booking/${created.id}`)
    );
  };

  const svcMeta = SERVICE_META[service];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Text style={styles.pageTitle}>Nouvelle réservation</Text>

        {/* Service Selector */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.svcTabs}>
          {SERVICES.map((s) => {
            const m = SERVICE_META[s];
            const active = service === s;
            return (
              <Pressable
                key={s}
                style={[styles.svcTab, active && { backgroundColor: m.color, borderColor: m.color }]}
                onPress={() => setService(s)}
              >
                <Ionicons
                  name={m.icon as keyof typeof Ionicons.glyphMap}
                  size={16}
                  color={active ? '#FFF' : m.color}
                />
                <Text style={[styles.svcTabText, active && { color: '#FFF' }]}>{m.shortTitle}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Map Preview */}
        <InteractiveMap
          origin={originLoc.coord}
          destination={destLoc.coord}
          stops={routeMetrics.orderedStops}
          nearbyDrivers={drivers.filter((d) => d.services.includes(service))}
          service={service}
          distanceKm={routeMetrics.totalKm}
          etaMinutes={durationMin}
          height={175}
        />

        {/* Addresses & Intermediate Stops */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Itinéraire & favoris</Text>
            <Pressable style={styles.gpsMiniBtn} onPress={handleUseGpsOrigin}>
              <Ionicons name="locate" size={14} color={COLORS.primaryLight} />
              <Text style={styles.gpsMiniText}>{gpsLoading ? 'Localisation...' : 'Ma position GPS'}</Text>
            </Pressable>
          </View>

          {savedAddresses.length > 0 && (
            <>
              <Text style={styles.fieldLabel}>Adresses favorites (départ rapide)</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
                {savedAddresses.map((fav) => (
                  <Pressable
                    key={fav.id}
                    style={[styles.favChip, originLoc.label === fav.address && styles.locChipActive]}
                    onPress={() => setOriginLoc({ id: fav.id, label: fav.address, coord: fav.coord })}
                  >
                    <Ionicons name={fav.icon} size={13} color={COLORS.primaryLight} />
                    <Text style={styles.locChipText}>{fav.label}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </>
          )}

          <View style={styles.rowBetween}>
            <Text style={styles.fieldLabel}>Point de départ</Text>
            <Pressable onPress={() => setCustomOriginMode((v) => !v)}>
              <Text style={styles.customLink}>{customOriginMode ? 'Choisir liste' : 'Saisir adresse'}</Text>
            </Pressable>
          </View>
          {customOriginMode ? (
            <View style={styles.customAddrRow}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                value={originLoc.label}
                onChangeText={(txt) =>
                  setOriginLoc((prev) => ({ ...prev, id: 'custom_orig', label: txt }))
                }
                placeholder="Adresse de départ personnalisée"
              />
              <Pressable
                style={styles.saveFavBtn}
                onPress={() => {
                  addSavedAddress({
                    label: originLoc.label.split(',')[0].slice(0, 14) || 'Favori',
                    address: originLoc.label,
                    coord: originLoc.coord,
                    icon: 'location',
                  });
                  showAlert('Favori ajouté', 'Adresse enregistrée dans vos favoris.');
                }}
              >
                <Ionicons name="bookmark-outline" size={18} color={COLORS.primaryLight} />
              </Pressable>
            </View>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
              {PRESET_LOCATIONS.slice(0, 5).map((loc) => (
                <Pressable
                  key={`orig_${loc.id}`}
                  style={[styles.locChip, originLoc.id === loc.id && styles.locChipActive]}
                  onPress={() => setOriginLoc(loc)}
                >
                  <Text
                    style={[styles.locChipText, originLoc.id === loc.id && styles.locChipTextActive]}
                  >
                    {loc.label.split(',')[0]}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          )}

          <View style={styles.rowBetween}>
            <Text style={styles.fieldLabel}>Destination</Text>
            <Pressable onPress={() => setCustomDestMode((v) => !v)}>
              <Text style={styles.customLink}>{customDestMode ? 'Choisir liste' : 'Saisir adresse'}</Text>
            </Pressable>
          </View>
          {customDestMode ? (
            <TextInput
              style={styles.input}
              value={destLoc.label}
              onChangeText={(txt) =>
                setDestLoc((prev) => ({ ...prev, id: 'custom_dest', label: txt }))
              }
              placeholder="Adresse d’arrivée personnalisée"
            />
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
              {PRESET_LOCATIONS.slice(1).map((loc) => (
                <Pressable
                  key={`dest_${loc.id}`}
                  style={[styles.locChip, destLoc.id === loc.id && styles.locChipActive]}
                  onPress={() => setDestLoc(loc)}
                >
                  <Text
                    style={[styles.locChipText, destLoc.id === loc.id && styles.locChipTextActive]}
                  >
                    {loc.label.split(',')[0]}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          )}

          {stops.map((st, idx) => (
            <View key={st.id} style={styles.stopRow}>
              <Ionicons name="flag" size={14} color={COLORS.warning} />
              <Text style={styles.stopText} numberOfLines={1}>
                Arrêt {idx + 1} : {st.address}
              </Text>
              <Pressable onPress={() => setStops((p) => p.filter((x) => x.id !== st.id))}>
                <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
              </Pressable>
            </View>
          ))}

          <View style={styles.rowBetween}>
            <Pressable style={styles.addStopBtn} onPress={handleAddStop}>
              <Ionicons name="add" size={16} color={COLORS.primaryLight} />
              <Text style={styles.addStopText}>Ajouter un arrêt</Text>
            </Pressable>

            <View style={styles.inlineSwitch}>
              <Text style={styles.smallLabel}>Optimiser trajet</Text>
              <Switch value={optimizeRoute} onValueChange={setOptimizeRoute} />
            </View>
          </View>
          {routeMetrics.savedKm > 0 && (
            <Text style={styles.savedNote}>
              Itinéraire optimisé : {routeMetrics.savedKm} km économisés
            </Text>
          )}
        </View>

        {/* Timing */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={styles.cardTitle}>Planification</Text>
              <Text style={styles.smallMuted}>
                {isImmediate ? 'Départ immédiat' : `Programmée : ${scheduledLabel}`}
              </Text>
            </View>
            <View style={styles.inlineSwitch}>
              <Text style={styles.smallLabel}>{isImmediate ? 'Immédiat' : 'Programmé'}</Text>
              <Switch value={!isImmediate} onValueChange={(v) => setIsImmediate(!v)} />
            </View>
          </View>
          {!isImmediate && (
            <TextInput
              style={styles.input}
              value={scheduledLabel}
              onChangeText={setScheduledLabel}
              placeholder="Date et heure souhaitées"
            />
          )}
        </View>

        {/* Service-specific blocks */}
        {service === 'moto' && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Détails transport rapide Moto</Text>
            <View style={styles.chipsRow}>
              {[
                { id: 'course' as const, label: 'Course passager' },
                { id: 'colis_urgent' as const, label: 'Colis urgent' },
                { id: 'documents' as const, label: 'Documents' },
              ].map((n) => (
                <Pressable
                  key={n.id}
                  style={[styles.locChip, motoNature === n.id && styles.locChipActive]}
                  onPress={() => setMotoNature(n.id)}
                >
                  <Text style={[styles.locChipText, motoNature === n.id && styles.locChipTextActive]}>
                    {n.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              style={styles.input}
              value={recipientName}
              onChangeText={setRecipientName}
              placeholder="Nom du destinataire"
            />
            <TextInput
              style={styles.input}
              value={recipientPhone}
              onChangeText={setRecipientPhone}
              keyboardType="phone-pad"
              placeholder="Téléphone du destinataire"
            />
          </View>
        )}

        {service === 'camion' && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Détails des marchandises</Text>
            <TextInput
              style={styles.input}
              value={cargoDesc}
              onChangeText={setCargoDesc}
              placeholder="Description des marchandises et équipements"
            />
            <View style={styles.twoCols}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.fieldLabel}>Poids (kg)</Text>
                <TextInput
                  style={styles.input}
                  value={cargoWeightKg}
                  onChangeText={setCargoWeightKg}
                  keyboardType="numeric"
                />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.fieldLabel}>Volume (m³)</Text>
                <TextInput
                  style={styles.input}
                  value={cargoVolumeM3}
                  onChangeText={setCargoVolumeM3}
                  keyboardType="numeric"
                />
              </View>
            </View>

            <View style={styles.sharedBox}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sharedTitle}>Transport partagé (-28%)</Text>
                <Text style={styles.smallMuted}>
                  Mutualisez l’espace disponible du camion sur cet axe
                </Text>
              </View>
              <Switch value={isSharedTransport} onValueChange={setIsSharedTransport} />
            </View>

            <Pressable style={styles.photoBtn} onPress={handlePickPhoto}>
              <Ionicons name="camera" size={18} color={COLORS.primaryLight} />
              <Text style={styles.photoBtnText}>Ajouter une photo des marchandises ({photos.length})</Text>
            </Pressable>
          </View>
        )}

        {service === 'demenagement' && (
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>Inventaire & Estimation IA</Text>
              <Pressable style={styles.aiBtn} onPress={handleRunAiVolumeAnalysis}>
                <Ionicons name="sparkles" size={14} color="#FFF" />
                <Text style={styles.aiBtnText}>Analyser IA</Text>
              </Pressable>
            </View>

            {MOVING_CATALOG.map((item) => {
              const found = movingItems.find((m) => m.name === item.name);
              const qty = found?.quantity ?? 0;
              return (
                <View key={item.name} style={styles.invRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.invName}>{item.name}</Text>
                    <Text style={styles.smallMuted}>
                      {item.unitVolumeM3} m³ • {item.unitWeightKg} kg
                    </Text>
                  </View>
                  <View style={styles.qtyControls}>
                    <Pressable
                      style={styles.qtyBtn}
                      onPress={() => toggleMovingItemQty(item, -1)}
                    >
                      <Ionicons name="remove" size={16} color={COLORS.navy} />
                    </Pressable>
                    <Text style={styles.qtyVal}>{qty}</Text>
                    <Pressable
                      style={styles.qtyBtn}
                      onPress={() => toggleMovingItemQty(item, 1)}
                    >
                      <Ionicons name="add" size={16} color={COLORS.navy} />
                    </Pressable>
                  </View>
                </View>
              );
            })}

            <Pressable style={styles.photoBtn} onPress={handlePickPhoto}>
              <Ionicons name="images" size={18} color="#7C3AED" />
              <Text style={[styles.photoBtnText, { color: '#7C3AED' }]}>
                Photos des biens pour analyse IA ({photos.length})
              </Text>
            </Pressable>

            {photos.length > 0 && (
              <ScrollView horizontal contentContainerStyle={{ gap: 8 }}>
                {photos.map((uri, i) => (
                  <Image key={i} source={{ uri }} style={styles.thumb} />
                ))}
              </ScrollView>
            )}

            {aiResultText && (
              <View style={styles.aiResultBox}>
                <Ionicons name="sparkles" size={16} color="#7C3AED" />
                <Text style={styles.aiResultText}>{aiResultText}</Text>
              </View>
            )}

            <View style={styles.rowBetween}>
              <Text style={styles.fieldLabel}>Nombre de déménageurs : {moversCount}</Text>
              <View style={styles.qtyControls}>
                <Pressable
                  style={styles.qtyBtn}
                  onPress={() => setMoversCount((c) => Math.max(1, c - 1))}
                >
                  <Ionicons name="remove" size={16} color={COLORS.navy} />
                </Pressable>
                <Text style={styles.qtyVal}>{moversCount}</Text>
                <Pressable
                  style={styles.qtyBtn}
                  onPress={() => setMoversCount((c) => Math.min(6, c + 1))}
                >
                  <Ionicons name="add" size={16} color={COLORS.navy} />
                </Pressable>
              </View>
            </View>

            <View style={styles.twoCols}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.fieldLabel}>Étage départ</Text>
                <TextInput
                  style={styles.input}
                  value={floorDep}
                  onChangeText={setFloorDep}
                  keyboardType="numeric"
                />
                <View style={styles.inlineSwitch}>
                  <Text style={styles.smallMuted}>Ascenseur</Text>
                  <Switch value={elevatorDep} onValueChange={setElevatorDep} />
                </View>
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.fieldLabel}>Étage arrivée</Text>
                <TextInput
                  style={styles.input}
                  value={floorArr}
                  onChangeText={setFloorArr}
                  keyboardType="numeric"
                />
                <View style={styles.inlineSwitch}>
                  <Text style={styles.smallMuted}>Ascenseur</Text>
                  <Switch value={elevatorArr} onValueChange={setElevatorArr} />
                </View>
              </View>
            </View>

            <Text style={styles.fieldLabel}>Services supplémentaires</Text>
            {MOVING_EXTRA_OPTIONS.map((opt) => {
              const selected = selectedOptions.some((o) => o.id === opt.id);
              return (
                <Pressable
                  key={opt.id}
                  style={[styles.optionRow, selected && styles.optionRowActive]}
                  onPress={() => toggleOption(opt)}
                >
                  <Ionicons
                    name={selected ? 'checkbox' : 'square-outline'}
                    size={20}
                    color={selected ? '#7C3AED' : COLORS.muted}
                  />
                  <Text style={styles.optionLabel}>{opt.label}</Text>
                  <Text style={styles.optionPrice}>+{formatMoney(opt.priceMad)}</Text>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* Vehicle Selection */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Choix du véhicule</Text>
          {availableVehicleTypes.map((vt) => {
            const active = vt.id === selectedVehicleType?.id;
            return (
              <Pressable
                key={vt.id}
                style={[styles.vehicleRow, active && { borderColor: svcMeta.color, backgroundColor: svcMeta.softBg }]}
                onPress={() => setSelectedVehicleTypeId(vt.id)}
              >
                <Ionicons
                  name={vt.iconName as keyof typeof Ionicons.glyphMap}
                  size={22}
                  color={active ? svcMeta.color : COLORS.slate}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.vehicleName}>{vt.name}</Text>
                  <Text style={styles.smallMuted}>{vt.subtitle} • {vt.capacityLabel}</Text>
                </View>
                <Text style={styles.multText}>x{vt.baseMultiplier.toFixed(2)}</Text>
              </Pressable>
            );
          })}
        </View>

        {/* Quote Request Option for Freight / Moving */}
        {(service === 'camion' || service === 'demenagement') && (
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>Demander plusieurs devis</Text>
                <Text style={styles.smallMuted}>
                  Recevez et comparez les offres tarifaires des transporteurs avant d’accepter
                </Text>
              </View>
              <Switch value={isQuoteRequest} onValueChange={setIsQuoteRequest} />
            </View>
          </View>
        )}

        {/* Promo, Loyalty & Payment */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Estimation du tarif & paiement</Text>

          <View style={styles.promoRow}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              value={promoInput}
              onChangeText={setPromoInput}
              autoCapitalize="characters"
              placeholder="Code promo (ex : BIENVENUE20, DEMENAGE15)"
            />
          </View>

          {(currentUser?.loyaltyPoints ?? 0) >= 10 && (
            <View style={styles.rowBetween}>
              <Text style={styles.smallLabel}>
                Utiliser mes {currentUser?.loyaltyPoints} points fidélité
              </Text>
              <Switch value={useLoyaltyPoints} onValueChange={setUseLoyaltyPoints} />
            </View>
          )}

          <View style={styles.breakdownBox}>
            <RowPrice label="Prise en charge & véhicule" value={priceBreakdown.baseFareMad} />
            <RowPrice
              label={`Distance (${routeMetrics.totalKm} km)`}
              value={priceBreakdown.distanceFareMad}
            />
            <RowPrice label={`Durée est. (${durationMin} min)`} value={priceBreakdown.durationFareMad} />
            {priceBreakdown.optionsFareMad > 0 && (
              <RowPrice label="Équipe & services supp." value={priceBreakdown.optionsFareMad} />
            )}
            {priceBreakdown.sharedDiscountMad > 0 && (
              <RowPrice
                label="Remise transport partagé"
                value={-priceBreakdown.sharedDiscountMad}
                accent={COLORS.success}
              />
            )}
            {priceBreakdown.promoDiscountMad > 0 && (
              <RowPrice
                label={`Promo (${activePromo?.code})`}
                value={-priceBreakdown.promoDiscountMad}
                accent={COLORS.success}
              />
            )}
            {priceBreakdown.loyaltyDiscountMad > 0 && (
              <RowPrice
                label="Points de fidélité"
                value={-priceBreakdown.loyaltyDiscountMad}
                accent={COLORS.success}
              />
            )}
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total estimé TTC</Text>
              <Text style={styles.totalValue}>{formatMoney(priceBreakdown.totalMad)}</Text>
            </View>
          </View>

          <Text style={styles.fieldLabel}>Moyen de paiement</Text>
          <View style={styles.payRow}>
            {[
              { id: 'carte' as const, label: 'Carte' },
              { id: 'mobile_money' as const, label: 'Mobile Pay' },
              { id: 'especes' as const, label: 'Espèces' },
              ...(currentUser?.companyId
                ? [{ id: 'facture_pro' as const, label: 'Facture Pro' }]
                : []),
            ].map((m) => (
              <Pressable
                key={m.id}
                style={[styles.payChip, paymentMethod === m.id && styles.payChipActive]}
                onPress={() => setPaymentMethod(m.id)}
              >
                <Text
                  style={[styles.payChipText, paymentMethod === m.id && styles.payChipTextActive]}
                >
                  {m.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <Pressable
            style={[styles.confirmBtn, { backgroundColor: svcMeta.color }]}
            onPress={handleConfirmBooking}
          >
            <Text style={styles.confirmBtnText}>
              {isQuoteRequest && (service === 'camion' || service === 'demenagement')
                ? 'Envoyer la demande de devis'
                : `Confirmer • ${formatMoney(priceBreakdown.totalMad)}`}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const RowPrice: React.FC<{ label: string; value: number; accent?: string }> = ({
  label,
  value,
  accent,
}) => (
  <View style={styles.priceRow}>
    <Text style={styles.priceRowLabel}>{label}</Text>
    <Text style={[styles.priceRowValue, accent ? { color: accent } : null]}>
      {value < 0 ? `-${formatMoney(Math.abs(value))}` : formatMoney(value)}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  container: { padding: 16, gap: 14, paddingBottom: 36 },
  pageTitle: { fontSize: 22, fontWeight: '800', color: COLORS.navy },
  svcTabs: { gap: 8 },
  svcTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  svcTabText: { fontSize: 13, fontWeight: '700', color: COLORS.navy },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
    ...SHADOWS.sm,
  },
  cardTitle: { fontSize: 15, fontWeight: '800', color: COLORS.navy },
  fieldLabel: { fontSize: 12, fontWeight: '700', color: COLORS.slate },
  smallLabel: { fontSize: 12, fontWeight: '600', color: COLORS.slate },
  smallMuted: { fontSize: 12, color: COLORS.muted },
  chipsRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  locChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  locChipActive: { backgroundColor: COLORS.primarySoft, borderColor: COLORS.primaryLight },
  locChipText: { fontSize: 12, fontWeight: '600', color: COLORS.slate },
  locChipTextActive: { color: COLORS.primaryLight, fontWeight: '700' },
  gpsMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  gpsMiniText: { fontSize: 11, fontWeight: '700', color: COLORS.primaryLight },
  favChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  customLink: { fontSize: 11, fontWeight: '700', color: COLORS.primaryLight },
  customAddrRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  saveFavBtn: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.warningSoft,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
  },
  stopText: { flex: 1, fontSize: 12, fontWeight: '600', color: COLORS.navy },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  addStopBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4 },
  addStopText: { fontSize: 13, fontWeight: '700', color: COLORS.primaryLight },
  inlineSwitch: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  savedNote: { fontSize: 12, color: COLORS.success, fontWeight: '700' },
  input: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.navy,
  },
  twoCols: { flexDirection: 'row', gap: 10 },
  sharedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDFA',
    padding: 10,
    borderRadius: RADIUS.md,
    gap: 8,
  },
  sharedTitle: { fontSize: 13, fontWeight: '800', color: '#0F766E' },
  photoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
  },
  photoBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.primaryLight },
  thumb: { width: 64, height: 64, borderRadius: RADIUS.sm },
  aiBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#7C3AED',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  aiBtnText: { color: '#FFF', fontSize: 12, fontWeight: '700' },
  aiResultBox: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#F5F3FF',
    padding: 10,
    borderRadius: RADIUS.md,
  },
  aiResultText: { flex: 1, fontSize: 12, color: '#5B21B6', fontWeight: '600', lineHeight: 17 },
  invRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceAlt,
  },
  invName: { fontSize: 13, fontWeight: '700', color: COLORS.navy },
  qtyControls: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  qtyBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  qtyVal: { fontSize: 14, fontWeight: '800', color: COLORS.navy, minWidth: 18, textAlign: 'center' },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  optionRowActive: { backgroundColor: '#F5F3FF', borderColor: '#7C3AED' },
  optionLabel: { flex: 1, fontSize: 13, color: COLORS.navy, fontWeight: '600' },
  optionPrice: { fontSize: 13, fontWeight: '700', color: '#7C3AED' },
  vehicleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  vehicleName: { fontSize: 14, fontWeight: '700', color: COLORS.navy },
  multText: { fontSize: 12, fontWeight: '800', color: COLORS.slate },
  promoRow: { flexDirection: 'row', gap: 8 },
  breakdownBox: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.md,
    padding: 12,
    gap: 6,
  },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between' },
  priceRowLabel: { fontSize: 12, color: COLORS.slate },
  priceRowValue: { fontSize: 12, fontWeight: '700', color: COLORS.navy },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
    marginTop: 4,
  },
  totalLabel: { fontSize: 15, fontWeight: '800', color: COLORS.navy },
  totalValue: { fontSize: 17, fontWeight: '900', color: COLORS.primary },
  payRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  payChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  payChipActive: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  payChipText: { fontSize: 12, fontWeight: '700', color: COLORS.slate },
  payChipTextActive: { color: '#FFF' },
  confirmBtn: {
    borderRadius: RADIUS.md,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 4,
  },
  confirmBtnText: { color: '#FFF', fontSize: 16, fontWeight: '800' },
});
