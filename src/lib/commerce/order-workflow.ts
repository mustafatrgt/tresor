export type OrderWorkflow={status:string;payment_status:string;is_test:boolean;fulfillment_method:string};
export function nextOrderStatuses(order:OrderWorkflow,role:'owner'|'admin'|'operator'){
 if(['cancelled','delivered'].includes(order.status))return [];
 const next:string[]=[];
 if(order.status==='draft'&&order.payment_status==='unpaid')next.push('pending_payment');
 if(!order.is_test&&order.payment_status==='paid'){
  if(['draft','pending_payment'].includes(order.status))next.push('confirmed');
  if(order.status==='confirmed')next.push('preparing');
  if(order.status==='preparing')next.push(order.fulfillment_method==='pickup'?'delivered':'out_for_delivery');
  if(order.status==='out_for_delivery'&&order.fulfillment_method==='delivery')next.push('delivered');
 }
 if(['owner','admin'].includes(role))next.push('cancelled');
 return next;
}
