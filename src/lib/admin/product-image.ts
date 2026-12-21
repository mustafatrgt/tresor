import {productImageUrl} from '@/lib/catalog';

type Row = {id: string; presentation?: unknown; store_product_media?: {path: string; position: number}[]};

/**
 * Paneldeki küçük ürün görseli: önce panelden yüklenen ilk fotoğraf, yoksa ürünün kayıtlı kapak görseli.
 * İkisi de yoksa null.
 */
export function adminProductImage(row: Row): string | null {
  const media = [...(row.store_product_media ?? [])].sort((a, b) => a.position - b.position);
  if (media[0]) return productImageUrl(media[0].path);
  const view = row.presentation && typeof row.presentation === 'object' && !Array.isArray(row.presentation) ? row.presentation as Record<string, unknown> : {};
  return typeof view.image === 'string' && view.image ? productImageUrl(view.image) : null;
}
