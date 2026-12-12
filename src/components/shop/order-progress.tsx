import type {CSSProperties} from 'react';
import {useTranslations} from 'next-intl';
import {Icon} from '@/components/ui';

/** Siparişin hazırlık adımları: tamamlananlar altın çizgiyle bağlanır. Durum adımlardan biri değilse (ödeme bekliyor, iptal) çizilmez. */
export function OrderProgress({status, method, compact = false}: {status: string; method: string; compact?: boolean}) {
  const t = useTranslations('Tracking'), label = useTranslations('Admin.orderStatus');
  const steps = method === 'pickup' ? ['confirmed', 'preparing', 'delivered'] : ['confirmed', 'preparing', 'out_for_delivery', 'delivered'];
  const current = steps.indexOf(status);
  if (current < 0) return null;
  return <ol className={compact ? 'order-progress order-progress-compact' : 'order-progress'} style={{'--steps': steps.length} as CSSProperties}>
    {steps.map((step, index) => <li key={step} data-state={index < current || status === 'delivered' ? 'done' : index === current ? 'current' : 'todo'} aria-current={index === current ? 'step' : undefined}>
      <span className="order-progress-dot" aria-hidden="true">{index < current || status === 'delivered' ? <Icon name="check"/> : index + 1}</span>
      <span className="order-progress-label">{method === 'pickup' && step === 'delivered' ? t('collected') : label(step)}</span>
    </li>)}
  </ol>;
}

/** Sipariş durumunu renkli bir etiketle gösterir (teslim edildi yeşil, iptal kırmızı, ödeme bekliyor altın). */
export function OrderStatus({status, test = false}: {status: string; test?: boolean}) {
  const label = useTranslations('Admin.orderStatus'), t = useTranslations('Account');
  return <span className="order-status" data-status={test ? 'test' : status}>{test ? t('testOrder') : label(status)}</span>;
}
