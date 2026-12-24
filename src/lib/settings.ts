import 'server-only';
import {cache} from 'react';
import {createClient} from '@supabase/supabase-js';
import type {Database} from '@/types/database';
import {defaultCutoff, defaultWindows} from '@/lib/commerce/delivery-windows';
import {DEFAULT_PICKUP_DISCOUNT} from '@/lib/delivery';
import {DEFAULT_FREE_KM, DEFAULT_MAX_KM, DEFAULT_PER_KM_CENTS} from '@/lib/delivery-fee';

export type StoreSettings = Omit<Database['public']['Tables']['store_settings']['Row'], 'id' | 'updated_by'>;

/** What the shop uses until an owner saves settings, or when the settings migration is not applied yet. */
export const defaultSettings: StoreSettings = {
 sales_live:false,maintenance:false,maintenance_title_tr:'',maintenance_title_en:'',maintenance_message_tr:'',maintenance_message_en:'',
 orders_open:true,orders_closed_message_tr:'',orders_closed_message_en:'',announcement_tr:'',announcement_en:'',
 contact_phone:'',contact_email:'',whatsapp:'',instagram:'',address:'',updated_at:'',
 vat_rate:20,transfer_enabled:false,transfer_accounts:[],transfer_hours:24,transfer_note_tr:'',transfer_note_en:'',
 cod_enabled:false,cod_note_tr:'',cod_note_en:'',
 delivery_windows:defaultWindows,delivery_cutoff_minutes:defaultCutoff,pickup_discount_cents:DEFAULT_PICKUP_DISCOUNT,
 store_lat:null,store_lng:null,delivery_free_km:DEFAULT_FREE_KM,delivery_per_km_cents:DEFAULT_PER_KM_CENTS,delivery_max_km:DEFAULT_MAX_KM
};

/** Store-wide settings, cached with the catalogue and refreshed when an owner saves them. */
export const storeSettings = cache(async (): Promise<StoreSettings> => {
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(!url||!key) return defaultSettings;
 const client=createClient<Database>(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init)=>fetch(input,{...init,next:{revalidate:60,tags:['store-settings']}})}});
 const {data,error}=await client.from('store_settings').select('*').maybeSingle();
 if(error||!data) return defaultSettings;
 // Columns added by a migration not yet applied keep their defaults.
 // A stored null is kept (no distance limit, no shop location yet); only a missing column falls back.
 return Object.fromEntries(Object.keys(defaultSettings).map(field=>[field,field in data&&data[field as keyof StoreSettings]!==undefined?data[field as keyof StoreSettings]:defaultSettings[field as keyof StoreSettings]])) as StoreSettings;
});

/** Picks the Turkish or English copy of a setting, falling back to the other language when one is blank. */
export function localized(settings: StoreSettings, field: 'maintenance_title' | 'maintenance_message' | 'orders_closed_message' | 'announcement' | 'transfer_note' | 'cod_note', locale: string) {
 const tr=settings[`${field}_tr`],en=settings[`${field}_en`];
 return (locale==='en'?en||tr:tr||en).trim();
}

/** A wa.me link from a phone number typed in any common format. */
export const whatsappHref = (number: string) => {const digits=number.replace(/\D/g,'');return digits.length>=7?`https://wa.me/${digits}`:null;};

export type BankAccount = {bank: string; holder: string; iban: string};
/** The transfer accounts as saved; anything malformed is skipped rather than shown to a shopper. */
export function bankAccounts(settings: Pick<StoreSettings, 'transfer_accounts'>): BankAccount[] {
 const list=Array.isArray(settings.transfer_accounts)?settings.transfer_accounts:[];
 return list.flatMap(item=>item&&typeof item==='object'&&!Array.isArray(item)&&typeof item.bank==='string'&&typeof item.holder==='string'&&typeof item.iban==='string'?[{bank:item.bank,holder:item.holder,iban:item.iban}]:[]);
}
