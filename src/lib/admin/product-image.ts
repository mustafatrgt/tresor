import {products, productImageUrl} from '@/lib/catalog';

type Row = {id: string; presentation?: unknown; store_product_media?: {path: string; position: number}[]};

/**
 * Paneldeki küçük ürün görseli: önce panelden yüklenen ilk fotoğraf, yoksa ürünün kayıtlı kapak görseli,
 * o da yoksa koddaki eski kataloğun görseli. Hiçbiri yoksa null.
 */
export function adminProductImage(row: Row): string | null {
  const media = [...(row.store_product_media ?? [])].sort((a, b) => a.position - b.position);
  if (media[0]) return productImageUrl(media[0].path);
  const view = row.presentation && typeof row.presentation === 'object' && !Array.isArray(row.presentation) ? row.presentation as Record<string, unknown> : {};
  if (typeof view.image === 'string' && view.image) return productImageUrl(view.image);
  const old = products.find(product => product.id === row.id);
  return old?.image ? productImageUrl(old.image) : null;
}
