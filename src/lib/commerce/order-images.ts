import 'server-only';
import {productImageUrl} from '@/lib/catalog';
import {bagCatalogue, storeCatalogue} from './catalogue';

/**
 * Sipariş kalemlerinin fotoğrafı. Kalemde ürün kimliği varsa ona, yoksa (misafir takibi yalnızca adı döndürür)
 * siparişteki ürün adının iki dildeki karşılığına bakılır. Ürün artık satışta değilse fotoğraf gösterilmez.
 */
export async function orderItemImages() {
  const [items, {translations}] = await Promise.all([bagCatalogue(), storeCatalogue()]);
  const byId = new Map(items.flatMap(product => product.image ? [[product.id, productImageUrl(product.image)] as const] : []));
  const byName = new Map(translations.flatMap(row => byId.has(row.product_id) ? [[row.name.trim().toLocaleLowerCase('tr'), byId.get(row.product_id)!] as const] : []));
  return (productId: string | null | undefined, name: string) => (productId && byId.get(productId)) || byName.get(name.trim().toLocaleLowerCase('tr')) || null;
}
