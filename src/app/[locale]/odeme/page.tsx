import {getTranslations, setRequestLocale} from 'next-intl/server';
import {createStoreClient} from '@/lib/supabase/server';
import {Checkout} from '@/components/shop/checkout';
import {pageMetadata} from '@/lib/seo';
export async function generateMetadata({params}: PageProps<'/[locale]/odeme'>) {const {locale} = await params; const t = await getTranslations({locale, namespace: 'Checkout'}); return pageMetadata(locale, '/odeme', t('label'), t('notice'), undefined, true);}
export default async function CheckoutPage({params}: PageProps<'/[locale]/odeme'>) {const {locale} = await params; setRequestLocale(locale); const t = await getTranslations('Checkout'); const client=await createStoreClient();const user=client?(await client.auth.getUser()).data.user:null;
 const addresses=user&&client?await client.from('store_addresses').select('id,label,recipient,phone,street,city,district,neighborhood,building_no,floor,apartment_no').eq('user_id',user.id).order('created_at',{ascending:false}).limit(50):null;
 return <main id="main" className="container page-section"><div className="page-intro"><span className="eyebrow">{t('label')}</span><h1>{t('title')}</h1></div><Checkout customer={user?.email?{email:user.email,addresses:addresses?.data??[]}:null}/></main>;}
