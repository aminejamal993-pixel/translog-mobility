import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Linking from 'expo-linking';
import { AppState, Platform } from 'react-native';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import {
  fetchAppStateFromSupabase,
  mapUserRow,
  insertBookingWithStops,
  runSupabaseTask,
  toCompanyInsert,
  toComplaintInsert,
  toDocumentInsert,
  toDriverInsert,
  toInvoiceInsert,
  toMessageInsert,
  toNotificationInsert,
  toPaymentInsert,
  toPromotionInsert,
  toQuoteOfferInsert,
  toReviewInsert,
  toSavedAddressInsert,
  toUserInsert,
  toVehicleInsert,
} from '@/lib/supabaseSync';
import type { Database, Json } from '@/types/supabase';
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
  isSyncing: boolean;
  isDbConnected: boolean;
  currentUser: User | null;
  currentDriverProfile: DriverProfile | null;
  currentCompany: CompanyAccount | null;
  unreadNotificationsCount: number;
  refreshData: () => Promise<void>;
  publishDriverLocation: (bookingId: string, coord: { latitude: number; longitude: number }) => Promise<void>;

  // Auth & Accounts
  loginWithEmail: (email: string, password: string, role?: UserRole) => Promise<{ ok: boolean; error?: string; role?: UserRole }>;
  loginAsDemoRole: (role: UserRole) => void;
  registerUser: (input: {
    name: string;
    email: string;
    phone: string;
    role: UserRole;
    companyName?: string;
    password: string;
  }) => Promise<User>;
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
  const [isSyncing, setIsSyncing] = useState(false);
  const [isDbConnected, setIsDbConnected] = useState(false);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hydrateFromRemote = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setIsDbConnected(false);
      return;
    }
    setIsSyncing(true);
    try {
      const remote = await fetchAppStateFromSupabase();
      if (!remote) {
        setIsDbConnected(false);
        return;
      }
      setIsDbConnected(true);
      setState((prev) => {
        const next: PersistedState = {
          ...prev,
          ...remote,
          users: remote.users.length > 0 ? remote.users : prev.users,
          vehicleTypes: remote.vehicleTypes.length > 0 ? remote.vehicleTypes : prev.vehicleTypes,
          pricingRules: remote.pricingRules.length > 0 ? remote.pricingRules : prev.pricingRules,
        };
        if (!supabase) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
        return next;
      });
    } finally {
      setIsSyncing(false);
    }
  }, []);

  const refreshData = useCallback(async () => {
    await hydrateFromRemote();
  }, [hydrateFromRemote]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        if (supabase) await AsyncStorage.removeItem(STORAGE_KEY);
        const raw = supabase ? null : await AsyncStorage.getItem(STORAGE_KEY);
        if (raw && active) {
          const parsed = JSON.parse(raw) as Partial<PersistedState>;
          setState({ ...DEFAULT_STATE, ...parsed, currentUserId: supabase ? null : parsed.currentUserId ?? null });
        }
        if (supabase) {
          const { data } = await supabase.auth.getSession();
          if (data.session) {
            const profile = await supabase.from('app_users').select('*').eq('auth_user_id', data.session.user.id).maybeSingle();
            if (profile.data && !profile.data.is_suspended) {
              const user = mapUserRow(profile.data);
              setState((prev) => ({ ...prev, users: [...prev.users.filter((u) => u.id !== user.id), user], currentUserId: user.id }));
            } else await supabase.auth.signOut();
          }
        }
        await hydrateFromRemote();
      } catch {
        // Fallback silently to cached/default state
      } finally {
        if (active) setIsHydrated(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [hydrateFromRemote]);

  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') setState(DEFAULT_STATE);
    });
    if (Platform.OS === 'web') return () => data.subscription.unsubscribe();
    const updateRefresh = (state: string | null | undefined) => {
      if (state === 'active') supabase?.auth.startAutoRefresh();
      else supabase?.auth.stopAutoRefresh();
    };
    updateRefresh(AppState.currentState);
    const listener = AppState.addEventListener('change', updateRefresh);
    return () => {
      listener.remove();
      data.subscription.unsubscribe();
      supabase?.auth.stopAutoRefresh();
    };
  }, []);

  // Subscribe to Supabase Realtime updates on operational tables
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const scheduleRefresh = () => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = setTimeout(() => {
        hydrateFromRemote().catch(() => {});
      }, 350);
    };

    const channel = supabase
      .channel('translog-realtime-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'quote_offers' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_messages' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'drivers' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'payments' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'complaints' }, scheduleRefresh)
      .subscribe();

    return () => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
      supabase?.removeChannel(channel);
    };
  }, [hydrateFromRemote]);

  const persist = useCallback((updater: (prev: PersistedState) => PersistedState) => {
    setState((prev) => {
      const next = updater(prev);
      if (!supabase) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const currentUser = useMemo(
    () => state.users.find((u) => u.id === state.currentUserId) ?? null,
    [state.users, state.currentUserId]
  );

  const currentDriverProfile = useMemo(() => {
    if (currentUser?.role !== 'driver') return null;
    return state.drivers.find((d) => d.userId === currentUser.id) ?? null;
  }, [currentUser, state.drivers]);

  const publishDriverLocation = useCallback(async (
    bookingId: string, coord: { latitude: number; longitude: number }
  ) => {
    const driver = currentDriverProfile;
    const booking = state.bookings.find((b) => b.id === bookingId);
    if (!driver || booking?.driverId !== driver.id || booking.status === 'terminee' || booking.status === 'annulee') {
      throw new Error('Prestation active introuvable.');
    }
    if (!Number.isFinite(coord.latitude) || !Number.isFinite(coord.longitude) ||
      Math.abs(coord.latitude) > 90 || Math.abs(coord.longitude) > 180) {
      throw new Error('Position GPS invalide.');
    }
    if (supabase) {
      const bookingResult = await supabase.from('bookings')
        .update({ driver_current_coord: coord, updated_at: new Date().toISOString() })
        .eq('id', bookingId).eq('driver_id', driver.id);
      if (bookingResult.error) throw new Error(bookingResult.error.message);
    }
    persist((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => b.id === bookingId ? { ...b, driverCurrentCoord: coord } : b),
    }));
  }, [currentDriverProfile, state.bookings, persist]);

  const currentCompany = useMemo(() => {
    if (!currentUser?.companyId) return null;
    return state.companies.find((c) => c.id === currentUser.companyId) ?? null;
  }, [currentUser, state.companies]);

  const unreadNotificationsCount = useMemo(
    () =>
      state.notifications.filter(
        (n) => (!currentUser || n.userId === currentUser.id) && !n.read
      ).length,
    [state.notifications, currentUser]
  );

  const loginWithEmail = useCallback(
    async (email: string, password: string, role?: UserRole): Promise<{ ok: boolean; error?: string; role?: UserRole }> => {
      const normalized = email.trim().toLowerCase();
      if (!normalized || !password) return { ok: false, error: 'Veuillez saisir vos identifiants.' };
      let user: User | undefined;
      if (supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({ email: normalized, password });
        if (error || !data.user) return { ok: false, error: 'Connexion impossible. Vérifiez vos identifiants.' };
        const profile = await supabase.from('app_users').select('*').eq('auth_user_id', data.user.id).maybeSingle();
        if (profile.error || !profile.data) {
          await supabase.auth.signOut();
          return { ok: false, error: 'Profil introuvable. Contactez l’administration.' };
        }
        user = mapUserRow(profile.data);
      } else {
        user = state.users.find((u) => u.email.toLowerCase() === normalized);
        if (password !== 'demo1234') return { ok: false, error: 'Le mot de passe de démonstration est demo1234.' };
      }
      if (!user) return { ok: false, error: 'Aucun compte trouvé avec cet e-mail.' };
      if (role && user.role !== role) {
        if (supabase) await supabase.auth.signOut();
        return { ok: false, error: 'Ce compte ne possède pas le rôle sélectionné.' };
      }
      if (user.isSuspended) {
        if (supabase) await supabase.auth.signOut();
        return { ok: false, error: 'Ce compte est suspendu.' };
      }
      const signedIn = user;
      persist((prev) => ({ ...prev, users: [...prev.users.filter((u) => u.id !== signedIn.id), signedIn], currentUserId: signedIn.id }));
      if (supabase) void hydrateFromRemote().catch(() => {});
      return { ok: true, role: signedIn.role };
    },
    [state.users, persist, hydrateFromRemote]
  );

  const loginAsDemoRole = useCallback(
    (role: UserRole) => {
      if (supabase) return;
      const found = state.users.find((u) => u.role === role && !u.isSuspended);
      if (found) {
        persist((prev) => ({ ...prev, currentUserId: found.id }));
      }
    },
    [state.users, persist]
  );

  const registerUser = useCallback(
    async (input: { name: string; email: string; phone: string; role: UserRole; companyName?: string; password: string }): Promise<User> => {
      if (supabase) {
        const { data, error } = await supabase.auth.signUp({
          email: input.email.trim().toLowerCase(), password: input.password,
          options: {
            emailRedirectTo: Linking.createURL('auth/recovery'),
            data: { name: input.name.trim(), phone: input.phone.trim(), role: input.role === 'driver' ? 'driver' : 'client' },
          },
        });
        if (error) throw new Error(error.message);
        if (!data.user) throw new Error('Account creation failed. Please try again.');
        // Supabase withholds the session when email confirmation is enabled.
        // Let the registration flow continue; confirmation is configured in Supabase Auth.
        if (!data.session) {
          const user: User = {
            id: data.user.id,
            name: input.name.trim(),
            email: input.email.trim().toLowerCase(),
            phone: input.phone.trim(),
            phoneVerified: false,
            role: input.role,
            avatarInitials: input.name.trim().split(/\\s+/).map((part) => part[0] ?? '').join('').toUpperCase().slice(0, 2) || 'TR',
            loyaltyPoints: 50,
            isSuspended: false,
            createdAt: data.user.created_at ?? new Date().toISOString(),
          };
          persist((prev) => ({ ...prev, users: [...prev.users.filter((u) => u.id !== user.id), user], currentUserId: user.id }));
          return user;
        }
        const profile = await supabase.from('app_users').select('*').eq('auth_user_id', data.user.id).single();
        if (profile.error || !profile.data) {
          await supabase.auth.signOut();
          throw new Error('Profil indisponible. Vérifiez la configuration Supabase.');
        }
        const user = mapUserRow(profile.data);
        persist((prev) => ({ ...prev, users: [...prev.users.filter((u) => u.id !== user.id), user], currentUserId: user.id }));
        return user;
      }
      if (state.users.some((u) => u.email.toLowerCase() === input.email.trim().toLowerCase())) {
        throw new Error('Cette adresse e-mail est déjà utilisée.');
      }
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

      const welcomeNotif: AppNotification = {
        id: uid('notif'),
        userId: newUser.id,
        title: 'Bienvenue sur TransLog !',
        body: '50 points de fidélité offerts sur votre compte.',
        type: 'promo',
        read: false,
        createdAt: new Date().toISOString(),
      };

      persist((prev) => ({
        ...prev,
        users: [...prev.users, newUser],
        companies: newCompany ? [...prev.companies, newCompany] : prev.companies,
        drivers: newDriver ? [...prev.drivers, newDriver] : prev.drivers,
        currentUserId: newUser.id,
        notifications: [welcomeNotif, ...prev.notifications],
      }));

      (async () => {
        if (newCompany) {
          await runSupabaseTask('insertCompany', () =>
            supabase!.from('companies').insert(toCompanyInsert(newCompany))
          );
        }
        await runSupabaseTask('insertUser', () =>
          supabase!.from('app_users').insert(toUserInsert(newUser))
        );
        if (newDriver) {
          await runSupabaseTask('insertDriver', () =>
            supabase!.from('drivers').insert(toDriverInsert(newDriver))
          );
        }
        await runSupabaseTask('insertWelcomeNotification', () =>
          supabase!.from('notifications').insert(toNotificationInsert(welcomeNotif))
        );
      })();

      return newUser;
    },
    [persist, state.users]
  );

  const logout = useCallback(() => {
    if (supabase) void supabase.auth.signOut();
    persist((prev) => ({ ...prev, currentUserId: null }));
  }, [persist]);

  const updateCurrentUserProfile = useCallback(
    (patch: Partial<Pick<User, 'name' | 'phone' | 'email' | 'phoneVerified'>>) => {
      const targetId = state.currentUserId;
      persist((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === prev.currentUserId ? { ...u, ...patch } : u)),
      }));
      if (targetId) {
        const dbPatch: Database['public']['Tables']['app_users']['Update'] = {};
        if (patch.name !== undefined) dbPatch.name = patch.name;
        if (patch.phone !== undefined) dbPatch.phone = patch.phone;
        if (patch.email !== undefined) dbPatch.email = patch.email;
        if (patch.phoneVerified !== undefined) dbPatch.phone_verified = patch.phoneVerified;
        if (Object.keys(dbPatch).length > 0) {
          runSupabaseTask('updateUserProfile', () =>
            supabase!.from('app_users').update(dbPatch).eq('id', targetId)
          );
        }
      }
    },
    [state.currentUserId, persist]
  );

  const toggleUserSuspension = useCallback(
    (userId: string) => {
      const target = state.users.find((u) => u.id === userId);
      persist((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === userId ? { ...u, isSuspended: !u.isSuspended } : u)),
      }));
      if (target) {
        runSupabaseTask('toggleUserSuspension', () =>
          supabase!
            .from('app_users')
            .update({ is_suspended: !target.isSuspended })
            .eq('id', userId)
        );
      }
    },
    [state.users, persist]
  );

  const deleteCurrentUserAccount = useCallback(() => {
    const targetId = state.currentUserId;
    persist((prev) => ({
      ...prev,
      users: prev.users.filter((u) => u.id !== prev.currentUserId),
      currentUserId: null,
    }));
    if (targetId) {
      runSupabaseTask('deleteUserAccount', () =>
        supabase!.from('app_users').delete().eq('id', targetId)
      );
    }
  }, [state.currentUserId, persist]);

  const createBooking = useCallback(
    (input: CreateBookingInput): Booking => {
      const now = new Date().toISOString();
      const otp = String(Math.floor(1000 + Math.random() * 9000));
      let reference = `TRL-2026-${Math.floor(1004 + Math.random() * 8900)}`;
      if (state.bookings.some((b) => b.reference === reference)) {
        reference = `TRL-2026-${Date.now().toString().slice(-5)}`;
      }
      const assignedDriver = !input.isQuoteRequest
        ? state.drivers.find((d) => d.isOnline && d.services.includes(input.service))
        : undefined;
      const assignedVehicle = assignedDriver
        ? state.vehicles.find(
            (v) => v.driverId === assignedDriver.id && v.service === input.service && v.isActive
          )
        : undefined;

      const status: BookingStatus = input.isQuoteRequest
        ? 'en_attente'
        : assignedDriver
          ? 'acceptee'
          : 'recherche_chauffeur';

      const newBooking: Booking = {
        ...input,
        id: uid('bk'),
        reference,
        status,
        driverId: assignedDriver?.id,
        driverName: assignedDriver?.name,
        vehicleId: assignedVehicle?.id ?? input.vehicleId,
        driverCurrentCoord: undefined,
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

      const bookingNotif: AppNotification = {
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
      };
      const clientUser = state.users.find((u) => u.id === input.clientId);

      persist((prev) => ({
        ...prev,
        bookings: [newBooking, ...prev.bookings],
        payments: newPayment ? [newPayment, ...prev.payments] : prev.payments,
        users: prev.users.map((u) =>
          u.id === input.clientId ? { ...u, loyaltyPoints: u.loyaltyPoints + 25 } : u
        ),
        notifications: [bookingNotif, ...prev.notifications],
      }));

      (async () => {
        await insertBookingWithStops(newBooking);
        if (newPayment) {
          await runSupabaseTask('insertBookingPayment', () =>
            supabase!.from('payments').insert(toPaymentInsert(newPayment))
          );
        }
        if (clientUser) {
          await runSupabaseTask('awardBookingPoints', () =>
            supabase!
              .from('app_users')
              .update({ loyalty_points: clientUser.loyaltyPoints + 25 })
              .eq('id', clientUser.id)
          );
        }
        await runSupabaseTask('insertBookingNotification', () =>
          supabase!.from('notifications').insert(toNotificationInsert(bookingNotif))
        );
      })();

      return newBooking;
    },
    [state.bookings, state.drivers, state.vehicles, state.users, persist]
  );

  const updateBookingStatus = useCallback(
    (bookingId: string, status: BookingStatus, driverId?: string) => {
      const now = new Date().toISOString();
      const drv = driverId ? state.drivers.find((d) => d.id === driverId) : undefined;
      const target = state.bookings.find((b) => b.id === bookingId);
      const statusNotif: AppNotification | null = target
        ? {
            id: uid('notif'),
            userId: target.clientId,
            title: `Statut mis à jour : ${target.reference}`,
            body: `Nouvel état de votre commande : ${status.replace(/_/g, ' ')}.`,
            type: 'booking',
            bookingId,
            read: false,
            createdAt: now,
          }
        : null;

      persist((prev) => ({
        ...prev,
        bookings: prev.bookings.map((b) => {
          if (b.id !== bookingId) return b;
          return {
            ...b,
            status,
            driverId: drv ? drv.id : b.driverId,
            driverName: drv ? drv.name : b.driverName,
            driverCurrentCoord: b.driverCurrentCoord,
            updatedAt: now,
          };
        }),
        notifications: statusNotif ? [statusNotif, ...prev.notifications] : prev.notifications,
      }));

      if (target) {
        const nextCoord = target.driverCurrentCoord;
        runSupabaseTask('updateBookingStatus', () =>
          supabase!
            .from('bookings')
            .update({
              status,
              driver_id: drv ? drv.id : target.driverId ?? null,
              driver_name: drv ? drv.name : target.driverName ?? null,
              driver_current_coord: nextCoord ? nextCoord as unknown as Json : null,
              updated_at: now,
            })
            .eq('id', bookingId)
        );
      }
      if (statusNotif) {
        runSupabaseTask('insertStatusNotification', () =>
          supabase!.from('notifications').insert(toNotificationInsert(statusNotif))
        );
      }
    },
    [state.drivers, state.bookings, persist]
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
      const drv = state.drivers.find((d) => d.id === input.driverId);
      const veh = state.vehicles.find((v) => v.driverId === input.driverId);
      const targetBooking = state.bookings.find((b) => b.id === input.bookingId);
      if (!drv) return;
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
      const quoteNotif: AppNotification = {
        id: uid('notif'),
        userId: targetBooking?.clientId ?? 'u_client_1',
        title: 'Nouveau devis reçu',
        body: `${drv.name} propose ${input.proposedPriceMad} DH.`,
        type: 'booking',
        bookingId: input.bookingId,
        read: false,
        createdAt: now,
      };

      persist((prev) => ({
        ...prev,
        bookings: prev.bookings.map((b) =>
          b.id === input.bookingId
            ? { ...b, quoteOffers: [...b.quoteOffers, offer], updatedAt: now }
            : b
        ),
        notifications: [quoteNotif, ...prev.notifications],
      }));

      (async () => {
        await runSupabaseTask('insertQuoteOffer', () =>
          supabase!.from('quote_offers').insert(toQuoteOfferInsert(offer))
        );
        await runSupabaseTask('touchBookingForQuote', () =>
          supabase!.from('bookings').update({ updated_at: now }).eq('id', input.bookingId)
        );
        await runSupabaseTask('insertQuoteNotification', () =>
          supabase!.from('notifications').insert(toNotificationInsert(quoteNotif))
        );
      })();
    },
    [state.drivers, state.vehicles, state.bookings, persist]
  );

  const acceptQuoteOffer = useCallback(
    (bookingId: string, quoteId: string) => {
      const now = new Date().toISOString();
      const targetBooking = state.bookings.find((b) => b.id === bookingId);
      const chosen = targetBooking?.quoteOffers.find((q) => q.id === quoteId);

      persist((prev) => ({
        ...prev,
        bookings: prev.bookings.map((b) => {
          if (b.id !== bookingId) return b;
          const qChosen = b.quoteOffers.find((q) => q.id === quoteId);
          if (!qChosen) return b;
          return {
            ...b,
            status: 'acceptee',
            driverId: qChosen.driverId,
            driverName: qChosen.driverName,
            driverCurrentCoord: b.driverCurrentCoord,
            priceBreakdown: {
              ...b.priceBreakdown,
              totalMad: qChosen.proposedPriceMad,
              commissionMad: Math.round(qChosen.proposedPriceMad * 0.16),
            },
            quoteOffers: b.quoteOffers.map((q) => ({
              ...q,
              status: q.id === quoteId ? 'accepte' : 'refuse',
            })),
            updatedAt: now,
          };
        }),
      }));

      if (targetBooking && chosen) {
        const nextPriceBreakdown = {
          ...targetBooking.priceBreakdown,
          totalMad: chosen.proposedPriceMad,
          commissionMad: Math.round(chosen.proposedPriceMad * 0.16),
        };
        const nextCoord = targetBooking.driverCurrentCoord;
        (async () => {
          await runSupabaseTask('acceptQuoteBooking', () =>
            supabase!
              .from('bookings')
              .update({
                status: 'acceptee',
                driver_id: chosen.driverId,
                driver_name: chosen.driverName,
                driver_current_coord: nextCoord ? nextCoord as unknown as Json : null,
                price_breakdown: nextPriceBreakdown as unknown as NonNullable<Json>,
                updated_at: now,
              })
              .eq('id', bookingId)
          );
          await runSupabaseTask('acceptQuoteOfferRow', () =>
            supabase!.from('quote_offers').update({ status: 'accepte' }).eq('id', quoteId)
          );
          await runSupabaseTask('rejectOtherQuoteOffers', () =>
            supabase!
              .from('quote_offers')
              .update({ status: 'refuse' })
              .eq('booking_id', bookingId)
              .neq('id', quoteId)
          );
        })();
      }
    },
    [state.bookings, persist]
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
      const nextProof = {
        ...booking.proofOfDelivery,
        otpVerified: true,
        photoUri: input.photoUri,
        signatureSvgPath: input.signatureSvgPath,
        signerName: input.signerName.trim() || booking.clientName,
        deliveredAt: now,
      };
      const doneNotif: AppNotification = {
        id: uid('notif'),
        userId: booking.clientId,
        title: `Prestation terminée (${booking.reference})`,
        body: 'Livraison confirmée avec code OTP, photo et signature.',
        type: 'booking',
        bookingId: booking.id,
        read: false,
        createdAt: now,
      };
      const drv = booking.driverId
        ? state.drivers.find((d) => d.id === booking.driverId)
        : undefined;
      const netEarning = booking.priceBreakdown.totalMad - booking.priceBreakdown.commissionMad;

      persist((prev) => ({
        ...prev,
        bookings: prev.bookings.map((b) =>
          b.id === input.bookingId
            ? {
                ...b,
                status: 'terminee',
                driverCurrentCoord: b.driverCurrentCoord,
                proofOfDelivery: nextProof,
                updatedAt: now,
              }
            : b
        ),
        drivers: prev.drivers.map((d) =>
          d.id === booking.driverId
            ? {
                ...d,
                totalTrips: d.totalTrips + 1,
                totalEarningsMad: d.totalEarningsMad + netEarning,
              }
            : d
        ),
        notifications: [doneNotif, ...prev.notifications],
      }));

      (async () => {
        await runSupabaseTask('completeDeliveryBooking', () =>
          supabase!
            .from('bookings')
            .update({
              status: 'terminee',
              proof_of_delivery: nextProof as unknown as NonNullable<Json>,
              updated_at: now,
            })
            .eq('id', booking.id)
        );
        if (drv) {
          await runSupabaseTask('updateDriverEarnings', () =>
            supabase!
              .from('drivers')
              .update({
                total_trips: drv.totalTrips + 1,
                total_earnings_mad: drv.totalEarningsMad + netEarning,
              })
              .eq('id', drv.id)
          );
        }
        await runSupabaseTask('insertDoneNotification', () =>
          supabase!.from('notifications').insert(toNotificationInsert(doneNotif))
        );
      })();

      return { ok: true };
    },
    [state.bookings, state.drivers, persist]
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
      let invoiceNumber = `FAC-2026-${Math.floor(1000 + Math.random() * 8999)}`;
      if (state.invoices.some((inv) => inv.invoiceNumber === invoiceNumber)) {
        invoiceNumber = `FAC-2026-${Date.now().toString().slice(-5)}`;
      }
      const invoice: Invoice = {
        id: uid('inv'),
        invoiceNumber,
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

      const payNotif: AppNotification = {
        id: uid('notif'),
        userId: booking?.clientId ?? 'u_client_1',
        title: 'Paiement confirmé',
        body: `Facture ${invoice.invoiceNumber} générée (${total} DH).`,
        type: 'payment',
        bookingId,
        read: false,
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
        notifications: [payNotif, ...prev.notifications],
      }));

      (async () => {
        await runSupabaseTask('updateBookingPaymentStatus', () =>
          supabase!
            .from('bookings')
            .update({ payment_method: method, payment_status: 'paye', updated_at: now })
            .eq('id', bookingId)
        );
        await runSupabaseTask('insertPayment', () =>
          supabase!.from('payments').insert(toPaymentInsert(payment))
        );
        await runSupabaseTask('insertInvoice', () =>
          supabase!.from('invoices').insert(toInvoiceInsert(invoice))
        );
        await runSupabaseTask('insertPaymentNotification', () =>
          supabase!.from('notifications').insert(toNotificationInsert(payNotif))
        );
      })();

      return invoice;
    },
    [state.bookings, state.companies, state.invoices, persist]
  );

  const refundPayment = useCallback(
    (paymentId: string) => {
      const pay = state.payments.find((p) => p.id === paymentId);
      persist((prev) => ({
        ...prev,
        payments: prev.payments.map((p) =>
          p.id === paymentId ? { ...p, status: 'rembourse' } : p
        ),
        bookings: pay
          ? prev.bookings.map((b) =>
              b.id === pay.bookingId ? { ...b, paymentStatus: 'rembourse' } : b
            )
          : prev.bookings,
      }));
      if (pay) {
        (async () => {
          await runSupabaseTask('refundPaymentRow', () =>
            supabase!.from('payments').update({ status: 'rembourse' }).eq('id', paymentId)
          );
          await runSupabaseTask('refundBookingStatus', () =>
            supabase!.from('bookings').update({ payment_status: 'rembourse' }).eq('id', pay.bookingId)
          );
        })();
      }
    },
    [state.payments, persist]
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
      const clientUser = state.users.find((u) => u.id === booking.clientId);
      persist((prev) => ({
        ...prev,
        reviews: [rev, ...prev.reviews],
        users: prev.users.map((u) =>
          u.id === booking.clientId ? { ...u, loyaltyPoints: u.loyaltyPoints + 15 } : u
        ),
      }));
      runSupabaseTask('insertReview', () =>
        supabase!.from('reviews').insert(toReviewInsert(rev))
      );
      if (clientUser) {
        runSupabaseTask('awardReviewPoints', () =>
          supabase!
            .from('app_users')
            .update({ loyalty_points: clientUser.loyaltyPoints + 15 })
            .eq('id', clientUser.id)
        );
      }
    },
    [state.bookings, state.users, persist]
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
      runSupabaseTask('insertChatMessage', () =>
        supabase!.from('chat_messages').insert(toMessageInsert(msg))
      );
    },
    [currentUser, state.users, persist]
  );

  const markNotificationRead = useCallback(
    (id: string) => {
      persist((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
      }));
      runSupabaseTask('markNotificationRead', () =>
        supabase!.from('notifications').update({ read: true }).eq('id', id)
      );
    },
    [persist]
  );

  const markAllNotificationsRead = useCallback(() => {
    const uidFilter = currentUser?.id;
    persist((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        !uidFilter || n.userId === uidFilter ? { ...n, read: true } : n
      ),
    }));
    runSupabaseTask('markAllNotificationsRead', () => {
      const q = supabase!.from('notifications').update({ read: true }).eq('read', false);
      return uidFilter ? q.eq('user_id', uidFilter) : q;
    });
  }, [currentUser?.id, persist]);

  const toggleDriverAvailability = useCallback(
    (driverId: string) => {
      const target = state.drivers.find((d) => d.id === driverId);
      persist((prev) => ({
        ...prev,
        drivers: prev.drivers.map((d) =>
          d.id === driverId ? { ...d, isOnline: !d.isOnline } : d
        ),
      }));
      if (target) {
        runSupabaseTask('toggleDriverAvailability', () =>
          supabase!
            .from('drivers')
            .update({ is_online: !target.isOnline })
            .eq('id', driverId)
        );
      }
    },
    [state.drivers, persist]
  );

  const addDriverVehicle = useCallback(
    (vehicle: Omit<Vehicle, 'id'>) => {
      const created: Vehicle = { ...vehicle, id: uid('veh') };
      persist((prev) => ({
        ...prev,
        vehicles: [...prev.vehicles, created],
      }));
      runSupabaseTask('insertDriverVehicle', () =>
        supabase!.from('vehicles').insert(toVehicleInsert(created))
      );
    },
    [persist]
  );

  const addOrUpdateDriverDocument = useCallback(
    (doc: Omit<DriverDocument, 'id' | 'status'>) => {
      const existing = state.documents.find(
        (d) => d.driverId === doc.driverId && d.type === doc.type
      );
      const docRow: DriverDocument = existing
        ? { ...existing, ...doc, status: 'en_attente' }
        : { ...doc, id: uid('doc'), status: 'en_attente' };
      persist((prev) => ({
        ...prev,
        documents: existing
          ? prev.documents.map((d) => (d.id === existing.id ? docRow : d))
          : [...prev.documents, docRow],
      }));
      runSupabaseTask('upsertDriverDocument', () =>
        supabase!.from('driver_documents').upsert(toDocumentInsert(docRow))
      );
    },
    [state.documents, persist]
  );

  const validateDriverDocument = useCallback(
    (docId: string, status: DocumentStatus) => {
      const nextDocs = state.documents.map((d) => (d.id === docId ? { ...d, status } : d));
      const target = nextDocs.find((d) => d.id === docId);
      const targetDriverAllValid = target
        ? (() => {
            const drvDocs = nextDocs.filter((d) => d.driverId === target.driverId);
            return drvDocs.length > 0 && drvDocs.every((d) => d.status === 'valide');
          })()
        : undefined;

      persist((prev) => {
        const updatedDocs = prev.documents.map((d) => (d.id === docId ? { ...d, status } : d));
        const tgt = updatedDocs.find((d) => d.id === docId);
        const nextDrivers = tgt
          ? prev.drivers.map((drv) => {
              if (drv.id !== tgt.driverId) return drv;
              const drvDocs = updatedDocs.filter((d) => d.driverId === drv.id);
              const allValid = drvDocs.length > 0 && drvDocs.every((d) => d.status === 'valide');
              return { ...drv, isVerified: allValid };
            })
          : prev.drivers;
        return { ...prev, documents: updatedDocs, drivers: nextDrivers };
      });

      runSupabaseTask('validateDriverDocument', () =>
        supabase!.from('driver_documents').update({ status }).eq('id', docId)
      );
      if (target && targetDriverAllValid !== undefined) {
        runSupabaseTask('updateDriverVerified', () =>
          supabase!
            .from('drivers')
            .update({ is_verified: targetDriverAllValid })
            .eq('id', target.driverId)
        );
      }
    },
    [state.documents, persist]
  );

  const updatePricingRule = useCallback(
    (service: ServiceType, patch: Partial<PricingRule>) => {
      persist((prev) => ({
        ...prev,
        pricingRules: prev.pricingRules.map((r) =>
          r.service === service ? { ...r, ...patch } : r
        ),
      }));
      const dbPatch: Database['public']['Tables']['pricing_rules']['Update'] = {};
      if (patch.label !== undefined) dbPatch.label = patch.label;
      if (patch.baseFareMad !== undefined) dbPatch.base_fare_mad = patch.baseFareMad;
      if (patch.perKmMad !== undefined) dbPatch.per_km_mad = patch.perKmMad;
      if (patch.perMinMad !== undefined) dbPatch.per_min_mad = patch.perMinMad;
      if (patch.commissionPct !== undefined) dbPatch.commission_pct = patch.commissionPct;
      if (Object.keys(dbPatch).length > 0) {
        runSupabaseTask('updatePricingRule', () =>
          supabase!.from('pricing_rules').update(dbPatch).eq('service', service)
        );
      }
    },
    [persist]
  );

  const addPromotion = useCallback(
    (promo: Omit<Promotion, 'id'>) => {
      const created: Promotion = { ...promo, id: uid('promo') };
      persist((prev) => ({
        ...prev,
        promotions: [created, ...prev.promotions],
      }));
      runSupabaseTask('insertPromotion', () =>
        supabase!.from('promotions').insert(toPromotionInsert(created))
      );
    },
    [persist]
  );

  const togglePromotionActive = useCallback(
    (promoId: string) => {
      const target = state.promotions.find((p) => p.id === promoId);
      persist((prev) => ({
        ...prev,
        promotions: prev.promotions.map((p) =>
          p.id === promoId ? { ...p, isActive: !p.isActive } : p
        ),
      }));
      if (target) {
        runSupabaseTask('togglePromotionActive', () =>
          supabase!.from('promotions').update({ is_active: !target.isActive }).eq('id', promoId)
        );
      }
    },
    [state.promotions, persist]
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
      runSupabaseTask('insertComplaint', () =>
        supabase!.from('complaints').insert(toComplaintInsert(cmp))
      );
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
      runSupabaseTask('resolveComplaint', () =>
        supabase!
          .from('complaints')
          .update({ status, resolution_note: resolutionNote ?? null })
          .eq('id', complaintId)
      );
    },
    [persist]
  );

  const addCompanyCollaborator = useCallback(
    (companyId: string, collaboratorLabel: string) => {
      if (!collaboratorLabel.trim()) return;
      const target = state.companies.find((c) => c.id === companyId);
      const nextCollaborators = target
        ? [...target.collaborators, collaboratorLabel.trim()]
        : [collaboratorLabel.trim()];
      persist((prev) => ({
        ...prev,
        companies: prev.companies.map((c) =>
          c.id === companyId
            ? { ...c, collaborators: [...c.collaborators, collaboratorLabel.trim()] }
            : c
        ),
      }));
      runSupabaseTask('addCompanyCollaborator', () =>
        supabase!
          .from('companies')
          .update({ collaborators: nextCollaborators })
          .eq('id', companyId)
      );
    },
    [state.companies, persist]
  );

  const addSavedAddress = useCallback(
    (addr: Omit<SavedAddress, 'id'>) => {
      if (!addr.label.trim() || !addr.address.trim()) return;
      const created: SavedAddress = { ...addr, id: uid('fav') };
      persist((prev) => ({
        ...prev,
        savedAddresses: [...prev.savedAddresses, created],
      }));
      runSupabaseTask('insertSavedAddress', () =>
        supabase!.from('saved_addresses').insert(toSavedAddressInsert(created, currentUser?.id))
      );
    },
    [currentUser?.id, persist]
  );

  const removeSavedAddress = useCallback(
    (id: string) => {
      persist((prev) => ({
        ...prev,
        savedAddresses: prev.savedAddresses.filter((a) => a.id !== id),
      }));
      runSupabaseTask('deleteSavedAddress', () =>
        supabase!.from('saved_addresses').delete().eq('id', id)
      );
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
      const sosNotif: AppNotification = {
        id: uid('notif'),
        userId: user.id,
        title: 'Alerte SOS transmise',
        body: `L’équipe sécurité & logistique suit votre course ${booking?.reference ?? ''}.`,
        type: 'system',
        bookingId,
        read: false,
        createdAt: now,
      };
      persist((prev) => ({
        ...prev,
        complaints: [sosComplaint, ...prev.complaints],
        notifications: [sosNotif, ...prev.notifications],
      }));
      runSupabaseTask('insertSosComplaint', () =>
        supabase!.from('complaints').insert(toComplaintInsert(sosComplaint))
      );
      runSupabaseTask('insertSosNotification', () =>
        supabase!.from('notifications').insert(toNotificationInsert(sosNotif))
      );
    },
    [state.bookings, state.users, currentUser, persist]
  );

  const resetDemoData = useCallback(() => {
    AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
    setState(DEFAULT_STATE);
    hydrateFromRemote().catch(() => {});
  }, [hydrateFromRemote]);

  const value: AppStoreContextValue = {
    ...state,
    isHydrated,
    isSyncing,
    isDbConnected,
    currentUser,
    currentDriverProfile,
    currentCompany,
    unreadNotificationsCount,
    refreshData,
    publishDriverLocation,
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
