import Image from 'next/image';
import {getTranslations} from 'next-intl/server';
import {createStoreClient} from '@/lib/supabase/server';
import {money} from '@/lib/catalog';
import {Link} from '@/i18n/navigation';
import {logout} from '@/app/[locale]/hesabim/actions';
import {AddressCard, AvatarForm, EmailForm, PasswordForm, ProfileForm, type SavedAddress} from '@/components/shop/account-forms';
import {OrderProgress, OrderStatus} from '@/components/shop/order-progress';
import {OrderItems} from '@/components/shop/order-items';
import {orderItemImages} from '@/lib/commerce/order-images';
import {Icon} from '@/components/ui';
import {avatarUrl, initials} from '@/lib/avatar';

export type AccountOrder = {id: string; number: number; status: string; total_cents: number | null; discount_cents: number; fulfillment_method: string; is_test: boolean; created_at: string; store_order_items: {id: string; product_id: string | null; name_snapshot: string; quantity: number; image?: string | null}[]};
export type AccountData = {
  email: string; locale: string; staff: boolean;
  profile: {fullName: string; phone: string; language: 'tr' | 'en'; marketing: boolean; avatar: string | null};
  orders: AccountOrder[] | null; addresses: SavedAddress[] | null;
};
const active = ['pending_payment', 'confirmed', 'preparing', 'out_for_delivery'];

/** Hesap verisini okur; görünüm AccountView'dadır (mobil uygulama aynı veriyi başka arayüzle gösterebilsin). */
export async function CustomerAccount({userId, email, locale}: {userId: string; email: string; locale: string}) {
  const client = await createStoreClient();
  if (!client) return null;
  const [orders, addresses, staff, profile] = await Promise.all([
    client.from('store_orders').select('id,number,status,total_cents,discount_cents,fulfillment_method,is_test,created_at,store_order_items(id,product_id,name_snapshot,quantity)').eq('user_id', userId).order('created_at', {ascending: false}).limit(50),
    client.from('store_addresses').select('id,label,recipient,phone,street,city,district,neighborhood,building_no,floor,apartment_no').eq('user_id', userId).order('created_at', {ascending: false}).limit(50),
    client.from('store_staff').select('user_id').eq('user_id', userId).eq('active', true).maybeSingle(),
    client.from('store_profiles').select('full_name,phone,locale,marketing_consent_at,avatar_path').eq('user_id', userId).maybeSingle()
  ]);
  const imageOf = await orderItemImages().catch(() => () => null);
  return <AccountView data={{
    email, locale, staff: Boolean(staff.data),
    profile: {fullName: profile.data?.full_name ?? '', phone: profile.data?.phone ?? '', language: profile.data?.locale === 'en' ? 'en' : locale === 'en' ? 'en' : 'tr', marketing: Boolean(profile.data?.marketing_consent_at), avatar: avatarUrl(profile.data?.avatar_path)},
    orders: orders.error ? null : orders.data.map(order => ({...order, store_order_items: order.store_order_items.map(item => ({...item, image: imageOf(item.product_id, item.name_snapshot)}))})), addresses: addresses.error ? null : addresses.data
  }}/>;
}

export async function AccountView({data}: {data: AccountData}) {
  const t = await getTranslations('Account'), tracking = await getTranslations('Tracking'), pickup = await getTranslations('Pickup'), favorites = await getTranslations('Favorites');
  const {email, locale, profile, orders, addresses} = data, name = profile.fullName.trim();
  const date = new Intl.DateTimeFormat(locale === 'tr' ? 'tr-TR' : 'en-GB', {dateStyle: 'medium', timeZone: 'Europe/Istanbul'});
  const sections = [['orders', t('orders'), 'bag'], ['addresses', t('addresses'), 'pin'], ['profile', t('profileTitle'), 'label'], ['security', t('securityTitle'), 'lock']] as const;
  const stats = [[orders?.length ?? 0, t('statOrders')], [orders?.filter(order => !order.is_test && active.includes(order.status)).length ?? 0, t('statActive')], [addresses?.length ?? 0, t('statAddresses')]] as const;
  return <div className="customer-account">
    <header className="account-hero">
      <span className="account-avatar" aria-hidden="true">{profile.avatar ? <Image src={profile.avatar} alt="" width={88} height={88}/> : initials(name, email)}</span>
      <div className="account-hero-copy">
        <span className="eyebrow">{t('title')}</span>
        <h1>{name ? t('hello', {name}) : t('helloAnonymous')}</h1>
        <p className="account-email">{email}</p>
      </div>
      <dl className="account-stats">{stats.map(([value, label]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <div className="account-hero-actions">
        {data.staff && <Link className="button button-light" href="/panel">{t('panel')}</Link>}
        <form action={logout}><button className="account-logout">{t('logout')}</button></form>
      </div>
    </header>
    <div className="account-layout">
      <nav className="account-nav" aria-label={t('title')}>
        {sections.map(([id, label, icon]) => <a key={id} href={`#${id}`}><Icon name={icon}/>{label}</a>)}
        <span className="account-nav-rule" aria-hidden="true"/>
        <Link href="/siparis-takibi"><Icon name="clock"/>{tracking('title')}</Link>
        <Link href="/favorilerim"><Icon name="heart"/>{favorites('label')}</Link>
      </nav>
      <div className="account-sections">
        <section id="orders" className="account-section">
          <header className="account-section-head"><div><h2>{t('orders')}</h2><p className="account-hint">{t('orderHint')}</p></div><Link href="/siparis-takibi" className="text-link">{tracking('title')}<Icon name="arrow"/></Link></header>
          {!orders ? <p className="auth-notice auth-notice-error" role="alert">{t('loadError')}</p> : !orders.length
            ? <div className="account-empty"><Icon name="gift"/><p>{t('noOrders')}</p><Link className="button" href="/koleksiyonlar">{t('shop')}<Icon name="arrow"/></Link></div>
            : <div className="account-orders">{orders.map(order => <article key={order.id} className="account-order">
                <header><h3>{order.is_test ? 'TEST-' : '#'}{order.number}</h3><OrderStatus status={order.status} test={order.is_test}/></header>
                <dl className="account-order-meta">
                  <div><dt>{tracking('created')}</dt><dd><time dateTime={order.created_at}>{date.format(new Date(order.created_at))}</time></dd></div>
                  <div><dt>{tracking('total')}</dt><dd>{money(order.total_cents ?? 0, locale)}</dd></div>
                  <div><dt>{tracking('method')}</dt><dd>{order.fulfillment_method === 'pickup' ? tracking('pickup') : tracking('delivery')}</dd></div>
                  {order.discount_cents > 0 && <div><dt>{pickup('discount')}</dt><dd>−{money(order.discount_cents, locale)}</dd></div>}
                </dl>
                {!order.is_test && <OrderProgress status={order.status} method={order.fulfillment_method} compact/>}
                <OrderItems items={order.store_order_items.map(item => ({name: item.name_snapshot, quantity: item.quantity, image: item.image}))}/>
                {order.is_test && <small className="account-order-note">{t('testNote')}</small>}
              </article>)}</div>}
        </section>
        <section id="addresses" className="account-section">
          <header className="account-section-head"><div><h2>{t('addresses')}</h2><p className="account-hint">{t('addressHint')}</p></div></header>
          {!addresses ? <p className="auth-notice auth-notice-error" role="alert">{t('loadError')}</p> : !addresses.length
            ? <div className="account-empty"><Icon name="pin"/><p>{t('noAddresses')}</p></div>
            : <div className="customer-addresses">{addresses.map(address => <AddressCard key={address.id} address={address}/>)}</div>}
        </section>
        <section id="profile" className="account-section">
          <header className="account-section-head"><div><h2>{t('profileTitle')}</h2><p className="account-hint">{t('profileHint')}</p></div></header>
          <AvatarForm url={profile.avatar} initials={initials(name, email)}/>
          <ProfileForm profile={profile}/>
        </section>
        <section id="security" className="account-section">
          <header className="account-section-head"><div><h2>{t('securityTitle')}</h2></div></header>
          <div className="account-security"><EmailForm email={email}/><PasswordForm email={email}/></div>
        </section>
      </div>
    </div>
  </div>;
}
