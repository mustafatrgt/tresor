/**
 * When each special day falls, and which one a visitor should be reminded of.
 * Plain date logic with no UI, so the mobile app can share it.
 */

type Rule =
  | {kind: 'fixed'; month: number; day: number}
  /** The n-th given weekday of a month (weekday 0 = Sunday; n = -1 for the last one). */
  | {kind: 'weekday'; month: number; weekday: number; n: number}
  /** Days that move each year (religious holidays): first day, as YYYY-MM-DD, per year. */
  | {kind: 'dates'; dates: readonly string[]};

/** Category ids from menu-categories.ts; months are 1–12. */
const rules: Record<string, Rule> = {
  'yilbasi': {kind: 'fixed', month: 1, day: 1},
  'sevgiliye-ozel': {kind: 'fixed', month: 2, day: 14},
  'dis-hekimleri-gunu': {kind: 'fixed', month: 2, day: 22},
  'muhendisler-gunu': {kind: 'fixed', month: 3, day: 4},
  'kadinlar-gunu': {kind: 'fixed', month: 3, day: 8},
  'doktorlar-gunu': {kind: 'fixed', month: 3, day: 14},
  'avukatlar-gunu': {kind: 'fixed', month: 4, day: 5},
  'polisler-gunu': {kind: 'fixed', month: 4, day: 10},
  'veteriner-hekimler-gunu': {kind: 'weekday', month: 4, weekday: 6, n: -1},
  'hemsireler-gunu': {kind: 'fixed', month: 5, day: 12},
  'anneler-gunu': {kind: 'weekday', month: 5, weekday: 0, n: 2},
  'eczacilar-gunu': {kind: 'fixed', month: 5, day: 14},
  'babalar-gunu': {kind: 'weekday', month: 6, weekday: 0, n: 3},
  'dostluk-gunu': {kind: 'weekday', month: 8, weekday: 0, n: 1},
  'ogretmenler-gunu': {kind: 'fixed', month: 11, day: 24},
  // Diyanet calendar; add the coming year's dates here once announced.
  'ramazan-bayrami': {kind: 'dates', dates: ['2027-03-09']},
  'kurban-bayrami': {kind: 'dates', dates: ['2027-05-16']}
};

/** The reminder appears this many days before a special day. */
export const REMINDER_LEAD_DAYS = 21;
/** In the last days it turns into a delivery-deadline nudge. */
export const REMINDER_URGENT_DAYS = 3;

export type UpcomingDay = {id: string; date: string; daysLeft: number; urgent: boolean};

const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function occurrence(rule: Rule, year: number): Date | null {
  if (rule.kind === 'fixed') return new Date(year, rule.month - 1, rule.day);
  if (rule.kind === 'dates') {
    const found = rule.dates.find(date => date.startsWith(`${year}-`));
    if (!found) return null;
    const [y, m, d] = found.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  if (rule.n > 0) {
    const first = new Date(year, rule.month - 1, 1);
    return new Date(year, rule.month - 1, 1 + ((rule.weekday - first.getDay() + 7) % 7) + (rule.n - 1) * 7);
  }
  const last = new Date(year, rule.month, 0);
  return new Date(year, rule.month - 1, last.getDate() - ((last.getDay() - rule.weekday + 7) % 7));
}

/** The nearest special day within the lead window, counting today as 0 days left; null when none is near. */
export function upcomingSpecialDay(now: Date = new Date()): UpcomingDay | null {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let best: UpcomingDay | null = null;
  for (const [id, rule] of Object.entries(rules)) {
    for (const year of [today.getFullYear(), today.getFullYear() + 1]) {
      const date = occurrence(rule, year);
      if (!date) continue;
      const daysLeft = Math.round((date.getTime() - today.getTime()) / 86_400_000);
      if (daysLeft < 0 || daysLeft > REMINDER_LEAD_DAYS) continue;
      if (!best || daysLeft < best.daysLeft) best = {id, date: dayKey(date), daysLeft, urgent: daysLeft <= REMINDER_URGENT_DAYS};
    }
  }
  return best;
}
