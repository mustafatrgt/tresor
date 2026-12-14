'use client';
import {useEffect, useState} from 'react';
import {useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {Icon} from '@/components/ui';
import {reviewAccess, type ReviewAccess as Access} from '@/lib/commerce/review-actions';
import {ReviewForm} from './review-form';

/**
 * The visitor's part of the reviews section, asked for once the page is open (the page is the same for everyone):
 * the form for a buyer who may review, a note while their review waits, or what to do first.
 */
export function ReviewAccess({productId}: {productId: string}) {
  const t = useTranslations('Reviews');
  const [access, setAccess] = useState<Access | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    reviewAccess(productId).then(value => { if (live) setAccess(value); }, () => { if (live) setAccess(null); });
    return () => { live = false; };
  }, [productId]);
  if (access === undefined) return <div className="reviews-note-placeholder" aria-busy="true"/>;
  if (!access) return <p className="reviews-note" role="status">{t('unavailable')}</p>;
  if (access.pending) return <p className="reviews-note reviews-note-pending"><Icon name="clock"/><span>{t('pending')}</span></p>;
  if (access.reviewed) return <p className="reviews-note"><Icon name="check"/><span>{t('already')}</span></p>;
  if (access.eligible) return <ReviewForm productId={productId}/>;
  return <div className="reviews-note reviews-note-locked"><Icon name="shield"/><div><p>{t(access.signedIn ? 'notEligible' : 'signIn')}</p>{!access.signedIn && <Link href="/hesabim" className="text-link">{t('login')}</Link>}</div></div>;
}
