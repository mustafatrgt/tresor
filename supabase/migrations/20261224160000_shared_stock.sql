-- Product-level stock (including extras) and shared packaging, independent of variant records.
create table store_private.stock (
 k text primary key, tracked boolean not null default false, qty integer not null default 0 check(qty>=0),
 threshold integer not null default 3 check(threshold>=0), rev bigint not null default 0
);
create table store_private.stock_log (
 seq bigint generated always as identity primary key, k text references store_private.stock,
 change integer not null, balance integer not null, reason text not null, order_no bigint,
 actor uuid, happened timestamptz default now(), unique(k,order_no,reason)
);
alter table store_private.stock enable row level security;
alter table store_private.stock_log enable row level security;
revoke all on store_private.stock,store_private.stock_log from public,anon,authenticated;

create function store_private.parts(pid text) returns setof text language sql stable set search_path='' as $$
 select 'p:'||id from public.store_products where id=pid
 union all select 'b:'||slug from public.store_products where id=pid and slug in ('fiesta','dolce','kaleido','votre-palais')
 union all select 'b:'||case when slug='votre-palais' then 'votre-palais-canta' else 'ortak-canta' end
 from public.store_products where id=pid and slug in ('fiesta','dolce','kaleido','votre-palais')
$$;

create function public.store_stock_panel() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not coalesce(store_private.can('catalog.edit'),false) then raise insufficient_privilege; end if;
 return jsonb_build_object('rows',(select jsonb_object_agg(k,to_jsonb(s)) from store_private.stock s),
 'history',(select jsonb_agg(to_jsonb(l) order by seq desc) from
 (select seq,k,change,balance,reason,order_no,happened from store_private.stock_log order by seq desc limit 100) l));
end $$;

create function public.store_stock_save(item text, mode text, amount integer, warning integer, revision bigint)
returns void language plpgsql security definer set search_path='' as $$
declare s store_private.stock; q integer;
begin
 if not coalesce(store_private.can('catalog.edit'),false) then raise insufficient_privilege; end if;
 if item is null or not (item in ('b:fiesta','b:dolce','b:kaleido','b:votre-palais','b:ortak-canta','b:votre-palais-canta')
 or exists(select from public.store_products where 'p:'||id=item and deleted_at is null))
 or mode is null or mode not in ('count','add','remove','unlimited') or amount is null or amount not between 0 and 1000000
 or warning is null or warning not between 0 and 1000000 then raise invalid_parameter_value; end if;
 insert into store_private.stock(k) values(item) on conflict do nothing;
 select * into strict s from store_private.stock where k=item for update;
 if s.rev is distinct from revision then raise exception 'Refresh stock' using errcode='TR010'; end if;
 q:=case mode when 'add' then s.qty+amount when 'remove' then s.qty-amount when 'count' then amount else s.qty end;
 if q<0 then raise exception 'Insufficient stock' using errcode='TR009'; end if;
 update store_private.stock set tracked=mode<>'unlimited',qty=q,threshold=warning,rev=rev+1 where k=item;
 insert into store_private.stock_log(k,change,balance,reason,actor) values(item,q-s.qty,q,mode,auth.uid());
end $$;
revoke all on function public.store_stock_save(text,text,integer,integer,bigint),public.store_stock_panel() from public,anon;
grant execute on function public.store_stock_save(text,text,integer,integer,bigint),public.store_stock_panel() to authenticated;

-- One statement per order. Lock shared components in a consistent order before committing any sale.
create function store_private.consume_stock() returns trigger language plpgsql security definer set search_path='' as $$
declare r record; remaining integer;
begin
 for r in
 with lines as (select o.number,i.* from new_lines i join public.store_orders o on o.id=i.order_id where not o.is_test),
 units as (select number,product_id pid,quantity n from lines union all
 select number,a->>'id',quantity*(a->>'quantity')::int from lines cross join lateral jsonb_array_elements(configuration#>'{set,items}') a)
 select number,part,sum(n)::int needed from units cross join lateral store_private.parts(pid) part group by number,part order by part,number
 loop
  select qty into remaining from store_private.stock where k=r.part and tracked for update;
  if not found then continue; end if;
  if remaining<r.needed then raise exception 'Insufficient stock' using errcode='TR009'; end if;
  update store_private.stock set qty=qty-r.needed,rev=rev+1 where k=r.part;
  insert into store_private.stock_log(k,change,balance,reason,order_no) values(r.part,-r.needed,remaining-r.needed,'sale',r.number);
 end loop;
 return null;
end $$;
create trigger consume_stock after insert on public.store_order_items referencing new table as new_lines
 for each statement execute function store_private.consume_stock();

create function store_private.restore_stock() returns trigger language plpgsql security definer set search_path='' as $$
declare r record; remaining integer;
begin
 for r in select k,change from store_private.stock_log where order_no=new.number and reason='sale' order by k loop
  update store_private.stock set qty=qty-r.change,rev=rev+1 where k=r.k returning qty into remaining;
  insert into store_private.stock_log(k,change,balance,reason,order_no) values(r.k,-r.change,remaining,'cancel',new.number);
 end loop;
 return null;
end $$;
create trigger restore_stock after update of status on public.store_orders for each row
 when (not new.is_test and old.status<>'cancelled' and new.status='cancelled') execute function store_private.restore_stock();
revoke all on function store_private.parts(text),store_private.consume_stock(),store_private.restore_stock() from public,anon,authenticated;

-- Public catalogue gets unavailable IDs only, never warehouse quantities.
create function public.store_sold_out() returns setof text language sql stable security definer set search_path='' as $$
 with units as (
 select id offer,id pid,1 n from public.store_products where status='active' and deleted_at is null
 union all select 'set:'||id,product_id,1 from public.store_product_sets where active
 union all select 'set:'||s.id,i.addon_id,i.quantity from public.store_product_sets s join public.store_product_set_items i on i.set_id=s.id where s.active
 )
 select distinct offer from (select offer,part,sum(n) needed from units cross join lateral store_private.parts(pid) part group by offer,part) d
 join store_private.stock on k=part where tracked and qty<needed
$$;
grant execute on function public.store_sold_out() to anon,authenticated;
