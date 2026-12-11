import {hasLocale} from 'next-intl';
import {getRequestConfig} from 'next-intl/server';
import {catalogueMessages} from '@/lib/commerce/catalogue';
import type {AbstractIntlMessages} from 'next-intl';
import {routing} from './routing';

export default getRequestConfig(async ({requestLocale}) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale;

  const base = (await import(`../../messages/${locale}.json`)).default;
  const commerce = await catalogueMessages(locale);
  return {
    locale,
    messages: {...base,...commerce,Products:{...base.Products,...commerce.Products,...base.Showcase}} as AbstractIntlMessages
  };
});
