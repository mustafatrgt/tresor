-- Product trash: "Delete" in the panel moves a product to the trash (it leaves the shop and the product list and can
-- be put back); deleting it from the trash removes it for good.
--  * A product in the trash is always archived, so the shop, checkout and add-on sets never offer it. Its status
--    before deletion is kept and given back on restore.
--  * Deleting for good keeps past orders: their lines already hold the name, SKU and price, and lose only the link.
--  * A product used as an add-on in a set can't be deleted for good until it is taken out of the set (TR007).

alter table public.store_products
 add column deleted_at timestamptz,
 add column deleted_by uuid references auth.users(id) on delete set null,
 add column status_before_delete text check (status_before_delete in ('draft','active','archived')),
 add constraint store_products_trash_archived check (deleted_at is null or status = 'archived');
create index store_products_trash_idx on public.store_products(deleted_at) where deleted_at is not null;

alter table public.store_order_items
 drop constraint store_order_items_product_id_fkey,
 add constraint store_order_items_product_id_fkey foreign key (product_id) references public.store_products(id) on delete set null;

create function public.store_product_trash(p_id text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not store_private.can('catalog.edit') then raise exception 'Permission required' using errcode='42501'; end if;
 update public.store_products set status_before_delete = status, status = 'archived', deleted_at = now(), deleted_by = auth.uid(), updated_at = now()
  where id = p_id and deleted_at is null;
 if not found then raise exception 'Product not found' using errcode='P0002'; end if;
 insert into public.store_audit_log(actor_id,table_name,record_id,action) values(auth.uid(),'store_products',p_id,'TRASH');
end $$;

create function public.store_product_restore(p_id text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not store_private.can('catalog.edit') then raise exception 'Permission required' using errcode='42501'; end if;
 update public.store_products set status = coalesce(status_before_delete, 'draft'), status_before_delete = null,
  deleted_at = null, deleted_by = null, updated_at = now()
  where id = p_id and deleted_at is not null;
 if not found then raise exception 'Product not in the trash' using errcode='P0002'; end if;
 insert into public.store_audit_log(actor_id,table_name,record_id,action) values(auth.uid(),'store_products',p_id,'RESTORE');
end $$;

create function public.store_product_purge(p_id text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not store_private.can('catalog.edit') then raise exception 'Permission required' using errcode='42501'; end if;
 perform 1 from public.store_products where id = p_id and deleted_at is not null for update;
 if not found then raise exception 'Product not in the trash' using errcode='P0002'; end if;
 if exists (select 1 from public.store_product_set_items where addon_id = p_id) then
  raise exception 'Product is an add-on in a set' using errcode='TR007';
 end if;
 delete from public.store_products where id = p_id;
 insert into public.store_audit_log(actor_id,table_name,record_id,action) values(auth.uid(),'store_products',p_id,'DELETE');
end $$;

revoke all on function public.store_product_trash(text) from public, anon;
revoke all on function public.store_product_restore(text) from public, anon;
revoke all on function public.store_product_purge(text) from public, anon;
grant execute on function public.store_product_trash(text) to authenticated;
grant execute on function public.store_product_restore(text) to authenticated;
grant execute on function public.store_product_purge(text) to authenticated;
