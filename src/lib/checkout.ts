// Shared checkout validation and test receipt types. Persistence lives in the server action.
export type TestReceipt = {reference: string; total: number; quantity: number; trackingCode?: string; payment?: 'transfer' | 'cod' | null; paymentDue?: string | null};
export function localDate() {
  return new Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date());
}
export function validPhone(phone: string) {return /^[+\d\s().-]+$/.test(phone) && phone.replace(/\D/g, '').length >= 10 && phone.replace(/\D/g, '').length <= 15;}
export function testReceipt(total: number, quantity: number): TestReceipt {return {reference: `TEST-${crypto.randomUUID().slice(0, 8).toUpperCase()}`, total, quantity};}
