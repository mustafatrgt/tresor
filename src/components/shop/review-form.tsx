'use client';
import {useActionState} from 'react';
import {useTranslations} from 'next-intl';
import {submitReview} from '@/lib/commerce/review-actions';
export function ReviewForm({productId}:{productId:string}) {
 const t=useTranslations('Reviews');
 const [state,action,pending]=useActionState(submitReview,'');
 if(state==='success') return <p role="status">{t('success')}</p>;
 return <form action={action} className="review-form">
 <input type="hidden" name="productId" value={productId}/>
 <label>{t('rating')}<select name="rating" required defaultValue=""><option value="" disabled>{t('choose')}</option>{[5,4,3,2,1].map(n=><option key={n} value={n}>{t('stars',{count:n})}</option>)}</select></label>
 <label>{t('comment')}<textarea name="body" minLength={10} maxLength={2000} required rows={4}/></label>
 <p>{t('privacy')}</p>
 <button className="btn btn-primary" disabled={pending}>{t(pending?'saving':'submit')}</button>
 {state && <p role="alert">{t(state==='duplicate'?'duplicate':'error')}</p>}
 </form>;
}
