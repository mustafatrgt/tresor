export type OrderWorkflow={status:string;payment_status:string;payment_method?:string|null;is_test:boolean;fulfillment_method:string};
/** `may.manage` moves an order forward; `may.cancel` additionally allows cancelling it. */
export function nextOrderStatuses(order:OrderWorkflow,may:{manage:boolean;cancel:boolean}){
 if(!may.manage||['cancelled','delivered'].includes(order.status))return [];
 const next:string[]=[];
 if(order.status==='draft'&&order.payment_status==='unpaid')next.push('pending_payment');
 const paid=order.payment_status==='paid';
 const collectOnDelivery=order.payment_method==='cod'&&order.payment_status==='unpaid';
 if(!order.is_test&&(paid||collectOnDelivery)){
  if(['draft','pending_payment'].includes(order.status))next.push('confirmed');
  if(order.status==='confirmed')next.push('preparing');
  if(order.status==='preparing'&&(paid||order.fulfillment_method==='delivery'))next.push(order.fulfillment_method==='pickup'?'delivered':'out_for_delivery');
  if(paid&&order.status==='out_for_delivery'&&order.fulfillment_method==='delivery')next.push('delivered');
 }
 if(may.cancel)next.push('cancelled');
 return next;
}
