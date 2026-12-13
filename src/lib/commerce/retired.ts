import type {Product} from '@/lib/catalog';

/**
 * The four rows that stood in for the gift boxes before Dolce, Kaleido, Fiesta and Votre Palais were entered in the
 * panel. They stay in the database so past orders and carts can still name them, but the shop no longer lists them.
 */
const retired = new Set(['tiramisu', 'baseCheesecake', 'anadolu', 'sanSebastianMagnum']);

export const withoutRetired = (products: readonly Product[]) => products.filter(product => !retired.has(product.id));
