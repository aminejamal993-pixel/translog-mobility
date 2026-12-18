-- Enable Supabase Realtime replication for live operational tables
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'bookings', 'booking_stops', 'quote_offers', 'chat_messages',
    'notifications', 'drivers', 'payments', 'complaints'
  ]
  loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = tbl
    ) then
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    end if;
  end loop;
end $$;
