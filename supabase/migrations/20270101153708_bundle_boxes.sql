-- Only expose dessert counts for published packages, never private stock or extras.
create function store_private.dessert_counts(pid text) returns jsonb
language sql stable set search_path='' as $$
 select jsonb_object_agg(component,units)
 from store_private.composition where parent=pid and component in (
 'p_d708b2beb6654785936c5e14c58e220f','p_2cc4f9917cd8420d9b844532fe2a3e86',
 'p_ed506b371513491b889576d5daa7ae4d','p_da8ef26059f841c985e2c21b10a32562')
$$;
revoke all on function store_private.dessert_counts(text) from public,anon,authenticated;

create function public.store_bundle_boxes() returns table(pid text,boxes jsonb)
language sql stable security definer set search_path='' as $$
 select p.id,store_private.dessert_counts(p.id) from public.store_products p
 where p.status='active' and p.deleted_at is null
 and exists(select from store_private.composition c where c.parent=p.id)
$$;
revoke all on function public.store_bundle_boxes() from public;
grant execute on function public.store_bundle_boxes() to anon,authenticated;

-- Freeze the box identity at sale time. Never trust the submitted note layout.
create function store_private.snapshot_bundle() returns trigger
language plpgsql security definer set search_path='' as $$
declare boxes jsonb:=store_private.dessert_counts(new.product_id);
begin
 new.configuration:=new.configuration-'dessertId'-'dessertUnits'-'dessertCounts';
 if boxes is not null then
  new.configuration:=new.configuration||jsonb_build_object('dessertCounts',boxes);
  if (select count(*) from jsonb_object_keys(boxes))=1 then
   new.configuration:=new.configuration||(select jsonb_build_object('dessertId',key,'dessertUnits',value) from jsonb_each(boxes));
  end if;
 end if;
 return new;
end $$;
revoke all on function store_private.snapshot_bundle() from public,anon,authenticated;
create trigger snapshot_bundle before insert on public.store_order_items
 for each row execute function store_private.snapshot_bundle();

create function store_private.check_dessert_limit() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if exists(
  select 1 from inserted i cross join lateral jsonb_each_text(
    coalesce(i.configuration->'dessertCounts',jsonb_build_object(coalesce(i.product_id,''),1))
  ) d where d.key in ('p_d708b2beb6654785936c5e14c58e220f','p_2cc4f9917cd8420d9b844532fe2a3e86',
   'p_ed506b371513491b889576d5daa7ae4d','p_da8ef26059f841c985e2c21b10a32562')
  group by i.order_id,d.key having sum(i.quantity*d.value::int)>5
 ) then raise exception 'Dessert limit exceeded' using errcode='TR012'; end if;
 return null;
end $$;
revoke all on function store_private.check_dessert_limit() from public,anon,authenticated;
create trigger check_dessert_limit after insert on public.store_order_items
 referencing new table as inserted for each statement execute function store_private.check_dessert_limit();

do $migration$
declare
 checkout text:=pg_get_functiondef('store_private.create_test_order(jsonb)'::regprocedure);
 notes text:=pg_get_functiondef('public.store_save_box_note(uuid,uuid,integer,integer,text)'::regprocedure);
begin
 if strpos(checkout,'i.product_id is distinct from ''p_da8ef')=0 or
    strpos(notes,'and i.product_id in (')=0 or strpos(notes,'between 1 and i.quantity')=0
 then raise exception 'Unexpected checkout or notes definition'; end if;
 execute replace(checkout,'i.product_id is distinct from ''p_da8ef',
  'coalesce(i.configuration->>''dessertId'',i.product_id) is distinct from ''p_da8ef');
 execute replace(replace(notes,'and i.product_id in (',
  'and coalesce(i.configuration->>''dessertId'',i.product_id) in ('),
  'between 1 and i.quantity','between 1 and i.quantity*coalesce((i.configuration->>''dessertUnits'')::int,1)');
end
$migration$;
