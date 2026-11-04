import {getTranslations} from 'next-intl/server';
import {createStoreClient} from '@/lib/supabase/server';
import {Link} from '@/i18n/navigation';
import {ReviewForm} from './review-form';
type ReviewData={count:number;average:number|null;eligible:boolean;reviewed:boolean;reviews:{id:string;rating:number;body:string;createdAt:string}[]};
export async function ProductReviews({productId,locale}:{productId:string;locale:string}) {
 const t=await getTranslations('Reviews'),client=await createStoreClient();
 const result=client?await client.rpc('store_product_reviews',{p_product:productId}):null;
 const data=result?.data as ReviewData|null;
 const {data:auth}=client?await client.auth.getUser():{data:{user:null}};
 return <section className="section product-reviews" aria-labelledby="reviews-title">
 <div className="section-heading"><div><span className="eyebrow">{t('eyebrow')}</span><h2 id="reviews-title">{t('title')}</h2></div>{data && data.count>0 && <p className="review-score">★ {data.average?.toLocaleString(locale)} / 5 <span>{t('count',{count:data.count})}</span></p>}</div>
 <p>{t('rule')}</p>
 {!data?<p role="status">{t('unavailable')}</p>:<>
 {data.reviews.length===0?<p className="review-empty">{t('empty')}</p>:<div className="review-list">{data.reviews.map(r=><article key={r.id} className="review-card"><div className="review-meta"><span aria-label={t('stars',{count:r.rating})} className="review-stars">{'★'.repeat(r.rating)}{'☆'.repeat(5-r.rating)}</span><span>{t('verified')}</span><time dateTime={r.createdAt}>{new Intl.DateTimeFormat(locale,{dateStyle:'medium'}).format(new Date(r.createdAt))}</time></div><p>{r.body}</p></article>)}</div>}
 {data.count>50&&<p>{t('latest')}</p>}
 {data.reviewed?<p>{t('already')}</p>:data.eligible?<ReviewForm productId={productId}/>:<div className="review-notice"><p>{t(auth.user?'notEligible':'signIn')}</p>{!auth.user&&<Link href="/hesabim" className="text-link">{t('login')}</Link>}</div>}
 </>}
 </section>;
}
