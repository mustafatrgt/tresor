import {getTranslations} from 'next-intl/server';
import {Icon} from '@/components/ui';
import {productReviews} from '@/lib/commerce/reviews';
import {ReviewAccess} from './review-access';
import {Stars} from './stars';

/**
 * Approved reviews of verified buyers: the score and its spread on the left, the reviews on the right.
 * Writing one is offered only to a signed-in buyer of a delivered, paid order; staff approve it before it shows.
 */
export async function ProductReviews({productId, locale}: {productId: string; locale: string}) {
  const t = await getTranslations('Reviews'), data = await productReviews(productId);
  const number = new Intl.NumberFormat(locale === 'tr' ? 'tr-TR' : 'en-GB', {minimumFractionDigits: 1, maximumFractionDigits: 1});
  const date = new Intl.DateTimeFormat(locale === 'tr' ? 'tr-TR' : 'en-GB', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Istanbul'});
  const count = data?.count ?? 0, average = data?.average ?? 0;
  // Before the moderation migration the spread is worked out from the reviews on the page.
  const spread = data?.distribution ?? Object.fromEntries([1, 2, 3, 4, 5].map(n => [String(n), data?.reviews.filter(r => r.rating === n).length ?? 0]));

  // Who may write is asked by the browser, so the page stays the same for everyone (and static).
  const action = data ? <ReviewAccess productId={productId}/> : <p className="reviews-note" role="status">{t('unavailable')}</p>;

  return <section id="reviews" className="section product-reviews" aria-labelledby="reviews-title">
    <div className="reviews-layout">
      <div className="reviews-summary">
        <span className="eyebrow">{t('eyebrow')}</span>
        <h2 id="reviews-title">{t('title')}</h2>
        {count > 0 ? <>
          <div className="reviews-score">
            <strong>{number.format(average)}</strong>
            <div><Stars value={average} size="lg" label={t('average', {average: number.format(average)})}/><span>{t('count', {count})}</span></div>
          </div>
          <ol className="reviews-bars" aria-label={t('spread')}>
            {[5, 4, 3, 2, 1].map(n => {const amount = spread[String(n) as '1'] ?? 0; return <li key={n}>
              <span className="reviews-bar-label">{t('starsShort', {count: n})}</span>
              <span className="reviews-bar" aria-hidden="true"><i style={{width: `${count ? amount / count * 100 : 0}%`}}/></span>
              <span className="reviews-bar-count">{amount}</span>
            </li>;})}
          </ol>
        </> : null}
        <div className="reviews-action">{action}</div>
      </div>

      {count > 0 && data ? <div className="reviews-list">
        {data.reviews.map(review => {const author = review.author || t('anonymous'); return <article key={review.id} className="review-card">
          <header>
            <span className="review-avatar" aria-hidden="true">{author.slice(0, 1).toLocaleUpperCase(locale)}</span>
            <div><strong>{author}</strong><span className="review-verified"><Icon name="check"/>{t('verified')}</span></div>
            <time dateTime={review.createdAt}>{date.format(new Date(review.createdAt))}</time>
          </header>
          <Stars value={review.rating} size="sm" label={t('stars', {count: review.rating})}/>
          <p>{review.body}</p>
        </article>;})}
        {count > 50 && <p className="reviews-note">{t('latest')}</p>}
      </div> : <div className="reviews-empty">
        <Stars value={0} size="lg"/>
        <p className="reviews-empty-title">{t('emptyTitle')}</p>
        <p className="reviews-empty-text">{t('emptyText')}</p>
        <ul className="reviews-points">
          <li><Icon name="shield"/>{t('points.verified')}</li>
          <li><Icon name="courier"/>{t('points.delivered')}</li>
          <li><Icon name="check"/>{t('points.read')}</li>
        </ul>
      </div>}
    </div>
  </section>;
}
