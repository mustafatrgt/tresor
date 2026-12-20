// Builds an empty database from supabase/migrations alone, in file order, and checks the result.
// This is what a new server (for example a self-hosted Supabase on a Turkish VPS) will do on its first deploy,
// so a migration that only works on the current cloud project fails here first.
// Supabase's own schemas (auth, storage, cron) are stubbed with the columns the migrations use.
import {PGlite} from '@electric-sql/pglite';
import {readFileSync, readdirSync} from 'node:fs';
import assert from 'node:assert/strict';

const dir = 'supabase/migrations';
const files = readdirSync(dir).filter(f => f.endsWith('.sql')).sort();

// Every file is <14-digit version>_<name>.sql and no version repeats: the CLI tracks migrations by version.
const versions = files.map(f => f.match(/^(\d{14})_[a-z0-9_]+\.sql$/)?.[1]);
assert.ok(versions.every(Boolean), 'migration file names must be <YYYYMMDDHHMMSS>_<name>.sql');
assert.equal(new Set(versions).size, versions.length, 'two migrations share a version');

const db = new PGlite();
await db.exec(`
create role anon; create role authenticated; create role service_role;
create schema auth; create schema storage; create schema cron;
create table auth.users(id uuid primary key, email varchar, email_confirmed_at timestamptz, raw_app_meta_data jsonb,
 raw_user_meta_data jsonb, created_at timestamptz, updated_at timestamptz, last_sign_in_at timestamptz, phone text,
 banned_until timestamptz, deleted_at timestamptz, is_anonymous boolean);
create table auth.sessions(id uuid primary key, user_id uuid, created_at timestamptz, updated_at timestamptz, not_after timestamptz, ip inet, user_agent text);
create table auth.audit_log_entries(instance_id uuid, id uuid primary key, payload json, created_at timestamptz, ip_address varchar);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
grant usage on schema auth to anon,authenticated; grant execute on all functions in schema auth to anon,authenticated;
create table storage.buckets(id text primary key, name text, owner uuid, public boolean default false, file_size_limit bigint, allowed_mime_types text[],
 created_at timestamptz default now(), updated_at timestamptz default now());
create table storage.objects(id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets(id), name text, owner uuid,
 metadata jsonb, created_at timestamptz default now(), updated_at timestamptz default now());
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name,'/'))[1:array_length(string_to_array(name,'/'),1)-1] $$;
grant usage on schema storage to anon,authenticated;
create function cron.schedule(a text,b text,c text) returns bigint language sql as $$ select 1::bigint $$;
grant usage on schema public to anon,authenticated,service_role;
alter default privileges in schema public grant all on tables to anon,authenticated,service_role;
alter default privileges in schema public grant all on sequences to anon,authenticated,service_role;
alter default privileges in schema public grant all on functions to anon,authenticated,service_role;
`);

for (const file of files) {
  // pg_cron exists on Supabase (cloud and self-hosted) but not in PGlite; cron.schedule is stubbed above.
  const sql = readFileSync(`${dir}/${file}`, 'utf8').replace(/create extension if not exists pg_cron with schema pg_catalog;?/gi, '');
  try { await db.exec(sql); }
  catch (error) { throw new Error(`${file} failed on an empty database: ${error.message}`); }
}

const noRls = (await db.query(`select tablename from pg_tables where schemaname='public' and tablename like 'store\\_%' and not rowsecurity`)).rows;
assert.deepEqual(noRls, [], 'every store_ table must have row level security');
const buckets = (await db.query(`select id from storage.buckets order by id`)).rows.map(r => r.id);
assert.deepEqual(buckets, ['avatars', 'product-media']);

console.log(`ok: ${files.length} migrations build an empty database`);
await db.close();
