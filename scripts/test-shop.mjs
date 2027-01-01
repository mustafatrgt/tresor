import assert from 'node:assert/strict';
import {test, after} from 'node:test';
import {mkdtempSync, readFileSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createRequire} from 'node:module';
import ts from 'typescript';
const folder = mkdtempSync(join(tmpdir(), 'tresor-tests-'));
for (const name of ['box-limits','note-layout','sets', 'catalog', 'cart', 'checkout','delivery','menu-categories','category-presentation','personalization','gallery-gestures','password-recovery','product-lists','merchandising','consent','legal-pages']) {
 const code = readFileSync(new URL(`../src/lib/${name}.ts`, import.meta.url), 'utf8');
 writeFileSync(join(folder, `${name}.js`), ts.transpileModule(code, {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022}}).outputText);
}
writeFileSync(join(folder, 'product-input.js'), ts.transpileModule(readFileSync(new URL('../src/lib/commerce/product-input.ts', import.meta.url), 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022}}).outputText);
for(const name of ['composition','order-display','tracking','order-workflow','payment','product-flavors','product-facts','delivery-windows','bulk-pricing']) {
 const code=readFileSync(new URL(`../src/lib/commerce/${name}.ts`,import.meta.url),'utf8');
 writeFileSync(join(folder,`${name}.js`),ts.transpileModule(code,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText);
}
const require = createRequire(import.meta.url);
const {occasions, validConfig} = require(join(folder, 'catalog.js'));
const {parseCart, cartTotal, itemImage, couponDiscount} = require(join(folder, 'cart.js'));
const {validPhone, localDate, testReceipt} = require(join(folder, 'checkout.js'));
const config = {occasion: 'teachers', color: 'green', size: 'medium', contents: ['macarons', 'flowers'], message: 'Teşekkürler'};
after(() => rmSync(folder, {recursive: true}));
// Catalogue snapshots in kuruş. Prices and add-ons here are test data, never written to the shop.
const product = (id,price,kind='standard') => ({
 id,slug:id,kind,price,image:id+'.webp',gallery:[],occasion:null,size:null
});
const mains = [product('fiesta',190000),product('dolce',209000),product('kaleido',194500),product('votre-palais',289000)];
const catalogue = [...mains,product('flowers',45000,'addon'),product('plush',35000,'addon'),
 product('balloon',41500,'addon'),product('candle',2500,'addon'),product('unpriced',null,'addon')];
const line = (productId,quantity=1,message='') => ({key:productId,productId,quantity,message});
const restore = (items,products=catalogue) => parseCart(JSON.stringify(items),products);
const {setAsProduct,setIdOf,setPartsTotal,setSaving}=require(join(folder,'sets.js'));
const giftSet = {id:'celebration',productId:'fiesta',price:300000,
 items:['flowers','plush','balloon','candle'].map(addonId=>({addonId,quantity:1}))};

test('Fiesta plus four extras uses the set price once and computes savings in kuruş',()=>{
 assert.equal(setPartsTotal(giftSet,catalogue),314000);
 assert.deepEqual(setSaving(giftSet,catalogue),{amount:14000,percent:4,parts:314000});
 const set=setAsProduct(giftSet,catalogue);
 assert.equal(set.id,'set:celebration');
 assert.equal(setIdOf(set.id),'celebration');
 assert.equal(set.compareAtPrice,314000);
 const bag=[...catalogue,set];
 const saved=[line(set.id,2,'İyi ki varsın!')];
 assert.deepEqual(restore(saved,bag),saved);
 assert.equal(cartTotal(restore(saved,bag),bag),600000);
 assert.deepEqual(restore(saved),[]);
});
test('invalid quantities, missing products and obsolete box configurations cannot return to the bag',()=>{
 const valid=line('fiesta',2);
 const data=[valid,...[-1,0,1.5,21].map(q=>line('fiesta',q)),line('missing'),line('unpriced'),
  {...valid,config},line('fiesta',1,'x'.repeat(121))];
 assert.deepEqual(restore(data),[valid]);
 assert.deepEqual(parseCart('{broken',catalogue),[]);
 assert.deepEqual(parseCart('{"not":"array"}',catalogue),[]);
});
test('custom box capacity, duplicates and unknown selections are rejected', () => {
 assert.equal(validConfig(config), true);
 for (const invalid of [{...config, contents:[]}, {...config, contents:['macarons','macarons']}, {...config, contents:['missing']}, {...config, size:'small', contents:['macarons','flowers','rose']}, {...config, size:'missing'}, {...config, occasion:'missing'}]) assert.equal(validConfig(invalid), false);
});
test('restored carts use updated prices and ignore prices from browser storage',()=>{
 const saved=[{...line('dolce',2),price:1},{...line('custom'),config}];
 const updated=[product('dolce',210050)];
 const restored=restore(saved,updated);
 assert.equal(restored.length,1);
 assert.equal(cartTotal(restored,updated),420100);
 assert.equal(cartTotal(restored,catalogue),418000);
});
test('checkout phone validation and test receipt cannot create payment claims', () => {
 assert.equal(validPhone('+90 555 000 00 00'), true); assert.equal(validPhone('abcdefghij'), false); assert.equal(validPhone('555'), false);
 assert.match(localDate(), /^\d{4}-\d{2}-\d{2}$/);
 const receipt = testReceipt(160000, 1); assert.match(receipt.reference, /^TEST-/); assert.equal(receipt.total, 160000); assert.deepEqual(Object.keys(receipt).sort(), ['quantity','reference','total']);
});
test('TR and EN have identical translation trees', () => {
 const keys = (data, prefix = '') => Object.entries(data).flatMap(([k,v]) => typeof v === 'object' ? keys(v, `${prefix}${k}.`) : `${prefix}${k}`).sort();
 assert.deepEqual(keys(JSON.parse(readFileSync(new URL('../messages/tr.json', import.meta.url)))), keys(JSON.parse(readFileSync(new URL('../messages/en.json', import.meta.url)))));
});
test('all four main boxes keep their own prices, quantities and notes on reload',()=>{
 const items=mains.map((p,i)=>line(p.id,i+1,'Hediye '+i));
 const saved=restore(items);
 assert.deepEqual(saved,items);
 assert.deepEqual(saved.map(i=>cartTotal([i],catalogue)),[190000,418000,583500,1156000]);
 assert.equal(cartTotal(saved,catalogue),2347500);
});
test('panel flavours keep translations, photos and allergens without leaking between boxes',()=>{
 const {readFlavors,flavorName}=require(join(folder,'product-flavors.js'));
 const image='showcase/flavors/cocoa.webp';
 const a=readFlavors([{name:{tr:' Kakao ',en:'Cocoa'},note:{tr:'Bitter'},image,allergens:['milk','milk','unknown']},null,{name:{tr:''}}]);
 const b=readFlavors([{name:{tr:'Çilek'},image:'invalid'}]);
 assert.equal(a.length,1);
 assert.equal(flavorName(a[0],'en'),'Cocoa');
 assert.equal(flavorName(a[0],'tr'),'Kakao');
 assert.equal(a[0].image,image);
 assert.equal(a[0].note.tr,'Bitter');
 assert.deepEqual(a[0].allergens,['milk']);
 assert.equal(flavorName(b[0],'en'),'Çilek');
 assert.equal(b[0].image,null);
 assert.deepEqual(b[0].allergens,[]);
});
test('sets require available parts and count repeated extras without false discounts',()=>{
 for(const id of ['flowers','fiesta']){
  assert.equal(setAsProduct(giftSet,catalogue.filter(p=>p.id!==id)),null);
  assert.equal(setAsProduct(giftSet,catalogue.map(p=>p.id===id?{...p,price:null}:p)),null);
 }
 const set={...giftSet,price:195000,items:[{addonId:'candle',quantity:2}]};
 assert.equal(setPartsTotal(set,catalogue),195000);
 assert.equal(setSaving(set,catalogue),null);
 assert.equal(setAsProduct(set,catalogue).compareAtPrice,null);
});
test('coupons respect minimums and cannot exceed the remaining total after pickup discount',()=>{
 const coupon={kind:'percent',value:10,minimum:190000};
 assert.equal(couponDiscount(coupon,189999),0);
 assert.equal(couponDiscount(coupon,190000),19000);
 assert.equal(couponDiscount({...coupon,kind:'fixed',value:200000},190000,10000),180000);
 assert.equal(couponDiscount(null,190000),0);
});
test('database catalogue products keep their live prices and survive restored carts', () => {
 const product={id:'p_database',slug:'yeni-urun',kind:'gift',price:129950,image:null,gallery:[],occasion:null,size:null};
 const item={key:'db',productId:product.id,quantity:2,message:''};
 assert.deepEqual(parseCart(JSON.stringify([item]),[product]),[item]);
 assert.equal(cartTotal([item],[product]),259900);
 assert.deepEqual(parseCart(JSON.stringify([item]),[]),[]);
});
test('product input accepts Turkish price notation and creates stable Turkish slugs', () => {
 const {productSlug,productPrice}=require(join(folder,'product-input.js'));
 assert.equal(productSlug('Çilekli Özel Hediye & Işık'),'cilekli-ozel-hediye-isik');
 assert.equal(productPrice('1299,50'),129950);
 for(const input of ['-1','1.999','1e3','Infinity','']) assert.equal(productPrice(input),null);
});

test('product and set images follow the current catalogue without a logo fallback',()=>{
 const set=setAsProduct(giftSet,catalogue);
 assert.equal(itemImage(line(set.id),[set]),'fiesta.webp');
 assert.equal(itemImage(line('balloon'),catalogue),'balloon.webp');
 assert.equal(itemImage(line('fiesta'),[{...mains[0],image:null}]),null);
 assert.equal(itemImage(line('removed'),catalogue),null);
});
test('delivery selection restores only a currently enabled area and resets stale choices',()=>{
 const {deliverySelection}=require(join(folder,'delivery.js'));
 const areas=[{id:'one',city:'Adana',district:'Seyhan',neighborhood:'Alidede'}];
 assert.deepEqual(deliverySelection(JSON.stringify({areaId:'one',city:'İstanbul',district:'wrong'}),areas),{city:'Adana',district:'Seyhan',areaId:'one'});
 assert.deepEqual(deliverySelection(JSON.stringify({areaId:'disabled'}),areas),{city:'Adana',district:'',areaId:''});
 assert.deepEqual(deliverySelection(JSON.stringify({city:'Adana',district:'Seyhan',areaId:''}),areas),{city:'Adana',district:'Seyhan',areaId:''});
 assert.deepEqual(deliverySelection('{broken',areas),{city:'Adana',district:'',areaId:''});
});

test('street names are required without rejecting short numbered streets',()=>{
 const {validStreet}=require(join(folder,'delivery.js'));
 assert.equal(validStreet('80. Sokak'),true);assert.equal(validStreet('  '),false);assert.equal(validStreet('A'),false);assert.equal(validStreet('x'.repeat(401)),false);
});

test('pickup has one fixed discount per order and never a negative payable total',()=>{
 const {pickupDiscount,payableTotal,deliverySelection}=require(join(folder,'delivery.js'));
 assert.equal(pickupDiscount(83000,true,10000),10000);assert.equal(payableTotal(83000,true,10000),73000);assert.equal(payableTotal(83000,true,0),83000);
 assert.equal(payableTotal(83000,false,10000),83000);assert.equal(payableTotal(5000,true,10000),0);assert.equal(pickupDiscount(0,true,10000),0);
 assert.equal(deliverySelection(JSON.stringify({fulfillment:'pickup'}),[]).fulfillment,'pickup');
});

test('tracking credentials require both a reference and a random private code',()=>{
 const {trackingCredentials,isTrackedOrder}=require(join(folder,'tracking.js'));
 const code='11111111-1111-4111-8111-111111111111';
 assert.equal(trackingCredentials('TEST-12',code),true);
 assert.equal(trackingCredentials('#12',code),true);
 assert.equal(trackingCredentials('TEST-12',''),false);
 assert.equal(trackingCredentials('customer@example.com',code),false);
 assert.equal(trackingCredentials('TEST-12','guessable'),false);
 assert.equal(isTrackedOrder({status:'delivered'}),false);
});

test('order action choices preserve payment gates and collection route',()=>{
 const {nextOrderStatuses}=require(join(folder,'order-workflow.js'));
 const cod={payment_method:'cod',payment_status:'unpaid',status:'pending_payment',fulfillment_method:'delivery',is_test:false};
 const staff={manage:true,cancel:false};
 assert.deepEqual(nextOrderStatuses(cod,staff),['confirmed']);
 assert.deepEqual(nextOrderStatuses({...cod,is_test:true},staff),[]);
 assert.deepEqual(nextOrderStatuses({...cod,status:'preparing'},staff),['out_for_delivery']);
 assert.deepEqual(nextOrderStatuses({...cod,status:'preparing',fulfillment_method:'pickup'},staff),[]);
 assert.deepEqual(nextOrderStatuses({...cod,status:'out_for_delivery'},staff),[]);
 const base={status:'preparing',payment_status:'paid',is_test:false,fulfillment_method:'delivery'};
 assert.deepEqual(nextOrderStatuses(base,{manage:true,cancel:false}),['out_for_delivery']);
 assert.deepEqual(nextOrderStatuses({...base,fulfillment_method:'pickup'},{manage:true,cancel:false}),['delivered']);
 assert.deepEqual(nextOrderStatuses({...base,payment_status:'unpaid'},{manage:true,cancel:true}),['cancelled']);
 assert.deepEqual(nextOrderStatuses({...base,is_test:true},{manage:true,cancel:false}),[]);
 assert.deepEqual(nextOrderStatuses({...base,status:'delivered'},{manage:true,cancel:true}),[]);
 assert.deepEqual(nextOrderStatuses({...base,status:'cancelled'},{manage:true,cancel:true}),[]);
});

test('special day navigation has unique, translated categories and valid banners',()=>{
 const {menuCategories,specialDayCategories,specialDayGroups}=require(join(folder,'menu-categories.js'));
 const {categoryPresentation}=require(join(folder,'category-presentation.js'));
 assert.equal(new Set(menuCategories.map(item=>item.id)).size,menuCategories.length);
 assert.equal(new Set(specialDayCategories.map(item=>item.id)).size,specialDayCategories.length);
 for(const locale of ['tr','en']){
  const messages=JSON.parse(readFileSync(new URL(`../messages/${locale}.json`,import.meta.url),'utf8'));
  for(const group of specialDayGroups)assert.ok(messages.SpecialDays[group.key]);
  for(const category of specialDayCategories){assert.ok(messages.CategoryMenu[category.key]);const view=categoryPresentation(category.id,'');assert.ok(messages.CategoryHero.messages[view.copyKey]);}
 }
 for(const id of ['doktorlar-gunu','hemsireler-gunu','babalar-gunu']) assert.ok(specialDayCategories.some(category=>category.id===id));
});

test('every occasion survives cart restoration and has a translated label and banner',()=>{
 const {categoryPresentation}=require(join(folder,'category-presentation.js'));
 const translations=['tr','en'].map(locale=>JSON.parse(readFileSync(new URL('../messages/'+locale+'.json',import.meta.url),'utf8')));
 assert.equal(occasions.length,23);
 for(const occasion of occasions){
  const item={...line('fiesta',1,'Sevgilerle'),occasion};
  assert.deepEqual(restore([item]),[item]);
  const view=categoryPresentation('',occasion);
  assert.ok(view.theme);
  for(const messages of translations){
   assert.ok(messages.Occasions[occasion]);
   assert.ok(messages.CategoryHero.messages[view.copyKey]);
  }
 }
});
test('personalisation preserves the occasion and the main gift note, charging each extra once',()=>{
 const {personalizationPlan}=require(join(folder,'personalization.js'));
 const plan=(extras,day='doktorlar-gunu',message='İyi ki varsınız')=>personalizationPlan(catalogue,'kaleido',extras,day,message);
 const result=plan(['balloon']);
 assert.equal(result.total,236000);
 assert.deepEqual(result.items.map(i=>i.message),['İyi ki varsınız','']);
 const restored=restore(result.items.map((item,index)=>({...item,key:String(index)})));
 assert.equal(restored.length,2);
 assert.equal(cartTotal(restored,catalogue),236000);
 assert.equal(restored[0].occasion,'doktorlar-gunu');
 assert.equal(plan([],'birthday','x'.repeat(120)).total,194500);
 assert.equal(plan([],'birthday','x'.repeat(121)),null);
 for(const extras of [['balloon','balloon'],['missing'],['unpriced'],['dolce']])assert.equal(plan(extras),null);
 assert.equal(personalizationPlan(catalogue,'missing',[],'birthday',''),null);
 assert.equal(plan([],'unknown'),null);
 assert.deepEqual(restore([{...line('kaleido'),occasion:'unknown'}]),[]);
});
test('mobile gallery single taps advance once and double taps zoom without changing photos',t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const {createGalleryGestures}=require(join(folder,'gallery-gestures.js'));
 let next=0,zoom=1;
 const gestures=createGalleryGestures({next:()=>next++,previous:()=>{},zoom:value=>zoom=value,origin:()=>{},bounds:()=>({left:0,top:0,width:400,height:400})});
 gestures.start([{x:100,y:100}],0);gestures.end([],30);t.mock.timers.tick(281);assert.equal(next,1);
 gestures.start([{x:100,y:100}],500);gestures.end([],530);gestures.start([{x:102,y:101}],660);gestures.end([],690);t.mock.timers.tick(300);
 assert.equal(next,1);assert.equal(zoom,2.4);
 gestures.start([{x:100,y:100}],1200);gestures.end([],1230);gestures.start([{x:101,y:100}],1350);gestures.end([],1380);assert.equal(zoom,1);
 gestures.start([{x:100,y:100}],1700);gestures.end([],1730);gestures.cancel();t.mock.timers.tick(500);assert.equal(next,1);gestures.dispose();
});
test('mobile gallery pinch and pan never advance photos; horizontal swipes advance once',t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const {createGalleryGestures}=require(join(folder,'gallery-gestures.js'));
 let next=0,previous=0,zoom=1,origin={x:50,y:50};
 const gestures=createGalleryGestures({next:()=>next++,previous:()=>previous++,zoom:value=>zoom=value,origin:(x,y)=>origin={x,y},bounds:()=>({left:0,top:0,width:400,height:400})});
 assert.equal(gestures.start([{x:100,y:100},{x:200,y:100}],0),true);
 gestures.move([{x:50,y:100},{x:250,y:100}]);assert.equal(zoom,2);
 gestures.end([{x:250,y:100}],100);gestures.end([],120);t.mock.timers.tick(300);assert.equal(next,0);
 const before=origin.x;gestures.start([{x:200,y:150}],500);gestures.move([{x:250,y:150}]);gestures.end([],550);assert.ok(origin.x<before);assert.equal(next,0);
 gestures.zoomTo(99);assert.equal(zoom,4);gestures.reset();assert.equal(zoom,1);
 gestures.start([{x:200,y:100}],900);gestures.move([{x:90,y:102}]);gestures.end([],950);gestures.end([],960);t.mock.timers.tick(300);assert.equal(next,1);
 gestures.start([{x:90,y:100}],1300);gestures.move([{x:210,y:102}]);gestures.end([],1350);assert.equal(previous,1);
 gestures.start([{x:100,y:100}],1700);assert.equal(gestures.move([{x:104,y:280}]),false);gestures.end([],1750);assert.equal(next,1);assert.equal(previous,1);gestures.dispose();
});

test('password recovery uses fixed destinations and requires matching strong passwords',()=>{
 const {recoveryCallback,recoveryDestination,validNewPassword}=require(join(folder,'password-recovery.js'));
 assert.equal(recoveryDestination('https://evil.example'),'panel');assert.equal(recoveryDestination('account'),'account');
 assert.equal(recoveryCallback('http://192.168.1.29:3001','tr'),'http://192.168.1.29:3001/auth/recovery');
 assert.equal(new URL(recoveryCallback('https://example.com','en')).pathname,'/en/auth/recovery');
 assert.equal(validNewPassword('a'.repeat(12),'a'.repeat(12)),true);assert.equal(validNewPassword('a'.repeat(11),'a'.repeat(11)),false);assert.equal(validNewPassword('a'.repeat(129),'a'.repeat(129)),false);assert.equal(validNewPassword('a'.repeat(12),'b'.repeat(12)),false);
});
test('favourite and recently viewed lists keep only unique, purchasable products',()=>{
 const {parseProductIds,pushRecent}=require(join(folder,'product-lists.js'));
 const catalogue=[{id:'a',price:100},{id:'b',price:200},{id:'draft',price:null}];
 assert.deepEqual(parseProductIds(JSON.stringify(['a','a','gone','draft',7,'b']),catalogue),['a','b']);
 assert.deepEqual(parseProductIds('{bad',catalogue),[]);assert.deepEqual(parseProductIds('{"a":1}',catalogue),[]);assert.deepEqual(parseProductIds(null,catalogue),[]);
 assert.deepEqual(pushRecent(['a','b','c'],'b'),['b','a','c']);
 assert.equal(pushRecent(Array.from({length:8},(_,i)=>`p${i}`),'new').length,8);
});
test('discount labels, best-seller labels and every sort order behave like a shop catalogue',()=>{
 const {discountPercent,productBadges,sortProducts,isRecent}=require(join(folder,'merchandising.js'));
 assert.equal(discountPercent({price:129900,compareAtPrice:149385}),13);
 assert.equal(discountPercent({price:100,compareAtPrice:100}),0);assert.equal(discountPercent({price:100,compareAtPrice:90}),0);assert.equal(discountPercent({price:null,compareAtPrice:500}),0);assert.equal(discountPercent({price:999,compareAtPrice:1000}),1);
 assert.deepEqual(productBadges({price:100,compareAtPrice:200,bestsellerRank:1,isNew:true}),[{kind:'discount',percent:50},{kind:'bestseller'}]);
 assert.deepEqual(productBadges({price:100,bestsellerRank:5,isNew:true}),[{kind:'new'}]);
 const now=Date.parse('2026-12-05T12:00:00Z');assert.equal(isRecent('2026-11-20T00:00:00Z',now),true);assert.equal(isRecent('2026-10-01T00:00:00Z',now),false);assert.equal(isRecent('bad',now),false);assert.equal(isRecent('2026-12-10T00:00:00Z',now),false);
 const list=[{id:'a',price:300,compareAtPrice:null,bestsellerRank:null,createdAt:'2026-10-01'},{id:'b',price:100,compareAtPrice:200,bestsellerRank:2,createdAt:'2026-12-01'},{id:'c',price:null,bestsellerRank:1,createdAt:'2026-12-04'},{id:'d',price:200,compareAtPrice:250,bestsellerRank:1,createdAt:'2026-11-01'}];
 const ids=order=>sortProducts(list,order).map(p=>p.id).join('');
 assert.equal(ids('featured'),'abdc');assert.equal(ids('bestsellers'),'dbac');assert.equal(ids('priceAsc'),'bdac');assert.equal(ids('priceDesc'),'adbc');assert.equal(ids('newest'),'bdac');assert.equal(ids('discount'),'bdac');
 assert.equal(list[0].id,'a');
});

test('VAT, IBAN checks and overdue transfers follow the shop rules',()=>{
 const {vatIncluded,validIban,formatIban,paymentOverdue,validVatRate}=require(join(folder,'payment.js'));
 assert.equal(vatIncluded(11000,10),1000);
 assert.equal(vatIncluded(12000,20),2000);
 assert.equal(vatIncluded(10100,1),100);
 assert.equal(vatIncluded(5000,0),0);
 assert.equal(vatIncluded(5000,101),0);
 assert.ok(validVatRate(20)&&!validVatRate(7.5)&&!validVatRate(-1));
 assert.ok(validIban('tr33 0006 1005 1978 6457 8413 26'));
 assert.ok(!validIban('TR330006100519786457841327'));
 assert.ok(!validIban('DE89370400440532013000'));
 assert.equal(formatIban('tr330006100519786457841326'),'TR33 0006 1005 1978 6457 8413 26');
 const base={payment_method:'transfer',payment_status:'unpaid',status:'draft',payment_due_at:'2026-01-01T10:00:00Z'};
 const now=Date.parse('2026-01-01T11:00:00Z');
 assert.ok(paymentOverdue(base,now));
 assert.ok(!paymentOverdue({...base,payment_status:'paid'},now));
 assert.ok(!paymentOverdue({...base,status:'cancelled'},now));
 assert.ok(!paymentOverdue({...base,payment_method:'cod'},now));
 assert.ok(!paymentOverdue(base,Date.parse('2026-01-01T09:00:00Z')));
});
test('product facts accept only measured values and a confirmed allergen list',()=>{
 const {factsFromForm,readFacts,formatSize,formatWeight}=require(join(folder,'product-facts.js'));
 const form=(fields)=>{const f=new FormData();for(const [k,v] of Object.entries(fields)) f.append(k,v);return f;};
 assert.deepEqual(factsFromForm(form({weight:'1200',boxWeight:'1650',sizeW:'24',sizeL:'24',sizeH:'9,5',storageTr:' Buzdolabında ',allergensChecked:'on',allergen_milk:'contains',allergen_nuts:'traces'})).facts,
  {weight:1200,boxWeight:1650,size:{w:24,l:24,h:9.5},storage:{tr:'Buzdolabında'},allergens:{contains:['milk'],traces:['nuts']}});
 // Without the confirmation nothing is declared, so an untouched form never reads as allergen-free.
 assert.equal(factsFromForm(form({allergen_milk:'contains'})).facts.allergens,undefined);
 assert.deepEqual(factsFromForm(form({allergensChecked:'on'})).facts.allergens,{contains:[],traces:[]});
 assert.equal(factsFromForm(form({boxWeight:'2.5'})).error,'boxWeight');
 assert.equal(factsFromForm(form({sizeW:'20',sizeL:'20'})).error,'size');
 assert.equal(factsFromForm(form({weight:'0'})).error,'weight');
 assert.equal(factsFromForm(form({allergensChecked:'on',allergen_milk:'maybe'})).error,'allergens');
 assert.deepEqual(readFacts({weight:-1,boxWeight:400,servings:4,allergens:{contains:['milk','beer'],traces:['milk','eggs']},extra:1}),{boxWeight:400,allergens:{contains:['milk'],traces:['eggs']}});
 assert.deepEqual(readFacts('x'),{});
 assert.equal(formatSize({w:24,l:24,h:9.5},'tr'),'24 × 24 × 9,5 cm');
 assert.equal(formatWeight(1250,'tr'),'1,25 kg');
 assert.equal(formatWeight(850,'en'),'850 g');
});
test('delivery windows are checked, sorted and close before same-day start',()=>{
 const {checkWindows,readWindows,windowsFromForm,windowOpen,firstDeliveryDate,defaultWindows}=require(join(folder,'delivery-windows.js'));
 assert.deepEqual(checkWindows([{start:'18:00',end:'20:00'},{start:'12:00',end:'15:00'}]).windows.map(w=>w.start),['12:00','18:00']);
 assert.equal(checkWindows([{start:'12:00',end:'15:00'},{start:'14:00',end:'16:00'}]).error,'overlap');
 assert.equal(checkWindows([{start:'15:00',end:'12:00'}]).error,'order');
 assert.equal(checkWindows([{start:'9:00',end:'12:00'}]).error,'format');
 assert.deepEqual(readWindows('x'),defaultWindows);
 assert.deepEqual(readWindows([]),[]);
 const form=new FormData();form.append('windowStart','18:00');form.append('windowEnd','20:00');form.append('windowStart','12:00');form.append('windowEnd','15:00');form.append('windowStart','');form.append('windowEnd','');form.set('cutoff','60');
 assert.deepEqual(windowsFromForm(form),{windows:[{start:'12:00',end:'15:00'},{start:'18:00',end:'20:00'}],cutoff:60});
 // 10:30 in Istanbul (UTC+3) is 07:30 UTC.
 const morning=new Date('2026-12-12T07:30:00Z'),evening=new Date('2026-12-12T16:30:00Z');
 assert.equal(windowOpen({start:'12:00',end:'15:00'},'2026-12-12',60,morning),true);
 assert.equal(windowOpen({start:'12:00',end:'15:00'},'2026-12-12',120,morning),false);
 assert.equal(windowOpen({start:'12:00',end:'15:00'},'2026-12-13',600,evening),true);
 assert.equal(firstDeliveryDate(defaultWindows,60,morning),'2026-12-12');
 assert.equal(firstDeliveryDate(defaultWindows,60,evening),'2026-12-13');
});
test('cookie consent is off until chosen, survives a round trip and expires',()=>{
 const {parseConsent,serializeConsent,allows,consentFromCookies,acceptAll,rejectAll,CONSENT_COOKIE,CONSENT_MAX_AGE}=require(join(folder,'consent.js'));
 const now=Date.UTC(2026,11,13);
 for(const category of ['analytics','marketing']) assert.equal(allows(null,category),false);
 assert.equal(allows(null,'necessary'),true);
 assert.deepEqual(parseConsent(serializeConsent(acceptAll(now)),now),{analytics:true,marketing:true,at:now});
 assert.deepEqual(parseConsent(serializeConsent({analytics:true,marketing:false,at:now}),now),{analytics:true,marketing:false,at:now});
 assert.equal(allows(parseConsent(serializeConsent(rejectAll(now)),now),'analytics'),false);
 for(const bad of ['','1.1.1','2.1.1.'+now,'1.2.0.'+now,'1.1.0.'+(now+3_600_000),'1.1.0.'+(now-CONSENT_MAX_AGE*1000-1),'x.1.1.1',null,undefined]) assert.equal(parseConsent(bad,now),null);
 assert.deepEqual(consentFromCookies(`a=1; ${CONSENT_COOKIE}=${encodeURIComponent(serializeConsent(rejectAll(now)))}; b=2`,now),rejectAll(now));
 assert.equal(consentFromCookies('a=1',now),null);
});
test('every legal page has unique addresses and a translated, well-formed text in both languages',()=>{
 const {legalPages,findLegalPage,readSections,fillLegal,seller}=require(join(folder,'legal-pages.js'));
 const slugs=legalPages.flatMap(page=>[page.slug,page.slugEn]);
 assert.equal(new Set(slugs).size,slugs.length);
 for(const page of legalPages){assert.equal(findLegalPage(page.slug),page);assert.equal(findLegalPage(page.slugEn),page);}
 assert.equal(findLegalPage('missing'),undefined);
 const known=new Set(['seller','brand','address','taxOffice','taxNumber','email','phone','kep','updated','pickup','transferBasis']);
 for(const locale of ['tr','en']){
  const legal=JSON.parse(readFileSync(new URL(`../messages/${locale}.json`,import.meta.url),'utf8')).Legal;
  for(const page of legalPages){
   const text=legal.pages[page.key];
   assert.ok(text?.title&&text.intro,`${locale} ${page.key}`);
   const sections=readSections(text.sections);
   assert.equal(sections.length,text.sections.length,`${locale} ${page.key} has malformed sections`);
   assert.equal(new Set(sections.map(s=>s.id)).size,sections.length);
   for(const piece of [text.intro,...sections.flatMap(s=>s.blocks.flat())]) for(const [,name] of piece.matchAll(/\{(\w+)\}/g)) assert.ok(known.has(name),`${locale} ${page.key}: unknown {${name}}`);
  }
 }
 assert.equal(fillLegal('{seller} · {nope}',{seller:seller.name}),`${seller.name} · {nope}`);
 assert.deepEqual(readSections([{id:'ok',title:'T',blocks:['a',['b']]},{id:'Bad id',title:'T',blocks:[]},{title:'x'}]),[{id:'ok',title:'T',blocks:['a',['b']]}]);
 // The owner's national ID number must never reach the site.
 for(const file of ['messages/tr.json','messages/en.json','src/lib/legal-pages.ts']) assert.ok(!/\b\d{11}\b/.test(readFileSync(new URL(`../${file}`,import.meta.url),'utf8').replace(/\d{12,}/g,'')),file);
});
test('bulk price changes round to whole lira, keep offers honest and never stack campaigns', () => {
 const {adjustPrice, applyDiscount, removeDiscount} = require(join(folder, 'bulk-pricing.js'));
 assert.deepEqual(adjustPrice({price: 125000, compareAt: null}, 'percent', 'up', 10), {price: 137500, compareAt: null});
 assert.deepEqual(adjustPrice({price: 99900, compareAt: null}, 'percent', 'up', 7), {price: 106900, compareAt: null});
 assert.deepEqual(adjustPrice({price: 100000, compareAt: 120000}, 'amount', 'up', 300), {price: 130000, compareAt: null});
 assert.deepEqual(adjustPrice({price: 100000, compareAt: 120000}, 'amount', 'down', 100), {price: 90000, compareAt: 120000});
 assert.equal(adjustPrice({price: 5000, compareAt: null}, 'amount', 'down', 50), null);
 assert.equal(adjustPrice({price: 5000, compareAt: null}, 'percent', 'down', 95), null);
 assert.deepEqual(applyDiscount({price: 140000, compareAt: null}, 20), {price: 112000, compareAt: 140000});
 assert.deepEqual(applyDiscount({price: 112000, compareAt: 140000}, 10), {price: 126000, compareAt: 140000});
 assert.equal(applyDiscount({price: 140000, compareAt: null}, 0), null);
 assert.deepEqual(removeDiscount({price: 112000, compareAt: 140000}), {price: 140000, compareAt: null});
 assert.deepEqual(removeDiscount({price: 112000, compareAt: 90000}), {price: 112000, compareAt: null});
});

test('Combination form keeps units paired and rejects duplicate, self and empty selections',()=>{
 const {readComposition}=require(join(folder,'composition.js'));
 const data=new FormData();
 data.set('id','gift');data.set('kind','gift');data.set('structure','combo');
 assert.equal(readComposition(data),null);
 for(const id of ['fiesta','candle'])data.append('component',id);
 data.append('units','1');data.append('units','2');
 assert.deepEqual(readComposition(data),[{id:'fiesta',quantity:1},{id:'candle',quantity:2}]);
 data.set('id','fiesta');assert.equal(readComposition(data),null);
 data.set('id','gift');data.append('component','candle');data.append('units','1');
 assert.equal(readComposition(data),null);
 data.set('structure','single');assert.deepEqual(readComposition(data),[]);
});

const {layoutNote,templates,savedNote,drawNote}=require(join(folder,'note-layout.js'));
for(const kind of Object.keys(templates))test('Gift note layout: '+kind,()=>{
 const calls=[];
 const ctx={
  save(){},restore(){},translate(x,y){this.x=x;this.y=y},scale(s){this.scaleFactor=s},
  measureText(s){
   const size=parseFloat(this.font.split(' ')[1]),width=Array.from(s).length*size*0.55;
   return {width,actualBoundingBoxLeft:2,actualBoundingBoxRight:width+1,
    actualBoundingBoxAscent:size*(s.includes('İ')?0.9:0.7),actualBoundingBoxDescent:size*0.2};
  },
  fillText(s,x,y){
   const m=this.measureText(s),scale=this.scaleFactor;
   calls.push([s,this.x+scale*(x+(m.actualBoundingBoxRight-m.actualBoundingBoxLeft)/2),
    this.y+scale*(y-m.actualBoundingBoxAscent),this.y+scale*(y+m.actualBoundingBoxDescent)]);
  }
 };
 const short=layoutNote(ctx,kind,'İyi ki varsın');
 const long=layoutNote(ctx,kind,'İyi ki varsın '.repeat(8));
 assert.ok(short.size>long.size);
 for(const text of ['İyi ki\nvarsın','Ş'.repeat(120),'Ö\n'.repeat(59),'İyi ki varsın '.repeat(8)]){
  const result=layoutNote(ctx,kind,text);
  assert.deepEqual(savedNote(JSON.parse(JSON.stringify(result)),text),result);
  assert.equal(savedNote(result,'farklı'),null);
  calls.length=0;
  drawNote(ctx,result,500,100);
  assert.ok(calls.every(([,x])=>x===500));
  assert.ok(Math.abs(calls[0][2]+calls.at(-1)[3]-200)<0.001);
 }
});

test('Two fitting lid lines retain the one-line type size in previews and saved orders',()=>{
 const {layoutNote,savedNote}=require(join(folder,'note-layout.js'));
 const ctx={font:'',measureText(text){return {width:text.length*Number(this.font.match(/(\d+)px/)[1])*0.5}}};
 for(const kind of ['fiesta','dolce','kaleido','palais']){
  const first=layoutNote(ctx,kind,'Canım annem,');
  for(const text of ['Canım annem,\nİyi ki varsın!','İyi ki varsın Ece, nice mutlu yıllara']){
   const layout=layoutNote(ctx,kind,text);
   assert.equal(layout.lines.length,2);
   assert.equal(layout.size,first.size);
   assert.deepEqual(savedNote(layout,text),layout);
  }
  assert.ok(layoutNote(ctx,kind,'Bir\nİki\nÜç').size<first.size);
 }
});

test('Each main product has its own five boxes including sets and separate personalizations',()=>{
 const {remainingBoxes,exceedsLimit}=require(join(folder,'box-limits.js'));
 const set=setAsProduct(giftSet,catalogue);
 const bag=[...catalogue,set];
 const items=[line('fiesta',3),line(set.id,2),line('dolce',5),line('flowers',8)];
 assert.equal(remainingBoxes('fiesta',items,bag),0);
 assert.equal(remainingBoxes(set.id,items,bag,set.id),2);
 assert.equal(remainingBoxes('kaleido',items,bag),5);
 assert.equal(exceedsLimit(items,bag),false);
 assert.equal(exceedsLimit([...items,{...line('fiesta',1,'Ece'),key:'personal'}],bag),true);
 assert.equal(exceedsLimit([...items,line('votre-palais',5)],bag),false);
 assert.equal(exceedsLimit([line('votre-palais',6)],bag),true);
});

test('Packages share each dessert allowance by units, independent of the package price',()=>{
 const {remainingBoxes,exceedsLimit}=require(join(folder,'box-limits.js'));
 const bag=[product('fiesta',200000),product('dolce',210000),
  {...product('joy',350000),mainProductId:'fiesta',dessertCounts:{fiesta:1}},
  {...product('pair',380000),mainProductId:'fiesta',dessertCounts:{fiesta:2}},
  {...product('mixed',410000),dessertCounts:{dolce:1,fiesta:1}}];
 const items=[{productId:'fiesta',quantity:2},{productId:'joy',quantity:1}];
 assert.equal(remainingBoxes('pair',items,bag),1);
 assert.equal(remainingBoxes('dolce',items,bag),5);
 assert.equal(exceedsLimit([...items,{productId:'pair',quantity:1}],bag),false);
 assert.equal(exceedsLimit([...items,{productId:'pair',quantity:1},{productId:'mixed',quantity:1}],bag),true);
});
