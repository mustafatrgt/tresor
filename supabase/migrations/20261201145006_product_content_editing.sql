-- Persist price, publication status and category membership together under staff RLS.
create or replace function public.store_update_product(input jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  v_product_id text := input->>'id';
  category_ids text[];
  field_name text;
begin
  if not store_private.has_role(array['owner','admin']) then
    raise exception 'Forbidden' using errcode='42501';
  end if;
  if input->>'status' not in ('draft','active','archived')
     or input->>'status' is null
     or coalesce(input->>'price_cents','') !~ '^[0-9]{1,9}$'
     or jsonb_typeof(input->'categories') is distinct from 'array' then
    raise exception 'Invalid product update' using errcode='22023';
  end if;
  select coalesce(array_agg(distinct value),array[]::text[]) into category_ids
  from jsonb_array_elements_text(input->'categories');
  -- Lock the product to serialize concurrent edits before replacing membership.
  perform 1 from public.store_products where id=v_product_id for update;
  if not found then raise exception 'Unknown product' using errcode='22023'; end if;
  if exists(select 1 from unnest(category_ids) c(id)
    where not exists(select 1 from public.store_categories s where s.id=c.id)) then
    raise exception 'Unknown category' using errcode='22023';
  end if;
  if input ? 'name' or input ? 'name_en' then
    if jsonb_typeof(input->'name') is distinct from 'string' or jsonb_typeof(input->'name_en') is distinct from 'string'
       or char_length(btrim(input->>'name')) not between 1 and 160 or char_length(btrim(input->>'name_en')) not between 1 and 160 then
      raise exception 'Invalid product name' using errcode='22023';
    end if;
    insert into public.store_product_translations(product_id,locale,name)
    values(v_product_id,'tr',btrim(input->>'name')),(v_product_id,'en',btrim(input->>'name_en'))
    on conflict(product_id,locale) do update set name=excluded.name;
    update public.store_product_media set alt=coalesce(alt,'{}'::jsonb)||jsonb_build_object('tr',btrim(input->>'name'),'en',btrim(input->>'name_en')) where product_id=v_product_id;
  end if;
  -- Optional fields keep older callers compatible. Empty content intentionally clears it.
  if input ? 'sku' then
    if jsonb_typeof(input->'sku') is distinct from 'string'
       or char_length(btrim(input->>'sku')) not between 1 and 80 then
      raise exception 'Invalid product code' using errcode='22023';
    end if;
    update public.store_products set sku=btrim(input->>'sku') where id=v_product_id;
  end if;
  foreach field_name in array array['summary','summary_en','description','description_en'] loop
    if input ? field_name and (jsonb_typeof(input->field_name) is distinct from 'string' or char_length(input->>field_name)>10000) then
      raise exception 'Invalid product content' using errcode='22023';
    end if;
  end loop;
  update public.store_product_translations set
    summary=case when input ? 'summary' then btrim(input->>'summary') else summary end,
    description=case when input ? 'description' then btrim(input->>'description') else description end
    where product_id=v_product_id and locale='tr';
  update public.store_product_translations set
    summary=case when input ? 'summary_en' then btrim(input->>'summary_en') else summary end,
    description=case when input ? 'description_en' then btrim(input->>'description_en') else description end
    where product_id=v_product_id and locale='en';
  update public.store_products set price_cents=(input->>'price_cents')::integer,
    status=input->>'status',updated_at=now() where id=v_product_id;
  delete from public.store_product_categories pc where pc.product_id=v_product_id;
  insert into public.store_product_categories(product_id,category_id)
    select v_product_id,unnest(category_ids);
end;
$$;
revoke all on function public.store_update_product(jsonb) from public,anon;
grant execute on function public.store_update_product(jsonb) to authenticated;
