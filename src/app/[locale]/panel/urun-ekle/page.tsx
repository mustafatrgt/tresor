import {getTranslations,setRequestLocale} from 'next-intl/server';
import {staffSession} from '@/lib/supabase/server';
import {Link,redirect} from '@/i18n/panel-navigation';
import {ProductForm} from '@/components/admin/product-form';
import {AdminPageHeader} from '@/components/admin/page-header';
export const dynamic='force-dynamic';
export const metadata={robots:{index:false,follow:false}};
export default async function NewProductPage({params}:{params:Promise<{locale:string}>}) {
 const {locale}=await params;setRequestLocale(locale);const t=await getTranslations('ProductEditor'), s=await getTranslations('AdminShell'), session=await staffSession();
 if(!session) return redirect({href:'/panel',locale});
 if(!session.can('catalog.edit')) return <><AdminPageHeader title={t('title')}/><p className="notice" role="alert">{t('denied')}</p></>;
 const {data,error}=await session.client.from('store_categories').select('id,name').eq('active',true).order('position');
 const options=await session.client.rpc('store_composition_options',{target:''});
 if(error||!options.data) return <><AdminPageHeader title={t('title')}/><p className="notice" role="alert">{t('loadError')}</p></>;
 const categories=(data??[]).map(c=>{const names=c.name as Record<string,string>;return {id:c.id,name:names[locale]??names.tr??c.id};});
 return <><AdminPageHeader section={s('groupCatalog')} title={t('title')} intro={t('intro')} actions={<Link href="/panel/urunler" className="button button-outline">{s('products')}</Link>}/><ProductForm options={options.data} categories={categories}/></>;
}
