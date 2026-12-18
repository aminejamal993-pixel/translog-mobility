-- TransLog Mobility PostgreSQL Schema

create table if not exists public.companies (
  id text primary key,
  name text not null,
  tax_id text not null,
  address text not null,
  monthly_budget_mad numeric(12,2) not null default 0,
  spent_this_month_mad numeric(12,2) not null default 0,
  collaborators text[] not null default '{}',
  active_orders_count integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.app_users (
  id text primary key,
  auth_user_id uuid unique references auth.users(id) on delete set null,
  name text not null,
  email text not null unique,
  phone text not null,
  phone_verified boolean not null default false,
  role text not null check (role in ('client', 'driver', 'admin', 'logistics')),
  avatar_initials text not null,
  loyalty_points integer not null default 0,
  company_id text references public.companies(id) on delete set null,
  is_suspended boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists app_users_company_id_idx on public.app_users (company_id);

create table if not exists public.vehicle_types (
  id text primary key,
  service text not null check (service in ('voiture', 'moto', 'camion', 'demenagement')),
  name text not null,
  subtitle text not null,
  max_weight_kg numeric(10,2) not null,
  max_volume_m3 numeric(10,2) not null,
  capacity_label text not null,
  base_multiplier numeric(6,2) not null default 1.0,
  icon_name text not null
);

create table if not exists public.drivers (
  id text primary key,
  user_id text not null references public.app_users(id) on delete cascade,
  name text not null,
  phone text not null,
  rating numeric(3,2) not null default 5.0,
  total_trips integer not null default 0,
  is_online boolean not null default false,
  is_verified boolean not null default false,
  commission_rate numeric(5,2) not null default 15,
  total_earnings_mad numeric(12,2) not null default 0,
  location jsonb not null,
  services text[] not null default '{}'
);
create index if not exists drivers_user_id_idx on public.drivers (user_id);

create table if not exists public.vehicles (
  id text primary key,
  driver_id text not null references public.drivers(id) on delete cascade,
  type_id text not null references public.vehicle_types(id) on delete restrict,
  service text not null check (service in ('voiture', 'moto', 'camion', 'demenagement')),
  brand_model text not null,
  plate_number text not null,
  color text not null,
  max_weight_kg numeric(10,2) not null,
  max_volume_m3 numeric(10,2) not null,
  is_active boolean not null default true
);
create index if not exists vehicles_driver_id_idx on public.vehicles (driver_id);
create index if not exists vehicles_type_id_idx on public.vehicles (type_id);

create table if not exists public.driver_documents (
  id text primary key,
  driver_id text not null references public.drivers(id) on delete cascade,
  type text not null check (type in ('permis', 'carte_grise', 'assurance', 'visite_technique')),
  label text not null,
  reference_number text not null,
  expiry_date text not null,
  status text not null check (status in ('en_attente', 'valide', 'rejete'))
);
create index if not exists driver_documents_driver_id_idx on public.driver_documents (driver_id);

create table if not exists public.pricing_rules (
  service text primary key check (service in ('voiture', 'moto', 'camion', 'demenagement')),
  label text not null,
  base_fare_mad numeric(10,2) not null,
  per_km_mad numeric(10,2) not null,
  per_min_mad numeric(10,2) not null,
  commission_pct numeric(5,2) not null
);

create table if not exists public.promotions (
  id text primary key,
  code text not null unique,
  title text not null,
  description text not null,
  discount_pct numeric(5,2) not null,
  max_discount_mad numeric(10,2) not null,
  applicable_services text[] not null default '{}',
  is_active boolean not null default true,
  expires_at text not null
);

create table if not exists public.bookings (
  id text primary key,
  reference text not null unique,
  client_id text not null references public.app_users(id) on delete cascade,
  client_name text not null,
  company_id text references public.companies(id) on delete set null,
  driver_id text references public.drivers(id) on delete set null,
  driver_name text,
  vehicle_id text references public.vehicles(id) on delete set null,
  vehicle_type_id text not null references public.vehicle_types(id) on delete restrict,
  vehicle_type_name text not null,
  service text not null check (service in ('voiture', 'moto', 'camion', 'demenagement')),
  status text not null check (status in (
    'en_attente', 'recherche_chauffeur', 'acceptee', 'chauffeur_en_route',
    'arrive', 'en_cours', 'chargement', 'transport', 'dechargement', 'terminee', 'annulee'
  )),
  origin_address text not null,
  origin_coord jsonb not null,
  destination_address text not null,
  destination_coord jsonb not null,
  route_optimized boolean not null default false,
  distance_km numeric(10,2) not null,
  estimated_duration_min integer not null,
  scheduled_at text not null,
  is_immediate boolean not null default true,
  is_quote_request boolean not null default false,
  price_breakdown jsonb not null,
  promo_code_used text,
  payment_method text not null check (payment_method in ('especes', 'carte', 'mobile_money', 'facture_pro')),
  payment_status text not null check (payment_status in ('en_attente', 'paye', 'rembourse')),
  proof_of_delivery jsonb not null,
  moto_details jsonb,
  cargo_details jsonb,
  moving_details jsonb,
  driver_current_coord jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists bookings_client_id_idx on public.bookings (client_id);
create index if not exists bookings_company_id_idx on public.bookings (company_id);
create index if not exists bookings_driver_id_idx on public.bookings (driver_id);
create index if not exists bookings_vehicle_id_idx on public.bookings (vehicle_id);
create index if not exists bookings_vehicle_type_id_idx on public.bookings (vehicle_type_id);
create index if not exists bookings_status_idx on public.bookings (status);

create table if not exists public.booking_stops (
  id text primary key,
  booking_id text not null references public.bookings(id) on delete cascade,
  address text not null,
  coordinate jsonb not null,
  stop_order integer not null
);
create index if not exists booking_stops_booking_id_idx on public.booking_stops (booking_id);

create table if not exists public.quote_offers (
  id text primary key,
  booking_id text not null references public.bookings(id) on delete cascade,
  driver_id text not null references public.drivers(id) on delete cascade,
  driver_name text not null,
  driver_rating numeric(3,2) not null,
  vehicle_label text not null,
  proposed_price_mad numeric(12,2) not null,
  estimated_arrival_min integer not null,
  note text not null,
  status text not null check (status in ('propose', 'accepte', 'refuse')),
  created_at timestamptz not null default now()
);
create index if not exists quote_offers_booking_id_idx on public.quote_offers (booking_id);
create index if not exists quote_offers_driver_id_idx on public.quote_offers (driver_id);

create table if not exists public.payments (
  id text primary key,
  booking_id text not null references public.bookings(id) on delete cascade,
  booking_ref text not null,
  client_id text not null references public.app_users(id) on delete cascade,
  amount_mad numeric(12,2) not null,
  commission_mad numeric(12,2) not null,
  method text not null check (method in ('especes', 'carte', 'mobile_money', 'facture_pro')),
  status text not null check (status in ('en_attente', 'paye', 'rembourse')),
  created_at timestamptz not null default now()
);
create index if not exists payments_booking_id_idx on public.payments (booking_id);
create index if not exists payments_client_id_idx on public.payments (client_id);

create table if not exists public.invoices (
  id text primary key,
  invoice_number text not null unique,
  booking_id text not null references public.bookings(id) on delete cascade,
  booking_ref text not null,
  client_name text not null,
  company_name text,
  amount_ht_mad numeric(12,2) not null,
  tva_mad numeric(12,2) not null,
  amount_ttc_mad numeric(12,2) not null,
  issued_at timestamptz not null default now()
);
create index if not exists invoices_booking_id_idx on public.invoices (booking_id);

create table if not exists public.reviews (
  id text primary key,
  booking_id text not null references public.bookings(id) on delete cascade,
  driver_id text not null references public.drivers(id) on delete cascade,
  client_id text not null references public.app_users(id) on delete cascade,
  client_name text not null,
  rating integer not null check (rating between 1 and 5),
  comment text not null,
  tags text[] not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists reviews_booking_id_idx on public.reviews (booking_id);
create index if not exists reviews_driver_id_idx on public.reviews (driver_id);
create index if not exists reviews_client_id_idx on public.reviews (client_id);

create table if not exists public.chat_messages (
  id text primary key,
  booking_id text not null references public.bookings(id) on delete cascade,
  sender_id text not null references public.app_users(id) on delete cascade,
  sender_name text not null,
  sender_role text not null check (sender_role in ('client', 'driver', 'admin', 'logistics')),
  text text not null,
  created_at timestamptz not null default now()
);
create index if not exists chat_messages_booking_id_idx on public.chat_messages (booking_id);
create index if not exists chat_messages_sender_id_idx on public.chat_messages (sender_id);

create table if not exists public.notifications (
  id text primary key,
  user_id text not null references public.app_users(id) on delete cascade,
  title text not null,
  body text not null,
  type text not null check (type in ('booking', 'payment', 'driver', 'promo', 'system')),
  booking_id text references public.bookings(id) on delete set null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_id_idx on public.notifications (user_id);
create index if not exists notifications_booking_id_idx on public.notifications (booking_id);

create table if not exists public.complaints (
  id text primary key,
  booking_id text not null references public.bookings(id) on delete cascade,
  booking_ref text not null,
  user_id text not null references public.app_users(id) on delete cascade,
  user_name text not null,
  subject text not null,
  description text not null,
  status text not null check (status in ('ouverte', 'en_cours', 'resolue')),
  resolution_note text,
  created_at timestamptz not null default now()
);
create index if not exists complaints_booking_id_idx on public.complaints (booking_id);
create index if not exists complaints_user_id_idx on public.complaints (user_id);

create table if not exists public.saved_addresses (
  id text primary key,
  user_id text references public.app_users(id) on delete cascade,
  label text not null,
  address text not null,
  coord jsonb not null,
  icon text not null check (icon in ('home', 'briefcase', 'location'))
);
create index if not exists saved_addresses_user_id_idx on public.saved_addresses (user_id);

-- Enable Row Level Security on all public tables
alter table public.companies enable row level security;
alter table public.app_users enable row level security;
alter table public.vehicle_types enable row level security;
alter table public.drivers enable row level security;
alter table public.vehicles enable row level security;
alter table public.driver_documents enable row level security;
alter table public.pricing_rules enable row level security;
alter table public.promotions enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_stops enable row level security;
alter table public.quote_offers enable row level security;
alter table public.payments enable row level security;
alter table public.invoices enable row level security;
alter table public.reviews enable row level security;
alter table public.chat_messages enable row level security;
alter table public.notifications enable row level security;
alter table public.complaints enable row level security;
alter table public.saved_addresses enable row level security;

-- Grant Data API privileges to anon and authenticated roles
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on
  public.companies,
  public.app_users,
  public.vehicle_types,
  public.drivers,
  public.vehicles,
  public.driver_documents,
  public.pricing_rules,
  public.promotions,
  public.bookings,
  public.booking_stops,
  public.quote_offers,
  public.payments,
  public.invoices,
  public.reviews,
  public.chat_messages,
  public.notifications,
  public.complaints,
  public.saved_addresses
to anon, authenticated;

-- RLS policies: allow app access for authenticated and demo anon sessions
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'companies','app_users','vehicle_types','drivers','vehicles',
    'driver_documents','pricing_rules','promotions','bookings',
    'booking_stops','quote_offers','payments','invoices','reviews',
    'chat_messages','notifications','complaints','saved_addresses'
  ]
  loop
    execute format('create policy %I on public.%I for select to anon, authenticated using (true)', tbl || '_select_policy', tbl);
    execute format('create policy %I on public.%I for insert to anon, authenticated with check (true)', tbl || '_insert_policy', tbl);
    execute format('create policy %I on public.%I for update to anon, authenticated using (true) with check (true)', tbl || '_update_policy', tbl);
    execute format('create policy %I on public.%I for delete to anon, authenticated using (true)', tbl || '_delete_policy', tbl);
  end loop;
end $$;
