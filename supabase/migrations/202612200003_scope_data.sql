-- Scope application data to the signed-in account.
create or replace function public.translog_user_id()
returns text language sql stable security definer set search_path = ''
as $$ select id from public.app_users where auth_user_id = auth.uid() and not is_suspended $$;
create or replace function public.translog_manager()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists(select 1 from public.app_users where auth_user_id = auth.uid()
  and role in ('admin','logistics') and not is_suspended) $$;
create or replace function public.translog_driver_id()
returns text language sql stable security definer set search_path = ''
as $$ select id from public.drivers where user_id = public.translog_user_id() limit 1 $$;
create or replace function public.translog_booking_access(bid text)
returns boolean language sql stable security definer set search_path = ''
as $$ select public.translog_manager() or exists(select 1 from public.bookings b
  where b.id = bid and (b.client_id = public.translog_user_id()
    or b.driver_id = public.translog_driver_id())) $$;

create policy scope_users on public.app_users as restrictive for select to authenticated
  using (id = public.translog_user_id() or public.translog_manager());
create policy scope_bookings on public.bookings as restrictive for all to authenticated
  using (public.translog_booking_access(id) or
    (public.translog_driver_id() is not null and status in ('en_attente','recherche_chauffeur')))
  with check (public.translog_manager() or client_id = public.translog_user_id()
    or driver_id = public.translog_driver_id());
create policy scope_stops on public.booking_stops as restrictive for all to authenticated
  using (public.translog_booking_access(booking_id)) with check (public.translog_booking_access(booking_id));
create policy scope_quotes on public.quote_offers as restrictive for all to authenticated
  using (public.translog_booking_access(booking_id) or driver_id = public.translog_driver_id())
  with check (public.translog_booking_access(booking_id) or driver_id = public.translog_driver_id());
create policy scope_payments on public.payments as restrictive for all to authenticated
  using (public.translog_booking_access(booking_id)) with check (public.translog_booking_access(booking_id));
create policy scope_invoices on public.invoices as restrictive for all to authenticated
  using (public.translog_booking_access(booking_id)) with check (public.translog_booking_access(booking_id));
create policy scope_reviews on public.reviews as restrictive for all to authenticated
  using (public.translog_booking_access(booking_id)) with check (public.translog_booking_access(booking_id));
create policy scope_chat on public.chat_messages as restrictive for all to authenticated
  using (public.translog_booking_access(booking_id))
  with check (public.translog_booking_access(booking_id) and sender_id = public.translog_user_id());
create policy scope_notifications on public.notifications as restrictive for all to authenticated
  using (user_id = public.translog_user_id() or public.translog_manager())
  with check (user_id = public.translog_user_id() or public.translog_manager());
create policy scope_complaints on public.complaints as restrictive for all to authenticated
  using (user_id = public.translog_user_id() or public.translog_manager())
  with check (user_id = public.translog_user_id() or public.translog_manager());
create policy scope_addresses on public.saved_addresses as restrictive for all to authenticated
  using (user_id = public.translog_user_id()) with check (user_id = public.translog_user_id());
create policy scope_documents on public.driver_documents as restrictive for all to authenticated
  using (driver_id = public.translog_driver_id() or public.translog_manager())
  with check (driver_id = public.translog_driver_id() or public.translog_manager());
create policy scope_vehicles_write on public.vehicles as restrictive for all to authenticated
  using (driver_id = public.translog_driver_id() or public.translog_manager())
  with check (driver_id = public.translog_driver_id() or public.translog_manager());
create policy scope_drivers_write on public.drivers as restrictive for update to authenticated
  using (user_id = public.translog_user_id() or public.translog_manager())
  with check (user_id = public.translog_user_id() or public.translog_manager());
create policy scope_drivers_insert on public.drivers as restrictive for insert to authenticated
  with check (public.translog_manager());
create policy scope_drivers_delete on public.drivers as restrictive for delete to authenticated
  using (public.translog_manager());
create policy scope_companies on public.companies as restrictive for all to authenticated
  using (public.translog_manager() or id in (select company_id from public.app_users
    where id = public.translog_user_id()))
  with check (public.translog_manager());
-- Reference data is readable by signed-in users and managed by staff.
do $$
declare t text;
begin
  foreach t in array array['vehicle_types','pricing_rules','promotions'] loop
    execute format('create policy staff_insert on public.%I as restrictive for insert to authenticated with check (public.translog_manager())', t);
    execute format('create policy staff_update on public.%I as restrictive for update to authenticated using (public.translog_manager()) with check (public.translog_manager())', t);
    execute format('create policy staff_delete on public.%I as restrictive for delete to authenticated using (public.translog_manager())', t);
  end loop;
end $$;
