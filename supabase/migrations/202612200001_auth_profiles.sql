-- Provision a profile when Supabase Auth creates a user, including email-confirmation flows.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  display_name text := coalesce(nullif(trim(new.raw_user_meta_data->>'name'), ''), split_part(new.email, '@', 1));
  requested_role text := case when new.raw_user_meta_data->>'role' = 'driver' then 'driver' else 'client' end;
begin
  insert into public.app_users (id, auth_user_id, name, email, phone, phone_verified, role, avatar_initials, loyalty_points)
  values (new.id::text, new.id, display_name, lower(new.email),
    coalesce(new.raw_user_meta_data->>'phone', ''), false, requested_role,
    upper(left(display_name, 2)), 50);
  if requested_role = 'driver' then
    insert into public.drivers (id, user_id, name, phone, location, services)
    values ('drv_' || new.id::text, new.id::text, display_name,
      coalesce(new.raw_user_meta_data->>'phone', ''),
      '{"latitude":33.588,"longitude":-7.628}'::jsonb, array['voiture','moto']);
  end if;
  return new;
end;
$$;
drop trigger if exists translog_auth_user_created on auth.users;
create trigger translog_auth_user_created after insert on auth.users
for each row execute function public.handle_new_auth_user();
