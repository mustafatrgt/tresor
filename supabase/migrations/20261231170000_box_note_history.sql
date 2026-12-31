-- Keep checkout snapshots immutable. Copy numbers are local to the order item.
create table store_private.box_note_history (
 item_id uuid not null references public.store_order_items(id) on delete cascade,
 copy_no integer not null check (copy_no>0),
 revision integer not null check (revision>0),
 message text not null check (char_length(message) between 1 and 120 and message ~ '[^[:space:]]'),
 edited_by uuid not null,
 edited_at timestamptz not null default clock_timestamp(),
 primary key(item_id,copy_no,revision)
);
alter table store_private.box_note_history enable row level security;
revoke all on store_private.box_note_history from public,anon,authenticated;

create function public.store_box_note_history(p_order uuid)
returns table(item_id uuid,copy_no integer,revision integer,message text,edited_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not coalesce(store_private.can('orders.view'),false) then raise insufficient_privilege; end if;
 return query select h.item_id,h.copy_no,h.revision,h.message,h.edited_at
 from store_private.box_note_history h join public.store_order_items i on i.id=h.item_id
 where i.order_id=p_order order by h.revision desc;
end $$;

create function public.store_save_box_note(p_order uuid,p_item uuid,p_copy integer,p_expected integer,p_message text)
returns integer language plpgsql security definer set search_path='' as $$
declare current_revision integer; state text;
begin
 if auth.uid() is null or not coalesce(store_private.can('orders.manage'),false)
    or not coalesce(store_private.can('orders.view'),false) then raise insufficient_privilege; end if;
 select o.status into state from public.store_orders o
 join public.store_order_items i on i.order_id=o.id
 where o.id=p_order and i.id=p_item and p_copy between 1 and i.quantity
 and i.product_id in ('p_d708b2beb6654785936c5e14c58e220f','p_2cc4f9917cd8420d9b844532fe2a3e86',
 'p_ed506b371513491b889576d5daa7ae4d','p_da8ef26059f841c985e2c21b10a32562')
 for update of o;
 if not found or state in ('delivered','cancelled') then raise invalid_parameter_value; end if;
 select coalesce(max(revision),0) into current_revision from store_private.box_note_history
 where item_id=p_item and copy_no=p_copy;
 if current_revision is distinct from p_expected then raise serialization_failure; end if;
 insert into store_private.box_note_history(item_id,copy_no,revision,message,edited_by)
 values(p_item,p_copy,current_revision+1,p_message,auth.uid());
 return current_revision+1;
end $$;
revoke all on function public.store_box_note_history(uuid),public.store_save_box_note(uuid,uuid,integer,integer,text) from public,anon;
grant execute on function public.store_box_note_history(uuid),public.store_save_box_note(uuid,uuid,integer,integer,text) to authenticated;
