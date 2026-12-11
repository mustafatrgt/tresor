import {getLocale} from 'next-intl/server';
import {localized, storeSettings} from '@/lib/settings';
/** A one-line notice above the header, written by an owner in the panel. Nothing renders while it is empty. */
export async function Announcement() {
  const text = localized(await storeSettings(), 'announcement', await getLocale());
  return text ? <p className="announcement-bar">{text}</p> : null;
}
