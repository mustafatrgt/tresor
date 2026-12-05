import type {Product} from './catalog';

// Device-local product lists (no prices or personal data are stored).
export const FAVORITES_KEY='tresor-favorites-v1';
export const RECENT_KEY='tresor-recent-v1';
export const RECENT_LIMIT=8;

/** Reads a stored id list, keeping only unique ids of products that can still be bought. */
export function parseProductIds(raw:string|null,catalogue:readonly Pick<Product,'id'|'price'>[],limit=60):string[] {
 try {
  const data:unknown=JSON.parse(raw??'[]');
  if(!Array.isArray(data)) return [];
  const ids=data.filter((id):id is string=>typeof id==='string'&&catalogue.some(p=>p.id===id&&p.price!==null));
  return [...new Set(ids)].slice(0,limit);
 } catch { return []; }
}

/** Puts the viewed product first and trims the list. */
export function pushRecent(ids:readonly string[],id:string,limit=RECENT_LIMIT):string[] {
 return [id,...ids.filter(x=>x!==id)].slice(0,limit);
}
