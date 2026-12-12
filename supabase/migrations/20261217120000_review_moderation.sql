-- Reviews are published only after staff approve them in the panel (/panel/yorumlar).
-- Reviews written before this change were already public, so they start approved.
alter table store_private.store_reviews add column if not exists status text not null default 'pending';
alter table store_private.store_reviews drop constraint if exists store_reviews_status_check;
alter table store_private.store_reviews add constraint store_reviews_status_check check (status in ('pending','approved','rejected'));
alter table store_private.store_reviews add column if not exists moderated_at timestamptz;
alter table store_private.store_reviews add column if not exists moderated_by uuid references auth.users(id) on delete set null;
update store_private.store_reviews set status='approved', moderated_at=created_at where status='pending' and moderated_at is null;
create index if not exists store_reviews_status on store_private.store_reviews(status,created_at desc);

-- Shown name: first name and the initial of the last word ("Ayşe K."), never the e-mail or the account.
create or replace function store_private.review_author(p_user uuid) returns text
language sql stable security definer set search_path='' as $$
 select case
  when p.full_name is null or btrim(p.full_name)='' then null
  when array_length(regexp_split_to_array(btrim(p.full_name),'\s+'),1)=1 then btrim(p.full_name)
  else (regexp_split_to_array(btrim(p.full_name),'\s+'))[1]||' '||upper(left((regexp_split_to_array(btrim(p.full_name),'\s+'))[array_length(regexp_split_to_array(btrim(p.full_name),'\s+'),1)],1))||'.'
 end
 from public.store_profiles p where p.user_id=p_user
$$;
revoke all on function store_private.review_author(uuid) from public,anon,authenticated;

-- Shop: only approved reviews count and show; the writer also learns that their own review awaits approval.
create or replace function store_private.product_reviews(p_product text) returns jsonb
language sql stable security definer set search_path='' as $$
 select case when exists(select 1 from public.store_products where id=p_product and status='active') then jsonb_build_object(
 'count',(select count(*) from store_private.store_reviews where product_id=p_product and status='approved'),
 'average',(select round(avg(rating),1) from store_private.store_reviews where product_id=p_product and status='approved'),
 'distribution',(select jsonb_build_object('1',count(*) filter (where rating=1),'2',count(*) filter (where rating=2),'3',count(*) filter (where rating=3),'4',count(*) filter (where rating=4),'5',count(*) filter (where rating=5))
  from store_private.store_reviews where product_id=p_product and status='approved'),
 'eligible',store_private.review_purchase(p_product),
 'reviewed',exists(select 1 from store_private.store_reviews where product_id=p_product and user_id=auth.uid()),
 'pending',exists(select 1 from store_private.store_reviews where product_id=p_product and user_id=auth.uid() and status='pending'),
 'reviews',coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'rating',r.rating,'body',r.body,'createdAt',r.created_at,'author',store_private.review_author(r.user_id)) order by r.created_at desc)
  from (select * from store_private.store_reviews where product_id=p_product and status='approved' order by created_at desc,id limit 50) r),'[]'::jsonb))
 else jsonb_build_object('count',0,'average',null,'distribution',null,'eligible',false,'reviewed',false,'pending',false,'reviews','[]'::jsonb) end
$$;
revoke all on function store_private.product_reviews(text) from public,anon,authenticated;
grant execute on function store_private.product_reviews(text) to anon,authenticated;

-- Panel: reviews in one state, newest first, with the counts for every state.
create or replace function store_private.admin_reviews(p_status text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not store_private.can('catalog.edit') then raise exception 'Forbidden' using errcode='42501'; end if;
 if p_status not in ('pending','approved','rejected') then raise exception 'Invalid status' using errcode='22023'; end if;
 return jsonb_build_object(
  'counts',(select jsonb_build_object('pending',count(*) filter (where status='pending'),'approved',count(*) filter (where status='approved'),'rejected',count(*) filter (where status='rejected')) from store_private.store_reviews),
  'reviews',coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'productId',r.product_id,'productName',coalesce(t.name,r.product_id),'rating',r.rating,'body',r.body,
    'createdAt',r.created_at,'moderatedAt',r.moderated_at,'author',store_private.review_author(r.user_id)) order by r.created_at desc)
   from (select * from store_private.store_reviews where status=p_status order by created_at desc,id limit 200) r
   left join public.store_product_translations t on t.product_id=r.product_id and t.locale='tr'),'[]'::jsonb));
end
$$;
create or replace function store_private.moderate_review(p_id uuid,p_status text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not store_private.can('catalog.edit') then raise exception 'Forbidden' using errcode='42501'; end if;
 if p_status not in ('approved','rejected') then raise exception 'Invalid status' using errcode='22023'; end if;
 update store_private.store_reviews set status=p_status,moderated_at=now(),moderated_by=auth.uid() where id=p_id;
 if not found then raise exception 'Review not found' using errcode='P0002'; end if;
 insert into public.store_audit_log(actor_id,table_name,record_id,action) values(auth.uid(),'store_reviews',p_id::text,upper(p_status));
end
$$;
revoke all on function store_private.admin_reviews(text),store_private.moderate_review(uuid,text) from public,anon,authenticated;
grant execute on function store_private.admin_reviews(text),store_private.moderate_review(uuid,text) to authenticated;
create or replace function public.store_admin_reviews(p_status text) returns jsonb language sql stable security invoker set search_path='' as $$ select store_private.admin_reviews(p_status) $$;
create or replace function public.store_moderate_review(p_id uuid,p_status text) returns void language sql security invoker set search_path='' as $$ select store_private.moderate_review(p_id,p_status) $$;
revoke all on function public.store_admin_reviews(text),public.store_moderate_review(uuid,text) from public,anon,authenticated;
grant execute on function public.store_admin_reviews(text),public.store_moderate_review(uuid,text) to authenticated;
