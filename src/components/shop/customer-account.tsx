import {getTranslations} from 'next-intl/server';
import {createStoreClient} from '@/lib/supabase/server';
import {money} from '@/lib/catalog';
import {Link} from '@/i18n/navigation';
import {logout} from '@/app/[locale]/hesabim/actions';
import {AddressCard, AvatarForm, EmailForm, PasswordForm, ProfileForm} from '@/components/shop/account-forms';
import {avatarUrl, initials} from '@/lib/avatar';
export async function CustomerAccount({userId,email,locale}:{userId:string;email:string;locale:string}) {
 const tracking=await getTranslations('Tracking'),pickupText=await getTranslations('Pickup'),t=await getTranslations('Account'),status=await getTranslations('Admin.orderStatus'),client=await createStoreClient();
 if(!client)return null;
 const [orders,addresses,staff,profile]=await Promise.all([
  client.from('store_orders').select('id,number,status,total_cents,discount_cents,fulfillment_method,is_test,created_at,store_order_items(id,name_snapshot,quantity,line_total_cents)').eq('user_id',userId).order('created_at',{ascending:false}).limit(50),
  client.from('store_addresses').select('id,label,recipient,phone,street,city,district,neighborhood,building_no,floor,apartment_no').eq('user_id',userId).order('created_at',{ascending:false}).limit(50),
  client.from('store_staff').select('user_id').eq('user_id',userId).eq('active',true).maybeSingle(),
  client.from('store_profiles').select('full_name,phone,locale,marketing_consent_at,avatar_path').eq('user_id',userId).maybeSingle()
 ]);
 const name=profile.data?.full_name?.trim();
 const sections=[['profile',t('profileTitle')],['orders',t('orders')],['addresses',t('addresses')],['security',t('securityTitle')]] as const;
 return <div className="customer-account">
  <header className="account-hero"><div><p className="account-hello">{name?t('hello',{name}):t('helloAnonymous')}</p><p className="account-email">{email}</p></div><div className="account-hero-actions">{staff.data&&<Link className="button button-outline" href="/panel">{t('panel')}</Link>}<form action={logout}><button className="text-link">{t('logout')}</button></form></div></header>
  <div className="account-layout">
  <nav className="account-nav" aria-label={t('title')}>{sections.map(([id,label])=><a key={id} href={`#${id}`}>{label}</a>)}</nav>
  <div className="account-sections">
  <section id="profile" className="account-section"><h2>{t('profileTitle')}</h2><p className="account-hint">{t('profileHint')}</p><AvatarForm url={avatarUrl(profile.data?.avatar_path)} initials={initials(name??'',email)}/><ProfileForm profile={{fullName:profile.data?.full_name??'',phone:profile.data?.phone??'',language:profile.data?.locale==='en'?'en':locale==='en'?'en':'tr',marketing:!!profile.data?.marketing_consent_at}}/></section>
  <section id="orders" className="account-section"><h2>{t('orders')}</h2><Link href="/siparis-takibi" className="text-link">{tracking('title')} →</Link><p>{t('orderHint')}</p>{orders.error?<p role="alert">{t('loadError')}</p>:!orders.data?.length?<p className="notice">{t('noOrders')} <Link className="text-link" href="/koleksiyonlar">{t('shop')}</Link></p>:<div className="customer-orders">{orders.data.map(order=><article key={order.id}><div className="customer-order-heading"><strong>{order.is_test?'TEST-':'#'}{order.number}</strong><span>{order.is_test?t('testOrder'):status(order.status)}</span></div><p><time dateTime={order.created_at}>{new Intl.DateTimeFormat(locale==='tr'?'tr-TR':'en-GB',{dateStyle:'medium',timeZone:'Europe/Istanbul'}).format(new Date(order.created_at))}</time> · {money(order.total_cents??0,locale)}</p><p>{order.fulfillment_method==='pickup'?pickupText('pickup'):pickupText('delivery')}{order.discount_cents>0&&<> · {pickupText('discount')}: −{money(order.discount_cents,locale)}</>}</p><ul>{order.store_order_items.map(item=><li key={item.id}>{item.quantity} × {item.name_snapshot}</li>)}</ul>{order.is_test&&<small>{t('testNote')}</small>}</article>)}</div>}</section><section id="addresses" className="account-section"><h2>{t('addresses')}</h2><p className="account-hint">{t('addressHint')}</p>{addresses.error?<p role="alert">{t('loadError')}</p>:!addresses.data?.length?<p className="notice">{t('noAddresses')}</p>:<div className="customer-addresses">{addresses.data.map(address=><AddressCard key={address.id} address={address}/>)}</div>}</section>
  <section id="security" className="account-section"><h2>{t('securityTitle')}</h2><div className="account-security"><EmailForm email={email}/><PasswordForm email={email}/></div></section>
  </div></div>
 </div>;
}
