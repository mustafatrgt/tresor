/** Payment methods and VAT, shared by the shop, the panel and (later) the mobile app. No UI here. */
export const paymentMethods = ['card', 'transfer', 'cod'] as const;
export type PaymentMethod = typeof paymentMethods[number];
export const isPaymentMethod = (value: unknown): value is PaymentMethod => typeof value === 'string' && (paymentMethods as readonly string[]).includes(value);

/** Common Turkish VAT rates offered as quick picks; any whole rate from 0 to 100 is accepted. */
export const vatPresets = [0, 1, 10, 20] as const;
export const validVatRate = (rate: unknown): rate is number => typeof rate === 'number' && Number.isInteger(rate) && rate >= 0 && rate <= 100;

/** The VAT inside a VAT-inclusive price, in cents. Prices are shown and stored with VAT included. */
export function vatIncluded(priceCents: number, rate: number) {
  if (!Number.isFinite(priceCents) || priceCents <= 0 || !validVatRate(rate) || rate === 0) return 0;
  return Math.round(priceCents * rate / (100 + rate));
}

/** Strips spaces and lowercase so an IBAN can be checked and stored the same way the database does. */
export const cleanIban = (iban: string) => iban.replace(/\s+/g, '').toUpperCase();
/** Turkish IBAN with a valid ISO 13616 check digit pair. */
export function validIban(iban: string) {
  const value = cleanIban(iban);
  if (!/^TR\d{24}$/.test(value)) return false;
  const moved = value.slice(4) + value.slice(0, 4);
  let rest = 0;
  for (const char of moved) {
    const digits = /[A-Z]/.test(char) ? String(char.charCodeAt(0) - 55) : char;
    for (const digit of digits) rest = (rest * 10 + Number(digit)) % 97;
  }
  return rest === 1;
}
/** "TR33 0006 1005 …" for reading and copying. */
export const formatIban = (iban: string) => cleanIban(iban).replace(/(.{4})/g, '$1 ').trim();

/** A bank-transfer order whose payment window has closed without the money being confirmed. */
export function paymentOverdue(order: {payment_method: string | null; payment_status: string; payment_due_at: string | null; status: string}, now = Date.now()) {
  return order.payment_method === 'transfer' && order.payment_status === 'unpaid' && order.status !== 'cancelled'
    && order.payment_due_at !== null && new Date(order.payment_due_at).getTime() < now;
}
