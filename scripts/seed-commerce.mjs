// Produces reviewable SQL without connecting to or mutating any database.
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createRequire} from 'node:module';
import ts from 'typescript';
const folder=mkdtempSync(join(tmpdir(),'tresor-seed-'));
const quote=value=>"'"+String(value).replaceAll("'","''")+"'";
const json=value=>quote(JSON.stringify(value))+'::jsonb';
try {
 for(const file of ['catalog','menu-categories']) writeFileSync(join(folder,file+'.cjs'),ts.transpileModule(readFileSync(`src/lib/${file}.ts`,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText);
 const require=createRequire(import.meta.url), {products}=require(join(folder,'catalog.cjs')), {menuCategories}=require(join(folder,'menu-categories.cjs'));
 const tr=JSON.parse(readFileSync('messages/tr.json')),en=JSON.parse(readFileSync('messages/en.json'));
 const sql=['-- Imported catalogue snapshot. New rows only; reruns never overwrite panel edits.','begin;'];
 for(const [position,c] of menuCategories.entries()) if(!c.href) sql.push(`insert into public.store_categories(id,slug,name,position) values(${quote(c.id)},${quote(c.id)},${json({tr:tr.CategoryMenu[c.key],en:en.CategoryMenu[c.key]})},${position}) on conflict do nothing;`);
 for(const product of products) {
  const {id,slug,kind,price,...presentation}=product;
  sql.push(`insert into public.store_products(id,slug,sku,kind,status,price_cents,presentation) values(${quote(id)},${quote(slug)},${quote(id)},${quote(kind)},'active',${price??0},${json(presentation)}) on conflict do nothing;`);
  for(const [locale,m] of [['tr',tr],['en',en]]) {const t=m.Products[id];sql.push(`insert into public.store_product_translations(product_id,locale,name,summary,description,details) values(${quote(id)},${quote(locale)},${quote(t.name)},${quote(t.summary)},${quote(t.description)},${json(product.details?m[product.details.namespace]:{})}) on conflict do nothing;`);}
  for(const [position,path] of product.gallery.entries()) sql.push(`insert into public.store_product_media(product_id,path,position,alt) values(${quote(id)},${quote('/images/'+path)},${position},${json({tr:tr.Products[id].name,en:en.Products[id].name})}) on conflict do nothing;`);
  sql.push(`insert into public.store_variants(product_id,sku) values(${quote(id)},${quote(id+'-default')}) on conflict do nothing;`);
  for(const c of menuCategories.filter(c=>c.productIds.includes(id))) sql.push(`insert into public.store_product_categories(product_id,category_id) values(${quote(id)},${quote(c.id)}) on conflict do nothing;`);
 }
 // Editorial recommendations are explicit, never inferred as discounts or bundles.
 for(const source of ['baseCheesecake','waffleTaco','sanSebastianMagnum','anadolu','tiramisu','magnoliaClassic']) for(const [priority,target] of ['redHeartBalloon','plushPanda'].entries()) sql.push(`insert into public.store_cross_sells(source_product_id,target_product_id,placement,priority) values(${quote(source)},${quote(target)},'product',${priority}) on conflict do nothing;`);
 sql.push('commit;');writeFileSync('supabase/seed.sql',sql.join('\n')+'\n');console.log(`Prepared ${products.length} products with TR/EN translations.`);
} finally {rmSync(folder,{recursive:true});}
