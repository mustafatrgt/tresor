import {getLocale,getTranslations,setRequestLocale} from 'next-intl/server';
import {revalidatePath,updateTag} from 'next/cache';
import {redirect} from '@/i18n/panel-navigation';
import {staffSession} from '@/lib/supabase/server';
import {AdminPageHeader} from '@/components/admin/page-header';
import {PACKAGING} from '@/lib/packaging/catalog';
import {adminProductImage} from '@/lib/admin/product-image';
import {StockList} from './stock-list';
import css from './stock.module.css';

export const dynamic='force-dynamic';

type Stock={tracked:boolean;qty:number;threshold:number;rev:number};
type Entry={seq:number;k:string;reason:string;change:number;balance:number;order_no:number|null;happened:string};
type Panel={rows:Record<string,Stock>|null;history:Entry[]|null};

async function save(form:FormData){
 'use server';
 const session=await staffSession(),locale=await getLocale();
 if(!session?.can('catalog.edit')) throw new Error('Forbidden');
 const number=(key:string)=>{const v=String(form.get(key));return /^\d+$/.test(v)?Number(v):-1;};
 const {error}=await session.client.rpc('store_stock_save',{item:String(form.get('item')),mode:String(form.get('mode')),amount:number('amount'),warning:number('warning'),revision:number('revision')});
 if(!error){updateTag('store-catalog');revalidatePath('/','layout');}
 const result=!error?'saved':error.code==='TR010'?'stale':error.code==='TR009'?'short':'failed';
 redirect({href:'/panel/stok?result='+result,locale});
}

export default async function Inventory({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<{result?:string}>}){
 const {locale}=await params;
 setRequestLocale(locale);
 const session=await staffSession();
 if(!session?.can('catalog.edit'))return redirect({href:'/panel',locale});
 const tr=locale==='tr',t=await getTranslations('Packaging'),shell=await getTranslations('AdminShell');
 const [panel,products]=await Promise.all([session.client.rpc('store_stock_panel'),session.client.from('store_products')
 .select('id,sku,kind,presentation,store_product_media(path,position),store_product_translations(locale,name)').is('deleted_at',null).neq('status','archived').order('sku')]);
 const title=<AdminPageHeader section={shell('groupCatalog')} title={tr?'Stok yönetimi':'Inventory'} intro={tr?'Her kutu için bir ambalaj ve bir çanta kullanılır. Fiesta, Dolce ve Kaleido aynı çantayı paylaşır. Test siparişleri stoktan düşmez.':'Each box uses one package and one bag. Fiesta, Dolce and Kaleido share a bag. Test orders do not consume stock.'}/>;
 if(!panel.data||panel.error||products.error)return <>{title}<p className="notice" role="alert">{tr?'Stok bilgileri yüklenemedi. Veritabanı güncellemesini kontrol edin.':'Stock unavailable. Check the database migration.'}</p></>;
 const {rows,history}=panel.data as unknown as Panel;
 const items=[...PACKAGING.map(p=>({k:'b:'+p.slug,name:t(`items.${p.slug}.name`),sku:t(`items.${p.slug}.kind`),image:null,group:0})),
 ...products.data.map(p=>({k:'p:'+p.id,name:p.store_product_translations.find(x=>x.locale===locale)?.name||p.sku,sku:p.sku,image:adminProductImage(p),group:p.kind==='addon'?1:2}))];
 const reasons:Record<string,string>=tr?{count:'Sayım',add:'Giriş',remove:'Çıkış',unlimited:'Sınırsız',sale:'Sipariş',cancel:'İptal'}:{count:'Count',add:'Receipt',remove:'Removal',unlimited:'Unlimited',sale:'Order',cancel:'Cancellation'};
 const alerts:Record<string,string>=tr?{saved:'Stok güncellendi.',short:'Çıkış adedi mevcut stoktan fazla.',stale:'Stok değişti. Güncel miktarı kontrol edip tekrar deneyin.',failed:'Kaydedilemedi. Değerleri kontrol edin.'}:{saved:'Stock updated.',short:'Insufficient stock.',stale:'Stock changed. Review and retry.',failed:'Check the values and retry.'};
 const {result}=await searchParams;
 return <>{title}
 {result&&Object.hasOwn(alerts,result)&&<p role="status" className={result==='saved'?'admin-flash':'notice'}>{alerts[result]}</p>}
 <StockList items={items.map(i=>({...i,...(rows?.[i.k]??{tracked:false,qty:0,threshold:3,rev:0})}))} save={save}/>
 <section className="admin-card"><header className="admin-card-head"><h2>{tr?'Son 100 stok hareketi':'Last 100 stock movements'}</h2></header>
 {!history?.length&&<p className="admin-muted">{tr?'Henüz stok hareketi yok.':'No movements yet.'}</p>}
 {history?.map(h=><div className={css.log} key={h.seq}><time>{new Date(h.happened).toLocaleString(tr?'tr-TR':'en-GB',{timeZone:'Europe/Istanbul',dateStyle:'short',timeStyle:'short'})}</time>
 <strong>{items.find(i=>i.k===h.k)?.name??h.k}</strong><span>{reasons[h.reason]} {h.order_no&&'#'+h.order_no}</span>
 <span>{h.change>0?'+':''}{h.change} · {tr?'Kalan':'Balance'} {h.balance}</span></div>)}</section></>;
}
