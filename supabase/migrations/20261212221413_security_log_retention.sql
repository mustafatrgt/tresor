-- Security and sign-in records are kept for one year (KVKK notice, "Saklama süreleri"), then deleted.
-- A daily pg_cron job removes rows older than a year from:
--   auth.audit_log_entries   sign-in and account events (with IP address)
--   auth.sessions            sessions unused for a year (their refresh tokens go with them, ON DELETE CASCADE)
--   public.store_audit_log   panel staff actions
--   store_private.rate_hits  rate-limit hits
-- Order history (store_order_events) and anonymous visit counts are not security records and are left alone.
create extension if not exists pg_cron with schema pg_catalog;

create or replace function store_private.purge_expired_security_logs() returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  v_cutoff timestamptz := now() - interval '1 year';
  v_auth int; v_sessions int; v_staff int; v_rate int;
begin
  delete from auth.audit_log_entries where created_at < v_cutoff;
  get diagnostics v_auth = row_count;
  delete from auth.sessions where coalesce(updated_at, created_at) < v_cutoff;
  get diagnostics v_sessions = row_count;
  delete from public.store_audit_log where created_at < v_cutoff;
  get diagnostics v_staff = row_count;
  delete from store_private.rate_hits where created_at < v_cutoff;
  get diagnostics v_rate = row_count;
  return jsonb_build_object('auth_audit', v_auth, 'sessions', v_sessions, 'staff_audit', v_staff, 'rate_hits', v_rate);
end $$;

comment on function store_private.purge_expired_security_logs() is 'Deletes security and sign-in records older than one year; run daily by pg_cron.';
revoke all on function store_private.purge_expired_security_logs() from public, anon, authenticated;

select cron.schedule('purge-expired-security-logs', '30 0 * * *', 'select store_private.purge_expired_security_logs()');
