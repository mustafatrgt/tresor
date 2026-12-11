-- Store-wide settings (contact details, announcement, order intake, maintenance mode)
-- and a profile save function for signed-in customers.

-- 1. One settings row for the whole shop. Everyone may read it: it only holds public storefront text.
create table public.store_settings (
 id boolean primary key default true check (id),
 maintenance boolean not null default false,
 maintenance_title_tr text not null default '' check (char_length(maintenance_title_tr) <= 120),
 maintenance_title_en text not null default '' check (char_length(maintenance_title_en) <= 120),
 maintenance_message_tr text not null default '' check (char_length(maintenance_message_tr) <= 600),
 maintenance_message_en text not null default '' check (char_length(maintenance_message_en) <= 600),
 orders_open boolean not null default true,
 orders_closed_message_tr text not null default '' check (char_length(orders_closed_message_tr) <= 300),
 orders_closed_message_en text not null default '' check (char_length(orders_closed_message_en) <= 300),
 announcement_tr text not null default '' check (char_length(announcement_tr) <= 140),
 announcement_en text not null default '' check (char_length(announcement_en) <= 140),
 contact_phone text not null default '' check (char_length(contact_phone) <= 32),
 contact_email text not null default '' check (char_length(contact_email) <= 254),
 whatsapp text not null default '' check (char_length(whatsapp) <= 32),
 instagram text not null default '' check (char_length(instagram) <= 64),
 address text not null default '' check (char_length(address) <= 300),
 updated_at timestamptz not null default now(),
 updated_by uuid references auth.users(id) on delete set null
);
insert into public.store_settings(id) values (true);
alter table public.store_settings enable row level security;
revoke all on public.store_settings from anon, authenticated;
grant select on public.store_settings to anon, authenticated;
create policy settings_public on public.store_settings for select to anon, authenticated using (true);

-- 2. Owners save every field at once; blank strings clear a field.
create function public.store_settings_save(p jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
 v_text constant text[] := array['maintenance_title_tr','maintenance_title_en','maintenance_message_tr','maintenance_message_en',
  'orders_closed_message_tr','orders_closed_message_en','announcement_tr','announcement_en',
  'contact_phone','contact_email','whatsapp','instagram','address'];
 k text;
begin
 if not store_private.is_owner() then raise exception 'Owner required' using errcode='42501'; end if;
 if p is null or jsonb_typeof(p) <> 'object' then raise exception 'Invalid input' using errcode='22023'; end if;
 if jsonb_typeof(p->'maintenance') <> 'boolean' or jsonb_typeof(p->'orders_open') <> 'boolean' then
  raise exception 'Invalid input' using errcode='22023';
 end if;
 foreach k in array v_text loop
  if jsonb_typeof(p->k) is distinct from 'string' then raise exception 'Invalid input' using errcode='22023'; end if;
 end loop;
 if btrim(p->>'contact_email') <> '' and btrim(p->>'contact_email') !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
  raise exception 'Invalid email' using errcode='22023';
 end if;
 update public.store_settings set
  maintenance = (p->>'maintenance')::boolean,
  maintenance_title_tr = btrim(p->>'maintenance_title_tr'), maintenance_title_en = btrim(p->>'maintenance_title_en'),
  maintenance_message_tr = btrim(p->>'maintenance_message_tr'), maintenance_message_en = btrim(p->>'maintenance_message_en'),
  orders_open = (p->>'orders_open')::boolean,
  orders_closed_message_tr = btrim(p->>'orders_closed_message_tr'), orders_closed_message_en = btrim(p->>'orders_closed_message_en'),
  announcement_tr = btrim(p->>'announcement_tr'), announcement_en = btrim(p->>'announcement_en'),
  contact_phone = btrim(p->>'contact_phone'), contact_email = lower(btrim(p->>'contact_email')),
  whatsapp = btrim(p->>'whatsapp'), instagram = ltrim(btrim(p->>'instagram'), '@'), address = btrim(p->>'address'),
  updated_at = now(), updated_by = auth.uid()
 where id;
 insert into public.store_audit_log(actor_id,table_name,record_id,action) values(auth.uid(),'store_settings','store','UPDATE');
end $$;
revoke all on function public.store_settings_save(jsonb) from public;
grant execute on function public.store_settings_save(jsonb) to authenticated;

-- 3. While order intake is closed or the shop is in maintenance, the database refuses new orders from shoppers;
-- staff can still place test orders.
create function store_private.orders_open_guard() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if coalesce((select maintenance or not orders_open from public.store_settings where id), false) and not store_private.is_staff() then
  raise exception 'Orders are paused' using errcode='TR003';
 end if;
 return new;
end $$;
revoke all on function store_private.orders_open_guard() from public;
create trigger store_orders_open_guard before insert on public.store_orders for each row execute function store_private.orders_open_guard();

-- 4. A customer saves their own profile. Marketing consent keeps its first timestamp and clears when withdrawn.
create function public.store_profile_save(p_full_name text, p_phone text, p_locale text, p_marketing boolean) returns void
language plpgsql security definer set search_path='' as $$
declare v_user uuid := auth.uid(); v_name text := btrim(coalesce(p_full_name,'')); v_phone text := nullif(btrim(coalesce(p_phone,'')),'');
begin
 if v_user is null then raise exception 'Sign in required' using errcode='42501'; end if;
 if char_length(v_name) > 120 or (v_phone is not null and (v_phone !~ '^[+0-9 ().-]{10,24}$' or char_length(regexp_replace(v_phone,'[^0-9]','','g')) not between 10 and 15)) or p_locale not in ('tr','en') or p_marketing is null then
  raise exception 'Invalid input' using errcode='22023';
 end if;
 insert into public.store_profiles(user_id, full_name, phone, locale, marketing_consent_at)
 values (v_user, v_name, v_phone, p_locale, case when p_marketing then now() end)
 on conflict (user_id) do update set full_name = excluded.full_name, phone = excluded.phone, locale = excluded.locale,
  marketing_consent_at = case when p_marketing then coalesce(public.store_profiles.marketing_consent_at, now()) end;
end $$;
revoke all on function public.store_profile_save(text,text,text,boolean) from public;
grant execute on function public.store_profile_save(text,text,text,boolean) to authenticated;
