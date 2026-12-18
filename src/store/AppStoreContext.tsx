import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AppNotification,
  Booking,
  BookingStatus,
  ChatMessage,
  CompanyAccount,
  Complaint,
  DocumentStatus,
  DriverDocument,
  DriverProfile,
  Invoice,
  Payment,
  PaymentMethod,
  PricingRule,
  Promotion,
  QuoteOffer,
  Review,
  SavedAddress,
  ServiceType,
  User,
  UserRole,
  Vehicle,
  VehicleType,
} from '@/types/models';
import {
  INITIAL_BOOKINGS,
  INITIAL_COMPANIES,
  INITIAL_COMPLAINTS,
  INITIAL_DOCUMENTS,
  INITIAL_DRIVERS,
  INITIAL_INVOICES,
  INITIAL_MESSAGES,
  INITIAL_NOTIFICATIONS,
  INITIAL_PAYMENTS,
  INITIAL_PRICING_RULES,
  INITIAL_PROMOTIONS,
  INITIAL_REVIEWS,
  INITIAL_USERS,
  INITIAL_VEHICLE_TYPES,
  INITIAL_VEHICLES,
} from './seedData';

const STORAGE_KEY = '@translog_state_v1';

interface PersistedState {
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
  currentUserId: string | null;
}

const DEFAULT_STATE: PersistedState = {
  users: INITIAL_USERS,
  companies: INITIAL_COMPANIES,
  drivers: INITIAL_DRIVERS,
  vehicles: INITIAL_VEHICLES,
  vehicleTypes: INITIAL_VEHICLE_TYPES,
  documents: INITIAL_DOCUMENTS,
  bookings: INITIAL_BOOKINGS,
  payments: INITIAL_PAYMENTS,
  invoices: INITIAL_INVOICES,
  reviews: INITIAL_REVIEWS,
  messages: INITIAL_MESSAGES,
  notifications: INITIAL_NOTIFICATIONS,
  promotions: INITIAL_PROMOTIONS,
  complaints: INITIAL_COMPLAINTS,
  pricingRules: INITIAL_PRICING_RULES,
  savedAddresses: [
    {
      id: 'fav_home',
      label: 'Domicile',
      address: 'Maârif, Twin Center, Casablanca',
      coord: { latitude: 33.5868, longitude: -7.6324 },
      icon: 'home',
    },
    {
      id: 'fav_work',
      label: 'Bureau Atlas',
      address: 'Sidi Maârouf Technopark, Casablanca',
      coord: { latitude: 33.5419, longitude: -7.6416 },
      icon: 'briefcase',
    },
  ],
  currentUserId: null,
};

interface CreateBookingInput extends Omit<
  Booking,
  'id' | 'reference' | 'createdAt' | 'updatedAt' | 'quoteOffers' | 'proofOfDelivery' | 'status'
> {
  isQuoteRequest: boolean;
}

interface AppStoreContextValue extends PersistedState {
  isHydrated: boolean;
  currentUser: User | null;
  currentDriverProfile: DriverProfile | null;
  currentCompany: CompanyAccount | null;
  unreadNotificationsCount: number;

  // Auth & Accounts
  loginWithEmail: (email: string) => { ok: boolean; error?: string };
  loginAsDemoRole: (role: UserRole) => void;
  registerUser: (input: {
    name: string;
    email: string;
    phone: string;
    role: UserRole;
    companyName?: string;
  }) => User;
  logout: () => void;
  updateCurrentUserProfile: (patch: Partial<Pick<User, 'name' | 'phone' | 'email' | 'phoneVerified'>>) => void;
  toggleUserSuspension: (userId: string) => void;
  deleteCurrentUserAccount: () => void;

  // Bookings & Quotes
  createBooking: (input: CreateBookingInput) => Booking;
  updateBookingStatus: (bookingId: string, status: BookingStatus, driverId?: string) => void;
  cancelBooking: (bookingId: string) => void;
  submitQuoteOffer: (input: {
    bookingId: string;
    driverId: string;
    proposedPriceMad: number;
    estimatedArrivalMin: number;
    note: string;
  }) => void;
  acceptQuoteOffer: (bookingId: string, quoteId: string) => void;
  assignDriverToBooking: (bookingId: string, driverId: string) => void;
  completeDeliveryWithProof: (input: {
    bookingId: string;
    otpInput: string;
    photoUri?: string;
    signatureSvgPath?: string;
    signerName: string;
  }) => { ok: boolean; error?: string };
  simulateDriverStepProgress: (bookingId: string) => void;

  // Payments & Invoices
  processBookingPayment: (bookingId: string, method: PaymentMethod) => Invoice;
  refundPayment: (paymentId: string) => void;

  // Reviews & Loyalty
  submitReview: (input: {
    bookingId: string;
    rating: number;
    comment: string;
    tags: string[];
  }) => void;

  // Chat & Notifications
  sendChatMessage: (bookingId: string, text: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  // Driver Fleet & Documents
  toggleDriverAvailability: (driverId: string) => void;
  addDriverVehicle: (vehicle: Omit<Vehicle, 'id'>) => void;
  addOrUpdateDriverDocument: (doc: Omit<DriverDocument, 'id' | 'status'>) => void;
  validateDriverDocument: (docId: string, status: DocumentStatus) => void;

  // Admin: Pricing, Promos, Complaints, Companies
  updatePricingRule: (service: ServiceType, patch: Partial<PricingRule>) => void;
  addPromotion: (promo: Omit<Promotion, 'id'>) => void;
  togglePromotionActive: (promoId: string) => void;
  createComplaint: (input: { bookingId: string; subject: string; description: string }) => void;
  resolveComplaint: (complaintId: string, status: Complaint['status'], resolutionNote?: string) => void;
  addCompanyCollaborator: (companyId: string, collaboratorLabel: string) => void;
  addSavedAddress: (addr: Omit<SavedAddress, 'id'>) => void;
  removeSavedAddress: (id: string) => void;
  triggerSosAlert: (bookingId: string) => void;
  resetDemoData: () => void;
}

const AppStoreContext = createContext<AppStoreContextValue | undefined>(undefined);

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export const AppStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(DEFAULT_STATE);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PersistedState>;
          setState({ ...DEFAULT_STATE, ...parsed });
        }
      } catch {
        // Fallback silently to default state
      } finally {
        setIsHydrated(true);
      }
    })();
  }, []);

  const persist = useCallback((updater: (prev: PersistedState) => PersistedState) => {
    setState((prev) => {
      const next = updater(prev);
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  // Live GPS simulation for active in-transit bookings
  useEffect(() => {
    const interval = setInterval(() => {
      setState((prev) => {
        const active = prev.bookings.filter(
          (b) =>
            b.status === 'chauffeur_en_route' ||
            b.status === 'en_cours' ||
            b.status === 'transport'
        );
        if (active.length === 0) return prev;

        let changed = false;
        const nextBookings = prev.bookings.map((b) => {
          if (
            b.status !== 'chauffeur_en_route' &&
            b.status !== 'en_cours' &&
            b.status !== 'transport'
          ) {
            return b;
          }
          const target = b.status === 'chauffeur_en_route' ? b.originCoord : b.destinationCoord;
          const cur = b.driverCurrentCoord ?? b.originCoord;
          const dLat = target.latitude - cur.latitude;
          const dLon = target.longitude - cur.longitude;
          if (Math.abs(dLat) < 0.0005 && Math.abs(dLon) < 0.0005) {
            return b;
          }
          changed = true;
          return {
            ...b,
            driverCurrentCoord: {
              latitude: cur.latitude + dLat * 0.14,
              longitude: cur.longitude + dLon * 0.14,
            },
          };
        });
        return changed ? { ...prev, bookings: nextBookings } : prev;
      });
    }, 3500);
    return () => clearInterval(interval);
  }, []);

  const currentUser = useMemo(
    () => state.users.find((u) => u.id === state.currentUserId) ?? null,
    [state.users, state.currentUserId]
  );

  const currentDriverProfile = useMemo(() => {
    if (!currentUser) return null;
    return state.drivers.find((d) => d.userId === currentUser.id) ?? state.drivers[0] ?? null;
  }, [currentUser, state.drivers]);

  const currentCompany = useMemo(() => {
    if (!currentUser?.companyId) return null;
    return state.companies.find((c) => c.id === currentUser.companyId) ?? null;
  }, [currentUser, state.companies]);

  const unreadNotificationsCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications]
  );

  const loginWithEmail = useCallback(
    (email: string) => {
      const normalized = email.trim().toLowerCase();
      const user = state.users.find((u) => u.email.toLowerCase() === normalized);
      if (!user) {
        return { ok: false, error: 'Aucun compte trouvé avec cet e-mail.' };
      }
      if (user.isSuspended) {
        return { ok: false, error: 'Ce compte est actuellement suspendu par l’administration.' };
      }
      persist((prev) => ({ ...prev, currentUserId: user.id }));
      return { ok: true };
    },
    [state.users, persist]
  );

  const loginAsDemoRole = useCallback(
    (role: UserRole) => {
      const found = state.users.find((u) => u.role === role && !u.isSuspended);
      if (found) {
        persist((prev) => ({ ...prev, currentUserId: found.id }));
      }
    },
    [state.users, persist]
  );

  const registerUser = useCallback(
    (input: { name: string; email: string; phone: string; role: UserRole; companyName?: string }) => {
      const initials = input.name
        .split(' ')
        .map((p) => p[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);

      let companyId: string | undefined;
      const newCompany: CompanyAccount | null = input.companyName?.trim()
        ? {
            id: uid('comp'),
            name: input.companyName.trim(),
            taxId: `ICE ${Math.floor(100000000000 + Math.random() * 899999999999)}`,
            address: 'Casablanca, Maroc',
            monthlyBudgetMad: 15000,
            spentThisMonthMad: 0,
            collaborators: [input.name.trim()],
            activeOrdersCount: 0,
          }
        : null;
      if (newCompany) companyId = newCompany.id;

      const newUser: User = {
        id: uid('u'),
        name: input.name.trim(),
        email: input.email.trim().toLowerCase(),
        phone: input.phone.trim(),
        phoneVerified: true,
        role: input.role,
        avatarInitials: initials || 'TR',
        loyaltyPoints: 50,
        companyId,
        isSuspended: false,
        createdAt: new Date().toISOString(),
      };

      const newDriver: DriverProfile | null =
        input.role === 'driver'
          ? {
              id: uid('drv'),
              userId: newUser.id,
              name: newUser.name,
              phone: newUser.phone,
              rating: 5.0,
              totalTrips: 0,
              isOnline: true,
              isVerified: false,
              commissionRate: 15,
              totalEarningsMad: 0,
              location: { latitude: 33.588, longitude: -7.628 },
              services: ['voiture', 'moto'],
            }
          : null;

      persist((prev) => ({
        ...prev,
        users: [...prev.users, newUser],
        companies: newCompany ? [...prev.companies, newCompany] : prev.companies,
        drivers: newDriver ? [...prev.drivers, newDriver] : prev.drivers,
        currentUserId: newUser.id,
        notifications: [
          {
            id: uid('notif'),
            userId: newUser.id,
            title: 'Bienvenue sur TransLog !',
            body: '50 points de fidélité offerts sur votre compte.',
            type: 'promo',
            read: false,
            createdAt: new Date().toISOString(),
          },
          ...prev.notifications,
        ],
      }));
      return newUser;
    },
    [persist]
  );

  const logout = useCallback(() => {
    persist((prev) => ({ ...prev, currentUserId: null }));
  }, [persist]);

  const updateCurrentUserProfile = useCallback(
    (patch: Partial<Pick<User, 'name' | 'phone' | 'email' | 'phoneVerified'>>) => {
      persist((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === prev.currentUserId ? { ...u, ...patch } : u)),
      }));
    },
    [persist]
  );

  const toggleUserSuspension = useCallback(
    (userId: string) => {
      persist((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === userId ? { ...u, isSuspended: !u.isSuspended } : u)),
      }));
    },
    [persist]
  );

  const deleteCurrentUserAccount = useCallback(() => {
    persist((prev) => ({
      ...prev,
      users: prev.users.filter((u) => u.id !== prev.currentUserId),
      currentUserId: null,
    }));
  }, [persist]);

  const createBooking = useCallback(
    (input: CreateBookingInput): Booking => {
      const now = new Date().toISOString();
      const otp = String(Math.floor(1000 + Math.random() * 9000));
      const num = Math.floor(1004 + Math.random() * 8900);
      const assignedDriver = !input.isQuoteRequest
        ? state.drivers.find((d) => d.isOnline && d.services.includes(input.service))
        : undefined;

      const status: BookingStatus = input.isQuoteRequest
        ? 'en_attente'
        : assignedDriver
          ? 'acceptee'
          : 'recherche_chauffeur';

      const newBooking: Booking = {
        ...input,
        id: uid('bk'),
        reference: `TRL-2026-${num}`,
        status,
        driverId: assignedDriver?.id,
        driverName: assignedDriver?.name,
        driverCurrentCoord: assignedDriver?.location ?? input.originCoord,
        quoteOffers: [],
        proofOfDelivery: {
          otpCode: otp,
          otpVerified: false,
          signerName: input.clientName,
        },
        createdAt: now,
        updatedAt: now,
      };

      const newPayment: Payment | null =
        input.paymentStatus === 'paye'
          ? {
              id: uid('pay'),
              bookingId: newBooking.id,
              bookingRef: newBooking.reference,
              clientId: input.clientId,
              amountMad: input.priceBreakdown.totalMad,
              commissionMad: input.priceBreakdown.commissionMad,
              method: input.paymentMethod,
              status: 'paye',
              createdAt: now,
            }
          : null;

      persist((prev) => ({
        ...prev,
        bookings: [newBooking, ...prev.bookings],
        payments: newPayment ? [newPayment, ...prev.payments] : prev.payments,
        users: prev.users.map((u) =>
          u.id === input.clientId ? { ...u, loyaltyPoints: u.loyaltyPoints + 25 } : u
        ),
        notifications: [
          {
            id: uid('notif'),
            userId: input.clientId,
            title: input.isQuoteRequest
              ? 'Demande de devis envoyée'
              : assignedDriver
                ? 'Chauffeur affecté'
                : 'Recherche de chauffeur en cours',
            body: input.isQuoteRequest
              ? `Votre demande ${newBooking.reference} est visible par les transporteurs.`
              : assignedDriver
                ? `${assignedDriver.name} a pris en charge ${newBooking.reference}.`
                : `Commande ${newBooking.reference} créée avec succès.`,
            type: 'booking',
            bookingId: newBooking.id,
            read: false,
            createdAt: now,
          },
          ...prev.notifications,
        ],
      }));

      return newBooking;
    },
    [state.drivers, persist]
  );

  const updateBookingStatus = useCallback(
    (bookingId: string, status: BookingStatus, driverId?: string) => {
      const now = new Date().toISOString();
      persist((prev) => {
        const drv = driverId ? prev.drivers.find((d) => d.id === driverId) : undefined;
        const target = prev.bookings.find((b) => b.id === bookingId);
        return {
          ...prev,
          bookings: prev.bookings.map((b) => {
            if (b.id !== bookingId) return b;
            return {
              ...b,
              status,
              driverId: drv ? drv.id : b.driverId,
              driverName: drv ? drv.name : b.driverName,
              driverCurrentCoord: drv ? drv.location : b.driverCurrentCoord ?? b.originCoord,
              updatedAt: now,
            };
          }),
          notifications: target
            ? [
                {
                  id: uid('notif'),
                  userId: target.clientId,
                  title: `Statut mis à jour : ${target.reference}`,
                  body: `Nouvel état de votre commande : ${status.replace(/_/g, ' ')}.`,
                  type: 'booking',
                  bookingId,
                  read: false,
                  createdAt: now,
                },
                ...prev.notifications,
              ]
            : prev.notifications,
        };
      });
    },
    [persist]
  );

  const cancelBooking = useCallback(
    (bookingId: string) => {
      updateBookingStatus(bookingId, 'annulee');
    },
    [updateBookingStatus]
  );

  const submitQuoteOffer = useCallback(
    (input: {
      bookingId: string;
      driverId: string;
      proposedPriceMad: number;
      estimatedArrivalMin: number;
      note: string;
    }) => {
      const now = new Date().toISOString();
      persist((prev) => {
        const drv = prev.drivers.find((d) => d.id === input.driverId);
        const veh = prev.vehicles.find((v) => v.driverId === input.driverId);
        if (!drv) return prev;
        const offer: QuoteOffer = {
          id: uid('qt'),
          bookingId: input.bookingId,
          driverId: drv.id,
          driverName: drv.name,
          driverRating: drv.rating,
          vehicleLabel: veh?.brandModel ?? 'Camion Transporteur',
          proposedPriceMad: input.proposedPriceMad,
          estimatedArrivalMin: input.estimatedArrivalMin,
          note: input.note,
          status: 'propose',
          createdAt: now,
        };
        return {
          ...prev,
          bookings: prev.bookings.map((b) =>
            b.id === input.bookingId
              ? { ...b, quoteOffers: [...b.quoteOffers, offer], updatedAt: now }
              : b
          ),
          notifications: [
            {
              id: uid('notif'),
              userId: 'u_client_1',
              title: 'Nouveau devis reçu',
              body: `${drv.name} propose ${input.proposedPriceMad} DH.`,
              type: 'booking',
              bookingId: input.bookingId,
              read: false,
              createdAt: now,
            },
            ...prev.notifications,
          ],
        };
      });
    },
    [persist]
  );

  const acceptQuoteOffer = useCallback(
    (bookingId: string, quoteId: string) => {
      const now = new Date().toISOString();
      persist((prev) => ({
        ...prev,
        bookings: prev.bookings.map((b) => {
          if (b.id !== bookingId) return b;
          const chosen = b.quoteOffers.find((q) => q.id === quoteId);
          if (!chosen) return b;
          const drv = prev.drivers.find((d) => d.id === chosen.driverId);
          return {
            ...b,
            status: 'acceptee',
            driverId: chosen.driverId,
            driverName: chosen.driverName,
            driverCurrentCoord: drv?.location ?? b.originCoord,
            priceBreakdown: {
              ...b.priceBreakdown,
              totalMad: chosen.proposedPriceMad,
              commissionMad: Math.round(chosen.proposedPriceMad * 0.16),
            },
            quoteOffers: b.quoteOffers.map((q) => ({
              ...q,
              status: q.id === quoteId ? 'accepte' : 'refuse',
            })),
            updatedAt: now,
          };
        }),
      }));
    },
    [persist]
  );

  const assignDriverToBooking = useCallback(
    (bookingId: string, driverId: string) => {
      updateBookingStatus(bookingId, 'acceptee', driverId);
    },
    [updateBookingStatus]
  );

  const completeDeliveryWithProof = useCallback(
    (input: {
      bookingId: string;
      otpInput: string;
      photoUri?: string;
      signatureSvgPath?: string;
      signerName: string;
    }) => {
      const booking = state.bookings.find((b) => b.id === input.bookingId);
      if (!booking) return { ok: false, error: 'Commande introuvable.' };

      if (input.otpInput.trim() !== booking.proofOfDelivery.otpCode) {
        return {
          ok: false,
          error: `Code OTP incorrect (code attendu : ${booking.proofOfDelivery.otpCode}).`,
        };
      }

      const now = new Date().toISOString();
      persist((prev) => ({
        ...prev,
        bookings: prev.bookings.map((b) =>
          b.id === input.bookingId
            ? {
                ...b,
                status: 'terminee',
                driverCurrentCoord: b.destinationCoord,
                proofOfDelivery: {
                  ...b.proofOfDelivery,
                  otpVerified: true,
                  photoUri: input.photoUri,
                  signatureSvgPath: input.signatureSvgPath,
                  signerName: input.signerName.trim() || b.clientName,
                  deliveredAt: now,
                },
                updatedAt: now,
              }
            : b
        ),
        drivers: prev.drivers.map((d) =>
          d.id === booking.driverId
            ? {
                ...d,
                totalTrips: d.totalTrips + 1,
                totalEarningsMad:
                  d.totalEarningsMad +
                  (booking.priceBreakdown.totalMad - booking.priceBreakdown.commissionMad),
              }
            : d
        ),
        notifications: [
          {
            id: uid('notif'),
            userId: booking.clientId,
            title: `Prestation terminée (${booking.reference})`,
            body: 'Livraison confirmée avec code OTP, photo et signature.',
            type: 'booking',
            bookingId: booking.id,
            read: false,
            createdAt: now,
          },
          ...prev.notifications,
        ],
      }));

      return { ok: true };
    },
    [state.bookings, persist]
  );

  const simulateDriverStepProgress = useCallback(
    (bookingId: string) => {
      const booking = state.bookings.find((b) => b.id === bookingId);
      if (!booking) return;
      const seq: BookingStatus[] =
        booking.service === 'demenagement'
          ? ['acceptee', 'chauffeur_en_route', 'arrive', 'chargement', 'transport', 'dechargement']
          : ['acceptee', 'chauffeur_en_route', 'arrive', 'en_cours'];
      const idx = seq.indexOf(booking.status);
      if (idx >= 0 && idx < seq.length - 1) {
        updateBookingStatus(bookingId, seq[idx + 1]);
      }
    },
    [state.bookings, updateBookingStatus]
  );

  const processBookingPayment = useCallback(
    (bookingId: string, method: PaymentMethod): Invoice => {
      const booking = state.bookings.find((b) => b.id === bookingId);
      const now = new Date().toISOString();
      const total = booking?.priceBreakdown.totalMad ?? 0;
      const ht = Math.round(total / 1.2);
      const tva = total - ht;
      const invoice: Invoice = {
        id: uid('inv'),
        invoiceNumber: `FAC-2026-${Math.floor(1000 + Math.random() * 8999)}`,
        bookingId,
        bookingRef: booking?.reference ?? bookingId,
        clientName: booking?.clientName ?? 'Client',
        companyName: booking?.companyId
          ? state.companies.find((c) => c.id === booking.companyId)?.name
          : undefined,
        amountHtMad: ht,
        tvaMad: tva,
        amountTtcMad: total,
        issuedAt: now,
      };

      const payment: Payment = {
        id: uid('pay'),
        bookingId,
        bookingRef: booking?.reference ?? bookingId,
        clientId: booking?.clientId ?? 'u_client_1',
        amountMad: total,
        commissionMad: booking?.priceBreakdown.commissionMad ?? 0,
        method,
        status: 'paye',
        createdAt: now,
      };

      persist((prev) => ({
        ...prev,
        bookings: prev.bookings.map((b) =>
          b.id === bookingId
            ? { ...b, paymentMethod: method, paymentStatus: 'paye', updatedAt: now }
            : b
        ),
        payments: [payment, ...prev.payments],
        invoices: [invoice, ...prev.invoices],
        notifications: [
          {
            id: uid('notif'),
            userId: booking?.clientId ?? 'u_client_1',
            title: 'Paiement confirmé',
            body: `Facture ${invoice.invoiceNumber} générée (${total} DH).`,
            type: 'payment',
            bookingId,
            read: false,
            createdAt: now,
          },
          ...prev.notifications,
        ],
      }));

      return invoice;
    },
    [state.bookings, state.companies, persist]
  );

  const refundPayment = useCallback(
    (paymentId: string) => {
      persist((prev) => {
        const pay = prev.payments.find((p) => p.id === paymentId);
        return {
          ...prev,
          payments: prev.payments.map((p) =>
            p.id === paymentId ? { ...p, status: 'rembourse' } : p
          ),
          bookings: pay
            ? prev.bookings.map((b) =>
                b.id === pay.bookingId ? { ...b, paymentStatus: 'rembourse' } : b
              )
            : prev.bookings,
        };
      });
    },
    [persist]
  );

  const submitReview = useCallback(
    (input: { bookingId: string; rating: number; comment: string; tags: string[] }) => {
      const booking = state.bookings.find((b) => b.id === input.bookingId);
      if (!booking || !booking.driverId) return;
      const rev: Review = {
        id: uid('rev'),
        bookingId: booking.id,
        driverId: booking.driverId,
        clientId: booking.clientId,
        clientName: booking.clientName,
        rating: input.rating,
        comment: input.comment.trim(),
        tags: input.tags,
        createdAt: new Date().toISOString(),
      };
      persist((prev) => ({
        ...prev,
        reviews: [rev, ...prev.reviews],
        users: prev.users.map((u) =>
          u.id === booking.clientId ? { ...u, loyaltyPoints: u.loyaltyPoints + 15 } : u
        ),
      }));
    },
    [state.bookings, persist]
  );

  const sendChatMessage = useCallback(
    (bookingId: string, text: string) => {
      const user = currentUser ?? state.users[0];
      if (!text.trim() || !user) return;
      const msg: ChatMessage = {
        id: uid('msg'),
        bookingId,
        senderId: user.id,
        senderName: user.name,
        senderRole: user.role,
        text: text.trim(),
        createdAt: new Date().toISOString(),
      };
      persist((prev) => ({
        ...prev,
        messages: [...prev.messages, msg],
      }));
    },
    [currentUser, state.users, persist]
  );

  const markNotificationRead = useCallback(
    (id: string) => {
      persist((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
      }));
    },
    [persist]
  );

  const markAllNotificationsRead = useCallback(() => {
    persist((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, [persist]);

  const toggleDriverAvailability = useCallback(
    (driverId: string) => {
      persist((prev) => ({
        ...prev,
        drivers: prev.drivers.map((d) =>
          d.id === driverId ? { ...d, isOnline: !d.isOnline } : d
        ),
      }));
    },
    [persist]
  );

  const addDriverVehicle = useCallback(
    (vehicle: Omit<Vehicle, 'id'>) => {
      persist((prev) => ({
        ...prev,
        vehicles: [...prev.vehicles, { ...vehicle, id: uid('veh') }],
      }));
    },
    [persist]
  );

  const addOrUpdateDriverDocument = useCallback(
    (doc: Omit<DriverDocument, 'id' | 'status'>) => {
      persist((prev) => {
        const existing = prev.documents.find(
          (d) => d.driverId === doc.driverId && d.type === doc.type
        );
        if (existing) {
          return {
            ...prev,
            documents: prev.documents.map((d) =>
              d.id === existing.id ? { ...d, ...doc, status: 'en_attente' } : d
            ),
          };
        }
        return {
          ...prev,
          documents: [...prev.documents, { ...doc, id: uid('doc'), status: 'en_attente' }],
        };
      });
    },
    [persist]
  );

  const validateDriverDocument = useCallback(
    (docId: string, status: DocumentStatus) => {
      persist((prev) => {
        const nextDocs = prev.documents.map((d) => (d.id === docId ? { ...d, status } : d));
        const target = nextDocs.find((d) => d.id === docId);
        const nextDrivers = target
          ? prev.drivers.map((drv) => {
              if (drv.id !== target.driverId) return drv;
              const drvDocs = nextDocs.filter((d) => d.driverId === drv.id);
              const allValid = drvDocs.length > 0 && drvDocs.every((d) => d.status === 'valide');
              return { ...drv, isVerified: allValid };
            })
          : prev.drivers;
        return { ...prev, documents: nextDocs, drivers: nextDrivers };
      });
    },
    [persist]
  );

  const updatePricingRule = useCallback(
    (service: ServiceType, patch: Partial<PricingRule>) => {
      persist((prev) => ({
        ...prev,
        pricingRules: prev.pricingRules.map((r) =>
          r.service === service ? { ...r, ...patch } : r
        ),
      }));
    },
    [persist]
  );

  const addPromotion = useCallback(
    (promo: Omit<Promotion, 'id'>) => {
      persist((prev) => ({
        ...prev,
        promotions: [{ ...promo, id: uid('promo') }, ...prev.promotions],
      }));
    },
    [persist]
  );

  const togglePromotionActive = useCallback(
    (promoId: string) => {
      persist((prev) => ({
        ...prev,
        promotions: prev.promotions.map((p) =>
          p.id === promoId ? { ...p, isActive: !p.isActive } : p
        ),
      }));
    },
    [persist]
  );

  const createComplaint = useCallback(
    (input: { bookingId: string; subject: string; description: string }) => {
      const booking = state.bookings.find((b) => b.id === input.bookingId);
      const user = currentUser ?? state.users[0];
      const cmp: Complaint = {
        id: uid('cmp'),
        bookingId: input.bookingId,
        bookingRef: booking?.reference ?? input.bookingId,
        userId: user.id,
        userName: user.name,
        subject: input.subject.trim(),
        description: input.description.trim(),
        status: 'ouverte',
        createdAt: new Date().toISOString(),
      };
      persist((prev) => ({
        ...prev,
        complaints: [cmp, ...prev.complaints],
      }));
    },
    [state.bookings, state.users, currentUser, persist]
  );

  const resolveComplaint = useCallback(
    (complaintId: string, status: Complaint['status'], resolutionNote?: string) => {
      persist((prev) => ({
        ...prev,
        complaints: prev.complaints.map((c) =>
          c.id === complaintId ? { ...c, status, resolutionNote } : c
        ),
      }));
    },
    [persist]
  );

  const addCompanyCollaborator = useCallback(
    (companyId: string, collaboratorLabel: string) => {
      if (!collaboratorLabel.trim()) return;
      persist((prev) => ({
        ...prev,
        companies: prev.companies.map((c) =>
          c.id === companyId
            ? { ...c, collaborators: [...c.collaborators, collaboratorLabel.trim()] }
            : c
        ),
      }));
    },
    [persist]
  );

  const addSavedAddress = useCallback(
    (addr: Omit<SavedAddress, 'id'>) => {
      if (!addr.label.trim() || !addr.address.trim()) return;
      persist((prev) => ({
        ...prev,
        savedAddresses: [...prev.savedAddresses, { ...addr, id: uid('fav') }],
      }));
    },
    [persist]
  );

  const removeSavedAddress = useCallback(
    (id: string) => {
      persist((prev) => ({
        ...prev,
        savedAddresses: prev.savedAddresses.filter((a) => a.id !== id),
      }));
    },
    [persist]
  );

  const triggerSosAlert = useCallback(
    (bookingId: string) => {
      const booking = state.bookings.find((b) => b.id === bookingId);
      const user = currentUser ?? state.users[0];
      const now = new Date().toISOString();
      const sosComplaint: Complaint = {
        id: uid('cmp'),
        bookingId,
        bookingRef: booking?.reference ?? bookingId,
        userId: user.id,
        userName: user.name,
        subject: 'ALERTE SOS URGENCE',
        description: `Signalement d’urgence déclenché pendant la course ${booking?.reference ?? bookingId} (${booking?.originAddress ?? ''} → ${booking?.destinationAddress ?? ''}).`,
        status: 'ouverte',
        createdAt: now,
      };
      persist((prev) => ({
        ...prev,
        complaints: [sosComplaint, ...prev.complaints],
        notifications: [
          {
            id: uid('notif'),
            userId: user.id,
            title: 'Alerte SOS transmise',
            body: `L’équipe sécurité & logistique suit votre course ${booking?.reference ?? ''}.`,
            type: 'system',
            bookingId,
            read: false,
            createdAt: now,
          },
          ...prev.notifications,
        ],
      }));
    },
    [state.bookings, state.users, currentUser, persist]
  );

  const resetDemoData = useCallback(() => {
    AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
    setState(DEFAULT_STATE);
  }, []);

  const value: AppStoreContextValue = {
    ...state,
    isHydrated,
    currentUser,
    currentDriverProfile,
    currentCompany,
    unreadNotificationsCount,
    loginWithEmail,
    loginAsDemoRole,
    registerUser,
    logout,
    updateCurrentUserProfile,
    toggleUserSuspension,
    deleteCurrentUserAccount,
    createBooking,
    updateBookingStatus,
    cancelBooking,
    submitQuoteOffer,
    acceptQuoteOffer,
    assignDriverToBooking,
    completeDeliveryWithProof,
    simulateDriverStepProgress,
    processBookingPayment,
    refundPayment,
    submitReview,
    sendChatMessage,
    markNotificationRead,
    markAllNotificationsRead,
    toggleDriverAvailability,
    addDriverVehicle,
    addOrUpdateDriverDocument,
    validateDriverDocument,
    updatePricingRule,
    addPromotion,
    togglePromotionActive,
    createComplaint,
    resolveComplaint,
    addCompanyCollaborator,
    addSavedAddress,
    removeSavedAddress,
    triggerSosAlert,
    resetDemoData,
  };

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
};

export function useAppStore(): AppStoreContextValue {
  const ctx = useContext(AppStoreContext);
  if (!ctx) throw new Error('useAppStore must be used inside AppStoreProvider');
  return ctx;
}
