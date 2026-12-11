-- Fixes from the December 2026 security review.
-- 1. Staff work needs the second sign-in step (TOTP, session level aal2). Every staff policy and function goes
--    through is_staff / is_owner / can, so those three now require it; store_my_access still answers at aal1 so the
--    panel knows to ask for the code.
-- 2. A server key proves a call comes from the shop's own server. Checkout, coupon checks and analytics then accept
--    only those calls, and the client IP the server forwards drives per-visitor limits. Until a key is set
--    (store_private.set_server_key) the shop behaves as before.
-- 3. Coupon checks no longer reveal unpublished codes, failed guesses are limited per visitor, and
--    once-per-customer coupons need a signed-in, confirmed account.
-- 4. Card on delivery needs a signed-in, confirmed account; orders are limited per visitor.
-- 5. Staff invitations are claimed only when an address is confirmed (never at sign-up) and expire after 14 days.
-- 6. At most three profile photos per person may be stored.

-- 1. Second sign-in step for staff -----------------------------------------------------------------------------------
create function store_private.mfa_verified() returns boolean
language sql stable set search_path='' as $$
 select coalesce(((select auth.jwt())->>'aal') = 'aal2', false);
$$;
revoke all on function store_private.mfa_verified() from public;
grant execute on function store_private.mfa_verified() to authenticated;

create or replace function store_private.is_staff() returns boolean
language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and store_private.mfa_verified()
  and exists(select 1 from public.store_staff where user_id=auth.uid() and active);
$$;
create or replace function store_private.is_owner() returns boolean
language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and store_private.mfa_verified()
  and exists(select 1 from public.store_staff where user_id=auth.uid() and active and role='owner');
$$;
create or replace function store_private.can(p_permission text) returns boolean
language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and store_private.mfa_verified() and exists(
  select 1 from public.store_staff s join public.store_roles r on r.key=s.role
  where s.user_id=auth.uid() and s.active and (r.key='owner' or p_permission=any(r.permissions)));
$$;

-- 2. Server key and per-visitor limits ---------------------------------------------------------------------------------
create table store_private.server_key (
 id boolean primary key default true check (id),
 key_hash text not null check (key_hash ~ '^[0-9a-f]{64}$'),
 created_at timestamptz not null default now()
);
alter table store_private.server_key enable row level security;
revoke all on store_private.server_key from public, anon, authenticated;

-- Run once from the SQL editor with the value of the server's TRESOR_SERVER_KEY. Only its hash is kept.
create function store_private.set_server_key(p_key text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if p_key is null or char_length(p_key) < 32 then raise exception 'Use at least 32 random characters' using errcode='22023'; end if;
 insert into store_private.server_key(id,key_hash) values (true, encode(sha256(convert_to(p_key,'UTF8')),'hex'))
 on conflict (id) do update set key_hash=excluded.key_hash, created_at=now();
end $$;
revoke all on function store_private.set_server_key(text) from public, anon, authenticated;

create function store_private.request_header(p_name text) returns text
language sql stable set search_path='' as $$
 select (nullif(current_setting('request.headers', true), '')::jsonb) ->> p_name;
$$;
revoke all on function store_private.request_header(text) from public;

-- 'trusted': the call carries the server key. 'open': no key is set yet. 'untrusted': a key is set and missing.
create function store_private.caller() returns text
language plpgsql stable security definer set search_path='' as $$
declare v_hash text; v_given text := store_private.request_header('x-tresor-server');
begin
 select key_hash into v_hash from store_private.server_key where id;
 if v_hash is null then return 'open'; end if;
 if v_given is not null and encode(sha256(convert_to(v_given,'UTF8')),'hex') = v_hash then return 'trusted'; end if;
 return 'untrusted';
end $$;
revoke all on function store_private.caller() from public;

-- A keyed hash of the visitor's IP address, only for calls from the shop's server. Raw addresses are never stored.
create function store_private.client_key() returns text
language plpgsql stable security definer set search_path='' as $$
declare v_ip text := left(btrim(coalesce(store_private.request_header('x-tresor-client-ip'),'')),64);
begin
 if v_ip = '' or store_private.caller() <> 'trusted' then return null; end if;
 return encode(sha256(convert_to((select key_hash from store_private.server_key where id)||'|'||v_ip,'UTF8')),'hex');
end $$;
revoke all on function store_private.client_key() from public;

create table store_private.rate_hits (
 bucket text not null check (char_length(bucket) <= 100),
 created_at timestamptz not null default now()
);
create index store_rate_hits_bucket on store_private.rate_hits(bucket, created_at);
alter table store_private.rate_hits enable row level security;
revoke all on store_private.rate_hits from public, anon, authenticated;

create function store_private.rate_count(p_bucket text, p_window interval) returns integer
language sql stable security definer set search_path='' as $$
 select count(*)::integer from store_private.rate_hits where bucket=p_bucket and created_at > now()-p_window;
$$;
create function store_private.rate_hit(p_bucket text) returns void
language plpgsql security definer set search_path='' as $$
begin
 insert into store_private.rate_hits(bucket) values (p_bucket);
 if random() < 0.02 then delete from store_private.rate_hits where created_at < now()-interval '1 day'; end if;
end $$;
revoke all on function store_private.rate_count(text,interval), store_private.rate_hit(text) from public;

-- Analytics: once a key is set, only the shop's beacon endpoint may record visits (it forwards the real IP).
create or replace function public.store_track(p_kind text, p_path text, p_product text, p_referrer text, p_device text, p_locale text, p_ip text, p_agent text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if store_private.caller() = 'untrusted' then return; end if;
 perform store_private.track(p_kind,p_path,p_product,p_referrer,p_device,p_locale,p_ip,p_agent);
end $$;
revoke all on function public.store_track(text,text,text,text,text,text,text,text) from public;
grant execute on function public.store_track(text,text,text,text,text,text,text,text) to anon, authenticated;

-- 3. Coupons ------------------------------------------------------------------------------------------------------
-- Unknown, switched-off and not-yet-started codes give the same answer, so planned campaigns cannot be discovered.
-- p_email is kept for the signature; once-per-customer is decided by the signed-in account only.
create or replace function store_private.evaluate_coupon(p_code text, p_subtotal bigint, p_email text)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare c public.store_coupons%rowtype; v_used integer; v_discount bigint; v_user uuid := auth.uid(); v_email text;
begin
 select * into c from public.store_coupons where code = upper(btrim(coalesce(p_code,'')));
 if not found or not c.active or c.starts_at > now() then return jsonb_build_object('ok',false,'reason','unknown'); end if;
 if c.ends_at is not null and c.ends_at <= now() then return jsonb_build_object('ok',false,'reason','expired'); end if;
 if p_subtotal < c.minimum_cents then return jsonb_build_object('ok',false,'reason','minimum','minimum',c.minimum_cents); end if;
 if c.usage_limit is not null then
  select count(*) into v_used from public.store_coupon_redemptions r join public.store_orders o on o.id = r.order_id
   where r.coupon_id = c.id and o.status <> 'cancelled';
  if v_used >= c.usage_limit then return jsonb_build_object('ok',false,'reason','used_up'); end if;
 end if;
 if c.once_per_customer then
  select lower(email) into v_email from auth.users where id = v_user and email_confirmed_at is not null;
  if v_email is null then return jsonb_build_object('ok',false,'reason','sign_in'); end if;
  if exists (select 1 from public.store_coupon_redemptions r join public.store_orders o on o.id = r.order_id
   where r.coupon_id = c.id and o.status <> 'cancelled' and (r.user_id = v_user or lower(o.email) = v_email)) then
   return jsonb_build_object('ok',false,'reason','already_used');
  end if;
 end if;
 v_discount := case when c.kind = 'percent' then floor(p_subtotal * c.value / 100.0) else c.value end;
 return jsonb_build_object('ok',true,'code',c.code,'kind',c.kind,'value',c.value,'minimum',c.minimum_cents,'discount',least(v_discount,p_subtotal));
end $$;
revoke all on function store_private.evaluate_coupon(text,bigint,text) from public;
grant execute on function store_private.evaluate_coupon(text,bigint,text) to anon, authenticated;

-- At most 10 wrong guesses per visitor in 15 minutes. Answers about a real code (minimum, used up…) are not counted.
create or replace function public.store_check_coupon(p_code text, p_subtotal integer, p_email text default null)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare v_client text; v_result jsonb;
begin
 if store_private.caller() = 'untrusted' then raise exception 'Shop requests only' using errcode='42501'; end if;
 if char_length(btrim(coalesce(p_code,''))) not between 3 and 32 or coalesce(p_subtotal,-1) not between 0 and 999999999 then
  return jsonb_build_object('ok',false,'reason','unknown');
 end if;
 v_client := store_private.client_key();
 if v_client is not null and store_private.rate_count('coupon:'||v_client, interval '15 minutes') >= 10 then
  return jsonb_build_object('ok',false,'reason','rate_limited');
 end if;
 v_result := store_private.evaluate_coupon(p_code, p_subtotal, null);
 if v_client is not null and v_result->>'reason' in ('unknown','expired') then
  perform store_private.rate_hit('coupon:'||v_client);
 end if;
 return v_result;
end $$;
revoke all on function public.store_check_coupon(text,integer,text) from public;
grant execute on function public.store_check_coupon(text,integer,text) to anon, authenticated;

-- 4. Orders -------------------------------------------------------------------------------------------------------
-- A refused coupon now comes back as {"error":"coupon","reason":…} instead of an exception, so the wrong guess it
-- records is kept. Card on delivery needs a signed-in account; at most 10 orders per visitor per hour.
create or replace function store_private.create_order(input jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 v_method text := nullif(input->>'payment','');
 v_settings public.store_settings%rowtype;
 v_result jsonb; v_number bigint; v_order public.store_orders%rowtype;
 v_client text := store_private.client_key(); v_detail text;
begin
 if store_private.caller() = 'untrusted' then raise exception 'Orders are placed through the shop' using errcode='42501'; end if;
 if input is null or jsonb_typeof(input) <> 'object' then raise exception 'Invalid input' using errcode='22023'; end if;
 select * into v_settings from public.store_settings where id;
 if v_method is null then
  if coalesce(v_settings.transfer_enabled,false) or coalesce(v_settings.cod_enabled,false) then
   raise exception 'Payment method required' using errcode='TR004';
  end if;
 elsif v_method not in ('transfer','cod')
  or (v_method = 'transfer' and not coalesce(v_settings.transfer_enabled,false))
  or (v_method = 'cod' and not coalesce(v_settings.cod_enabled,false)) then
  raise exception 'Payment method unavailable' using errcode='TR004';
 end if;
 if v_method = 'cod' and auth.uid() is null then
  raise exception 'Sign in to pay on delivery' using errcode='TR005';
 end if;
 if v_client is not null then
  if nullif(btrim(coalesce(input->>'coupon','')),'') is not null and store_private.rate_count('coupon:'||v_client, interval '15 minutes') >= 10 then
   return jsonb_build_object('error','coupon','reason','rate_limited');
  end if;
  if store_private.rate_count('order:'||v_client, interval '1 hour') >= 10 then
   raise exception 'Too many orders; try again later' using errcode='PT429';
  end if;
 end if;
 begin
  v_result := store_private.create_test_order(input - 'payment');
 exception when sqlstate 'TR001' then
  get stacked diagnostics v_detail = pg_exception_detail;
  if v_client is not null and v_detail in ('unknown','expired') then perform store_private.rate_hit('coupon:'||v_client); end if;
  return jsonb_build_object('error','coupon','reason',coalesce(nullif(v_detail,''),'unknown'));
 end;
 v_number := nullif(regexp_replace(coalesce(v_result->>'reference',''),'[^0-9]','','g'),'')::bigint;
 -- A retried checkout returns the same order; its method is set once.
 update public.store_orders set
  payment_method = v_method,
  payment_due_at = case when v_method = 'transfer' then now() + make_interval(hours => v_settings.transfer_hours) end
 where number = v_number and payment_method is null and v_method is not null
 returning * into v_order;
 if not found then select * into v_order from public.store_orders where number = v_number; end if;
 if v_client is not null then perform store_private.rate_hit('order:'||v_client); end if;
 return v_result || jsonb_build_object('payment', v_order.payment_method, 'paymentDue', v_order.payment_due_at);
end $$;
revoke all on function store_private.create_order(jsonb) from public;
grant execute on function store_private.create_order(jsonb) to anon, authenticated;

-- 5. Staff invitations ------------------------------------------------------------------------------------------------
-- Claimed only when an address goes from unconfirmed to confirmed, as the owner bootstrap already is: accounts that
-- arrive confirmed (auto-confirm, OAuth/SSO) never take a waiting role. Invitations expire after 14 days, except the
-- protected founder invitation set by trusted SQL.
create or replace function store_private.claim_staff_invite() returns trigger
language plpgsql security definer set search_path='' as $$
declare v_invite public.store_staff_invites%rowtype;
begin
 if tg_op <> 'UPDATE' or old.email_confirmed_at is not null or new.email is null or new.email_confirmed_at is null then return new; end if;
 delete from public.store_staff_invites where email=lower(new.email) and (protected or created_at > now()-interval '14 days')
 returning * into v_invite;
 if found then
  insert into public.store_staff(user_id,role,protected) values(new.id,v_invite.role,v_invite.protected) on conflict(user_id) do nothing;
  insert into public.store_audit_log(actor_id,table_name,record_id,action) values(new.id,'store_staff',new.id::text,'CLAIM');
 end if;
 return new;
end $$;
revoke all on function store_private.claim_staff_invite() from public, anon, authenticated;
drop trigger if exists store_claim_staff_invite on auth.users;
create trigger store_claim_staff_invite after update of email_confirmed_at on auth.users
for each row when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
execute function store_private.claim_staff_invite();

create or replace function public.store_team() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if not store_private.is_owner() then raise exception 'Owner required' using errcode='42501'; end if;
 return jsonb_build_object(
  'members',coalesce((select jsonb_agg(jsonb_build_object('user_id',s.user_id,'email',u.email,'role',s.role,'active',s.active,
    'protected',s.protected,'self',s.user_id=auth.uid(),'created_at',s.created_at,'last_sign_in_at',u.last_sign_in_at)
    order by (s.role='owner') desc,s.created_at)
   from public.store_staff s join auth.users u on u.id=s.user_id),'[]'::jsonb),
  'invites',coalesce((select jsonb_agg(jsonb_build_object('email',i.email,'role',i.role,'protected',i.protected,'created_at',i.created_at,
    'expired',not i.protected and i.created_at <= now()-interval '14 days') order by i.created_at)
   from public.store_staff_invites i),'[]'::jsonb));
end $$;

-- Inviting the same address again renews the invitation.
create or replace function public.store_team_invite(p_email text,p_role text) returns text
language plpgsql security definer set search_path='' as $$
declare v_email text := lower(btrim(coalesce(p_email,''))); v_user uuid;
begin
 if not store_private.is_owner() then raise exception 'Owner required' using errcode='42501'; end if;
 if char_length(v_email)>254 or v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
  raise exception 'Invalid email' using errcode='22023';
 end if;
 if not exists(select 1 from public.store_roles where key=p_role) then raise exception 'Unknown role' using errcode='22023'; end if;
 select id into v_user from auth.users where lower(email)=v_email and email_confirmed_at is not null limit 1;
 if v_user is not null then
  if exists(select 1 from public.store_staff where user_id=v_user) then raise exception 'Already a member' using errcode='23505'; end if;
  insert into public.store_staff(user_id,role) values(v_user,p_role);
  insert into public.store_audit_log(actor_id,table_name,record_id,action) values(auth.uid(),'store_staff',v_user::text,'INSERT');
  return 'added';
 end if;
 if exists(select 1 from public.store_staff_invites where email=v_email and protected) then
  raise exception 'Protected invitation' using errcode='42501';
 end if;
 insert into public.store_staff_invites(email,role,invited_by) values(v_email,p_role,auth.uid())
 on conflict(email) do update set role=excluded.role,invited_by=excluded.invited_by,created_at=now();
 insert into public.store_audit_log(actor_id,table_name,record_id,action) values(auth.uid(),'store_staff_invites',null,'INSERT');
 return 'invited';
end $$;
revoke all on function public.store_team() from public, anon;
revoke all on function public.store_team_invite(text,text) from public, anon;
grant execute on function public.store_team() to authenticated;
grant execute on function public.store_team_invite(text,text) to authenticated;

-- 6. Profile photos: the current one, the one replacing it and one spare, never a pile of files. ----------------------------
-- Counted by a definer function: a policy on storage.objects may not read storage.objects itself.
create function store_private.avatar_files(p_user uuid) returns integer
language sql stable security definer set search_path='' as $$
 select count(*)::integer from storage.objects where bucket_id = 'avatars' and (storage.foldername(name))[1] = p_user::text;
$$;
revoke all on function store_private.avatar_files(uuid) from public;
grant execute on function store_private.avatar_files(uuid) to authenticated;
alter policy avatars_own_insert on storage.objects
 with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text
  and store_private.avatar_files((select auth.uid())) < 3);
