export type UserRole = 'client' | 'driver' | 'admin' | 'logistics';

export type ServiceType = 'voiture' | 'moto' | 'camion' | 'demenagement';

export type BookingStatus =
  | 'en_attente'
  | 'recherche_chauffeur'
  | 'acceptee'
  | 'chauffeur_en_route'
  | 'arrive'
  | 'en_cours'
  | 'chargement'
  | 'transport'
  | 'dechargement'
  | 'terminee'
  | 'annulee';

export type PaymentMethod = 'especes' | 'carte' | 'mobile_money' | 'facture_pro';
export type PaymentStatus = 'en_attente' | 'paye' | 'rembourse';
export type DocumentStatus = 'en_attente' | 'valide' | 'rejete';

export interface LatLng {
  latitude: number;
  longitude: number;
}

export interface SavedAddress {
  id: string;
  label: string;
  address: string;
  coord: LatLng;
  icon: 'home' | 'briefcase' | 'location';
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  phoneVerified: boolean;
  role: UserRole;
  avatarInitials: string;
  loyaltyPoints: number;
  companyId?: string;
  isSuspended: boolean;
  createdAt: string;
}

export interface CompanyAccount {
  id: string;
  name: string;
  taxId: string;
  address: string;
  monthlyBudgetMad: number;
  spentThisMonthMad: number;
  collaborators: string[];
  activeOrdersCount: number;
}

export interface VehicleType {
  id: string;
  service: ServiceType;
  name: string;
  subtitle: string;
  maxWeightKg: number;
  maxVolumeM3: number;
  capacityLabel: string;
  baseMultiplier: number;
  iconName: string;
}

export interface Vehicle {
  id: string;
  driverId: string;
  typeId: string;
  service: ServiceType;
  brandModel: string;
  plateNumber: string;
  color: string;
  maxWeightKg: number;
  maxVolumeM3: number;
  isActive: boolean;
}

export interface DriverDocument {
  id: string;
  driverId: string;
  type: 'permis' | 'carte_grise' | 'assurance' | 'visite_technique';
  label: string;
  referenceNumber: string;
  expiryDate: string;
  status: DocumentStatus;
}

export interface DriverProfile {
  id: string;
  userId: string;
  name: string;
  phone: string;
  rating: number;
  totalTrips: number;
  isOnline: boolean;
  isVerified: boolean;
  commissionRate: number;
  totalEarningsMad: number;
  location: LatLng;
  services: ServiceType[];
}

export interface BookingStop {
  id: string;
  address: string;
  coordinate: LatLng;
  order: number;
}

export interface MovingItem {
  id: string;
  name: string;
  category: 'salon' | 'chambre' | 'electromenager' | 'cartons' | 'bureau';
  quantity: number;
  unitVolumeM3: number;
  unitWeightKg: number;
}

export interface BookingOption {
  id: string;
  label: string;
  priceMad: number;
}

export interface MovingDetails {
  items: MovingItem[];
  estimatedVolumeM3: number;
  estimatedWeightKg: number;
  recommendedTruckName: string;
  moversCount: number;
  floorDeparture: number;
  floorArrival: number;
  hasElevatorDeparture: boolean;
  hasElevatorArrival: boolean;
  aiPhotoAnalyzed: boolean;
  photos: string[];
  selectedOptions: BookingOption[];
}

export interface CargoDetails {
  description: string;
  weightKg: number;
  volumeM3: number;
  isSharedTransport: boolean;
  sharedDiscountPct: number;
  photos: string[];
}

export interface MotoDetails {
  nature: 'course' | 'colis_urgent' | 'documents';
  recipientName?: string;
  recipientPhone?: string;
  packageNote?: string;
}

export interface QuoteOffer {
  id: string;
  bookingId: string;
  driverId: string;
  driverName: string;
  driverRating: number;
  vehicleLabel: string;
  proposedPriceMad: number;
  estimatedArrivalMin: number;
  note: string;
  status: 'propose' | 'accepte' | 'refuse';
  createdAt: string;
}

export interface ProofOfDelivery {
  otpCode: string;
  otpVerified: boolean;
  photoUri?: string;
  signatureSvgPath?: string;
  signerName: string;
  deliveredAt?: string;
}

export interface PriceBreakdown {
  baseFareMad: number;
  distanceFareMad: number;
  durationFareMad: number;
  optionsFareMad: number;
  sharedDiscountMad: number;
  promoDiscountMad: number;
  loyaltyDiscountMad: number;
  totalMad: number;
  commissionMad: number;
}

export interface Booking {
  id: string;
  reference: string;
  clientId: string;
  clientName: string;
  companyId?: string;
  driverId?: string;
  driverName?: string;
  vehicleId?: string;
  vehicleTypeId: string;
  vehicleTypeName: string;
  service: ServiceType;
  status: BookingStatus;
  originAddress: string;
  originCoord: LatLng;
  destinationAddress: string;
  destinationCoord: LatLng;
  stops: BookingStop[];
  routeOptimized: boolean;
  distanceKm: number;
  estimatedDurationMin: number;
  scheduledAt: string;
  isImmediate: boolean;
  isQuoteRequest: boolean;
  quoteOffers: QuoteOffer[];
  priceBreakdown: PriceBreakdown;
  promoCodeUsed?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  proofOfDelivery: ProofOfDelivery;
  motoDetails?: MotoDetails;
  cargoDetails?: CargoDetails;
  movingDetails?: MovingDetails;
  driverCurrentCoord?: LatLng;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: string;
  bookingId: string;
  bookingRef: string;
  clientId: string;
  amountMad: number;
  commissionMad: number;
  method: PaymentMethod;
  status: PaymentStatus;
  createdAt: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  bookingId: string;
  bookingRef: string;
  clientName: string;
  companyName?: string;
  amountHtMad: number;
  tvaMad: number;
  amountTtcMad: number;
  issuedAt: string;
}

export interface Review {
  id: string;
  bookingId: string;
  driverId: string;
  clientId: string;
  clientName: string;
  rating: number;
  comment: string;
  tags: string[];
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  bookingId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  text: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: 'booking' | 'payment' | 'driver' | 'promo' | 'system';
  bookingId?: string;
  read: boolean;
  createdAt: string;
}

export interface Promotion {
  id: string;
  code: string;
  title: string;
  description: string;
  discountPct: number;
  maxDiscountMad: number;
  applicableServices: ServiceType[];
  isActive: boolean;
  expiresAt: string;
}

export interface Complaint {
  id: string;
  bookingId: string;
  bookingRef: string;
  userId: string;
  userName: string;
  subject: string;
  description: string;
  status: 'ouverte' | 'en_cours' | 'resolue';
  resolutionNote?: string;
  createdAt: string;
}

export interface PricingRule {
  service: ServiceType;
  label: string;
  baseFareMad: number;
  perKmMad: number;
  perMinMad: number;
  commissionPct: number;
}
