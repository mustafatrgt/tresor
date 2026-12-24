import {getTranslations, setRequestLocale} from 'next-intl/server';
import {createStoreClient} from '@/lib/supabase/server';
import {Checkout} from '@/components/shop/checkout';
import {pageMetadata} from '@/lib/seo';
import {bankAccounts, localized, storeSettings} from '@/lib/settings';
import {Link} from '@/i18n/navigation';
import {readCutoff, readWindows} from '@/lib/commerce/delivery-windows';
export async function generateMetadata({params}: PageProps<'/[locale]/odeme'>) {const {locale} = await params; const t = await getTranslations({locale, namespace: 'Checkout'}); return pageMetadata(locale, '/odeme', t('label'), t('title'), undefined, true);}
export default async function CheckoutPage({params}: PageProps<'/[locale]/odeme'>) {const {locale} = await params; setRequestLocale(locale); const t = await getTranslations('Checkout'); const client=await createStoreClient();const user=client?(await client.auth.getUser()).data.user:null;
 const addresses=user&&client?await client.from('store_addresses').select('id,label,recipient,phone,street,city,district,neighborhood,building_no,floor,apartment_no').eq('user_id',user.id).order('created_at',{ascending:false}).limit(50):null;
 const settings=await storeSettings();
 const accounts=bankAccounts(settings);
 // Mirrors the database rule: a method is offered only when it is switched on (and transfers have an account).
 // Card on delivery is for signed-in customers only (the database refuses guests); guests are told to sign in.
 const payment={live:settings.sales_live,transfer:settings.sales_live&&settings.transfer_enabled&&accounts.length?{accounts,hours:settings.transfer_hours,note:localized(settings,'transfer_note',locale)}:null,cod:settings.sales_live&&settings.cod_enabled&&user?{note:localized(settings,'cod_note',locale)}:null,codSignIn:settings.sales_live&&settings.cod_enabled&&!user};
 return <main id="main" className="container page-section"><div className="page-intro"><span className="eyebrow">{t('label')}</span><h1>{t('title')}</h1></div>{settings.orders_open?<Checkout customer={user?.email?{email:user.email,addresses:addresses?.data??[]}:null} payment={payment} hours={{windows:readWindows(settings.delivery_windows),cutoff:readCutoff(settings.delivery_cutoff_minutes)}}/>:<div className="orders-paused" role="status"><h2>{t('pausedTitle')}</h2><p>{localized(settings,'orders_closed_message',locale)||t('pausedMessage')}</p><Link href="/koleksiyonlar" className="button button-outline">{t('pausedBrowse')}</Link></div>}</main>;}
