-- Replace a product gallery atomically, retaining the caller's RLS permissions.
create function public.store_update_product_media(input jsonb) returns void
language plpgsql security invoker set search_path='' as $$
declare
 v_id text:=input->>'id'; v_current jsonb; v_media jsonb; v_item jsonb;
 v_index integer:=0; v_alt jsonb; v_prefix text;
begin
 if auth.uid() is null or not store_private.has_role(array['owner','admin']) then
  raise exception 'Manager required' using errcode='42501';
 end if;
 perform 1 from public.store_products where id=v_id for update;
 if not found then raise exception 'Product unavailable' using errcode='P0002'; end if;
 select coalesce(jsonb_agg(path order by position),'[]'::jsonb) into v_current from public.store_product_media where product_id=v_id;
 if input->'expected' is distinct from v_current then raise exception 'Gallery changed' using errcode='40001'; end if;
 v_media:=input->'media';
 if jsonb_typeof(v_media) is distinct from 'array' then raise exception 'Invalid media' using errcode='22023'; end if;
 if jsonb_array_length(v_media) not between 1 and 5 then raise exception 'Invalid media count' using errcode='22023'; end if;
 if (select count(distinct item->>'path') from jsonb_array_elements(v_media) item)<>jsonb_array_length(v_media) then raise exception 'Duplicate media' using errcode='22023'; end if;
 v_prefix:='https://liccbqsjmdqftwftxmbf.supabase.co/storage/v1/object/public/product-media/'||v_id||'/';
 for v_item in select * from jsonb_array_elements(v_media) loop
  if jsonb_typeof(v_item->'path') is distinct from 'string' or left(v_item->>'path',length(v_prefix))<>v_prefix
    or substring(v_item->>'path' from length(v_prefix)+1) !~ '^[a-f0-9-]{36}\.webp$'
    or coalesce(v_item->>'width','') !~ '^[0-9]{1,4}$' or coalesce(v_item->>'height','') !~ '^[0-9]{1,4}$' then raise exception 'Invalid media' using errcode='22023'; end if;
  if (v_item->>'width')::integer not between 1 and 2000 or (v_item->>'height')::integer not between 1 and 2400 then raise exception 'Invalid dimensions' using errcode='22023'; end if;
 end loop;
 select coalesce(jsonb_object_agg(locale,name),'{}'::jsonb) into v_alt from public.store_product_translations where product_id=v_id;
 delete from public.store_product_media where product_id=v_id;
 for v_item in select * from jsonb_array_elements(v_media) loop
  insert into public.store_product_media(product_id,path,position,width,height,alt)
  values(v_id,v_item->>'path',v_index,(v_item->>'width')::integer,(v_item->>'height')::integer,v_alt);
  v_index:=v_index+1;
 end loop;
 update public.store_products set presentation=coalesce(presentation,'{}'::jsonb)||jsonb_build_object('galleryFit','backdrop','galleryAspectRatio',(v_media->0->>'width')||' / '||(v_media->0->>'height')),updated_at=now() where id=v_id;
end;
$$;
revoke all on function public.store_update_product_media(jsonb) from public,anon;
grant execute on function public.store_update_product_media(jsonb) to authenticated;
