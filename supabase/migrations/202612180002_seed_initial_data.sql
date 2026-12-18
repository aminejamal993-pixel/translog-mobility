-- Seed initial TransLog Mobility data (idempotent)

insert into public.pricing_rules (service, label, base_fare_mad, per_km_mad, per_min_mad, commission_pct) values
  ('voiture', 'Transport Voiture', 12, 5.5, 0.8, 15),
  ('moto', 'Transport Rapide Moto', 8, 3.5, 0.4, 14),
  ('camion', 'Transport Marchandises Camion', 90, 11, 1.2, 16),
  ('demenagement', 'Service Déménagement', 280, 14, 1.5, 18)
on conflict (service) do nothing;

insert into public.vehicle_types (id, service, name, subtitle, max_weight_kg, max_volume_m3, capacity_label, base_multiplier, icon_name) values
  ('vt_car_eco', 'voiture', 'Berline Éco', 'Confort quotidien • 4 passagers', 250, 0.5, '4 places • 2 bagages', 1.0, 'car'),
  ('vt_car_comfort', 'voiture', 'Berline Confort+', 'Climatisée • Espace affaires', 350, 0.8, '4 places • 3 bagages', 1.35, 'car-sport'),
  ('vt_car_van', 'voiture', 'Van Famille / Groupe', 'Idéal aéroport & équipes', 600, 2.0, '7 places • 6 bagages', 1.65, 'bus'),
  ('vt_moto_express', 'moto', 'Moto Express Urbaine', 'Passager ou pli urgent', 25, 0.15, '1 passager ou 15 kg', 1.0, 'bicycle'),
  ('vt_moto_cargo', 'moto', 'Moto Top-Case Pro', 'Livraison sécurisée colis', 45, 0.3, 'Jusqu’à 45 kg', 1.2, 'cube'),
  ('vt_truck_3t5', 'camion', 'Utilitaire 3.5 Tonnes', 'Palettes & livraisons urbaines', 1500, 12, '1.5 T • 12 m³', 1.0, 'car'),
  ('vt_truck_10t', 'camion', 'Camion Plateau / Fourgon 10T', 'Marchandises volumineuses', 6000, 28, '6 T • 28 m³', 1.55, 'bus'),
  ('vt_truck_20t', 'camion', 'Poids Lourd 20T', 'Fret industriel & interurbain', 14000, 55, '14 T • 55 m³', 2.2, 'train'),
  ('vt_dem_small', 'demenagement', 'Fourgon Déménagement 12 m³', 'Studio / 1 chambre', 1200, 12, '12 m³ • Studio / T1', 1.0, 'cube'),
  ('vt_dem_med', 'demenagement', 'Camion Déménagement 20 m³', 'Appartement 2-3 pièces', 3500, 20, '20 m³ • T2 / T3', 1.45, 'home'),
  ('vt_dem_xl', 'demenagement', 'Grand Camion Capitonné 35 m³', 'Villa ou transfert de bureaux', 7500, 35, '35 m³ • Villa / Bureaux', 2.0, 'business')
on conflict (id) do nothing;

insert into public.companies (id, name, tax_id, address, monthly_budget_mad, spent_this_month_mad, collaborators, active_orders_count) values
  ('comp_atlas', 'Atlas Distribution SARL', 'ICE 002489175000042', 'Sidi Maârouf Technopark, Casablanca', 25000, 6840, array['Salma Bennani (Dir. Achats)', 'Omar Tazi (Logistique)', 'Nadia El Fassi (RH)'], 2)
on conflict (id) do nothing;

insert into public.app_users (id, name, email, phone, phone_verified, role, avatar_initials, loyalty_points, company_id, is_suspended, created_at) values
  ('u_client_1', 'Salma Bennani', 'salma.bennani@atlas-pro.ma', '+212 6 61 42 18 90', true, 'client', 'SB', 340, 'comp_atlas', false, '2026-01-12T09:00:00Z'),
  ('u_driver_1', 'Youssef El Amrani', 'youssef.amrani@translog.ma', '+212 6 70 11 22 33', true, 'driver', 'YA', 120, null, false, '2025-11-05T10:30:00Z'),
  ('u_driver_2', 'Karim Chraïbi', 'karim.chraibi@translog.ma', '+212 6 65 98 44 10', true, 'driver', 'KC', 80, null, false, '2026-02-01T14:00:00Z'),
  ('u_admin_1', 'Hicham Berrada', 'admin@translog.ma', '+212 6 61 00 00 01', true, 'admin', 'HB', 0, null, false, '2025-09-01T08:00:00Z'),
  ('u_logistics_1', 'Imane Kadiri', 'logistique@translog.ma', '+212 6 61 00 00 02', true, 'logistics', 'IK', 0, null, false, '2025-10-10T08:00:00Z')
on conflict (id) do nothing;

insert into public.drivers (id, user_id, name, phone, rating, total_trips, is_online, is_verified, commission_rate, total_earnings_mad, location, services) values
  ('drv_1', 'u_driver_1', 'Youssef El Amrani', '+212 6 70 11 22 33', 4.9, 218, true, true, 15, 18450, '{"latitude":33.5892,"longitude":-7.6245}'::jsonb, array['voiture','moto','camion','demenagement']),
  ('drv_2', 'u_driver_2', 'Karim Chraïbi', '+212 6 65 98 44 10', 4.7, 94, true, false, 16, 9320, '{"latitude":33.575,"longitude":-7.648}'::jsonb, array['camion','demenagement'])
on conflict (id) do nothing;

insert into public.vehicles (id, driver_id, type_id, service, brand_model, plate_number, color, max_weight_kg, max_volume_m3, is_active) values
  ('veh_1', 'drv_1', 'vt_car_comfort', 'voiture', 'Hyundai Tucson Hybride', '48291-A-1', 'Gris Anthracite', 350, 0.8, true),
  ('veh_2', 'drv_1', 'vt_moto_cargo', 'moto', 'Yamaha NMAX 155 Cargo', '8834-M-6', 'Orange / Noir', 45, 0.3, true),
  ('veh_3', 'drv_1', 'vt_dem_med', 'demenagement', 'Iveco Daily 20 m³ Capitonné', '19302-B-6', 'Blanc', 3500, 20, true),
  ('veh_4', 'drv_2', 'vt_truck_10t', 'camion', 'Mitsubishi Fuso Canter 10T', '77410-D-1', 'Bleu Marine', 6000, 28, true)
on conflict (id) do nothing;

insert into public.driver_documents (id, driver_id, type, label, reference_number, expiry_date, status) values
  ('doc_1', 'drv_1', 'permis', 'Permis de conduire B/C', 'P-2021-88412', '2029-05-15', 'valide'),
  ('doc_2', 'drv_1', 'assurance', 'Assurance transport professionnel', 'ASS-991204', '2027-03-30', 'valide'),
  ('doc_3', 'drv_2', 'carte_grise', 'Carte grise poids lourd', 'CG-77410-D', '2028-01-10', 'en_attente'),
  ('doc_4', 'drv_2', 'visite_technique', 'Visite technique annuelle', 'VT-2026-441', '2027-09-12', 'en_attente')
on conflict (id) do nothing;

insert into public.promotions (id, code, title, description, discount_pct, max_discount_mad, applicable_services, is_active, expires_at) values
  ('promo_1', 'BIENVENUE20', '20% de réduction sur votre trajet', 'Valable sur les services Voiture & Moto (max 50 DH)', 20, 50, array['voiture','moto'], true, '2027-06-30'),
  ('promo_2', 'DEMENAGE15', '15% sur votre déménagement', 'Remise sur tout déménagement ou camion fret (max 300 DH)', 15, 300, array['demenagement','camion'], true, '2027-08-31')
on conflict (id) do nothing;

insert into public.bookings (
  id, reference, client_id, client_name, company_id, driver_id, driver_name, vehicle_id,
  vehicle_type_id, vehicle_type_name, service, status, origin_address, origin_coord,
  destination_address, destination_coord, route_optimized, distance_km, estimated_duration_min,
  scheduled_at, is_immediate, is_quote_request, price_breakdown, promo_code_used,
  payment_method, payment_status, proof_of_delivery, moto_details, cargo_details, moving_details,
  driver_current_coord, created_at, updated_at
) values
  (
    'bk_1001', 'TRL-2026-1001', 'u_client_1', 'Salma Bennani', 'comp_atlas', 'drv_1', 'Youssef El Amrani', 'veh_1',
    'vt_car_comfort', 'Berline Confort+', 'voiture', 'chauffeur_en_route',
    'Maârif, Twin Center, Casablanca', '{"latitude":33.5868,"longitude":-7.6324}'::jsonb,
    'Sidi Maârouf Technopark, Casablanca', '{"latitude":33.5419,"longitude":-7.6416}'::jsonb,
    true, 6.4, 17, '2026-12-16T09:30:00Z', true, false,
    '{"baseFareMad":16,"distanceFareMad":48,"durationFareMad":14,"optionsFareMad":0,"sharedDiscountMad":0,"promoDiscountMad":0,"loyaltyDiscountMad":0,"totalMad":78,"commissionMad":12}'::jsonb,
    null, 'carte', 'paye',
    '{"otpCode":"4821","otpVerified":false,"signerName":"Salma Bennani"}'::jsonb,
    null, null, null,
    '{"latitude":33.5775,"longitude":-7.634}'::jsonb,
    '2026-12-16T09:10:00Z', '2026-12-16T09:14:00Z'
  ),
  (
    'bk_1002', 'TRL-2026-1002', 'u_client_1', 'Salma Bennani', null, null, null, null,
    'vt_dem_med', 'Camion Déménagement 20 m³', 'demenagement', 'en_attente',
    'Maârif, Twin Center, Casablanca', '{"latitude":33.5868,"longitude":-7.6324}'::jsonb,
    'Ain Diab Corniche, Casablanca', '{"latitude":33.5945,"longitude":-7.6696}'::jsonb,
    true, 4.9, 22, '2026-12-20T08:30:00Z', false, true,
    '{"baseFareMad":406,"distanceFareMad":99,"durationFareMad":33,"optionsFareMad":820,"sharedDiscountMad":0,"promoDiscountMad":0,"loyaltyDiscountMad":0,"totalMad":1358,"commissionMad":244}'::jsonb,
    null, 'facture_pro', 'en_attente',
    '{"otpCode":"7390","otpVerified":false,"signerName":"Salma Bennani"}'::jsonb,
    null, null,
    '{"items":[{"id":"mi_1","name":"Canapé 3 places","category":"salon","quantity":1,"unitVolumeM3":2.2,"unitWeightKg":65},{"id":"mi_2","name":"Lit double + matelas","category":"chambre","quantity":2,"unitVolumeM3":2.0,"unitWeightKg":70},{"id":"mi_3","name":"Cartons standard (lot de 5)","category":"cartons","quantity":4,"unitVolumeM3":0.8,"unitWeightKg":45},{"id":"mi_4","name":"Réfrigérateur","category":"electromenager","quantity":1,"unitVolumeM3":1.1,"unitWeightKg":68}],"estimatedVolumeM3":10.5,"estimatedWeightKg":453,"recommendedTruckName":"Camion Déménagement 20 m³","moversCount":3,"floorDeparture":3,"floorArrival":2,"hasElevatorDeparture":true,"hasElevatorArrival":false,"aiPhotoAnalyzed":true,"photos":[],"selectedOptions":[{"id":"opt_pack","label":"Emballage & cartons fournis","priceMad":220},{"id":"opt_disassembly","label":"Démontage & remontage meubles","priceMad":180}]}'::jsonb,
    null, '2026-12-15T16:40:00Z', '2026-12-15T19:15:00Z'
  ),
  (
    'bk_1003', 'TRL-2026-1003', 'u_client_1', 'Salma Bennani', null, 'drv_1', 'Youssef El Amrani', 'veh_2',
    'vt_moto_cargo', 'Moto Top-Case Pro', 'moto', 'terminee',
    'Port de Casablanca / Casa-Port', '{"latitude":33.5992,"longitude":-7.6122}'::jsonb,
    'Maârif, Twin Center, Casablanca', '{"latitude":33.5868,"longitude":-7.6324}'::jsonb,
    false, 3.1, 11, '2026-12-13T14:20:00Z', true, false,
    '{"baseFareMad":10,"distanceFareMad":13,"durationFareMad":4,"optionsFareMad":0,"sharedDiscountMad":0,"promoDiscountMad":5,"loyaltyDiscountMad":0,"totalMad":22,"commissionMad":3}'::jsonb,
    'BIENVENUE20', 'mobile_money', 'paye',
    '{"otpCode":"1942","otpVerified":true,"signerName":"Réception Atlas","deliveredAt":"2026-12-13T14:36:00Z"}'::jsonb,
    '{"nature":"documents","recipientName":"Omar Tazi","recipientPhone":"+212 6 61 88 77 11","packageNote":"Contrats signés - urgent"}'::jsonb,
    null, null, null,
    '2026-12-13T14:15:00Z', '2026-12-13T14:36:00Z'
  )
on conflict (id) do nothing;

insert into public.booking_stops (id, booking_id, address, coordinate, stop_order) values
  ('stp_1', 'bk_1001', 'Gare Casa-Oasis', '{"latitude":33.5625,"longitude":-7.6365}'::jsonb, 1)
on conflict (id) do nothing;

insert into public.quote_offers (id, booking_id, driver_id, driver_name, driver_rating, vehicle_label, proposed_price_mad, estimated_arrival_min, note, status, created_at) values
  ('qt_1', 'bk_1002', 'drv_1', 'Youssef El Amrani', 4.9, 'Iveco Daily 20 m³ Capitonné', 1250, 15, 'Équipe de 3 déménageurs expérimentés + couvertures de protection incluses.', 'propose', '2026-12-15T18:00:00Z'),
  ('qt_2', 'bk_1002', 'drv_2', 'Karim Chraïbi', 4.7, 'Mitsubishi Fuso Canter 28 m³', 1180, 25, 'Camion grande capacité, disponible dès 08h00.', 'propose', '2026-12-15T19:15:00Z')
on conflict (id) do nothing;

insert into public.payments (id, booking_id, booking_ref, client_id, amount_mad, commission_mad, method, status, created_at) values
  ('pay_1', 'bk_1001', 'TRL-2026-1001', 'u_client_1', 78, 12, 'carte', 'paye', '2026-12-16T09:12:00Z'),
  ('pay_2', 'bk_1003', 'TRL-2026-1003', 'u_client_1', 22, 3, 'mobile_money', 'paye', '2026-12-13T14:36:00Z')
on conflict (id) do nothing;

insert into public.invoices (id, invoice_number, booking_id, booking_ref, client_name, company_name, amount_ht_mad, tva_mad, amount_ttc_mad, issued_at) values
  ('inv_1', 'FAC-2026-0041', 'bk_1001', 'TRL-2026-1001', 'Salma Bennani', 'Atlas Distribution SARL', 65, 13, 78, '2026-12-16T09:12:00Z'),
  ('inv_2', 'FAC-2026-0038', 'bk_1003', 'TRL-2026-1003', 'Salma Bennani', null, 18, 4, 22, '2026-12-13T14:36:00Z')
on conflict (id) do nothing;

insert into public.reviews (id, booking_id, driver_id, client_id, client_name, rating, comment, tags, created_at) values
  ('rev_1', 'bk_1003', 'drv_1', 'u_client_1', 'Salma Bennani', 5, 'Livraison express impeccable en moins de 15 minutes, livreur très courtois.', array['Ponctuel','Professionnel','Rapide'], '2026-12-13T14:45:00Z')
on conflict (id) do nothing;

insert into public.chat_messages (id, booking_id, sender_id, sender_name, sender_role, text, created_at) values
  ('msg_1', 'bk_1001', 'u_driver_1', 'Youssef El Amrani', 'driver', 'Bonjour Salma, je suis en route vers Twin Center. J’arrive dans environ 4 minutes.', '2026-12-16T09:13:00Z'),
  ('msg_2', 'bk_1001', 'u_client_1', 'Salma Bennani', 'client', 'Parfait merci ! Je vous attends devant l’entrée principale.', '2026-12-16T09:14:00Z')
on conflict (id) do nothing;

insert into public.notifications (id, user_id, title, body, type, booking_id, read, created_at) values
  ('notif_1', 'u_client_1', 'Chauffeur en route', 'Youssef El Amrani arrive bientôt pour la commande TRL-2026-1001.', 'booking', 'bk_1001', false, '2026-12-16T09:13:00Z'),
  ('notif_2', 'u_client_1', '2 nouveaux devis reçus', 'Comparez les offres des transporteurs pour votre déménagement TRL-2026-1002.', 'booking', 'bk_1002', false, '2026-12-15T19:16:00Z'),
  ('notif_3', 'u_client_1', 'Offre spéciale fidélité', 'Utilisez le code DEMENAGE15 pour -15% sur votre prochain déménagement ou camion.', 'promo', null, true, '2026-12-14T10:00:00Z')
on conflict (id) do nothing;

insert into public.complaints (id, booking_id, booking_ref, user_id, user_name, subject, description, status, created_at) values
  ('cmp_1', 'bk_1003', 'TRL-2026-1003', 'u_client_1', 'Salma Bennani', 'Facture PDF entreprise', 'Merci d’associer la facture FAC-2026-0038 au compte professionnel Atlas Distribution.', 'ouverte', '2026-12-14T11:20:00Z')
on conflict (id) do nothing;

insert into public.saved_addresses (id, user_id, label, address, coord, icon) values
  ('fav_home', 'u_client_1', 'Domicile', 'Maârif, Twin Center, Casablanca', '{"latitude":33.5868,"longitude":-7.6324}'::jsonb, 'home'),
  ('fav_work', 'u_client_1', 'Bureau Atlas', 'Sidi Maârouf Technopark, Casablanca', '{"latitude":33.5419,"longitude":-7.6416}'::jsonb, 'briefcase')
on conflict (id) do nothing;
