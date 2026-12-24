import {getTranslations, setRequestLocale} from 'next-intl/server';
import {BreadcrumbJsonLd, pageMetadata} from '@/lib/seo';
import {storeCatalogue} from '@/lib/commerce/catalogue';
import {readCutoff, readWindows, sameDayDeadline} from '@/lib/commerce/delivery-windows';
import {bankAccounts, localized, storeSettings, whatsappHref} from '@/lib/settings';
import {money} from '@/lib/catalog';
import {readPickupDiscount} from '@/lib/delivery';
import {readDistancePricing} from '@/lib/delivery-fee';
import {FaqJsonLd, listFormat, orderingFaq, type FaqItem} from '@/components/shop/product-faq';
import {FaqList} from '@/components/shop/faq';

export async function generateMetadata({params}: PageProps<'/[locale]/yardim'>) {const {locale} = await params; const t = await getTranslations({locale, namespace: 'Help'}); return pageMetadata(locale, '/yardim', t('label'), t('a1'));}

/**
 * Help: the questions shoppers ask, answered from the shop's settings (payment methods, delivery hours and areas,
 * contact channels), so the page stays true when an owner changes them in the panel.
 */
export default async function HelpPage({params}: PageProps<'/[locale]/yardim'>) {
  const {locale} = await params;
  setRequestLocale(locale);
  const [t, checkout, n, settings, {areas}] = await Promise.all([getTranslations('Help'), getTranslations('Checkout'), getTranslations('Nav'), storeSettings(), storeCatalogue()]);
  const pickupDiscount = readPickupDiscount(settings.pickup_discount_cents), pricing = readDistancePricing(settings);
  const windows = readWindows(settings.delivery_windows), cutoff = readCutoff(settings.delivery_cutoff_minutes);
  const deadline = sameDayDeadline(windows, cutoff), list = listFormat(locale);

  // Real payment methods are on once transfer (with an account) or card on delivery is enabled; until then checkout runs test orders.
  const methods = !settings.sales_live ? [] : [settings.transfer_enabled && bankAccounts(settings).length ? t('methodTransfer') : '', settings.cod_enabled ? t('methodCod') : ''].filter(Boolean);
  const ordering = !settings.orders_open ? localized(settings, 'orders_closed_message', locale) || checkout('pausedMessage')
    : methods.length ? t('a3Live', {methods: list(methods)}) : t('a3');

  const delivery = await orderingFaq({locale, deadline, areas});
  const items: FaqItem[] = [
    {id: 'box', question: t('q1'), answer: t('a1')},
    {id: 'order', question: t('q3'), answer: ordering},
    ...delivery,
    {id: 'allergens', question: t('q5'), answer: t('a5')}
  ];

  const whatsapp = whatsappHref(settings.whatsapp);
  const hasContact = Boolean(settings.contact_phone || whatsapp || settings.contact_email || settings.instagram || settings.address);
  return <main id="main" className="container page-section">
    <div className="page-intro"><span className="eyebrow">{t('label')}</span><h1>{t('title')}</h1></div>
    <div className="help-content">
      <FaqList items={items}/>
      <section id="teslimat">
        <h2>{t('shippingTitle')}</h2>
        <dl className="help-facts">
          <div><dt>{t('shippingHours')}</dt><dd>{windows.length ? list(windows.map(w => `${w.start}–${w.end}`)) : t('shippingHoursNone')}</dd></div>
          {deadline && <div><dt>{t('shippingCutoff')}</dt><dd>{deadline}</dd></div>}
          {areas.length > 0 && <div><dt>{t('shippingAreas')}</dt><dd>{[...new Set(areas.map(a => a.city))].map(city => `${city}: ${list([...new Set(areas.filter(a => a.city === city).map(a => a.district))])}`).join(' · ')}</dd></div>}
          {pricing.origin && <div><dt>{t('shippingFee')}</dt><dd>{t('shippingFeeText', {km: new Intl.NumberFormat(locale === 'tr' ? 'tr-TR' : 'en-GB', {maximumFractionDigits: 1}).format(pricing.freeKm), fee: money(pricing.perKmCents, locale)})}</dd></div>}
          <div><dt>{t('shippingPickup')}</dt><dd>{pickupDiscount ? t('shippingPickupText', {discount: money(pickupDiscount, locale)}) : t('shippingPickupPlain')}</dd></div>
        </dl>
      </section>
      <section id="iletisim">
        <h2>{t('contactTitle')}</h2>
        {hasContact ? <address className="help-contact">
          {settings.contact_phone && <a href={`tel:${settings.contact_phone.replace(/[^+\d]/g, '')}`}>{settings.contact_phone}</a>}
          {whatsapp && <a href={whatsapp} rel="noopener" target="_blank">WhatsApp</a>}
          {settings.contact_email && <a href={`mailto:${settings.contact_email}`}>{settings.contact_email}</a>}
          {settings.instagram && <a href={`https://instagram.com/${encodeURIComponent(settings.instagram)}`} rel="noopener" target="_blank">@{settings.instagram}</a>}
          {settings.address && <span>{settings.address}</span>}
        </address> : <p>{t('contactText')}</p>}
      </section>
    </div>
    <FaqJsonLd items={items}/>
    <BreadcrumbJsonLd locale={locale} items={[{name: n('home'), page: '/'}, {name: t('label'), page: '/yardim'}]}/>
  </main>;
}
