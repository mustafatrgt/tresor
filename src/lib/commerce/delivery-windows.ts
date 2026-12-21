/**
 * Delivery time windows offered every day (for example 12:00–15:00 and 18:00–20:00) and the cut-off before a
 * same-day window closes. The database repeats these rules (store_private.valid_delivery_windows and create_order).
 */
export type DeliveryWindow = {start: string; end: string};

export const defaultWindows: DeliveryWindow[] = [{start: '12:00', end: '15:00'}, {start: '18:00', end: '20:00'}];
export const defaultCutoff = 60;
export const maxWindows = 6;

const time = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
const minutes = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3));

/**
 * Store pickup: orders are handed over between 10:00 and 19:00 and the shop messages the customer once an order is
 * ready, so there is no time slot to book. Same-day pickup orders are taken until 18:00; later ones start tomorrow.
 * A customer may give a rough arrival time, on the half hour. The database repeats these rules (store_private.create_order).
 */
export const pickupOpen = '10:00';
export const pickupClose = '19:00';
export const pickupLastOrder = '18:00';
const clock = (total: number) => `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
export const pickupArrivalTimes = Array.from({length: (minutes(pickupClose) - minutes(pickupOpen)) / 30 + 1}, (_, i) => clock(minutes(pickupOpen) + i * 30));
/** Whether a same-day pickup order can still be placed: until 18:00:00 in Istanbul. */
export function pickupOpenToday(now = new Date()) {
  return istanbulNow(now).seconds <= minutes(pickupLastOrder) * 60;
}
/** The first pickup date: today until 18:00, then tomorrow. */
export function firstPickupDate(now = new Date()) {
  const today = istanbulNow(now).date;
  if (pickupOpenToday(now)) return today;
  const next = new Date(`${today}T12:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return next.toISOString().slice(0, 10);
}
/** Arrival times a customer can still pick for a date: on the day itself, only those at least 30 minutes ahead. */
export function pickupArrivalChoices(date: string, now = new Date()) {
  const here = istanbulNow(now);
  if (date !== here.date) return pickupArrivalTimes;
  return pickupArrivalTimes.filter(time => minutes(time) * 60 >= here.seconds + 30 * 60);
}

/** "12:00-15:00": how a window is sent with an order and stored on it. */
export const windowKey = (window: DeliveryWindow) => `${window.start}-${window.end}`;
/** "12:00–15:00" for people. */
export const formatWindow = (window: DeliveryWindow) => `${window.start}–${window.end}`;
/** Reads "12:00-15:00" back; null when it is not a well-formed window. */
export function parseWindowKey(key: unknown): DeliveryWindow | null {
  if (typeof key !== 'string') return null;
  const [start, end] = key.split('-');
  return start && end && time.test(start) && time.test(end) && minutes(start) < minutes(end) ? {start, end} : null;
}

/** Sorted, non-overlapping windows; an error names what is wrong. */
export function checkWindows(list: DeliveryWindow[]): {windows: DeliveryWindow[]} | {error: 'format' | 'order' | 'overlap' | 'count'} {
  if (list.length > maxWindows) return {error: 'count'};
  if (list.some(w => !time.test(w.start) || !time.test(w.end))) return {error: 'format'};
  if (list.some(w => minutes(w.start) >= minutes(w.end))) return {error: 'order'};
  const windows = [...list].sort((a, b) => minutes(a.start) - minutes(b.start));
  if (windows.some((w, i) => i > 0 && minutes(w.start) < minutes(windows[i - 1].end))) return {error: 'overlap'};
  return {windows};
}

/** Stored windows, defensively: anything malformed falls back to the defaults rather than breaking checkout. */
export function readWindows(raw: unknown): DeliveryWindow[] {
  if (!Array.isArray(raw)) return defaultWindows;
  const list = raw.filter((w): w is DeliveryWindow => Boolean(w) && typeof w === 'object' && typeof w.start === 'string' && typeof w.end === 'string').map(w => ({start: w.start, end: w.end}));
  if (list.length !== raw.length) return defaultWindows;
  const checked = checkWindows(list);
  return 'windows' in checked ? checked.windows : defaultWindows;
}

export const readCutoff = (raw: unknown) => typeof raw === 'number' && Number.isInteger(raw) && raw >= 0 && raw <= 720 ? raw : defaultCutoff;

/** The panel form: rows of windowStart / windowEnd, blank rows ignored. */
export function windowsFromForm(form: FormData) {
  const starts = form.getAll('windowStart').map(v => String(v).trim()), ends = form.getAll('windowEnd').map(v => String(v).trim());
  const list = starts.map((start, i) => ({start, end: ends[i] ?? ''})).filter(w => w.start || w.end);
  const cutoff = Number(form.get('cutoff'));
  if (!Number.isInteger(cutoff) || cutoff < 0 || cutoff > 720) return {error: 'cutoff' as const};
  const checked = checkWindows(list);
  return 'error' in checked ? checked : {windows: checked.windows, cutoff};
}

/** Date, minutes and seconds since midnight in Istanbul, where the shop delivers. */
export function istanbulNow(now = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'})
    .formatToParts(now).map(p => [p.type, p.value]));
  const minutes = Number(parts.hour) * 60 + Number(parts.minute);
  return {date: `${parts.year}-${parts.month}-${parts.day}`, minutes, seconds: minutes * 60 + Number(parts.second)};
}

/**
 * Whether a window can still be chosen for a date: same-day windows close `cutoff` minutes before they start.
 * Counted to the second, as create_order does: with no cut-off, 12:00–15:00 is open until 12:00:00 and closed at 12:00:01.
 */
export function windowOpen(window: DeliveryWindow, date: string, cutoff: number, now = new Date()) {
  const here = istanbulNow(now);
  if (date > here.date) return true;
  if (date < here.date) return false;
  return here.seconds + cutoff * 60 <= minutes(window.start) * 60;
}

/** The first date with an open window: today, or tomorrow once today's last window has closed. */
export function firstDeliveryDate(windows: DeliveryWindow[], cutoff: number, now = new Date()) {
  const today = istanbulNow(now).date;
  if (!windows.length || windows.some(w => windowOpen(w, today, cutoff, now))) return today;
  const next = new Date(`${today}T12:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return next.toISOString().slice(0, 10);
}

/** Latest order time for a same-day window: its start minus the cut-off ("12:00" with no cut-off). */
export function orderDeadline(window: DeliveryWindow, cutoff: number) {
  const at = Math.max(0, minutes(window.start) - cutoff);
  return `${String(Math.floor(at / 60)).padStart(2, '0')}:${String(at % 60).padStart(2, '0')}`;
}

/** Latest order time for same-day delivery: the last window's start minus the cut-off ("17:00"), or null without windows. */
export function sameDayDeadline(windows: DeliveryWindow[], cutoff: number) {
  const last = windows.at(-1);
  return last ? orderDeadline(last, cutoff) : null;
}
