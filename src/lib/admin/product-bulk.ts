/** What the product list's selection bar can do to the ticked products, in the list view and in the trash. */
export const shopOps = ['status', 'categoryAdd', 'categoryRemove', 'price', 'discount', 'undiscount', 'pin', 'unpin', 'vat', 'kind', 'trash'] as const;
export const trashOps = ['restore', 'purge'] as const;
export type BulkOp = (typeof shopOps)[number] | (typeof trashOps)[number];
export const bulkOps: readonly BulkOp[] = [...shopOps, ...trashOps];
export const vatRates = [1, 10, 20] as const;
/** The most products one bulk action touches. */
export const MAX_BULK = 500;
