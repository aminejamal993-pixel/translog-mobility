import type {
  AppNotification,
  Booking,
  BookingStatus,
  BookingStop,
  CargoDetails,
  ChatMessage,
  CompanyAccount,
  Complaint,
  DocumentStatus,
  DriverDocument,
  DriverProfile,
  Invoice,
  LatLng,
  MovingDetails,
  MotoDetails,
  Payment,
  PaymentMethod,
  PaymentStatus,
  PriceBreakdown,
  PricingRule,
  Promotion,
  ProofOfDelivery,
  QuoteOffer,
  Review,
  SavedAddress,
  ServiceType,
  User,
  UserRole,
  Vehicle,
  VehicleType,
} from '@/types/models';
import type { Database, Json } from '@/types/supabase';
import { isSupabaseConfigured, supabase } from './supabase';

type Tables = Database['public']['Tables'];

export interface RemoteAppState {
  users: User[];
  companies: CompanyAccount[];
  drivers: DriverProfile[];
  vehicles: Vehicle[];
  vehicleTypes: VehicleType[];
  documents: DriverDocument[];
  bookings: Booking[];
  payments: Payment[];
  invoices: Invoice[];
  reviews: Review[];
  messages: ChatMessage[];
  notifications: AppNotification[];
  promotions: Promotion[];
  complaints: Complaint[];
  pricingRules: PricingRule[];
  savedAddresses: SavedAddress[];
}

function asJson<T>(value: T): NonNullable<Json> {
  return value as unknown as NonNullable<Json>;
}

function logSyncError(action: string, error: unknown): void {
  if (__DEV__) {
    console.warn(`[SupabaseSync] ${action}:`, error);
  }
}

export async function runSupabaseTask(
  action: string,
  task: () => PromiseLike<{ error: unknown }>
): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  try {
    const { error } = await task();
    if (error) logSyncError(action, error);
  } catch (err) {
    logSyncError(action, err);
  }
}

function mapCompanyRow(row: Tables['companies']['Row']): CompanyAccount {
  return {
    id: row.id,
    name: row.name,
    taxId: row.tax_id,
    address: row.address,
    monthlyBudgetMad: Number(row.monthly_budget_mad),
    spentThisMonthMad: Number(row.spent_this_month_mad),
    collaborators: row.collaborators ?? [],
    activeOrdersCount: row.active_orders_count,
  };
}

export function toCompanyInsert(company: CompanyAccount): Tables['companies']['Insert'] {
  return {
    id: company.id,
    name: company.name,
    tax_id: company.taxId,
    address: company.address,
    monthly_budget_mad: company.monthlyBudgetMad,
    spent_this_month_mad: company.spentThisMonthMad,
    collaborators: company.collaborators,
    active_orders_count: company.activeOrdersCount,
  };
}

export function mapUserRow(row: Tables['app_users']['Row']): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    phoneVerified: row.phone_verified,
    role: row.role as UserRole,
    avatarInitials: row.avatar_initials,
    loyaltyPoints: row.loyalty_points,
    companyId: row.company_id ?? undefined,
    isSuspended: row.is_suspended,
    createdAt: row.created_at,
  };
}

export function toUserInsert(user: User): Tables['app_users']['Insert'] {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    phone_verified: user.phoneVerified,
    role: user.role,
    avatar_initials: user.avatarInitials,
    loyalty_points: user.loyaltyPoints,
    company_id: user.companyId ?? null,
    is_suspended: user.isSuspended,
    created_at: user.createdAt,
  };
}

function mapVehicleTypeRow(row: Tables['vehicle_types']['Row']): VehicleType {
  return {
    id: row.id,
    service: row.service as ServiceType,
    name: row.name,
    subtitle: row.subtitle,
    maxWeightKg: Number(row.max_weight_kg),
    maxVolumeM3: Number(row.max_volume_m3),
    capacityLabel: row.capacity_label,
    baseMultiplier: Number(row.base_multiplier),
    iconName: row.icon_name,
  };
}

function mapDriverRow(row: Tables['drivers']['Row']): DriverProfile {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    phone: row.phone,
    rating: Number(row.rating),
    totalTrips: row.total_trips,
    isOnline: row.is_online,
    isVerified: row.is_verified,
    commissionRate: Number(row.commission_rate),
    totalEarningsMad: Number(row.total_earnings_mad),
    location: row.location as unknown as LatLng,
    services: (row.services ?? []) as ServiceType[],
  };
}

export function toDriverInsert(driver: DriverProfile): Tables['drivers']['Insert'] {
  return {
    id: driver.id,
    user_id: driver.userId,
    name: driver.name,
    phone: driver.phone,
    rating: driver.rating,
    total_trips: driver.totalTrips,
    is_online: driver.isOnline,
    is_verified: driver.isVerified,
    commission_rate: driver.commissionRate,
    total_earnings_mad: driver.totalEarningsMad,
    location: asJson(driver.location),
    services: driver.services,
  };
}

function mapVehicleRow(row: Tables['vehicles']['Row']): Vehicle {
  return {
    id: row.id,
    driverId: row.driver_id,
    typeId: row.type_id,
    service: row.service as ServiceType,
    brandModel: row.brand_model,
    plateNumber: row.plate_number,
    color: row.color,
    maxWeightKg: Number(row.max_weight_kg),
    maxVolumeM3: Number(row.max_volume_m3),
    isActive: row.is_active,
  };
}

export function toVehicleInsert(vehicle: Vehicle): Tables['vehicles']['Insert'] {
  return {
    id: vehicle.id,
    driver_id: vehicle.driverId,
    type_id: vehicle.typeId,
    service: vehicle.service,
    brand_model: vehicle.brandModel,
    plate_number: vehicle.plateNumber,
    color: vehicle.color,
    max_weight_kg: vehicle.maxWeightKg,
    max_volume_m3: vehicle.maxVolumeM3,
    is_active: vehicle.isActive,
  };
}

function mapDocumentRow(row: Tables['driver_documents']['Row']): DriverDocument {
  return {
    id: row.id,
    driverId: row.driver_id,
    type: row.type as DriverDocument['type'],
    label: row.label,
    referenceNumber: row.reference_number,
    expiryDate: row.expiry_date,
    status: row.status as DocumentStatus,
  };
}

export function toDocumentInsert(doc: DriverDocument): Tables['driver_documents']['Insert'] {
  return {
    id: doc.id,
    driver_id: doc.driverId,
    type: doc.type,
    label: doc.label,
    reference_number: doc.referenceNumber,
    expiry_date: doc.expiryDate,
    status: doc.status,
  };
}

function mapPricingRuleRow(row: Tables['pricing_rules']['Row']): PricingRule {
  return {
    service: row.service as ServiceType,
    label: row.label,
    baseFareMad: Number(row.base_fare_mad),
    perKmMad: Number(row.per_km_mad),
    perMinMad: Number(row.per_min_mad),
    commissionPct: Number(row.commission_pct),
  };
}

function mapPromotionRow(row: Tables['promotions']['Row']): Promotion {
  return {
    id: row.id,
    code: row.code,
    title: row.title,
    description: row.description,
    discountPct: Number(row.discount_pct),
    maxDiscountMad: Number(row.max_discount_mad),
    applicableServices: (row.applicable_services ?? []) as ServiceType[],
    isActive: row.is_active,
    expiresAt: row.expires_at,
  };
}

export function toPromotionInsert(promo: Promotion): Tables['promotions']['Insert'] {
  return {
    id: promo.id,
    code: promo.code,
    title: promo.title,
    description: promo.description,
    discount_pct: promo.discountPct,
    max_discount_mad: promo.maxDiscountMad,
    applicable_services: promo.applicableServices,
    is_active: promo.isActive,
    expires_at: promo.expiresAt,
  };
}

function mapStopRow(row: Tables['booking_stops']['Row']): BookingStop {
  return {
    id: row.id,
    address: row.address,
    coordinate: row.coordinate as unknown as LatLng,
    order: row.stop_order,
  };
}

function mapQuoteOfferRow(row: Tables['quote_offers']['Row']): QuoteOffer {
  return {
    id: row.id,
    bookingId: row.booking_id,
    driverId: row.driver_id,
    driverName: row.driver_name,
    driverRating: Number(row.driver_rating),
    vehicleLabel: row.vehicle_label,
    proposedPriceMad: Number(row.proposed_price_mad),
    estimatedArrivalMin: row.estimated_arrival_min,
    note: row.note,
    status: row.status as QuoteOffer['status'],
    createdAt: row.created_at,
  };
}

export function toQuoteOfferInsert(offer: QuoteOffer): Tables['quote_offers']['Insert'] {
  return {
    id: offer.id,
    booking_id: offer.bookingId,
    driver_id: offer.driverId,
    driver_name: offer.driverName,
    driver_rating: offer.driverRating,
    vehicle_label: offer.vehicleLabel,
    proposed_price_mad: offer.proposedPriceMad,
    estimated_arrival_min: offer.estimatedArrivalMin,
    note: offer.note,
    status: offer.status,
    created_at: offer.createdAt,
  };
}

function mapBookingRow(
  row: Tables['bookings']['Row'],
  stops: BookingStop[],
  quoteOffers: QuoteOffer[]
): Booking {
  return {
    id: row.id,
    reference: row.reference,
    clientId: row.client_id,
    clientName: row.client_name,
    companyId: row.company_id ?? undefined,
    driverId: row.driver_id ?? undefined,
    driverName: row.driver_name ?? undefined,
    vehicleId: row.vehicle_id ?? undefined,
    vehicleTypeId: row.vehicle_type_id,
    vehicleTypeName: row.vehicle_type_name,
    service: row.service as ServiceType,
    status: row.status as BookingStatus,
    originAddress: row.origin_address,
    originCoord: row.origin_coord as unknown as LatLng,
    destinationAddress: row.destination_address,
    destinationCoord: row.destination_coord as unknown as LatLng,
    stops,
    routeOptimized: row.route_optimized,
    distanceKm: Number(row.distance_km),
    estimatedDurationMin: row.estimated_duration_min,
    scheduledAt: row.scheduled_at,
    isImmediate: row.is_immediate,
    isQuoteRequest: row.is_quote_request,
    quoteOffers,
    priceBreakdown: row.price_breakdown as unknown as PriceBreakdown,
    promoCodeUsed: row.promo_code_used ?? undefined,
    paymentMethod: row.payment_method as PaymentMethod,
    paymentStatus: row.payment_status as PaymentStatus,
    proofOfDelivery: row.proof_of_delivery as unknown as ProofOfDelivery,
    motoDetails: (row.moto_details as unknown as MotoDetails | null) ?? undefined,
    cargoDetails: (row.cargo_details as unknown as CargoDetails | null) ?? undefined,
    movingDetails: (row.moving_details as unknown as MovingDetails | null) ?? undefined,
    driverCurrentCoord: (row.driver_current_coord as unknown as LatLng | null) ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toBookingInsert(booking: Booking): Tables['bookings']['Insert'] {
  return {
    id: booking.id,
    reference: booking.reference,
    client_id: booking.clientId,
    client_name: booking.clientName,
    company_id: booking.companyId ?? null,
    driver_id: booking.driverId ?? null,
    driver_name: booking.driverName ?? null,
    vehicle_id: booking.vehicleId ?? null,
    vehicle_type_id: booking.vehicleTypeId,
    vehicle_type_name: booking.vehicleTypeName,
    service: booking.service,
    status: booking.status,
    origin_address: booking.originAddress,
    origin_coord: asJson(booking.originCoord),
    destination_address: booking.destinationAddress,
    destination_coord: asJson(booking.destinationCoord),
    route_optimized: booking.routeOptimized,
    distance_km: booking.distanceKm,
    estimated_duration_min: booking.estimatedDurationMin,
    scheduled_at: booking.scheduledAt,
    is_immediate: booking.isImmediate,
    is_quote_request: booking.isQuoteRequest,
    price_breakdown: asJson(booking.priceBreakdown),
    promo_code_used: booking.promoCodeUsed ?? null,
    payment_method: booking.paymentMethod,
    payment_status: booking.paymentStatus,
    proof_of_delivery: asJson(booking.proofOfDelivery),
    moto_details: booking.motoDetails ? asJson(booking.motoDetails) : null,
    cargo_details: booking.cargoDetails ? asJson(booking.cargoDetails) : null,
    moving_details: booking.movingDetails ? asJson(booking.movingDetails) : null,
    driver_current_coord: booking.driverCurrentCoord ? asJson(booking.driverCurrentCoord) : null,
    created_at: booking.createdAt,
    updated_at: booking.updatedAt,
  };
}

function mapPaymentRow(row: Tables['payments']['Row']): Payment {
  return {
    id: row.id,
    bookingId: row.booking_id,
    bookingRef: row.booking_ref,
    clientId: row.client_id,
    amountMad: Number(row.amount_mad),
    commissionMad: Number(row.commission_mad),
    method: row.method as PaymentMethod,
    status: row.status as PaymentStatus,
    createdAt: row.created_at,
  };
}

export function toPaymentInsert(payment: Payment): Tables['payments']['Insert'] {
  return {
    id: payment.id,
    booking_id: payment.bookingId,
    booking_ref: payment.bookingRef,
    client_id: payment.clientId,
    amount_mad: payment.amountMad,
    commission_mad: payment.commissionMad,
    method: payment.method,
    status: payment.status,
    created_at: payment.createdAt,
  };
}

function mapInvoiceRow(row: Tables['invoices']['Row']): Invoice {
  return {
    id: row.id,
    invoiceNumber: row.invoice_number,
    bookingId: row.booking_id,
    bookingRef: row.booking_ref,
    clientName: row.client_name,
    companyName: row.company_name ?? undefined,
    amountHtMad: Number(row.amount_ht_mad),
    tvaMad: Number(row.tva_mad),
    amountTtcMad: Number(row.amount_ttc_mad),
    issuedAt: row.issued_at,
  };
}

export function toInvoiceInsert(invoice: Invoice): Tables['invoices']['Insert'] {
  return {
    id: invoice.id,
    invoice_number: invoice.invoiceNumber,
    booking_id: invoice.bookingId,
    booking_ref: invoice.bookingRef,
    client_name: invoice.clientName,
    company_name: invoice.companyName ?? null,
    amount_ht_mad: invoice.amountHtMad,
    tva_mad: invoice.tvaMad,
    amount_ttc_mad: invoice.amountTtcMad,
    issued_at: invoice.issuedAt,
  };
}

function mapReviewRow(row: Tables['reviews']['Row']): Review {
  return {
    id: row.id,
    bookingId: row.booking_id,
    driverId: row.driver_id,
    clientId: row.client_id,
    clientName: row.client_name,
    rating: row.rating,
    comment: row.comment,
    tags: row.tags ?? [],
    createdAt: row.created_at,
  };
}

export function toReviewInsert(review: Review): Tables['reviews']['Insert'] {
  return {
    id: review.id,
    booking_id: review.bookingId,
    driver_id: review.driverId,
    client_id: review.clientId,
    client_name: review.clientName,
    rating: review.rating,
    comment: review.comment,
    tags: review.tags,
    created_at: review.createdAt,
  };
}

function mapMessageRow(row: Tables['chat_messages']['Row']): ChatMessage {
  return {
    id: row.id,
    bookingId: row.booking_id,
    senderId: row.sender_id,
    senderName: row.sender_name,
    senderRole: row.sender_role as UserRole,
    text: row.text,
    createdAt: row.created_at,
  };
}

export function toMessageInsert(msg: ChatMessage): Tables['chat_messages']['Insert'] {
  return {
    id: msg.id,
    booking_id: msg.bookingId,
    sender_id: msg.senderId,
    sender_name: msg.senderName,
    sender_role: msg.senderRole,
    text: msg.text,
    created_at: msg.createdAt,
  };
}

function mapNotificationRow(row: Tables['notifications']['Row']): AppNotification {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    body: row.body,
    type: row.type as AppNotification['type'],
    bookingId: row.booking_id ?? undefined,
    read: row.read,
    createdAt: row.created_at,
  };
}

export function toNotificationInsert(notif: AppNotification): Tables['notifications']['Insert'] {
  return {
    id: notif.id,
    user_id: notif.userId,
    title: notif.title,
    body: notif.body,
    type: notif.type,
    booking_id: notif.bookingId ?? null,
    read: notif.read,
    created_at: notif.createdAt,
  };
}

function mapComplaintRow(row: Tables['complaints']['Row']): Complaint {
  return {
    id: row.id,
    bookingId: row.booking_id,
    bookingRef: row.booking_ref,
    userId: row.user_id,
    userName: row.user_name,
    subject: row.subject,
    description: row.description,
    status: row.status as Complaint['status'],
    resolutionNote: row.resolution_note ?? undefined,
    createdAt: row.created_at,
  };
}

export function toComplaintInsert(complaint: Complaint): Tables['complaints']['Insert'] {
  return {
    id: complaint.id,
    booking_id: complaint.bookingId,
    booking_ref: complaint.bookingRef,
    user_id: complaint.userId,
    user_name: complaint.userName,
    subject: complaint.subject,
    description: complaint.description,
    status: complaint.status,
    resolution_note: complaint.resolutionNote ?? null,
    created_at: complaint.createdAt,
  };
}

function mapSavedAddressRow(row: Tables['saved_addresses']['Row']): SavedAddress {
  return {
    id: row.id,
    label: row.label,
    address: row.address,
    coord: row.coord as unknown as LatLng,
    icon: row.icon as SavedAddress['icon'],
  };
}

export function toSavedAddressInsert(
  addr: SavedAddress,
  userId?: string
): Tables['saved_addresses']['Insert'] {
  return {
    id: addr.id,
    user_id: userId ?? null,
    label: addr.label,
    address: addr.address,
    coord: asJson(addr.coord),
    icon: addr.icon,
  };
}

/**
 * Fetches the full operational dataset from Supabase PostgreSQL.
 * Returns null if Supabase is unconfigured or unreachable so the app falls back cleanly to local storage.
 */
export async function fetchAppStateFromSupabase(): Promise<RemoteAppState | null> {
  if (!isSupabaseConfigured || !supabase) return null;

  try {
    const [
      companiesRes,
      usersRes,
      vehicleTypesRes,
      driversRes,
      vehiclesRes,
      documentsRes,
      pricingRulesRes,
      promotionsRes,
      bookingsRes,
      stopsRes,
      quotesRes,
      paymentsRes,
      invoicesRes,
      reviewsRes,
      messagesRes,
      notificationsRes,
      complaintsRes,
      savedAddressesRes,
    ] = await Promise.all([
      supabase.from('companies').select('*'),
      supabase.from('app_users').select('*').order('created_at', { ascending: true }),
      supabase.from('vehicle_types').select('*'),
      supabase.from('drivers').select('*'),
      supabase.from('vehicles').select('*'),
      supabase.from('driver_documents').select('*'),
      supabase.from('pricing_rules').select('*'),
      supabase.from('promotions').select('*'),
      supabase.from('bookings').select('*').order('created_at', { ascending: false }),
      supabase.from('booking_stops').select('*').order('stop_order', { ascending: true }),
      supabase.from('quote_offers').select('*').order('created_at', { ascending: true }),
      supabase.from('payments').select('*').order('created_at', { ascending: false }),
      supabase.from('invoices').select('*').order('issued_at', { ascending: false }),
      supabase.from('reviews').select('*').order('created_at', { ascending: false }),
      supabase.from('chat_messages').select('*').order('created_at', { ascending: true }),
      supabase.from('notifications').select('*').order('created_at', { ascending: false }),
      supabase.from('complaints').select('*').order('created_at', { ascending: false }),
      supabase.from('saved_addresses').select('*'),
    ]);

    const errors = [
      companiesRes.error,
      usersRes.error,
      vehicleTypesRes.error,
      driversRes.error,
      vehiclesRes.error,
      documentsRes.error,
      pricingRulesRes.error,
      promotionsRes.error,
      bookingsRes.error,
      stopsRes.error,
      quotesRes.error,
      paymentsRes.error,
      invoicesRes.error,
      reviewsRes.error,
      messagesRes.error,
      notificationsRes.error,
      complaintsRes.error,
      savedAddressesRes.error,
    ].filter(Boolean);

    if (errors.length > 0) {
      logSyncError('fetchAppStateFromSupabase', errors[0]);
      return null;
    }

    const stopsByBooking = new Map<string, BookingStop[]>();
    for (const row of stopsRes.data ?? []) {
      const list = stopsByBooking.get(row.booking_id) ?? [];
      list.push(mapStopRow(row));
      stopsByBooking.set(row.booking_id, list);
    }

    const quotesByBooking = new Map<string, QuoteOffer[]>();
    for (const row of quotesRes.data ?? []) {
      const list = quotesByBooking.get(row.booking_id) ?? [];
      list.push(mapQuoteOfferRow(row));
      quotesByBooking.set(row.booking_id, list);
    }

    return {
      companies: (companiesRes.data ?? []).map(mapCompanyRow),
      users: (usersRes.data ?? []).map(mapUserRow),
      vehicleTypes: (vehicleTypesRes.data ?? []).map(mapVehicleTypeRow),
      drivers: (driversRes.data ?? []).map(mapDriverRow),
      vehicles: (vehiclesRes.data ?? []).map(mapVehicleRow),
      documents: (documentsRes.data ?? []).map(mapDocumentRow),
      pricingRules: (pricingRulesRes.data ?? []).map(mapPricingRuleRow),
      promotions: (promotionsRes.data ?? []).map(mapPromotionRow),
      bookings: (bookingsRes.data ?? []).map((row) =>
        mapBookingRow(
          row,
          stopsByBooking.get(row.id) ?? [],
          quotesByBooking.get(row.id) ?? []
        )
      ),
      payments: (paymentsRes.data ?? []).map(mapPaymentRow),
      invoices: (invoicesRes.data ?? []).map(mapInvoiceRow),
      reviews: (reviewsRes.data ?? []).map(mapReviewRow),
      messages: (messagesRes.data ?? []).map(mapMessageRow),
      notifications: (notificationsRes.data ?? []).map(mapNotificationRow),
      complaints: (complaintsRes.data ?? []).map(mapComplaintRow),
      savedAddresses: (savedAddressesRes.data ?? []).map(mapSavedAddressRow),
    };
  } catch (err) {
    logSyncError('fetchAppStateFromSupabase', err);
    return null;
  }
}

export async function insertBookingWithStops(booking: Booking): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  await runSupabaseTask('insertBooking', () =>
    supabase!.from('bookings').insert(toBookingInsert(booking))
  );
  if (booking.stops.length > 0) {
    const stopRows: Tables['booking_stops']['Insert'][] = booking.stops.map((s) => ({
      id: s.id,
      booking_id: booking.id,
      address: s.address,
      coordinate: asJson(s.coordinate),
      stop_order: s.order,
    }));
    await runSupabaseTask('insertBookingStops', () =>
      supabase!.from('booking_stops').insert(stopRows)
    );
  }
}
