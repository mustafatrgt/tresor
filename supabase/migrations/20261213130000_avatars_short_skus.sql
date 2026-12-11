-- Profile photos and short product codes.
-- * Every signed-in person (customer or staff) may keep one profile photo in the public `avatars` bucket, under a
--   folder named after their own user id. The profile row stores which file is current.
-- * Product codes become the product name in capitals plus a running number (VOTREPALAIS000001). Existing codes are
--   rewritten once; past orders keep the code they were placed with (sku_snapshot).

-- 1. Profile photos --------------------------------------------------------------------------------------------------
alter table public.store_profiles add column avatar_path text
 check (avatar_path is null or avatar_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.webp$');

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('avatars','avatars',true,1048576,array['image/webp']) on conflict (id) do nothing;
create policy avatars_own_insert on storage.objects for insert to authenticated
 with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy avatars_own_read on storage.objects for select to authenticated
 using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy avatars_own_delete on storage.objects for delete to authenticated
 using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Sets (or clears, with null) the caller's photo and returns the previous one so the caller can delete the file.
create function public.store_profile_avatar_save(p_path text) returns text
language plpgsql security definer set search_path='' as $$
declare v_user uuid := auth.uid(); v_old text;
begin
 if v_user is null then raise exception 'Sign in required' using errcode='42501'; end if;
 if p_path is not null and (p_path !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.webp$' or split_part(p_path,'/',1) <> v_user::text) then
  raise exception 'Invalid photo' using errcode='22023';
 end if;
 select avatar_path into v_old from public.store_profiles where user_id = v_user for update;
 insert into public.store_profiles(user_id, avatar_path) values (v_user, p_path)
 on conflict (user_id) do update set avatar_path = excluded.avatar_path;
 return v_old;
end $$;
revoke all on function public.store_profile_avatar_save(text) from public, anon;
grant execute on function public.store_profile_avatar_save(text) to authenticated;

-- 2. Short product codes ---------------------------------------------------------------------------------------------
create sequence store_private.sku_number;
revoke all on sequence store_private.sku_number from public;

-- "Votre Palais" -> VOTREPALAIS. Turkish letters fold to their Latin base; at most 14 characters.
create function store_private.sku_stem(p_name text) returns text
language sql immutable set search_path='' as $$
 select coalesce(nullif(left(regexp_replace(upper(translate(coalesce(p_name,''),
  'çğıöşüÇĞİÖŞÜâîûÂÎÛéèêëÉÈÊËáàÁÀ', 'cgiosuCGIOSUaiuAIUeeeeEEEEaaAA')), '[^A-Z0-9]', '', 'g'), 14), ''), 'TRESOR');
$$;
revoke all on function store_private.sku_stem(text) from public;

create function store_private.next_sku(p_name text) returns text
language plpgsql security definer set search_path='' as $$
declare v_sku text;
begin
 loop
  v_sku := store_private.sku_stem(p_name) || lpad(nextval('store_private.sku_number')::text, 6, '0');
  exit when not exists (select 1 from public.store_products where sku = v_sku);
 end loop;
 return v_sku;
end $$;
revoke all on function store_private.next_sku(text) from public;

-- A fresh code for a product name, for the editor's "new code" button and new products.
create function public.store_next_sku(p_name text) returns text
language plpgsql security definer set search_path='' as $$
begin
 if not store_private.can('catalog.edit') then raise exception 'Forbidden' using errcode='42501'; end if;
 if char_length(coalesce(p_name,'')) > 160 then raise exception 'Invalid name' using errcode='22023'; end if;
 return store_private.next_sku(p_name);
end $$;
revoke all on function public.store_next_sku(text) from public, anon;
grant execute on function public.store_next_sku(text) to authenticated;

-- Rewrite today's codes, oldest product first, so the numbers follow the order products were added.
do $$
declare r record;
begin
 for r in
  select p.id, coalesce((select t.name from public.store_product_translations t where t.product_id = p.id and t.locale = 'tr'), p.sku) as name
  from public.store_products p order by p.created_at, p.id
 loop
  update public.store_products set sku = store_private.next_sku(r.name) where id = r.id;
 end loop;
end $$;
