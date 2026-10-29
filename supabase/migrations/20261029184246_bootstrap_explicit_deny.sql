create policy no_client_access on store_private.owner_bootstrap for all to anon,authenticated using(false) with check(false);
