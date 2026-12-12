/** Legal pages with their address in each language (/gizlilik/<slug> and /en/legal/<slugEn>). */
export const legalPages=[
 {slug:'guvenli-alisveris',slugEn:'secure-shopping',key:'security'},
 {slug:'kvkk-bilgilendirmesi',slugEn:'personal-data-notice',key:'kvkk'},
 {slug:'mesafeli-satis-sozlesmesi',slugEn:'distance-sales-agreement',key:'sales'},
 {slug:'teslimat-ve-iade',slugEn:'delivery-and-returns',key:'delivery'},
 {slug:'gizlilik-politikasi',slugEn:'privacy-policy',key:'privacy'}
] as const;
export type LegalPage=(typeof legalPages)[number];
/** The page's link in the given language. */
export const legalHref=(page:LegalPage,locale:string)=>({pathname:'/gizlilik/[slug]' as const,params:{slug:locale==='en'?page.slugEn:page.slug}});
/** Finds a page by its address in either language, so a link shared in one language still opens. */
export const findLegalPage=(slug:string)=>legalPages.find(page=>page.slug===slug||page.slugEn===slug);
export const legalSources={
 kvkk:'https://www.kvkk.gov.tr/Icerik/2033/Aydinlatma-Yukumlulugu-',
 rights:'https://www.kvkk.gov.tr/Icerik/2036/Ilgili-Kisinin-Haklari',
 sales:'https://tuketici.ticaret.gov.tr/yayinlar/tuketici-bilgi-rehberi/mesafeli-sozlesmeler-hakkinda-bilgilendirme'
};
