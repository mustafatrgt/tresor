import {getTranslations, setRequestLocale} from 'next-intl/server';
import {Link, redirect} from '@/i18n/panel-navigation';
import {staffSession} from '@/lib/supabase/server';
import {formatNumber} from '@/lib/admin/format';
import {AdminPageHeader} from '@/components/admin/page-header';
import {AdminIcon} from '@/components/admin/admin-nav';
import {Stars} from '@/components/shop/stars';
import {moderateReview} from '../actions';
export const dynamic = 'force-dynamic';
export const metadata = {robots: {index: false, follow: false}};

const statuses = ['pending', 'approved', 'rejected'] as const;
type Status = typeof statuses[number];
type Row = {id: string; productId: string; productName: string; rating: number; body: string; createdAt: string; moderatedAt: string | null; author: string | null};

/** Customer reviews by state. A review shows on the product page only after it is approved here. */
export default async function ReviewsPage({params, searchParams}: PageProps<'/[locale]/panel/yorumlar'>) {
  const {locale} = await params;
  setRequestLocale(locale);
  const session = await staffSession();
  if (!session?.can('catalog.edit')) redirect({href: '/panel', locale});
  const s = await getTranslations('AdminShell'), raw = (await searchParams).status;
  const status: Status = statuses.includes(raw as Status) ? raw as Status : 'pending';
  const header = <AdminPageHeader title={s('reviews')} intro={s('reviewsIntro')}/>;
  const {data, error} = await session!.client.rpc('store_admin_reviews', {p_status: status});
  if (error || !data) return <>{header}<p className="notice" role="alert">{s('review.loadError')}</p></>;
  const {counts, reviews} = data as {counts: Record<Status, number>; reviews: Row[]};
  const date = new Intl.DateTimeFormat(locale === 'tr' ? 'tr-TR' : 'en-GB', {day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul'});
  // Each button sends the state the review should move to.
  const button = (id: string, to: 'approved' | 'rejected', label: string, primary: boolean) => <form action={moderateReview}>
    <input type="hidden" name="id" value={id}/><input type="hidden" name="status" value={to}/>
    <button className={primary ? 'button' : 'button button-outline'}><AdminIcon name={to === 'approved' ? 'check' : 'close'}/>{label}</button>
  </form>;

  return <>
    {header}
    <nav className="admin-segments rv-segments" aria-label={s('review.listLabel')}>
      {statuses.map(key => <Link key={key} href={key === 'pending' ? '/panel/yorumlar' : `/panel/yorumlar?status=${key}`} aria-current={key === status ? 'page' : undefined}>
        {s(`review.tabs.${key}`)}<span>{formatNumber(counts[key] ?? 0, locale)}</span>
      </Link>)}
    </nav>
    {reviews.length ? <ul className="rv-list" aria-label={s(`review.tabs.${status}`)}>{reviews.map(review => {
      const author = review.author || s('review.anonymous');
      return <li key={review.id} className="admin-card rv-card" data-status={status}>
        <header className="rv-head">
          <span className="rv-avatar" aria-hidden="true">{author.slice(0, 1).toLocaleUpperCase(locale)}</span>
          <div><strong>{author}</strong><small>{s('review.written', {date: date.format(new Date(review.createdAt))})}</small></div>
          <Stars value={review.rating} size="sm" label={s('review.stars', {count: review.rating})}/>
        </header>
        <Link href={`/panel/urunler/${review.productId}`} className="rv-product"><AdminIcon name="products"/>{review.productName}</Link>
        <p className="rv-body">{review.body}</p>
        <footer className="rv-actions">
          {status === 'pending' ? <>{button(review.id, 'approved', s('review.approve'), true)}{button(review.id, 'rejected', s('review.reject'), false)}</>
            : status === 'approved' ? button(review.id, 'rejected', s('review.unpublish'), false)
            : button(review.id, 'approved', s('review.republish'), false)}
          {review.moderatedAt && status !== 'pending' && <small className="admin-muted">{s('review.moderated', {date: date.format(new Date(review.moderatedAt))})}</small>}
        </footer>
      </li>;
    })}</ul> : <div className="admin-card"><div className="admin-empty-state"><AdminIcon name="reviews"/><p>{s(`review.empty.${status}`)}</p></div></div>}
  </>;
}
