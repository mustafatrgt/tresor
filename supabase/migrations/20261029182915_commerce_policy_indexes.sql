create index store_audit_log_actor on public.store_audit_log(actor_id);
create index store_order_events_actor on public.store_order_events(actor_id);
create index store_stock_movements_actor on public.store_stock_movements(actor_id);
-- Split ALL policies so read policies can be consolidated without changing writes.
do $$ declare p record; roles text; begin
 for p in select * from pg_policies where schemaname='public' and tablename like 'store\_%' and cmd='ALL' loop
  select string_agg(quote_ident(r),',') into roles from unnest(p.roles) r;
  execute format('drop policy %I on public.%I',p.policyname,p.tablename);
  execute format('create policy %I on public.%I for select to %s using (%s)',p.policyname||'_select',p.tablename,roles,p.qual);
  execute format('create policy %I on public.%I for insert to %s with check (%s)',p.policyname||'_insert',p.tablename,roles,p.with_check);
  execute format('create policy %I on public.%I for update to %s using (%s) with check (%s)',p.policyname||'_update',p.tablename,roles,p.qual,p.with_check);
  execute format('create policy %I on public.%I for delete to %s using (%s)',p.policyname||'_delete',p.tablename,roles,p.qual);
 end loop;
end $$;
-- Combine all SELECT predicates once per role, preserving the original OR semantics.
do $$ declare t record; p record; anon_expr text; auth_expr text; begin
 for t in select tablename from pg_tables where schemaname='public' and tablename like 'store\_%' loop
  anon_expr=null; auth_expr=null;
  for p in select * from pg_policies where schemaname='public' and tablename=t.tablename and cmd='SELECT' loop
   if 'anon'=any(p.roles) then anon_expr=concat_ws(' OR ',anon_expr,'('||p.qual||')'); end if;
   if 'authenticated'=any(p.roles) then auth_expr=concat_ws(' OR ',auth_expr,'('||p.qual||')'); end if;
   execute format('drop policy %I on public.%I',p.policyname,t.tablename);
  end loop;
  if anon_expr is not null then execute format('create policy public_read on public.%I for select to anon using (%s)',t.tablename,anon_expr); end if;
  if auth_expr is not null then execute format('create policy authenticated_read on public.%I for select to authenticated using (%s)',t.tablename,auth_expr); end if;
 end loop;
end $$;
