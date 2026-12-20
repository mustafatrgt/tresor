import {collectionPages} from './collection-pages';

/**
 * Which special-day page an order came from. A visit to /ozel-gunler/<gun> is remembered for a day; a product put in
 * the bag while that visit is fresh stamps the bag with the page. Checkout sends the stamp with the order, so the panel
 * can show and filter orders by special day. Nothing leaves the browser except with the order itself.
 */
export const occasionSourceIds: readonly string[] = collectionPages.filter(page => page.kind === 'occasion').map(page => page.id);
export const validOrderSource = (value: unknown): value is string => typeof value === 'string' && occasionSourceIds.includes(value);

const VISIT_KEY = 'tresor-occasion-visit-v1';
const SOURCE_KEY = 'tresor-order-source-v1';
const VISIT_TTL = 24 * 60 * 60 * 1000;

function read(key: string): {id: string; at: number} | null {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (!data || typeof data !== 'object' || !('id' in data) || !('at' in data) || !validOrderSource(data.id) || typeof data.at !== 'number') return null;
    return {id: data.id, at: data.at};
  } catch { return null; }
}
function write(key: string, id: string) {
  try { localStorage.setItem(key, JSON.stringify({id, at: Date.now()})); } catch {}
}

/** Called on a special-day page: the latest page visited wins. */
export function noteOccasionVisit(id: string) {
  if (validOrderSource(id)) write(VISIT_KEY, id);
}
/** Called when something goes in the bag: a fresh special-day visit becomes the bag's source (the latest one wins). */
export function stampOrderSource() {
  const visit = read(VISIT_KEY);
  if (visit && Date.now() - visit.at < VISIT_TTL) write(SOURCE_KEY, visit.id);
}
/** The bag's source for checkout, or '' when it did not come from a special-day page. */
export function orderSource() {
  return read(SOURCE_KEY)?.id ?? '';
}
/** Forgotten once the bag is ordered or emptied. */
export function clearOrderSource() {
  try { localStorage.removeItem(SOURCE_KEY); } catch {}
}
