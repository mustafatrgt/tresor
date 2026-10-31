import {getTranslations} from 'next-intl/server';
import {createStoreClient} from '@/lib/supabase/server';
import {money} from '@/lib/catalog';
import {Link} from '@/i18n/navigation';
export async function CustomerAccount({userId,locale}:{userId:string;locale:string}) {
 const c=await getTranslations('Checkout'),t=await getTranslations('Account'),status=await getTranslations('Admin.orderStatus'),client=await createStoreClient();
 if(!client)return null;
 const [orders,addresses,staff]=await Promise.all([
  client.from('store_orders').select('id,number,status,total_cents,is_test,created_at,store_order_items(id,name_snapshot,quantity,line_total_cents)').eq('user_id',userId).order('created_at',{ascending:false}).limit(50),
  client.from('store_addresses').select('id,recipient,phone,street,city,district,neighborhood,building_no,floor,apartment_no').eq('user_id',userId).order('created_at',{ascending:false}).limit(50),
  client.from('store_staff').select('user_id').eq('user_id',userId).eq('active',true).maybeSingle()
 ]);
 return <div className="customer-account">{staff.data&&<Link className="text-link" href="/panel">{t('panel')}</Link>}<section><h2>{t('orders')}</h2><p>{t('orderHint')}</p>{orders.error?<p role="alert">{t('loadError')}</p>:!orders.data?.length?<p className="notice">{t('noOrders')}</p>:<div className="customer-orders">{orders.data.map(order=><article key={order.id}><div className="customer-order-heading"><strong>{order.is_test?'TEST-':'#'}{order.number}</strong><span>{order.is_test?t('testOrder'):status(order.status)}</span></div><p><time dateTime={order.created_at}>{new Intl.DateTimeFormat(locale==='tr'?'tr-TR':'en-GB',{dateStyle:'medium',timeZone:'Europe/Istanbul'}).format(new Date(order.created_at))}</time> · {money(order.total_cents??0,locale)}</p><ul>{order.store_order_items.map(item=><li key={item.id}>{item.quantity} × {item.name_snapshot}</li>)}</ul>{order.is_test&&<small>{t('testNote')}</small>}</article>)}</div>}</section><section><h2>{t('addresses')}</h2><p>{t('addressHint')}</p>{addresses.error?<p role="alert">{t('loadError')}</p>:!addresses.data?.length?<p className="notice">{t('noAddresses')}</p>:<div className="customer-addresses">{addresses.data.map(address=><article key={address.id}><strong>{address.recipient}</strong><p>{address.neighborhood&&<>{address.neighborhood}<br/></>}{address.street}<br/>{address.building_no&&<>{c('buildingNo')}: {address.building_no}<br/></>}{address.floor&&<>{c('floor')}: {address.floor}<br/></>}{address.apartment_no&&<>{c('apartmentNo')}: {address.apartment_no}<br/></>}{address.district}, {address.city}<br/>{address.phone}</p></article>)}</div>}</section><Link className="button" href="/koleksiyonlar">{t('shop')}</Link></div>;
}
