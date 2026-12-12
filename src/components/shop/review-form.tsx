'use client';
import {useActionState, useState} from 'react';
import {useTranslations} from 'next-intl';
import {submitReview} from '@/lib/commerce/review-actions';
import {Icon} from '@/components/ui';

const star = 'M12 3.4l2.65 5.37 5.93.86-4.29 4.18 1.01 5.9L12 16.93l-5.3 2.78 1.01-5.9-4.29-4.18 5.93-.86z';

/** A buyer's review: stars picked as radio buttons (arrow keys work), then the text. It goes to staff for approval. */
export function ReviewForm({productId}: {productId: string}) {
  const t = useTranslations('Reviews');
  const [state, action, pending] = useActionState(submitReview, '');
  const [rating, setRating] = useState(0), [hover, setHover] = useState(0), [length, setLength] = useState(0);
  const shown = hover || rating;
  if (state === 'success') return <p className="reviews-note reviews-note-pending" role="status"><Icon name="check"/><span>{t('success')}</span></p>;
  return <form action={action} className="review-form">
    <input type="hidden" name="productId" value={productId}/>
    <p className="review-form-title">{t('write')}</p>
    <fieldset className="review-stars-picker" onMouseLeave={() => setHover(0)}>
      <legend>{t('rating')}</legend>
      <div>
        {[1, 2, 3, 4, 5].map(n => <label key={n} data-on={n <= shown ? '' : undefined} onMouseEnter={() => setHover(n)}>
          <input type="radio" name="rating" value={n} required checked={rating === n} onChange={() => setRating(n)}/>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={star}/></svg>
          <span className="sr-only">{t('stars', {count: n})}</span>
        </label>)}
        <span className="review-stars-word" aria-hidden="true">{shown ? t(`ratingLabels.${shown}`) : t('choose')}</span>
      </div>
    </fieldset>
    <label className="review-text">
      <span>{t('comment')}</span>
      <textarea name="body" minLength={10} maxLength={2000} required rows={5} placeholder={t('placeholder')} onChange={event => setLength(event.currentTarget.value.trim().length)}/>
      <small><span>{t('privacy')}</span><span aria-live="polite">{length}/2000</span></small>
    </label>
    <button className="button" disabled={pending}>{t(pending ? 'saving' : 'submit')}</button>
    {state && <p className="form-error" role="alert">{t(state === 'duplicate' ? 'duplicate' : 'error')}</p>}
  </form>;
}
