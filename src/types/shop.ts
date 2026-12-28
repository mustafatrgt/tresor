import type {Occasion} from '@/lib/catalog';
export type CartItem = {key: string; productId: string; quantity: number; message: string; photoKey?:string; noteLayout?: import('@/lib/note-layout').NoteLayout; occasion?: Occasion};
/** A coupon accepted by the shop; the discount is worked out again from the bag whenever it changes. */
export type AppliedCoupon = {code: string; kind: 'percent' | 'fixed'; value: number; minimum: number};
