-- Require authentication for application data.
do $$
declare p record;
begin
  for p in select schemaname, tablename, policyname from pg_policies
    where schemaname = 'public' and 'anon' = any(roles)
  loop
    execute format('alter policy %I on %I.%I to authenticated', p.policyname, p.schemaname, p.tablename);
  end loop;
end $$;

create or replace function public.is_translog_admin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.app_users
    where auth_user_id = auth.uid() and role = 'admin' and not is_suspended);
$$;

-- Clients cannot assign themselves privileged roles or change identity.
create or replace function public.protect_translog_role()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is not null and not public.is_translog_admin() then
    if new.id is distinct from old.id
      or new.auth_user_id is distinct from old.auth_user_id
      or new.role is distinct from old.role
      or new.is_suspended is distinct from old.is_suspended then
      raise exception 'Role and identity changes require an administrator';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists protect_translog_role on public.app_users;
create trigger protect_translog_role before update on public.app_users
for each row execute function public.protect_translog_role();

drop policy if exists app_users_insert_policy on public.app_users;
drop policy if exists app_users_update_policy on public.app_users;
drop policy if exists app_users_delete_policy on public.app_users;
create policy app_users_update_policy on public.app_users for update to authenticated
  using (auth_user_id = auth.uid() or public.is_translog_admin())
  with check (auth_user_id = auth.uid() or public.is_translog_admin());
create policy app_users_delete_policy on public.app_users for delete to authenticated
  using (auth_user_id = auth.uid() or public.is_translog_admin());
