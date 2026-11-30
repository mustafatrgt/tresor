import Image from 'next/image';
import {notFound} from 'next/navigation';
import {getTranslations,setRequestLocale} from 'next-intl/server';
import {Link,redirect} from '@/i18n/navigation';
import {staffSession} from '@/lib/supabase/server';
import {products,productImageUrl} from '@/lib/catalog';
import styles from '@/components/admin/product-media.module.css';
import {ProductMediaForm} from '@/components/admin/product-media-form';
export const dynamic='force-dynamic';
export const metadata={robots:{index:false,follow:false}};
export default async function ProductMediaPage({params}:{params:Promise<{locale:string;id:string}>}){
 const {locale,id}=await params;setRequestLocale(locale);const session=await staffSession();
 if(!session||!['owner','admin'].includes(session.role))return redirect({href:'/panel',locale});
 const t=await getTranslations('ProductMedia');
 const {data:product,error}=await session.client.from('store_products').select('id,slug,presentation,store_product_translations(locale,name),store_product_media(path,position)').eq('id',id).maybeSingle();
 if(error)return <main id="main" className="container page-section"><p role="alert">{t('loadError')}</p></main>;if(!product)notFound();
 const name=product.store_product_translations.find(row=>row.locale===locale)?.name??product.store_product_translations[0]?.name??product.id;
 const media=[...product.store_product_media].sort((a,b)=>a.position-b.position),old=products.find(row=>row.id===id);
 const view=product.presentation&&typeof product.presentation==='object'&&!Array.isArray(product.presentation)?product.presentation:{};
 const fallback=typeof view.image==='string'?view.image:old?.image;
 const images=media.length?media.map(row=>row.path):old?.gallery.length?[...old.gallery]:fallback?[fallback]:[];
 return <main id="main" className={`container page-section ${styles.page}`}><Link href="/panel#products" className="text-link">← {t('back')}</Link><header className={styles.header}><p>{t('title')}</p><h1>{name}</h1></header>{images.length>0&&<section className={styles.current}><h2>{t('current')}</h2><div className={styles.previews}>{images.map((path,index)=><figure key={path}><div className={styles.previewImage}><Image src={productImageUrl(path)} alt={name} fill sizes="160px"/></div><figcaption>{index===0?t('cover'):t('photo',{number:index+1})}</figcaption></figure>)}</div></section>}<ProductMediaForm id={id} expected={media.map(row=>row.path)} hasExisting={images.length>0}/><Link href={`/urun/${product.slug}`} className={`text-link ${styles.viewLink}`}>{t('viewProduct')} →</Link></main>;
}
