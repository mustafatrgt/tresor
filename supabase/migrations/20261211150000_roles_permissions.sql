-- Roles and permissions. A staff role is now a row with a configurable permission set instead of one of three
-- hard-coded names. Every row-level policy and staff function that asked "is this an owner/admin/operator?" now asks
-- "does this person's role carry permission X?". Owners always pass and are the only ones who manage the team.
-- No personal email lives in source control: owners are assigned by trusted SQL or by invitation.

-- 1. Permission catalogue and roles ------------------------------------------------------------------------------
create function store_private.permission_keys() returns text[]
language sql immutable set search_path='' as $$
 select array['orders.view','orders.manage','orders.cancel','customers.view','catalog.edit','coupons.manage','analytics.view','delivery.manage'];
$$;
revoke all on function store_private.permission_keys() from public;
grant execute on function store_private.permission_keys() to authenticated;

create table public.store_roles (
 key text primary key check(key ~ '^[a-z][a-z0-9_]{1,39}$'),
 name text not null check(char_length(btrim(name)) between 2 and 60),
 description text not null default '' check(char_length(description)<=240),
 permissions text[] not null default '{}' check(permissions <@ store_private.permission_keys()),
 system boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
insert into public.store_roles(key,name,permissions,system) values
 ('owner','Mağaza sahibi',store_private.permission_keys(),true),
 ('admin','Yönetici',store_private.permission_keys(),true),
 ('operator','Operasyon',array['orders.view','orders.manage','analytics.view'],true);

alter table public.store_staff drop constraint store_staff_role_check;
alter table public.store_staff add constraint store_staff_role_fkey foreign key(role) references public.store_roles(key) on update cascade on delete restrict;
-- Founding owners cannot be demoted or removed from the panel, only by trusted SQL.
alter table public.store_staff add column protected boolean not null default false;
update public.store_staff set protected=true where role='owner';

create function store_private.is_staff() returns boolean
language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and exists(select 1 from public.store_staff where user_id=auth.uid() and active);
$$;
create function store_private.is_owner() returns boolean
language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and exists(select 1 from public.store_staff where user_id=auth.uid() and active and role='owner');
$$;
create function store_private.can(p_permission text) returns boolean
language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and exists(
  select 1 from public.store_staff s join public.store_roles r on r.key=s.role
  where s.user_id=auth.uid() and s.active and (r.key='owner' or p_permission=any(r.permissions)));
$$;
revoke all on function store_private.is_staff() from public;
revoke all on function store_private.is_owner() from public;
revoke all on function store_private.can(text) from public;
grant execute on function store_private.is_staff() to authenticated;
grant execute on function store_private.is_owner() to authenticated;
grant execute on function store_private.can(text) to authenticated;

alter table public.store_roles enable row level security;
revoke all on public.store_roles from anon, authenticated;
grant select on public.store_roles to authenticated;
create policy staff_read on public.store_roles for select to authenticated using ((select store_private.is_staff()));

-- 2. Policies: swap the role-name checks for permission checks ---------------------------------------------------
do $$
declare
 p record; v_all text; v_managers text; v_using text; v_check text; v_sql text;
 c_all constant text := 'store_private\.has_role\(ARRAY\[''owner''::text, ''admin''::text, ''operator''::text\]\)';
 c_managers constant text := 'store_private\.has_role\(ARRAY\[''owner''::text, ''admin''::text\]\)';
 c_orders constant text[] := array['store_orders','store_order_items','store_order_events','store_coupon_redemptions'];
 c_customers constant text[] := array['store_profiles','store_addresses','store_favorites'];
 c_delivery constant text[] := array['store_delivery_zones','store_delivery_slots','store_delivery_areas'];
 c_catalog constant text[] := array['store_products','store_product_translations','store_product_media','store_categories','store_product_categories','store_variants','store_bundle_items','store_cross_sells','store_product_sets','store_product_set_items','store_inventory','store_stock_movements'];
begin
 for p in select schemaname,tablename,policyname,qual,with_check from pg_policies
  where coalesce(qual,'')||coalesce(with_check,'') like '%has_role%' loop
  if p.schemaname='storage' and p.tablename='objects' then
   v_all := 'store_private.is_staff()'; v_managers := 'store_private.can(''catalog.edit'')';
  elsif p.schemaname<>'public' then
   raise exception 'Unmapped policy %.%.%',p.schemaname,p.tablename,p.policyname;
  elsif p.tablename=any(c_orders) then
   v_all := 'store_private.can(''orders.view'')'; v_managers := 'store_private.can(''orders.view'')';
  elsif p.tablename='store_analytics_events' then
   v_all := 'store_private.can(''analytics.view'')'; v_managers := 'store_private.can(''analytics.view'')';
  elsif p.tablename=any(c_customers) then
   v_all := 'store_private.can(''customers.view'')'; v_managers := 'store_private.can(''customers.view'')';
  elsif p.tablename='store_coupons' then
   v_all := 'store_private.can(''coupons.manage'')'; v_managers := 'store_private.can(''coupons.manage'')';
  elsif p.tablename='store_audit_log' then
   v_all := 'store_private.is_owner()'; v_managers := 'store_private.is_owner()';
  elsif p.tablename=any(c_delivery) then
   v_all := 'store_private.is_staff()'; v_managers := 'store_private.can(''delivery.manage'')';
  elsif p.tablename=any(c_catalog) then
   v_all := 'store_private.is_staff()'; v_managers := 'store_private.can(''catalog.edit'')';
  else
   raise exception 'Unmapped policy %.%.%',p.schemaname,p.tablename,p.policyname;
  end if;
  v_using := regexp_replace(regexp_replace(p.qual,c_all,v_all,'g'),c_managers,v_managers,'g');
  v_check := regexp_replace(regexp_replace(p.with_check,c_all,v_all,'g'),c_managers,v_managers,'g');
  v_sql := format('alter policy %I on %I.%I',p.policyname,p.schemaname,p.tablename);
  if v_using is not null then v_sql := v_sql||' using ('||v_using||')'; end if;
  if v_check is not null then v_sql := v_sql||' with check ('||v_check||')'; end if;
  execute v_sql;
 end loop;
end $$;

-- 3. Staff functions: same swap, on their source text --------------------------------------------------------------
do $$
declare
 f record; v_def text; v_all text; v_managers text;
 c_all constant text := 'store_private\.has_role\(\s*array\[\s*''owner''\s*,\s*''admin''\s*,\s*''operator''\s*\]\s*\)';
 c_managers constant text := 'store_private\.has_role\(\s*array\[\s*''owner''\s*,\s*''admin''\s*\]\s*\)';
begin
 for f in select p.oid,p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname in ('public','store_private') and p.prosrc like '%has_role%' and p.proname<>'has_role' loop
  if f.proname='change_order_status' then
   v_all := 'store_private.can(''orders.manage'')'; v_managers := 'store_private.can(''orders.cancel'')';
  elsif f.proname='admin_analytics' then
   v_all := 'store_private.can(''analytics.view'')'; v_managers := v_all;
  elsif f.proname in ('store_create_product','store_update_product','store_update_product_media') then
   v_all := 'store_private.can(''catalog.edit'')'; v_managers := v_all;
  else
   raise exception 'Unmapped function %',f.proname;
  end if;
  v_def := pg_get_functiondef(f.oid);
  v_def := regexp_replace(regexp_replace(v_def,c_all,v_all,'gi'),c_managers,v_managers,'gi');
  execute v_def;
 end loop;
 if exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname in ('public','store_private') and p.prosrc like '%has_role%' and p.proname<>'has_role') then
  raise exception 'A staff function still checks role names';
 end if;
end $$;
-- Fails if any policy still depends on the old check, so nothing is left half-converted.
drop function store_private.has_role(text[]);

-- 4. Invitations: a role waits for an email until that person confirms an account ----------------------------------
create table public.store_staff_invites (
 email text primary key check(email=lower(email) and char_length(email)<=254 and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
 role text not null references public.store_roles(key) on update cascade on delete cascade,
 protected boolean not null default false,
 invited_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now()
);
alter table public.store_staff_invites enable row level security;
revoke all on public.store_staff_invites from anon, authenticated;

create function store_private.claim_staff_invite() returns trigger
language plpgsql security definer set search_path='' as $$
declare v_invite public.store_staff_invites%rowtype;
begin
 -- Only a confirmed address claims an invitation; driven by trusted Auth writes, never by a public RPC.
 if new.email is null or new.email_confirmed_at is null then return new; end if;
 delete from public.store_staff_invites where email=lower(new.email) returning * into v_invite;
 if found then
  insert into public.store_staff(user_id,role,protected) values(new.id,v_invite.role,v_invite.protected) on conflict(user_id) do nothing;
  insert into public.store_audit_log(actor_id,table_name,record_id,action) values(new.id,'store_staff',new.id::text,'CLAIM');
 end if;
 return new;
end $$;
revoke all on function store_private.claim_staff_invite() from public, anon, authenticated;
create trigger store_claim_staff_invite after insert or update of email_confirmed_at on auth.users
for each row execute function store_private.claim_staff_invite();

-- 5. Owner-only team management ------------------------------------------------------------------------------------
create function public.store_my_access() returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('role',r.key,'name',r.name,'system',r.system,'owner',r.key='owner',
  'permissions',case when r.key='owner' then to_jsonb(store_private.permission_keys()) else to_jsonb(r.permissions) end)
 from public.store_staff s join public.store_roles r on r.key=s.role
 where s.user_id=auth.uid() and s.active;
$$;

create function public.store_team() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if not store_private.is_owner() then raise exception 'Owner required' using errcode='42501'; end if;
 return jsonb_build_object(
  'members',coalesce((select jsonb_agg(jsonb_build_object('user_id',s.user_id,'email',u.email,'role',s.role,'active',s.active,
    'protected',s.protected,'self',s.user_id=auth.uid(),'created_at',s.created_at,'last_sign_in_at',u.last_sign_in_at)
    order by (s.role='owner') desc,s.created_at)
   from public.store_staff s join auth.users u on u.id=s.user_id),'[]'::jsonb),
  'invites',coalesce((select jsonb_agg(jsonb_build_object('email',i.email,'role',i.role,'protected',i.protected,'created_at',i.created_at) order by i.created_at)
   from public.store_staff_invites i),'[]'::jsonb));
end $$;

create function public.store_team_invite(p_email text,p_role text) returns text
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
 on conflict(email) do update set role=excluded.role,invited_by=excluded.invited_by;
 insert into public.store_audit_log(actor_id,table_name,record_id,action) values(auth.uid(),'store_staff_invites',null,'INSERT');
 return 'invited';
end $$;

create function public.store_team_update(p_user uuid,p_role text,p_active boolean) returns void
language plpgsql security definer set search_path='' as $$
declare v_member public.store_staff%rowtype;
begin
 if not store_private.is_owner() then raise exception 'Owner required' using errcode='42501'; end if;
 -- Nobody edits their own access, so the acting owner can never lock the shop out.
 if p_user=auth.uid() then raise exception 'Own access is fixed' using errcode='42501'; end if;
 select * into v_member from public.store_staff where user_id=p_user for update;
 if not found then raise exception 'Member unavailable' using errcode='P0002'; end if;
 if v_member.protected then raise exception 'Protected member' using errcode='42501'; end if;
 if p_active is null or not exists(select 1 from public.store_roles where key=p_role) then raise exception 'Unknown role' using errcode='22023'; end if;
 update public.store_staff set role=p_role,active=p_active where user_id=p_user;
 insert into public.store_audit_log(actor_id,table_name,record_id,action) values(auth.uid(),'store_staff',p_user::text,'UPDATE');
end $$;

create function public.store_team_remove(p_user uuid) returns void
language plpgsql security definer set search_path='' as $$
declare v_member public.store_staff%rowtype;
begin
 if not store_private.is_owner() then raise exception 'Owner required' using errcode='42501'; end if;
 if p_user=auth.uid() then raise exception 'Own access is fixed' using errcode='42501'; end if;
 select * into v_member from public.store_staff where user_id=p_user for update;
 if not found then return; end if;
 if v_member.protected then raise exception 'Protected member' using errcode='42501'; end if;
 delete from public.store_staff where user_id=p_user;
 insert into public.store_audit_log(actor_id,table_name,record_id,action) values(auth.uid(),'store_staff',p_user::text,'DELETE');
end $$;

create function public.store_team_revoke(p_email text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not store_private.is_owner() then raise exception 'Owner required' using errcode='42501'; end if;
 if exists(select 1 from public.store_staff_invites where email=lower(btrim(coalesce(p_email,''))) and protected) then
  raise exception 'Protected invitation' using errcode='42501';
 end if;
 delete from public.store_staff_invites where email=lower(btrim(coalesce(p_email,'')));
 if found then insert into public.store_audit_log(actor_id,table_name,record_id,action) values(auth.uid(),'store_staff_invites',null,'DELETE'); end if;
end $$;

create function public.store_role_save(p_key text,p_name text,p_description text,p_permissions text[]) returns text
language plpgsql security definer set search_path='' as $$
declare
 v_key text := nullif(btrim(coalesce(p_key,'')),'');
 v_name text := btrim(coalesce(p_name,''));
 v_description text := btrim(coalesce(p_description,''));
 v_permissions text[];
begin
 if not store_private.is_owner() then raise exception 'Owner required' using errcode='42501'; end if;
 if v_key='owner' then raise exception 'Owner role is fixed' using errcode='42501'; end if;
 if not coalesce(p_permissions,'{}') <@ store_private.permission_keys() or char_length(v_description)>240 then
  raise exception 'Invalid role input' using errcode='22023';
 end if;
 -- Stored in catalogue order, without duplicates.
 select coalesce(array_agg(k order by ord),'{}') into v_permissions
 from unnest(store_private.permission_keys()) with ordinality as known(k,ord) where k=any(coalesce(p_permissions,'{}'));
 if v_key is null then
  if char_length(v_name) not between 2 and 60 then raise exception 'Invalid role input' using errcode='22023'; end if;
  if exists(select 1 from public.store_roles where lower(name)=lower(v_name)) then raise exception 'Role name taken' using errcode='23505'; end if;
  v_key := 'r_'||substr(replace(gen_random_uuid()::text,'-',''),1,12);
  insert into public.store_roles(key,name,description,permissions) values(v_key,v_name,v_description,v_permissions);
  insert into public.store_audit_log(actor_id,table_name,record_id,action) values(auth.uid(),'store_roles',v_key,'INSERT');
  return v_key;
 end if;
 if exists(select 1 from public.store_roles where key=v_key and not system) then
  if char_length(v_name) not between 2 and 60 then raise exception 'Invalid role input' using errcode='22023'; end if;
  if exists(select 1 from public.store_roles where lower(name)=lower(v_name) and key<>v_key) then raise exception 'Role name taken' using errcode='23505'; end if;
  update public.store_roles set name=v_name,description=v_description,permissions=v_permissions,updated_at=now() where key=v_key;
 else
  -- Built-in roles keep their name; only what they may do changes.
  update public.store_roles set permissions=v_permissions,updated_at=now() where key=v_key;
  if not found then raise exception 'Role unavailable' using errcode='P0002'; end if;
 end if;
 insert into public.store_audit_log(actor_id,table_name,record_id,action) values(auth.uid(),'store_roles',v_key,'UPDATE');
 return v_key;
end $$;

create function public.store_role_delete(p_key text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not store_private.is_owner() then raise exception 'Owner required' using errcode='42501'; end if;
 if exists(select 1 from public.store_roles where key=p_key and system) then raise exception 'Built-in role' using errcode='42501'; end if;
 if exists(select 1 from public.store_staff where role=p_key) or exists(select 1 from public.store_staff_invites where role=p_key) then
  raise exception 'Role in use' using errcode='23503';
 end if;
 delete from public.store_roles where key=p_key;
 if found then insert into public.store_audit_log(actor_id,table_name,record_id,action) values(auth.uid(),'store_roles',p_key,'DELETE'); end if;
end $$;

revoke all on function public.store_my_access() from public, anon;
revoke all on function public.store_team() from public, anon;
revoke all on function public.store_team_invite(text,text) from public, anon;
revoke all on function public.store_team_update(uuid,text,boolean) from public, anon;
revoke all on function public.store_team_remove(uuid) from public, anon;
revoke all on function public.store_team_revoke(text) from public, anon;
revoke all on function public.store_role_save(text,text,text,text[]) from public, anon;
revoke all on function public.store_role_delete(text) from public, anon;
grant execute on function public.store_my_access() to authenticated;
grant execute on function public.store_team() to authenticated;
grant execute on function public.store_team_invite(text,text) to authenticated;
grant execute on function public.store_team_update(uuid,text,boolean) to authenticated;
grant execute on function public.store_team_remove(uuid) to authenticated;
grant execute on function public.store_team_revoke(text) to authenticated;
grant execute on function public.store_role_save(text,text,text,text[]) to authenticated;
grant execute on function public.store_role_delete(text) to authenticated;
