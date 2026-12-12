/** Legal pages with their address in each language (/gizlilik/<slug> and /en/legal/<slugEn>), in reading order. */
export const legalPages=[
 {slug:'on-bilgilendirme-formu',slugEn:'pre-contract-information',key:'preinfo'},
 {slug:'mesafeli-satis-sozlesmesi',slugEn:'distance-sales-agreement',key:'sales'},
 {slug:'teslimat-ve-iade',slugEn:'delivery-and-returns',key:'delivery'},
 {slug:'kvkk-bilgilendirmesi',slugEn:'personal-data-notice',key:'kvkk'},
 {slug:'gizlilik-politikasi',slugEn:'privacy-policy',key:'privacy'},
 {slug:'cerez-politikasi',slugEn:'cookie-policy',key:'cookies'},
 {slug:'guvenli-alisveris',slugEn:'secure-shopping',key:'security'}
] as const;
export type LegalPage=(typeof legalPages)[number];
export type LegalKey=LegalPage['key'];
/** The page's link in the given language. */
export const legalHref=(page:LegalPage,locale:string)=>({pathname:'/gizlilik/[slug]' as const,params:{slug:locale==='en'?page.slugEn:page.slug}});
/** Finds a page by its address in either language, so a link shared in one language still opens. */
export const findLegalPage=(slug:string)=>legalPages.find(page=>page.slug===slug||page.slugEn===slug);
/** The page for a key, for links from other pages (checkout, cookie notice). */
export const legalPage=(key:LegalKey)=>legalPages.find(page=>page.key===key)!;

/** When the texts were last revised (ISO date). Change it whenever a legal text changes. */
export const legalUpdated='2026-12-13';

/**
 * The seller and data controller as registered with the tax office (vergi levhası). These are registry facts, not copy,
 * so they are not translated. Values left `null` are not known yet: pages show a visible placeholder for the required
 * ones (`legalPlaceholder`) and leave the optional ones out. The owner's national ID number is never published.
 */
export const seller={
 name:'Mehmet Oğurel',
 brand:'Trésor',
 address:'Güzelyalı Mah. Devlet Bahçeli Blv. Sistem Apt No: 37 A, Çukurova / Adana',
 taxOffice:'Ziyapaşa',
 taxNumber:'5340231763',
 activity:'107202',
 /** The shop customers collect orders from, and its collection hours. */
 shop:{address:'Devlet Bahçeli Blv., Güzelyalı Mah. No: 37/A, Çukurova / Adana',hours:'10:00–18:00'},
 /** Contact e-mail for orders, complaints and data requests; the shop's saved contact e-mail takes precedence. */
 email:'info@tresor.com.tr' as string|null,
 /** Registered e-mail address (KEP), if the business has one. */
 kep:null as string|null,
 /** MERSİS number, only for businesses registered in the trade registry. */
 mersis:null as string|null
};

/** Values a legal text may name with `{key}`. */
export type LegalValues={seller:string;brand:string;address:string;taxOffice:string;taxNumber:string;email:string;phone:string;kep:string;updated:string};

/** Contact details for the legal texts: the shop's saved settings first, otherwise the placeholder the text shows. */
export function legalValues(contact:{email:string;phone:string},placeholder:(field:'email'|'phone'|'kep')=>string,updated:string):LegalValues{
 return {seller:seller.name,brand:seller.brand,address:seller.address,taxOffice:seller.taxOffice,taxNumber:seller.taxNumber,
  email:contact.email.trim()||seller.email||placeholder('email'),phone:contact.phone.trim()||placeholder('phone'),kep:seller.kep??placeholder('kep'),updated};
}

/** Puts the values into a legal text; an unknown `{name}` is left as written so a typo stays visible. */
export function fillLegal(text:string,values:Partial<Record<string,string>>){
 return text.replace(/\{(\w+)\}/g,(match,name:string)=>values[name]??match);
}

/** A section body: a string is a paragraph, a list of strings is a bulleted list. */
export type LegalBlock=string|string[];
export type LegalSection={id:string;title:string;blocks:LegalBlock[]};
/** Keeps only well-formed sections, so a broken translation shows less rather than crashing the page. */
export function readSections(raw:unknown):LegalSection[]{
 if(!Array.isArray(raw)) return [];
 return raw.flatMap(item=>{
  if(!item||typeof item!=='object') return [];
  const {id,title,blocks}=item as Record<string,unknown>;
  if(typeof id!=='string'||!/^[a-z0-9-]+$/.test(id)||typeof title!=='string'||!Array.isArray(blocks)) return [];
  const clean=blocks.filter((block):block is LegalBlock=>typeof block==='string'||(Array.isArray(block)&&block.every(line=>typeof line==='string')));
  return [{id,title,blocks:clean}];
 });
}

export const legalSources={
 kvkk:'https://www.kvkk.gov.tr/Icerik/2033/Aydinlatma-Yukumlulugu-',
 rights:'https://www.kvkk.gov.tr/Icerik/2036/Ilgili-Kisinin-Haklari',
 sales:'https://tuketici.ticaret.gov.tr/yayinlar/tuketici-bilgi-rehberi/mesafeli-sozlesmeler-hakkinda-bilgilendirme',
 complaint:'https://tuketici.ticaret.gov.tr/'
};
