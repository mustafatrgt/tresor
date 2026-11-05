import type {BoxConfig,Occasion} from '@/lib/catalog';
export type CartItem = {key: string; productId: string; quantity: number; message: string; config?: BoxConfig; occasion?: Occasion};
