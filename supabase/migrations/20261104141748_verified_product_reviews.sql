-- Reviews never expose account IDs, email addresses or order references.
create table store_private.store_reviews (
 id uuid primary key default gen_random_uuid(),
 product_id text not null references public.store_products(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 rating integer not null check (rating between 1 and 5),
 body text not null check (char_length(btrim(body)) between 10 and 2000),
 created_at timestamptz not null default now(),
 unique(product_id,user_id)
);
alter table store_private.store_reviews enable row level security;
revoke all on store_private.store_reviews from public,anon,authenticated;
create index store_reviews_product_date on store_private.store_reviews(product_id,created_at desc);
create index store_reviews_user on store_private.store_reviews(user_id);

create function store_private.review_purchase(p_product text) returns boolean
language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and exists (
 select 1 from public.store_orders o join public.store_order_items i on i.order_id=o.id
 where o.user_id=auth.uid() and i.product_id=p_product
 and o.status='delivered' and o.payment_status='paid' and not o.is_test
 )
$$;
create function store_private.product_reviews(p_product text) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
 'count',(select count(*) from store_private.store_reviews where product_id=p_product),
 'average',(select round(avg(rating),1) from store_private.store_reviews where product_id=p_product),
 'eligible',store_private.review_purchase(p_product),
 'reviewed',exists(select 1 from store_private.store_reviews where product_id=p_product and user_id=auth.uid()),
 'reviews',coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'rating',r.rating,'body',r.body,'createdAt',r.created_at) order by r.created_at desc) from (select * from store_private.store_reviews where product_id=p_product order by created_at desc,id limit 50) r),'[]'::jsonb))
$$;
create function store_private.submit_review(p_product text,p_rating integer,p_body text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not store_private.review_purchase(p_product) then
 raise exception 'Verified purchase required' using errcode='42501'; end if;
 insert into store_private.store_reviews(product_id,user_id,rating,body) values(p_product,auth.uid(),p_rating,btrim(p_body));
end
$$;
revoke all on function store_private.review_purchase(text),store_private.product_reviews(text),store_private.submit_review(text,integer,text) from public,anon,authenticated;
grant execute on function store_private.product_reviews(text) to anon,authenticated;
grant execute on function store_private.submit_review(text,integer,text) to authenticated;
create function public.store_product_reviews(p_product text) returns jsonb language sql stable security invoker set search_path='' as $$ select store_private.product_reviews(p_product) $$;
create function public.store_submit_review(p_product text,p_rating integer,p_body text) returns void language sql security invoker set search_path='' as $$ select store_private.submit_review(p_product,p_rating,p_body) $$;
revoke all on function public.store_product_reviews(text),public.store_submit_review(text,integer,text) from public,anon,authenticated;
grant execute on function public.store_product_reviews(text) to anon,authenticated;
grant execute on function public.store_submit_review(text,integer,text) to authenticated;
