-- Atomic create: caller's Auth identity and RLS apply to every inserted row.
create function public.store_create_product(input jsonb) returns text
language plpgsql security invoker set search_path='' as $$
declare product_id text; tr jsonb; en jsonb; category text; media jsonb; idx integer=0;
begin
 if not store_private.has_role(array['owner','admin']) then raise exception 'Staff permission required' using errcode='42501'; end if;
 product_id=input->>'id'; tr=input->'tr'; en=input->'en';
 if product_id !~ '^p_[a-f0-9]{32}$' or char_length(trim(tr->>'name')) not between 1 and 160 or char_length(trim(en->>'name')) not between 1 and 160 then raise exception 'Invalid product'; end if;
 if input->>'status' not in ('draft','active') or input->>'kind' not in ('gift','standard') then raise exception 'Invalid product type or status'; end if;
 insert into public.store_products(id,slug,sku,kind,status,price_cents,presentation)
 values(product_id,input->>'slug',input->>'sku',input->>'kind',input->>'status',(input->>'price_cents')::integer,input->'presentation');
 insert into public.store_product_translations(product_id,locale,name,summary,description,details)
 values(product_id,'tr',tr->>'name',coalesce(tr->>'summary',''),coalesce(tr->>'description',''),coalesce(tr->'details','{}')),
       (product_id,'en',en->>'name',coalesce(en->>'summary',''),coalesce(en->>'description',''),coalesce(en->'details','{}'));
 insert into public.store_variants(product_id,sku) values(product_id,(input->>'sku')||'-default');
 for category in select jsonb_array_elements_text(coalesce(input->'categories','[]')) loop
  insert into public.store_product_categories(product_id,category_id) values(product_id,category);
 end loop;
 for media in select * from jsonb_array_elements(coalesce(input->'media','[]')) loop
  insert into public.store_product_media(product_id,path,position,width,height,alt)
  values(product_id,media->>'path',idx,(media->>'width')::integer,(media->>'height')::integer,jsonb_build_object('tr',tr->>'name','en',en->>'name'));
  idx=idx+1;
 end loop;
 return product_id;
end $$;
revoke all on function public.store_create_product(jsonb) from public,anon;
grant execute on function public.store_create_product(jsonb) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('product-media','product-media',true,10485760,array['image/webp','image/jpeg','image/png']) on conflict(id) do nothing;
create policy store_media_admin_insert on storage.objects for insert to authenticated
with check(bucket_id='product-media' and (select store_private.has_role(array['owner','admin'])));
create policy store_media_admin_read on storage.objects for select to authenticated
using(bucket_id='product-media' and (select store_private.has_role(array['owner','admin'])));
create policy store_media_admin_delete on storage.objects for delete to authenticated
using(bucket_id='product-media' and (select store_private.has_role(array['owner','admin'])));
