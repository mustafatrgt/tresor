-- Records that the buyer accepted the pre-contract information form and the distance sales agreement at checkout,
-- when, and which revision of the texts they saw (the `legalUpdated` date in src/lib/legal-pages.ts).
-- Additive only: two nullable columns and one new function. Orders placed before this migration stay empty.
alter table public.store_orders
  add column legal_accepted_at timestamptz,
  add column legal_version text constraint store_orders_legal_version_format check (legal_version is null or legal_version ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$');

comment on column public.store_orders.legal_accepted_at is 'When the buyer accepted the pre-contract information form and the distance sales agreement (checkout).';
comment on column public.store_orders.legal_version is 'Revision date of the legal texts the buyer accepted.';

-- Called by the checkout action right after the order is created, with the reference and tracking code it just
-- received. Writes once, and only within ten minutes of the order: a second call, a wrong code or a late call changes
-- nothing and returns false.
create function public.store_record_legal_consent(p_reference text, p_code uuid, p_version text) returns boolean
language plpgsql security definer set search_path='' as $$
declare v_id uuid;
begin
  if p_version is null or p_version !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then return false; end if;
  update public.store_orders o set legal_accepted_at=now(), legal_version=p_version
   where o.tracking_code=p_code
     and upper(btrim(p_reference))=(case when o.is_test then 'TEST-' else '#' end||o.number)
     and o.legal_accepted_at is null
     and o.created_at > now()-interval '10 minutes'
  returning o.id into v_id;
  return v_id is not null;
end $$;
revoke all on function public.store_record_legal_consent(text,uuid,text) from public;
grant execute on function public.store_record_legal_consent(text,uuid,text) to anon, authenticated;
