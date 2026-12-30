import {bagCatalogue,storeCatalogue} from '@/lib/commerce/catalogue';
import {AnalyticsBeacon} from '@/components/analytics-beacon';
import {CookieConsent} from '@/components/consent/cookie-consent';
import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {Cormorant_Garamond, Inter} from 'next/font/google';
import {hasLocale, NextIntlClientProvider} from 'next-intl';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {routing} from '@/i18n/routing';
import '../globals.css';
import {DeliveryProvider} from '@/components/shop/delivery-provider';
import {readDistancePricing} from '@/lib/delivery-fee';
import {SameDayDeadlineProvider} from '@/components/shop/same-day-countdown';
import {CartProvider} from '@/components/shop/cart-provider';
import {CartDrawer} from '@/components/shop/cart-drawer';
import {FavoritesProvider} from '@/components/shop/favorites-provider';
import {BackToTop} from '@/components/layout/back-to-top';
import {ToastProvider} from '@/components/ui/toast-provider';
import {Toaster} from '@/components/shop/toaster';
import {QuickViewProvider} from '@/components/shop/quick-view';
import {Header} from '@/components/layout/header';
import {Footer} from '@/components/layout/footer';
import {Announcement} from '@/components/layout/announcement';
import {PreviewBar} from '@/components/layout/preview-bar';
import {canIndex, siteUrl} from '@/lib/seo';
import {storeSettings, whatsappHref} from '@/lib/settings';
import {readCutoff, readWindows, sameDayDeadline} from '@/lib/commerce/delivery-windows';
import {readPickupDiscount} from '@/lib/delivery';

// latin-ext, Türkçe karakterler (ğ ı ş ç ö ü İ) için zorunludur
const cormorant = Cormorant_Garamond({
  variable: '--font-cormorant',
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600'],
  style: ['normal', 'italic']
});

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin', 'latin-ext'],
  weight: ['300', '400', '500', '600']
});

// Tüm diller build sırasında statik üretilsin
export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export async function generateMetadata({
  params
}: LayoutProps<'/[locale]'>): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: 'Metadata'});

  return {
    metadataBase: new URL(siteUrl || 'http://localhost:3000'),
    title: {default: t('title'), template: '%s | Trésor'},
    description: t('description'),
    robots: {index: canIndex, follow: true}
  };
}

export default async function LocaleLayout({
  children,
  params
}: LayoutProps<'/[locale]'>) {
  const {locale} = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  // Statik render için aktif dili sabitler
  setRequestLocale(locale);

  const catalogue = await storeCatalogue();
  const bag = await bagCatalogue();
  const settings = await storeSettings();
  const deadline = sameDayDeadline(readWindows(settings.delivery_windows), readCutoff(settings.delivery_cutoff_minutes));
  return (
    <html
      lang={locale}
      data-scroll-behavior="smooth"
      className={`${cormorant.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <NextIntlClientProvider><ToastProvider><DeliveryProvider areas={catalogue.areas} discount={readPickupDiscount(settings.pickup_discount_cents)} pricing={readDistancePricing(settings)}><CartProvider whatsapp={whatsappHref(settings.whatsapp)} live={settings.sales_live} catalogue={catalogue.products} bag={bag}><FavoritesProvider catalogue={catalogue.products}><QuickViewProvider><CookieConsent/><PreviewBar/><Announcement/><Header deadline={deadline} contact={{phone: settings.contact_phone, email: settings.contact_email, whatsapp: whatsappHref(settings.whatsapp)}}/><SameDayDeadlineProvider deadline={settings.orders_open ? deadline : null}>{children}</SameDayDeadlineProvider><Footer/><CartDrawer deadline={deadline}/><Toaster/><BackToTop/><AnalyticsBeacon/></QuickViewProvider></FavoritesProvider></CartProvider></DeliveryProvider></ToastProvider></NextIntlClientProvider>
      </body>
    </html>
  );
}
