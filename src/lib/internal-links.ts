import {routing, type AppPathname} from '@/i18n/routing';
import {collectionPageHref, findCollectionPage} from './collection-pages';
import {findGuide, guideHref} from './guides';

/**
 * Turns a Turkish site path written in page copy ("/koleksiyonlar/cicekler", "/rehber/ciceklerin-anlami") into a
 * link for the given language. Returns null for a path the shop does not have, so the text shows without a link.
 */
export function internalHref(path: string, locale: string) {
  const [, section, slug, extra] = path.split('/');
  if (extra === undefined && slug) {
    if (section === 'koleksiyonlar') {const page = findCollectionPage('collection', slug, locale); return page ? collectionPageHref(page, locale) : null;}
    if (section === 'ozel-gunler') {const page = findCollectionPage('occasion', slug, locale); return page ? collectionPageHref(page, locale) : null;}
    if (section === 'rehber') {const guide = findGuide(slug, locale); return guide ? guideHref(guide, locale) : null;}
    return null;
  }
  return Object.hasOwn(routing.pathnames, path) && !path.includes('[') ? path as AppPathname : null;
}
