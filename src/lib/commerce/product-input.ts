export function productSlug(value:string) {
 return value.trim().replace(/['’]/g,'').toLocaleLowerCase('tr-TR').replaceAll('ı','i').replaceAll('ş','s').replaceAll('ğ','g').replaceAll('ü','u').replaceAll('ö','o').replaceAll('ç','c').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,100).replace(/-$/,'');
}
export function productPrice(value:string) {
 const input=value.trim().replace(',','.');
 if(!/^\d{1,7}(\.\d{1,2})?$/.test(input)) return null;
 const cents=Math.round(Number(input)*100);
 return Number.isSafeInteger(cents)&&cents>=0?cents:null;
}
