-- Trigger functions are invoked by triggers, and policy helpers need only authenticated access.
revoke execute on function public.handle_new_auth_user() from public, anon, authenticated;
revoke execute on function public.protect_translog_role() from public, anon, authenticated;
revoke execute on function public.is_translog_admin() from public, anon;
revoke execute on function public.translog_user_id() from public, anon;
revoke execute on function public.translog_manager() from public, anon;
revoke execute on function public.translog_driver_id() from public, anon;
revoke execute on function public.translog_booking_access(text) from public, anon;
grant execute on function public.is_translog_admin() to authenticated;
grant execute on function public.translog_user_id() to authenticated;
grant execute on function public.translog_manager() to authenticated;
grant execute on function public.translog_driver_id() to authenticated;
grant execute on function public.translog_booking_access(text) to authenticated;
