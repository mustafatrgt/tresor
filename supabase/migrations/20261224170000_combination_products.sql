-- A listed combination keeps its own product identity, price, media and copy.
create table store_private.composition (
 parent text references public.store_products(id) on delete cascade,
 component text references public.store_products(id) on delete restrict,
 units int not null check (units between 1 and 99),
 position int not null,
 primary key(parent,component), check(parent<>component)
);
create index composition_component on store_private.composition(component);
alter table store_private.composition enable row level security;
revoke all on store_private.composition from public,anon,authenticated;

create function public.store_composition_options(target text)
returns table(pid text,sku text,tr text,en text,available boolean,units int,sort_order int)
language plpgsql stable security definer set search_path='' as $$
begin
 if not coalesce(store_private.can('catalog.edit'),false) then raise insufficient_privilege; end if;
 return query select p.id,p.sku,t.name,e.name,p.status='active' and p.deleted_at is null,c.units,c.position
 from public.store_products p
 left join public.store_product_translations t on t.product_id=p.id and t.locale='tr'
 left join public.store_product_translations e on e.product_id=p.id and e.locale='en'
 left join store_private.composition c on c.component=p.id and c.parent=target
 where p.id<>target and (c.parent is not null or (p.deleted_at is null and p.status<>'archived'))
 and not exists(select from store_private.composition x where x.parent=p.id)
 order by c.position,t.name,p.id;
end $$;

create function public.store_save_composed_product(input jsonb, creating boolean, components jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare pid text:=input->>'id'; n int;
begin
 if not coalesce(store_private.can('catalog.edit'),false) then raise insufficient_privilege; end if;
 if creating is null or pid is null or jsonb_typeof(components) is distinct from 'array' then raise invalid_parameter_value; end if;
 -- Serialize composition edits so two editors cannot introduce a cycle.
 lock table store_private.composition in share row exclusive mode;
 if creating then perform public.store_create_product(input);
 else perform public.store_update_product(input); end if;
 n:=jsonb_array_length(components);
 if n>0 then
  if n<2 or n>50 or input->>'kind' not in ('gift','standard')
    or exists(select from store_private.composition where component=pid)
    or exists(select from jsonb_array_elements(components) j where
      coalesce(j->>'quantity','') !~ '^[1-9][0-9]?$' or j->>'id'=pid
      or not exists(select from public.store_products p where p.id=j->>'id' and p.deleted_at is null and p.status<>'archived')
      or exists(select from store_private.composition where parent=j->>'id'))
    or (select count(distinct j->>'id') from jsonb_array_elements(components) j)<>n
  then raise exception 'Invalid combination' using errcode='TR011'; end if;
 end if;
 if not creating and input->>'kind' in ('gift','standard','addon') then
  update public.store_products set kind=input->>'kind' where id=pid and kind<>input->>'kind';
 end if;
 delete from store_private.composition where parent=pid;
 insert into store_private.composition(parent,component,units,position)
 select pid,j->>'id',(j->>'quantity')::int,ord from jsonb_array_elements(components) with ordinality as x(j,ord);
end $$;
revoke all on function public.store_composition_options(text),public.store_save_composed_product(jsonb,boolean,jsonb) from public,anon;
grant execute on function public.store_composition_options(text),public.store_save_composed_product(jsonb,boolean,jsonb) to authenticated;

-- Preserve the exact packing list even after a subsequent catalogue edit.
create function store_private.snapshot_composition() returns trigger language plpgsql security definer set search_path='' as $$
declare contents jsonb;
begin
 select jsonb_agg(jsonb_build_object('id',c.component,'quantity',c.units,'name',coalesce(t.name,p.sku)) order by c.position)
 into contents from store_private.composition c join public.store_products p on p.id=c.component
 left join public.store_product_translations t on t.product_id=p.id and t.locale='tr'
 where c.parent=new.product_id;
 if contents is not null then new.configuration:=new.configuration||jsonb_build_object('components',contents); end if;
 return new;
end $$;
revoke all on function store_private.snapshot_composition() from public,anon,authenticated;
create trigger snapshot_composition before insert on public.store_order_items for each row execute function store_private.snapshot_composition();

-- Both existing sets and standalone listings use the same bill of materials.
alter function store_private.parts(text) rename to single_parts;
create function store_private.parts(pid text) returns setof text language sql stable set search_path='' as $$
 with children as (select component,units from store_private.composition where parent=pid)
 select part from store_private.single_parts(pid) part
 where part='p:'||pid or not exists(select from children)
 union all
 select part from children c cross join lateral store_private.single_parts(c.component) part
 cross join lateral generate_series(1,c.units)
 union all
 select 'unavailable' from children c join public.store_products p on p.id=c.component
 where p.status<>'active' or p.deleted_at is not null
$$;
revoke all on function store_private.parts(text) from public,anon,authenticated;
create or replace function store_private.consume_stock() returns trigger language plpgsql security definer set search_path='' as $$
declare r record; remaining integer;
begin
 for r in
 with lines as (select o.number,i.* from new_lines i join public.store_orders o on o.id=i.order_id where not o.is_test),
 units as (select number,product_id pid,quantity n from lines union all
 select number,a->>'id',quantity*(a->>'quantity')::int from lines cross join lateral jsonb_array_elements(configuration#>'{set,items}') a)
 select number,part,sum(n)::int needed from units cross join lateral store_private.parts(pid) part group by number,part order by part,number
 loop
  if r.part='unavailable' then raise exception 'Unavailable component' using errcode='TR009'; end if;
  select qty into remaining from store_private.stock where k=r.part and tracked for update;
  if not found then continue; end if;
  if remaining<r.needed then raise exception 'Insufficient stock' using errcode='TR009'; end if;
  update store_private.stock set qty=qty-r.needed,rev=rev+1 where k=r.part;
  insert into store_private.stock_log(k,change,balance,reason,order_no) values(r.part,-r.needed,remaining-r.needed,'sale',r.number);
 end loop;
 return null;
end $$;
create or replace function public.store_sold_out() returns setof text language sql stable security definer set search_path='' as $$
 with units as (
 select id offer,id pid,1 n from public.store_products where status='active' and deleted_at is null
 union all select 'set:'||id,product_id,1 from public.store_product_sets where active
 union all select 'set:'||s.id,i.addon_id,i.quantity from public.store_product_sets s join public.store_product_set_items i on i.set_id=s.id where s.active
 )
 select distinct offer from (select offer,part,sum(n) needed from units cross join lateral store_private.parts(pid) part group by offer,part) d
 left join store_private.stock on k=part where part='unavailable' or (tracked and qty<needed)
$$;
grant execute on function public.store_sold_out() to anon,authenticated;
