import {BoxNote} from '@/components/admin/box-note';
import {BoxBatch} from '@/components/admin/box-batch';
import {PalaisPrints} from '@/components/admin/palais-prints';
import {NoteProof} from '@/components/shop/note-proof';
import {boxKind} from '@/components/shop/box-kind';
import {OrderStatusForm} from '@/components/admin/order-status-form';
import {notFound} from 'next/navigation';
import {getTranslations,setRequestLocale} from 'next-intl/server';
import {Link,redirect} from '@/i18n/panel-navigation';
import {staffSession} from '@/lib/supabase/server';
import {money,validConfig,occasions} from '@/lib/catalog';
import {orderAddress,orderDate} from '@/lib/commerce/order-display';
import {formatWindow,parseWindowKey} from '@/lib/commerce/delivery-windows';
import {AdminPageHeader} from '@/components/admin/page-header';
import {AdminIcon,type AdminIconName} from '@/components/admin/admin-nav';
import {OrderPayment} from '@/components/admin/order-payment';
import {paymentOverdue, vatIncluded} from '@/lib/commerce/payment';
import {validOrderSource} from '@/lib/order-source';
import {categoryTitle} from '@/components/shop/category-hero';
export const dynamic='force-dynamic';
export const metadata={robots:{index:false,follow:false}};

const stepIcon: Record<string, AdminIconName> = {pending_payment: 'payments', confirmed: 'check', preparing: 'products', out_for_delivery: 'delivery', delivered: 'flag', cancelled: 'close', draft: 'edit'};
/** Turkish mobile numbers as typed at checkout (0555…, 555…, +90…) to the international form wa.me expects. */
function whatsappNumber(phone: string) {
  const digits = phone.replace(/\D/g, '');
  if (/^90\d{10}$/.test(digits)) return digits;
  if (/^0\d{10}$/.test(digits)) return `9${digits}`;
  if (/^\d{10}$/.test(digits)) return `90${digits}`;
  return null;
}

export default async function OrderDetail({params}:{params:Promise<{locale:string;id:string}>}){
  const {locale,id}=await params;setRequestLocale(locale);const session=await staffSession();if(!session?.can('orders.view')) return redirect({href:'/panel',locale});
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) notFound();
  const t=await getTranslations('OrderAdmin'),d=await getTranslations('OrderAdmin.view'),l=await getTranslations('OrderAdmin.list'),a=await getTranslations('Admin'),w=await getTranslations('OrderWorkflow'),pickup=await getTranslations('Pickup'),b=await getTranslations('Builder'),s=await getTranslations('Shop'),o=await getTranslations('Occasions');
  const [orderResult,itemResult,eventResult,sourceResult,notes]=await Promise.all([
    session.client.from('store_orders').select('id,number,status,payment_status,subtotal_cents,discount_cents,delivery_cents,total_cents,email,delivery_address,fulfillment_method,is_test,created_at,gift_message,payment_method,payment_due_at,paid_at').eq('id',id).maybeSingle(),
    session.client.from('store_order_items').select('id,product_id,name_snapshot,quantity,unit_price_cents,line_total_cents,configuration,vat_rate').eq('order_id',id)
      .order('cart_position', {ascending:true, nullsFirst:false}).order('id'),
    session.client.from('store_order_events').select('id,status,note,created_at').eq('order_id',id).order('created_at'),
    // Read on its own so the page still opens before the order-source migration is applied.
    session.client.from('store_orders').select('source_occasion').eq('id',id).maybeSingle(),
    session.client.rpc('store_box_note_history',{p_order:id})]);
  if(orderResult.error||itemResult.error||eventResult.error) return <><Link href="/panel/siparisler" className="text-link">← {t('title')}</Link><p className="notice" role="alert">{t('loadError')}</p></>;
  const order=orderResult.data;if(!order) notFound();
  const p=await getTranslations('OrderPayment'),when=(value:string|null)=>value?orderDate(value,locale):null;
  const method=order.payment_method==='transfer'||order.payment_method==='cod'?order.payment_method:null;
  // VAT inside the item prices, per rate, after the order's discount is spread across the items.
  const share=order.subtotal_cents>0?(order.subtotal_cents-order.discount_cents)/order.subtotal_cents:0;
  const vatByRate=[...itemResult.data.reduce((map,item)=>item.vat_rate===null?map:map.set(item.vat_rate,(map.get(item.vat_rate)??0)+vatIncluded(Math.round((item.line_total_cents??0)*share),item.vat_rate)),new Map<number,number>())].sort((x,y)=>x[0]-y[0]);
  const address=orderAddress(order.delivery_address),isPickup=order.fulfillment_method==='pickup',name=address.name||order.email;
  const statusLabel=(status:string)=>isPickup&&status==='delivered'?w('collected'):a.has(`orderStatus.${status}`)?a(`orderStatus.${status}`):t('event');

  // Progress: the normal path for this kind of order, each step stamped with when it was reached.
  const flow=isPickup?['pending_payment','confirmed','preparing','delivered']:['pending_payment','confirmed','preparing','out_for_delivery','delivered'];
  const reachedAt=(status:string)=>eventResult.data.findLast(event=>event.status===status)?.created_at??(status==='pending_payment'?order.created_at:null);
  const current=order.status==='cancelled'?Math.max(-1,...flow.map((status,i)=>reachedAt(status)?i:-1)):flow.indexOf(order.status);
  const stepTime=new Intl.DateTimeFormat(locale,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Istanbul'});

  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul'}).format(new Date());
  const next=new Date(`${today}T00:00:00Z`);next.setUTCDate(next.getUTCDate()+1);
  const validDate=/^\d{4}-\d{2}-\d{2}$/.test(address.date);
  const longDate=validDate?new Intl.DateTimeFormat(locale,{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(`${address.date}T00:00:00Z`)):'';
  const relative=address.date===today?l('today'):address.date===next.toISOString().slice(0,10)?l('tomorrow'):'';
  const window=parseWindowKey(address.window);
  const whatsapp=address.phone?whatsappNumber(address.phone):null;
  const sourceId=sourceResult.data?.source_occasion;
  const source=validOrderSource(sourceId)?{id:sourceId,name:await categoryTitle(sourceId)}:null;
  const printItems=itemResult.data.map(item=>{
    const config=item.configuration&&typeof item.configuration==='object'&&!Array.isArray(item.configuration)?item.configuration:{};
    const kind=boxKind(typeof config.dessertId==='string'?config.dessertId:item.product_id??'');
    const boxCount=item.quantity*(typeof config.dessertUnits==='number'?config.dessertUnits:1);
    return {...item,kind,boxCount} as const;
  });
  const boxes=printItems.flatMap((item,index,items)=>{
    const kind=item.kind;
    if(!kind)return [];
    const first=1+items.slice(0,index).reduce((sum,line)=>sum+(line.kind?line.boxCount:0),0);
    const c=item.configuration&&typeof item.configuration==='object'&&!Array.isArray(item.configuration)?item.configuration:{};
    const original=typeof c.message==='string'?c.message:'';
    return Array.from({length:item.boxCount},(_,index)=>{
      const copy=index+1;
      const history=(notes.data??[]).filter(h=>h.item_id===item.id&&h.copy_no===copy);
      return {kind,first:first+index,id:item.id,copy,quantity:1,original,history,
        message:history[0]?.message??original,snapshot:history.length?undefined:c.noteLayout,
        photos:kind==='palais'&&typeof c.photoKey==='string'} as const;
    });
  });
  const pieces=itemResult.data.reduce((sum,item)=>sum+item.quantity,0);

  return <>
    <AdminPageHeader section={<Link href="/panel/siparisler">← {t('title')}</Link>}
      title={<>{t('order')} {order.is_test?'TEST-':'#'}{order.number}</>}
      intro={<span className="od-intro"><span><AdminIcon name="clock"/><time dateTime={order.created_at}>{orderDate(order.created_at,locale)}</time></span><span><AdminIcon name={isPickup?'store':'delivery'}/>{isPickup?l('pickup'):d('homeDelivery')}</span><span><AdminIcon name="products"/>{d('pieces',{count:pieces})}</span>{source&&<span className="od-source" title={d('sourceNote')}><AdminIcon name="calendar"/>{d('sourcePage',{name:source.name})}</span>}</span>}
      actions={<span className={`order-state order-state-${order.status} od-state`}><AdminIcon name={stepIcon[order.status]??'orders'}/>{statusLabel(order.status)}</span>}/>
    {order.is_test&&<p className="od-test"><AdminIcon name="alert"/>{t('testDetail')}</p>}

    <section className="admin-card od-progress" data-cancelled={order.status==='cancelled'||undefined} aria-label={d('progress')}>
      <ol>{flow.map((status,i)=>{const time=i<=current?reachedAt(status):null;const state=i<current?'done':i===current?(order.status==='cancelled'?'done':'current'):'todo';
        return <li key={status} data-state={state} aria-current={state==='current'?'step':undefined}>
          <span className="od-step-icon"><AdminIcon name={state==='done'?'check':stepIcon[status]}/></span>
          <span className="od-step-text"><strong>{statusLabel(status)}</strong><small>{time?stepTime.format(new Date(time)):state==='current'?d('now'):d('waiting')}</small></span>
        </li>;})}</ol>
      {order.status==='cancelled'&&<p className="od-cancelled"><AdminIcon name="close"/>{d('cancelled',{date:reachedAt('cancelled')?stepTime.format(new Date(reachedAt('cancelled')!)):'—'})}</p>}
    </section>

    <div className="od-layout">
      <div className="od-main">
        <section className="order-detail-card od-card" aria-labelledby="od-items">
          <h2 id="od-items"><AdminIcon name="sets"/>{t('items')}<span className="od-count">{d('itemCount',{count:itemResult.data.length})}</span></h2>
          {notes.error?<p role="alert">{locale==='tr'?'Not geçmişi yüklenemedi. Eski notların basılmasını önlemek için not baskısı durduruldu. Sayfayı yenileyin.':'Note history unavailable. Refresh before printing notes.'}</p>:<>
          <BoxBatch palais={false} items={boxes.filter(line=>line.kind!=='palais')}/>
          <BoxBatch palais items={boxes.filter(line=>line.kind==='palais')}/>
          </>}
          <div className="od-items">{printItems.map(item=>{const config=item.configuration&&typeof item.configuration==='object'&&!Array.isArray(item.configuration)?item.configuration:{};
            const box=validConfig(config.box)?config.box:null;const occasion=typeof config.occasion==='string'&&occasions.includes(config.occasion as typeof occasions[number])?config.occasion:null;
            const copies=boxes.filter(entry=>entry.id===item.id);
            const first=copies[0]?.first;
            return <article key={item.id}>
              <span className="od-item-icon" aria-hidden="true"><AdminIcon name={box?'sets':'products'}/>{item.quantity>1&&<b>{item.quantity}×</b>}</span>
              <div className="od-item-body">
                {first!==undefined&&<small>{locale==='tr'?'Kutu':'Box'} {first}{item.quantity>1?'–'+(first+item.quantity-1):''}</small>}
                <h3>{item.name_snapshot}</h3>
                <p>{t('quantity',{count:item.quantity})} · {money(item.unit_price_cents,locale)}</p>
                {Array.isArray(config.components)&&<ul className="od-chips">{config.components.map((part,i)=>
                  part&&typeof part==='object'&&!Array.isArray(part)&&typeof part.name==='string'&&typeof part.quantity==='number'
                    ?<li key={i}>{item.quantity*part.quantity} × {part.name}</li>:null)}</ul>}
                {box&&<ul className="od-chips">
                  <li><span>{b('occasion')}</span>{o(box.occasion)}</li><li><span>{b('color')}</span>{b(box.color)}</li><li><span>{b('size')}</span>{s(box.size)}</li><li><span>{b('contents')}</span>{box.contents.map(key=>b(key)).join(', ')}</li>
                </ul>}
                {occasion&&<ul className="od-chips"><li><span>{b('occasion')}</span>{o(occasion)}</li></ul>}
                {!copies.length&&typeof config.message==='string'&&config.message&&<blockquote className="od-note"><AdminIcon name="note"/><span><small>{d('cardMessage')}</small>{config.message}</span></blockquote>}
              </div>
              <strong className="od-item-total">{money(item.line_total_cents??0,locale)}</strong>
              {!copies.length&&typeof config.message==='string'&&config.message.trim()&&
                <NoteProof first={first} quantity={item.boxCount} admin kind={item.kind??'card'} message={config.message} snapshot={config.noteLayout}/>}
              {!notes.error&&copies.map(line=><BoxNote key={line.copy} order={id} item={item.id} copy={line.copy}
                number={line.first} kind={line.kind} original={line.original} snapshot={line.snapshot} history={line.history}
                editable={session.can('orders.manage')&&!['delivered','cancelled'].includes(order.status)}/>)}
              {typeof config.photoKey==='string'&&<PalaisPrints first={first} quantity={item.boxCount} id={item.id}/>}
            </article>;})}</div>
          {order.gift_message&&<blockquote className="od-note od-gift"><AdminIcon name="chat"/><span><small>{d('giftMessage')}</small>{order.gift_message}</span></blockquote>}
          <dl className="od-totals">
            <div><dt>{t('subtotal')}</dt><dd>{money(order.subtotal_cents,locale)}</dd></div>
            {order.discount_cents>0&&<div className="od-discount"><dt>{t('discount')}</dt><dd>−{money(order.discount_cents,locale)}</dd></div>}
            <div><dt>{t('deliveryCost')}</dt><dd>{order.delivery_cents?money(order.delivery_cents,locale):d('free')}</dd></div>
            <div className="od-total"><dt>{t('total')}</dt><dd>{money(order.total_cents??0,locale)}</dd></div>
            {vatByRate.map(([rate,cents])=><div key={rate} className="order-vat"><dt>{p('vatIncluded',{rate})}</dt><dd>{money(cents,locale)}</dd></div>)}
            <div className="od-paid"><dt>{t('paymentLabel')}</dt><dd><span className={`ol-pay ol-pay-${order.payment_status}`}>{t(`payment.${order.payment_status}`)}</span></dd></div>
          </dl>
        </section>

        <section className="order-detail-card od-card" aria-labelledby="od-history">
          <h2 id="od-history"><AdminIcon name="clock"/>{t('history')}</h2>
          {eventResult.data.length?<ol className="od-timeline">{[...eventResult.data].reverse().map(event=><li key={event.id} data-status={event.status}>
            <span className="od-dot" aria-hidden="true"><AdminIcon name={stepIcon[event.status]??'orders'}/></span>
            <div><strong>{statusLabel(event.status)}</strong><time dateTime={event.created_at}>{orderDate(event.created_at,locale)}</time>
              {event.note&&<p>{event.note.startsWith('payment:')?[p('paymentEvent',{method:p(`method.${event.note.slice(8).split(' — ')[0]==='cod'?'cod':'transfer'}`)}),...event.note.split(' — ').slice(1)].join(' — '):event.note}</p>}</div>
          </li>)}</ol>:<p className="admin-empty">{t('noHistory')}</p>}
        </section>
      </div>

      <aside className="od-side">
        <OrderStatusForm key={order.status+order.payment_status} order={order} may={{manage:session.can('orders.manage'),cancel:session.can('orders.cancel')}}/>
        <OrderPayment id={order.id} method={method} paid={order.payment_status==='paid'} overdue={paymentOverdue(order)} due={when(order.payment_due_at)} paidAt={when(order.paid_at)} canConfirm={session.can('orders.cancel')} cancelled={order.status==='cancelled'}/>

        <section className="order-detail-card od-card" aria-labelledby="od-customer">
          <h2 id="od-customer"><AdminIcon name="user"/>{t('customer')}</h2>
          <div className="od-person"><span className="od-avatar" aria-hidden="true">{name.charAt(0).toLocaleUpperCase(locale)}</span><div><strong>{address.name||t('missing')}</strong><small>{order.email}</small></div></div>
          <ul className="od-facts">
            <li><AdminIcon name="mail"/><span><small>{t('email')}</small><a href={`mailto:${order.email}`}>{order.email}</a></span></li>
            <li><AdminIcon name="phone"/><span><small>{t('phone')}</small>{address.phone?<a href={`tel:${address.phone.replace(/\s/g,'')}`}>{address.phone}</a>:t('missing')}</span></li>
          </ul>
          <div className="od-actions">
            {address.phone&&<a className="od-action" href={`tel:${address.phone.replace(/\s/g,'')}`}><AdminIcon name="phone"/>{d('call')}</a>}
            {whatsapp&&<a className="od-action" href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer"><AdminIcon name="chat"/>{d('whatsapp')}</a>}
            <a className="od-action" href={`mailto:${order.email}`}><AdminIcon name="mail"/>{d('writeEmail')}</a>
          </div>
          <Link className="text-link od-more" href={{pathname:'/panel/siparisler',query:{q:order.email}}}>{d('otherOrders')}</Link>
        </section>

        <section className="order-detail-card od-card" aria-labelledby="od-delivery">
          <h2 id="od-delivery"><AdminIcon name={isPickup?'store':'delivery'}/>{t('delivery')}</h2>
          <ul className="od-facts">
            <li><AdminIcon name={isPickup?'store':'delivery'}/><span><small>{t('method')}</small>{isPickup?pickup('pickup'):pickup('delivery')}</span></li>
            {source&&<li><AdminIcon name="flag"/><span><small>{d('source')}</small><Link href={`/panel/siparisler?source=${source.id}`}>{d('sourcePage',{name:source.name})}</Link></span></li>}
            <li><AdminIcon name="calendar"/><span><small>{t('date')}</small>{longDate||address.date||t('missing')}{relative&&<em className="od-relative">{relative}</em>}</span></li>
            {isPickup&&address.arrival&&<li><AdminIcon name="clock"/><span><small>{t('pickupArrival')}</small>{address.arrival}</span></li>}{address.window&&<li><AdminIcon name="clock"/><span><small>{t('window')}</small>{window?formatWindow(window):address.window}</span></li>}
            {!isPickup&&<li><AdminIcon name="pin"/><span><small>{d('address')}</small>
              <b className="od-address">{address.street||t('missing')}</b>
              {[address.buildingNo&&d('building',{value:address.buildingNo}),address.floor&&d('floor',{value:address.floor}),address.apartmentNo&&d('apartment',{value:address.apartmentNo})].filter(Boolean).join(' · ')}
              <span className="od-area">{[address.neighborhood,address.district,address.city].filter(Boolean).join(', ')}</span>
              {address.pin&&<span className="od-area">{address.distanceKm!==null&&d('distance',{km:new Intl.NumberFormat(locale,{maximumFractionDigits:1}).format(address.distanceKm)})} <a href={`https://www.google.com/maps/dir/?api=1&destination=${address.pin.lat},${address.pin.lng}`} target="_blank" rel="noopener">{d('openMap')}</a></span>}
            </span></li>}
          </ul>
        </section>
      </aside>
    </div>
  </>;
}
