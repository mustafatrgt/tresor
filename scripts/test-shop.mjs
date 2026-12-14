import assert from 'node:assert/strict';
import {test, after} from 'node:test';
import {mkdtempSync, readFileSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createRequire} from 'node:module';
import ts from 'typescript';
const folder = mkdtempSync(join(tmpdir(), 'tresor-tests-'));
for (const name of ['catalog', 'cart', 'checkout','delivery','menu-categories','category-presentation','personalization','gallery-gestures','password-recovery','product-lists','merchandising','consent','legal-pages']) {
 const code = readFileSync(new URL(`../src/lib/${name}.ts`, import.meta.url), 'utf8');
 writeFileSync(join(folder, `${name}.js`), ts.transpileModule(code, {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022}}).outputText);
}
writeFileSync(join(folder, 'product-input.js'), ts.transpileModule(readFileSync(new URL('../src/lib/commerce/product-input.ts', import.meta.url), 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022}}).outputText);
for(const name of ['order-display','tracking','order-workflow','payment','product-facts','delivery-windows','bulk-pricing']) {
 const code=readFileSync(new URL(`../src/lib/commerce/${name}.ts`,import.meta.url),'utf8');
 writeFileSync(join(folder,`${name}.js`),ts.transpileModule(code,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText);
}
const require = createRequire(import.meta.url);
const {configPrice, validConfig} = require(join(folder, 'catalog.js'));
const {parseCart, cartTotal, itemImage} = require(join(folder, 'cart.js'));
const {validPhone, localDate, testReceipt} = require(join(folder, 'checkout.js'));
const config = {occasion: 'teachers', color: 'green', size: 'medium', contents: ['macarons', 'flowers'], message: 'Teşekkürler'};
after(() => rmSync(folder, {recursive: true}));
test('custom pricing uses integer cents and includes every selected content', () => {assert.equal(configPrice(config), 160000); assert.equal(cartTotal([{productId:'custom', config, quantity: 2}]), 320000);});
test('invalid quantities and stale products never enter the restored bag', () => {
 const valid = {key:'one', productId:'teacher', quantity:2, message:''};
 const data = [valid, {...valid, quantity:-1}, {...valid, quantity:1.5}, {...valid, quantity:21}, {...valid, productId:'missing'}, {...valid, config}, {...valid, message:'x'.repeat(121)}];
 assert.deepEqual(parseCart(JSON.stringify(data)), [valid]);
 assert.deepEqual(parseCart('{broken'), []);
 assert.deepEqual(parseCart('{"not":"array"}'), []);
});
test('custom box capacity, duplicates and unknown selections are rejected', () => {
 assert.equal(validConfig(config), true);
 for (const invalid of [{...config, contents:[]}, {...config, contents:['macarons','macarons']}, {...config, contents:['missing']}, {...config, size:'small', contents:['macarons','flowers','rose']}, {...config, size:'missing'}, {...config, occasion:'missing'}]) assert.equal(validConfig(invalid), false);
});
test('saved custom bags are recalculated rather than trusting a stored price', () => {
 const item = {key:'custom', productId:'custom', quantity:1, message:'', config, price:1};
 const restored = parseCart(JSON.stringify([item])); assert.equal(cartTotal(restored), 160000);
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
test('Base Cheesecake is one assorted box priced at 1945 TRY with eight distinct flavours', () => {
 const {getProduct, cheesecakeFlavors} = require(join(folder, 'catalog.js'));
 const cheesecake = getProduct('base-cheesecake');
 assert.equal(cheesecake.kind, 'standard');
 assert.equal(cheesecake.price, 194500);
 assert.equal(cheesecakeFlavors.length, 8);
 assert.equal(new Set(cheesecakeFlavors).size, 8);
 const item = {key:'cheesecake', productId:'baseCheesecake', quantity:2, message:''};
 assert.deepEqual(parseCart(JSON.stringify([item])), [item]);
 assert.equal(cartTotal([item]), 389000);
});
test('standard products keep their own flavour lists and specifications', () => {
 const {getProduct, waffleTacoFlavors} = require(join(folder, 'catalog.js'));
 const waffle = getProduct('waffle-taco');
 const cheesecake = getProduct('base-cheesecake');
 assert.equal(waffle.kind, 'standard');
 assert.equal(waffle.price, 224500);
 const waffleItem = {key:'waffle', productId:'waffleTaco', quantity:2, message:''};
 assert.deepEqual(parseCart(JSON.stringify([waffleItem])), [waffleItem]);
 assert.equal(cartTotal([waffleItem]), 449000);
 assert.equal(waffle.details.namespace, 'WaffleTaco');
 assert.equal(cheesecake.details.namespace, 'Cheesecake');
 assert.equal(waffleTacoFlavors.length, 8);
 assert.equal(new Set(waffleTacoFlavors).size, 8);
 const tr = JSON.parse(readFileSync(new URL('../messages/tr.json', import.meta.url)));
 assert.equal(tr.WaffleTaco.weightValue, '1100–1350 g');
 assert.equal(tr.Cheesecake.weightValue, '1400–1750 g');
 assert.match(tr.WaffleTaco.flavors.bounty.description, /altın çilek/);
});
test('San Sebastian Magnum preserves its eight flavours, box price and own specifications', () => {
 const {getProduct, sanSebastianFlavors} = require(join(folder, 'catalog.js'));
 const product = getProduct('san-sebastian-magnum');
 assert.equal(product.price, 289000);
 assert.equal(product.details.namespace, 'SanSebastianMagnum');
 assert.equal(sanSebastianFlavors.length, 8);
 assert.equal(new Set(sanSebastianFlavors).size, 8);
 assert.equal(product.details.specs.includes('servings'), false);
 const item = {key:'san-sebastian', productId:'sanSebastianMagnum', quantity:2, message:''};
 assert.deepEqual(parseCart(JSON.stringify([item])), [item]);
 assert.equal(cartTotal([item]), 578000);
 const tr = JSON.parse(readFileSync(new URL('../messages/tr.json', import.meta.url)));
 assert.equal(tr.SanSebastianMagnum.weightValue, '1800–2100 g');
 assert.equal(tr.SanSebastianMagnum.flavors.lotus.description, 'Karamelli çikolata');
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

test('missing product photos stay empty instead of being replaced by the brand logo',()=>{
 assert.equal(itemImage({productId:'magnoliaPistachioRaspberry'}),null);
 assert.equal(itemImage({productId:'redHeartBalloon'}),'red-heart-balloon.webp');
 assert.equal(itemImage({productId:'custom',config}),'box-teachers.webp');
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

test('every builder occasion validates, restores and has a translated label and banner',()=>{
 const {occasions,validConfig,configImage}=require(join(folder,'catalog.js'));
 const {categoryPresentation}=require(join(folder,'category-presentation.js'));
 assert.equal(occasions.length,23);
 for(const day of occasions){
  const box={...config,occasion:day};assert.equal(validConfig(box),true);
  assert.equal(parseCart(JSON.stringify([{key:day,productId:'custom',quantity:1,message:'',config:box}]))[0].config.occasion,day);
  assert.ok(configImage(box));
  for(const locale of ['tr','en']){const messages=JSON.parse(readFileSync(new URL(`../messages/${locale}.json`,import.meta.url),'utf8'));assert.ok(messages.Occasions[day]);const view=categoryPresentation('',day);assert.ok(view.theme);assert.ok(messages.CategoryHero.messages[view.copyKey]);}
 }
});

test('product personalisation charges only live products and preserves occasion and note',()=>{
 const {personalizationPlan}=require(join(folder,'personalization.js'));
 const {products}=require(join(folder,'catalog.js'));
 const catalogue=products.map(product=>product.id==='redHeartBalloon'?{...product,categoryIds:['ucan-balon']}:product);
 const plan=personalizationPlan(catalogue,'baseCheesecake',['redHeartBalloon'],'doktorlar-gunu','İyi ki varsınız');
 assert.equal(plan.total,194500+41500);assert.equal(plan.items.length,2);
 assert.equal(plan.items[0].message,'İyi ki varsınız');assert.equal(plan.items[1].message,'');
 const restored=parseCart(JSON.stringify(plan.items.map((item,index)=>({...item,key:String(index)}))),catalogue);
 assert.equal(restored.length,2);assert.equal(cartTotal(restored,catalogue),236000);assert.equal(restored[0].occasion,'doktorlar-gunu');
 assert.equal(personalizationPlan(catalogue,'baseCheesecake',[],'birthday','').total,194500);
 for(const extras of [['redHeartBalloon','redHeartBalloon'],['missing'],['teacher']])assert.equal(personalizationPlan(catalogue,'baseCheesecake',extras,'birthday',''),null);
 assert.equal(personalizationPlan(catalogue,'teacher',[],'birthday',''),null);
 assert.equal(personalizationPlan(catalogue,'baseCheesecake',[],'unknown',''),null);
 assert.equal(parseCart(JSON.stringify([{key:'x',productId:'baseCheesecake',quantity:1,message:'',occasion:'unknown'}]),catalogue).length,0);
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
