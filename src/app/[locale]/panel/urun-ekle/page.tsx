import {getTranslations,setRequestLocale} from 'next-intl/server';
import {staffSession} from '@/lib/supabase/server';
import {Link,redirect} from '@/i18n/navigation';
import {ProductForm} from '@/components/admin/product-form';
export const dynamic='force-dynamic';
export const metadata={robots:{index:false,follow:false}};
export default async function NewProductPage({params}:{params:Promise<{locale:string}>}) {
 const {locale}=await params;setRequestLocale(locale);const t=await getTranslations('ProductEditor'), session=await staffSession();
 if(!session) return redirect({href:'/panel',locale});
 if(!['owner','admin'].includes(session.role)) return <main id="main" className="container page-section"><h1>{t('title')}</h1><p role="alert">{t('denied')}</p></main>;
 const {data,error}=await session.client.from('store_categories').select('id,name').eq('active',true).order('position');
 if(error) return <main id="main" className="container page-section"><p role="alert">{t('loadError')}</p></main>;
 const categories=(data??[]).map(c=>{const names=c.name as Record<string,string>;return {id:c.id,name:names[locale]??names.tr??c.id};});
 return <main id="main" className="container page-section"><div className="admin-heading"><div><span className="eyebrow">Trésor Atelier</span><h1>{t('title')}</h1><p>{t('intro')}</p></div><Link href="/panel" className="text-link">{t('back')}</Link></div><ProductForm categories={categories}/></main>;
}
