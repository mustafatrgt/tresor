-- A product restored from the trash no longer goes live by itself: one that was on sale comes back as a draft, so it
-- is published again on purpose. Drafts and archived products come back as they were.
create or replace function public.store_product_restore(p_id text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not store_private.can('catalog.edit') then raise exception 'Permission required' using errcode='42501'; end if;
 update public.store_products set status = case when status_before_delete = 'archived' then 'archived' else 'draft' end,
  status_before_delete = null, deleted_at = null, deleted_by = null, updated_at = now()
  where id = p_id and deleted_at is not null;
 if not found then raise exception 'Product not in the trash' using errcode='P0002'; end if;
 insert into public.store_audit_log(actor_id,table_name,record_id,action) values(auth.uid(),'store_products',p_id,'RESTORE');
end $$;
