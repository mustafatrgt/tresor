import {getLocale, getTranslations} from 'next-intl/server';
import Image from 'next/image';
import {formatPercent} from '@/lib/admin/format';

/** Signed change against the previous period. Whether up is good is decided by the caller. */
export async function Delta({value, upIsGood = true}: {value: number | null; upIsGood?: boolean}) {
  const t = await getTranslations('AdminShell'), locale = await getLocale();
  if (value === null) return <span className="admin-delta admin-delta-none">{t('deltaNone')}</span>;
  const flat = Math.abs(value) < 0.005, good = flat ? null : (value > 0) === upIsGood;
  return <span className={`admin-delta ${good === null ? 'admin-delta-flat' : good ? 'admin-delta-good' : 'admin-delta-bad'}`}>
    <span aria-hidden="true">{flat ? '→' : value > 0 ? '↑' : '↓'}</span>
    <span className="sr-only">{t(flat ? 'deltaFlat' : value > 0 ? 'deltaUp' : 'deltaDown')} </span>
    {formatPercent(Math.abs(value), locale, 0)}
  </span>;
}

/** Product photo in tables and lists; a monogram stands in when there is none. */
export function Thumb({src, size = 40}: {src: string | null; size?: number}) {
  return <span className="admin-thumb" style={{width: size}}>{src ? <Image src={src} alt="" fill sizes={`${size}px`}/> : <span aria-hidden="true">T</span>}</span>;
}
