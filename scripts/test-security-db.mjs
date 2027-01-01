// Applies every migration in order to an in-memory Postgres and checks the security review fixes:
// staff MFA (aal2), the server key, coupon and order limits, card on delivery, staff invitations and profile photos.
import {PGlite} from '@electric-sql/pglite';
import {readFileSync, readdirSync} from 'node:fs';
import assert from 'node:assert/strict';

const db = new PGlite();
const ids = {customer: '00000000-0000-0000-0000-0000000000c1', owner: '00000000-0000-0000-0000-0000000000a1', invitee: '00000000-0000-0000-0000-0000000000b1', instant: '00000000-0000-0000-0000-0000000000b2'};
const KEY = 'k'.repeat(40);

/** Acts as a PostgREST request: role, signed-in user, session level and request headers. */
async function as(role, {user = '', aal = 'aal1', headers = {}} = {}) {
  await db.exec('reset role');
  await db.query(`select set_config('request.jwt.claim.sub',$1,false), set_config('request.jwt.claims',$2,false), set_config('request.headers',$3,false)`,
    [user, user ? JSON.stringify({sub: user, aal}) : '', JSON.stringify(headers)]);
  await db.exec(`set role ${role}`);
}
const one = async (sql, params) => (await db.query(sql, params)).rows[0];

try {
  await db.exec(`
   create role anon; create role authenticated; create role service_role;
   create schema auth;
   create table auth.users(id uuid primary key, email text, email_confirmed_at timestamptz, last_sign_in_at timestamptz);
   create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
   create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
   grant usage on schema auth to anon,authenticated; grant execute on all functions in schema auth to anon,authenticated;
   create schema cron;
   create function cron.schedule(text,text,text) returns bigint language sql as $$select 1::bigint$$;
   create schema storage;
   create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
   create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text references storage.buckets(id),name text);
   alter table storage.objects enable row level security;
   create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name,'/'))[1:array_length(string_to_array(name,'/'),1)-1] $$;
   grant usage on schema storage to anon,authenticated; grant all on storage.objects to anon,authenticated; grant execute on all functions in schema storage to anon,authenticated;
   grant usage on schema public to anon,authenticated;
   alter default privileges in schema public grant all on tables to anon,authenticated;
   alter default privileges in schema public grant all on sequences to anon,authenticated;
   alter default privileges in schema public grant all on functions to anon,authenticated;`);
  for (const file of readdirSync('supabase/migrations').filter(f => f.endsWith('.sql')).sort()) {
    // PGlite lacks pg_cron. Compile the retention function without scheduling it.
    const sql = readFileSync(`supabase/migrations/${file}`, 'utf8');
    try { await db.exec(file.endsWith('_security_log_retention.sql') ? sql.replace(/^(create extension if not exists pg_cron|select cron\.schedule).*$/gm, '') : sql); }
    catch (error) { throw new Error(`${file}: ${error.message}`); }
  }
  await db.exec(readFileSync('supabase/delivery-areas-seed.sql', 'utf8'));
  await db.exec(readFileSync('supabase/seed.sql', 'utf8'));
  console.log('All migrations applied in order.');

  // ---- Staff need aal2 -----------------------------------------------------------------------------------------
  await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,'owner@example.test',now()),($2,'customer@example.test',now())`, [ids.owner, ids.customer]);
  await db.query(`insert into public.store_staff(user_id,role) values ($1,'owner')`, [ids.owner]);
  await as('authenticated', {user: ids.owner, aal: 'aal1'});
  assert.equal((await one('select store_private.is_owner() v')).v, false);
  assert.equal((await one(`select store_private.can('orders.view') v`)).v, false);
  assert.equal((await one('select public.store_my_access() v')).v.role, 'owner', 'the panel still learns the role at aal1');
  await assert.rejects(db.query('select public.store_team()'), /Owner required/);
  await assert.rejects(db.query(`select public.store_payment_settings_save('{}'::jsonb)`), /Owner required/);
  assert.equal((await db.query('select id from public.store_coupons')).rows.length, 0);
  const aal1Write = await db.query(`update public.store_products set price_cents=1 where id='baseCheesecake' returning id`);
  assert.equal(aal1Write.rows.length, 0, 'catalogue writes need aal2');
  await as('authenticated', {user: ids.owner, aal: 'aal2'});
  assert.equal((await one('select store_private.is_owner() v')).v, true);
  assert.ok((await one('select public.store_team() v')).v.members.length === 1);
  await db.exec(`insert into public.store_coupons(code,kind,value,active) values ('WELCOME10','percent',10,true),('SECRET50','percent',50,false),('ONCE20','percent',20,true)`);
  await db.exec(`update public.store_coupons set once_per_customer=true where code='ONCE20'`);
  await db.exec(`insert into public.store_coupons(code,kind,value,active,starts_at) values ('NEXTYEAR','fixed',5000,true,now()+interval '30 days')`);
  console.log('Staff MFA verified: every staff check needs aal2; store_my_access still answers at aal1.');

  // ---- Coupons: unpublished codes look unknown, once-per-customer needs an account ----------------------------
  await as('anon');
  const check = async code => (await one('select public.store_check_coupon($1,100000) v', [code])).v;
  assert.equal((await check('WELCOME10')).ok, true);
  assert.equal((await check('SECRET50')).reason, 'unknown');
  assert.equal((await check('NEXTYEAR')).reason, 'unknown');
  assert.equal((await check('NOPE1')).reason, 'unknown');
  assert.equal((await check('ONCE20')).reason, 'sign_in');
  await as('authenticated', {user: ids.customer});
  assert.equal((await check('ONCE20')).ok, true);
  console.log('Coupons verified: switched-off and future codes answer "unknown"; once-per-customer needs a signed-in account.');

  // ---- Orders: card on delivery for accounts only ---------------------------------------------------------------
  await as('authenticated', {user: ids.owner, aal: 'aal2'});
  const saveMode = (sales_live, cod_enabled = true) => db.query('select public.store_payment_settings_save($1::jsonb)', [JSON.stringify({
    sales_live, cod_enabled, vat_rate:20, transfer_hours:24, transfer_enabled:false, transfer_accounts:[],
    transfer_note_tr:'', transfer_note_en:'', cod_note_tr:'', cod_note_en:''
  })]);
  assert.equal((await one('select sales_live from public.store_settings')).sales_live,false);
  await assert.rejects(saveMode(true,false), error => error.code === '23514');
  await db.query("select public.store_stock_save('p:redHeartBalloon','count',2,1,0)");
  await assert.rejects(db.query("select public.store_stock_save('p:redHeartBalloon','count',9,1,0)"),e=>e.code==='TR010');
  await saveMode(false);
  const area = await one('select id,city,district,neighborhood from public.store_delivery_areas where active order by id limit 1');
  const today = (await one(`select ((now() at time zone 'Europe/Istanbul')::date + 1)::text d`)).d;
  const price = (await one(`select price_cents p from public.store_products where id='redHeartBalloon'`)).p;
  let n = 0;
  const order = (extra = {}) => ({key: `11111111-1111-4111-8111-${String(++n).padStart(12, '0')}`, locale: 'tr', email: `guest${n}@example.test`,
    expectedTotal: price, payment: 'cod', items: [{productId: 'redHeartBalloon', quantity: 1}],
    address: {window:'12:00-15:00', name: 'Test Alıcı', phone: '+90 555 000 00 00', street: '80. Sokak', city: area.city, district: area.district, neighborhood: area.neighborhood, areaId: area.id, date: today}, ...extra});
  const place = input => db.query('select public.store_create_test_order($1::jsonb) v', [JSON.stringify(input)]);
  await as('anon');
  await assert.rejects(place(order()), error => error.code === 'TR004');
  await db.exec('reset role');
  const palaisId='p_da8ef26059f841c985e2c21b10a32562';
  await db.query("insert into public.store_products(id,slug,sku,kind,status,price_cents,presentation) values ($1,'vp-photo','PHOTO-VP','standard','active',$2,'{}')",[palaisId,price]);
  const photoKey='palais-12345678-1234-1234-1234-123456789012';
  const pics=['test-image',null,null,null];
  const photoOrder=order({payment:undefined,items:[{productId:palaisId,quantity:1,photoKey}],palaisFiles:{[photoKey]:pics}});
  await as('anon');
  const checkoutPhotos=input=>db.query('select public.store_palais_checkout($1::jsonb)',[JSON.stringify(input)]);
  await checkoutPhotos(photoOrder);
  await checkoutPhotos(photoOrder);
  await db.exec('reset role');
  const line=await one("select id,configuration from store_order_items where product_id=$1",[palaisId]);
  assert.equal(line.configuration.photoKey,photoKey);
  assert.ok(!JSON.stringify(line.configuration).includes('test-image'));
  const readPhotos=()=>one('select public.store_palais_photos($1) photos',[line.id]);
  await as('anon');
  await assert.rejects(readPhotos(),e=>e.code==='42501');
  await as('authenticated',{user:ids.customer,aal:'aal2'});
  await assert.rejects(readPhotos(),e=>e.code==='42501');
  await as('authenticated',{user:ids.owner,aal:'aal1'});
  await assert.rejects(readPhotos(),e=>e.code==='42501');
  await as('authenticated',{user:ids.owner,aal:'aal2'});
  assert.deepEqual((await readPhotos()).photos,pics);
  console.log('Private print access verified');
  await db.exec('reset role');
  const packageId='p_'+'8'.repeat(32);
  await db.query("insert into public.store_products(id,slug,sku,kind,status,price_cents,presentation) values ($1,'vp-joy','PHOTO-JOY','gift','active',$2,'{}')",[packageId,price]);
  await db.query("insert into store_private.composition(parent,component,units,position) values ($1,'redHeartBalloon',1,1),($1,$2,2,2)",[packageId,palaisId]);
  await as('anon');
  assert.deepEqual((await one('select boxes from public.store_bundle_boxes() where pid=$1',[packageId])).boxes,{[palaisId]:2});
  await assert.rejects(place(order({payment:undefined,expectedTotal:price*4,items:[{productId:packageId,quantity:2},{productId:palaisId,quantity:2}]})),e=>e.code==='TR012');
  const proof=order({payment:undefined,items:[{productId:packageId,quantity:1,photoKey}],palaisFiles:{[photoKey]:pics}});
  await checkoutPhotos(proof);
  await db.exec('reset role');
  const saved=await one('select id,order_id,configuration from store_order_items where product_id=$1',[packageId]);
  assert.equal(saved.configuration.dessertId,palaisId);
  assert.equal(saved.configuration.dessertUnits,2);
  await db.query('delete from store_private.composition where parent=$1',[packageId]);
  await as('authenticated',{user:ids.owner,aal:'aal2'});
  assert.deepEqual((await one('select public.store_palais_photos($1) photos',[saved.id])).photos,pics);
  assert.equal((await one("select public.store_save_box_note($1,$2,2,0,'Sevgiler') rev",[saved.order_id,saved.id])).rev,1);
  console.log('Bundle photos, shared limits and historical print templates verified.');
  await as('anon');
  const rehearsal = order({payment:undefined});
  assert.match((await place(rehearsal)).rows[0].v.reference,/^TEST-/);
  await as('authenticated', {user:ids.owner, aal:'aal2'});
  await saveMode(true);
  await as('anon');
  await assert.rejects(place(rehearsal), error => error.code === 'TR004');
  await assert.rejects(place(order()), error => error.code === 'TR005');
  await as('authenticated', {user: ids.customer});
  await assert.rejects(db.query('select public.store_stock_panel()'), e=>e.code==='42501');
  const purchase=order();
  const placed=(await place(purchase)).rows[0].v;
  assert.match(placed.reference,/^#\d+$/);
  assert.equal(placed.payment,'cod');
  assert.equal((await place(purchase)).rows[0].v.reference,placed.reference);
  await as('authenticated', {user:ids.owner, aal:'aal2'});
  const transfer = {sales_live:true,cod_enabled:false, vat_rate:20, transfer_hours:24,transfer_enabled:true,
    transfer_accounts:[{bank:'Example',holder:'Test Store',iban:'TR330006100519786457841326'}],
    transfer_note_tr:'', transfer_note_en:'',cod_note_tr:'',cod_note_en:''};
  await db.query('select public.store_payment_settings_save($1::jsonb)',[JSON.stringify(transfer)]);
  await as('anon');
  const wired=(await place(order({payment:'transfer'}))).rows[0].v;
  assert.match(wired.reference,/^#\d+$/);
  assert.ok(wired.paymentDue);
  assert.ok((await db.query('select public.store_sold_out() id')).rows.some(r=>r.id==='redHeartBalloon'));
  await assert.rejects(place(order({payment:'transfer'})),e=>e.code==='TR009');
  await as('authenticated', {user:ids.owner, aal:'aal2'});
  // Two packs consume two boxes, two shared bags and four units of the extra.
  await db.exec('reset role');
  await db.exec(`insert into public.store_products(id,slug,sku,kind,status,price_cents,presentation) values
   ('stockMain','fiesta','STOCKMAIN','standard','active',10000,'{}'),
   ('stockSecond','dolce','STOCKSECOND','standard','active',10000,'{}'),
   ('stockExtra','stock-extra','STOCKEXTRA','addon','active',1000,'{}')`);
  const set=(await one(`insert into public.store_product_sets(product_id,name_tr,name_en,price_cents,active)
    values('stockMain','Deneme','Test',11000,true) returning id`)).id;
  await db.query("insert into public.store_product_set_items values($1,'stockExtra',2)",[set]);
  await as('authenticated',{user:ids.owner,aal:'aal2'});
  const count=(k,q)=>db.query("select public.store_stock_save($1,'count',$2,1,0)",[k,q]);
  await count('b:fiesta',4);
  await count('b:ortak-canta',2);
  await count('p:stockExtra',3);
  const balances=async()=> (await one('select public.store_stock_panel() p')).p.rows;
  const bundle=()=>order({payment:'transfer',items:[{productId:'stockMain',setId:set,quantity:2}],expectedTotal:22000});
  await assert.rejects(place(bundle()),e=>e.code==='TR009');
  assert.equal((await balances())['b:ortak-canta'].qty,2);
  await db.query("select public.store_stock_save('p:stockExtra','add',1,1,1)");
  const packs=bundle();
  await place(packs);
  const afterSale=await balances();
  assert.equal(afterSale['b:fiesta'].qty,2);
  assert.equal(afterSale['b:ortak-canta'].qty,0);
  assert.equal(afterSale['p:stockExtra'].qty,0);
  assert.ok((await db.query('select public.store_sold_out() id')).rows.some(r=>r.id==='stockSecond'));
  await db.exec('reset role');
  await db.query("update public.store_orders set status='cancelled' where idempotency_key=$1",[packs.key]);
  await as('authenticated',{user:ids.owner,aal:'aal2'});
  assert.equal((await balances())['p:stockExtra'].qty,4);
  assert.equal((await balances())['b:ortak-canta'].qty,2);
  assert.ok(!(await db.query('select public.store_sold_out() id')).rows.some(r=>r.id==='stockSecond'));
  const combo={id:'p_'+'d'.repeat(32),slug:'fiesta-mum',sku:'COMBO-CANDLE',kind:'gift',status:'active',
    price_cents:13000,presentation:{},tr:{name:'Fiesta + Mum'},en:{name:'Fiesta + Candle'},categories:[]};
  const parts=[{id:'stockMain',quantity:1},{id:'stockExtra',quantity:2}];
  const compose=(components,creating=false)=>db.query('select public.store_save_composed_product($1,$2,$3)',[JSON.stringify(combo),creating,JSON.stringify(components)]);
  await assert.rejects(compose([parts[0],parts[0]],true),e=>e.code==='TR011');
  await compose(parts,true);
  assert.equal((await db.query('select * from public.store_composition_options($1) where units is not null',[combo.id])).rows.length,2);
  await assert.rejects(compose([{id:combo.id,quantity:1},parts[0]]),e=>e.code==='TR011');
  await as('anon');
  await assert.rejects(compose([]),e=>e.code==='42501');
  const noteLayout={version:1,kind:"card",size:52,lines:["İyi ki","varsın"]};
  const double=order({payment:'transfer',items:[{productId:combo.id,quantity:2,message:'İyi ki varsın',noteLayout}],expectedTotal:26000});
  await place(double);
  const unavailable=async()=> (await db.query('select public.store_sold_out() id')).rows.some(r=>r.id===combo.id);
  assert.ok(await unavailable());
  await assert.rejects(place(order({payment:'transfer',items:[{productId:combo.id,quantity:1}],expectedTotal:13000})),e=>e.code==='TR009');
  await as('authenticated',{user:ids.owner,aal:'aal2'});
  const used=await balances();
  assert.equal(used['b:fiesta'].qty,2);
  assert.equal(used['b:ortak-canta'].qty,0);
  assert.equal(used['p:stockExtra'].qty,0);
  await compose([{id:'stockSecond',quantity:1},parts[1]]);
  await db.exec('reset role');
  const snapshot=await one("select configuration->'noteLayout' proof, configuration->'components' parts from store_order_items i join store_orders o on i.order_id=o.id where o.idempotency_key=$1",[double.key]);
  assert.deepEqual(snapshot.proof,noteLayout);
  assert.equal(snapshot.parts[0].id,'stockMain');
  await db.query("update public.store_orders set status='cancelled' where idempotency_key=$1",[double.key]);
  assert.ok(!await unavailable());
  await db.exec("update public.store_products set status='draft' where id='stockSecond'");
  assert.ok(await unavailable());
  await as('authenticated',{user:ids.owner,aal:'aal2'});
  assert.equal((await balances())['b:fiesta'].qty,4);
  assert.equal((await balances())['p:stockExtra'].qty,4);
  await compose([]);
  assert.ok(!await unavailable());
  console.log('Combination products verified.');
  await saveMode(false,false);
  await db.exec('reset role');
  const statusFor = input => one('select is_test,status,payment_status from public.store_orders where idempotency_key=$1',[input.key]);
  assert.deepEqual(await statusFor(rehearsal),{is_test:true,status:'draft',payment_status:'unpaid'});
  assert.deepEqual(await statusFor(purchase),{is_test:false,status:'pending_payment',payment_status:'unpaid'});
  await db.query("update public.store_orders set status='cancelled' where idempotency_key=$1",[purchase.key]);
  assert.equal((await one("select qty from store_private.stock where k='p:redHeartBalloon'")).qty,1);
  console.log('Stock: test isolation, retry, shortage, stale edits and cancellation verified.');
  console.log('Card on delivery verified: guests are refused (TR005), signed-in customers can choose it.');

  // ---- Server key: direct API calls are refused once a key is set ------------------------------------------------
  await db.exec('reset role');
  await db.query('select store_private.set_server_key($1)', [KEY]);
  await assert.rejects(db.query(`select store_private.set_server_key('short')`), /32 random/);
  const shop = (ip = '203.0.113.7') => ({'x-tresor-server': KEY, 'x-tresor-client-ip': ip});
  await as('anon');
  await assert.rejects(check('WELCOME10'), /Shop requests only/);
  await assert.rejects(place(order({payment: undefined})), /through the shop/);
  await as('anon', {headers: {'x-tresor-server': 'wrong'.repeat(8)}});
  await assert.rejects(check('WELCOME10'), /Shop requests only/);
  const before = (await (async () => { await db.exec('reset role'); return one('select count(*)::int c from public.store_analytics_events'); })()).c;
  await as('anon');
  await db.query(`select public.store_track('view','/','baseCheesecake',null,'desktop','tr','198.51.100.1','Mozilla/5.0')`);
  await as('anon', {headers: shop()});
  await db.query(`select public.store_track('view','/','baseCheesecake',null,'desktop','tr','198.51.100.1','Mozilla/5.0')`);
  await db.exec('reset role');
  assert.equal((await one('select count(*)::int c from public.store_analytics_events')).c, before + 1, 'only the shop server records visits');
  assert.equal((await one(`select count(*)::int c from store_private.rate_hits where bucket like '%198.51%' or bucket like '%203.0.113%'`)).c, 0, 'raw IPs are never stored');
  console.log('Server key verified: direct calls to checkout, coupon checks and analytics are refused; the shop server is accepted.');

  // ---- Per-visitor limits ---------------------------------------------------------------------------------------
  await as('anon', {headers: shop('203.0.113.7')});
  for (let i = 0; i < 10; i++) assert.equal((await check(`GUESS${i}`)).reason, 'unknown');
  assert.equal((await check('WELCOME10')).reason, 'rate_limited', 'the 11th check after 10 wrong guesses is refused');
  await as('anon', {headers: shop('203.0.113.8')});
  assert.equal((await check('WELCOME10')).ok, true, 'another visitor is not affected');
  for (let i = 0; i < 9; i++) assert.equal((await check(`MISS${i}`)).reason, 'unknown');
  const refused = (await place(order({payment: undefined, coupon: 'MISS99'}))).rows[0].v;
  assert.deepEqual(refused, {error: 'coupon', reason: 'unknown'}, 'a refused coupon at checkout is an answer, not an exception');
  assert.equal((await check('WELCOME10')).reason, 'rate_limited', 'wrong guesses at checkout count too');
  // Orders: transfer/no method is allowed for guests, 10 per visitor per hour.
  await as('anon', {headers: shop('203.0.113.9')});
  for (let i = 0; i < 10; i++) assert.match((await place(order({payment: undefined}))).rows[0].v.reference, /^TEST-/);
  await assert.rejects(place(order({payment: undefined})), error => error.code === 'PT429');
  console.log('Limits verified: 10 wrong coupon guesses per visitor per 15 minutes (bag and checkout), 10 orders per visitor per hour.');

  // ---- Staff invitations -----------------------------------------------------------------------------------------
  await as('authenticated', {user: ids.owner, aal: 'aal2'});
  assert.equal((await one(`select public.store_team_invite('invitee@example.test','admin') v`)).v, 'invited');
  assert.equal((await one(`select public.store_team_invite('instant@example.test','owner') v`)).v, 'invited');
  await db.exec('reset role');
  // An account that arrives already confirmed (auto-confirm, OAuth) does not take the waiting role.
  await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,'instant@example.test',now())`, [ids.instant]);
  assert.equal((await one('select count(*)::int c from public.store_staff where user_id=$1', [ids.instant])).c, 0);
  // A normal sign-up confirms later and claims it.
  await db.query(`insert into auth.users(id,email) values ($1,'invitee@example.test')`, [ids.invitee]);
  assert.equal((await one('select count(*)::int c from public.store_staff where user_id=$1', [ids.invitee])).c, 0);
  await db.query('update auth.users set email_confirmed_at=now() where id=$1', [ids.invitee]);
  assert.equal((await one('select role from public.store_staff where user_id=$1', [ids.invitee])).role, 'admin');
  // Expired invitations are shown as such and no longer claimed.
  await db.query(`insert into public.store_staff_invites(email,role,created_at) values ('late@example.test','admin',now()-interval '15 days')`);
  await as('authenticated', {user: ids.owner, aal: 'aal2'});
  const invites = (await one('select public.store_team() v')).v.invites;
  assert.equal(invites.find(i => i.email === 'late@example.test').expired, true);
  assert.equal(invites.find(i => i.email === 'instant@example.test').expired, false);
  await db.exec('reset role');
  await db.query(`insert into auth.users(id,email) values ('00000000-0000-0000-0000-0000000000b3','late@example.test')`);
  await db.query(`update auth.users set email_confirmed_at=now() where email='late@example.test'`);
  assert.equal((await one(`select count(*)::int c from public.store_staff where user_id='00000000-0000-0000-0000-0000000000b3'`)).c, 0);
  console.log('Invitations verified: claimed only on confirmation, never by an already-confirmed account; expire after 14 days.');

  // ---- Profile photos ----------------------------------------------------------------------------------------------
  await as('authenticated', {user: ids.customer});
  const photo = () => db.query(`insert into storage.objects(bucket_id,name) values ('avatars',$1)`, [`${ids.customer}/${crypto.randomUUID()}.webp`]);
  await photo(); await photo(); await photo();
  await assert.rejects(photo(), /row-level security/);
  await assert.rejects(db.query(`insert into storage.objects(bucket_id,name) values ('avatars',$1)`, [`${ids.owner}/${crypto.randomUUID()}.webp`]), /row-level security/);
  console.log('Profile photos verified: at most three files, only in your own folder.');
  console.log('Security review fixes verified.');
} finally {
  await db.close();
}
