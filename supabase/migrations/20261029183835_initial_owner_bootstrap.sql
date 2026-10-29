-- A trusted operator sets the initial email separately; no personal email in source control.
create table store_private.owner_bootstrap (
 singleton boolean primary key default true check(singleton),
 email text not null unique,
 claimed_user_id uuid references auth.users(id),
 claimed_at timestamptz
);
alter table store_private.owner_bootstrap enable row level security;
revoke all on store_private.owner_bootstrap from public,anon,authenticated;
create function store_private.claim_initial_owner() returns trigger
language plpgsql security definer set search_path='' as $$
declare target_email text;
begin
 if new.email_confirmed_at is null then return new; end if;
 -- Trigger is driven by trusted Auth writes, never user_metadata or a public RPC.
 select email into target_email from store_private.owner_bootstrap where singleton and claimed_at is null for update;
 if target_email is not null and lower(new.email)=lower(target_email) then
  insert into public.store_staff(user_id,role) values(new.id,'owner') on conflict(user_id) do nothing;
  update store_private.owner_bootstrap set claimed_user_id=new.id,claimed_at=now() where singleton and claimed_at is null;
 end if;
 return new;
end $$;
revoke all on function store_private.claim_initial_owner() from public,anon,authenticated;
create trigger store_claim_initial_owner after insert or update of email_confirmed_at on auth.users
for each row execute function store_private.claim_initial_owner();
