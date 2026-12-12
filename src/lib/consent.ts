/**
 * Cookie and tracking consent. The choice is kept in a first-party cookie so both the browser and the server can read it.
 * Strictly necessary storage (session, bag, language) needs no consent and is always on; every other category is off
 * until the visitor turns it on, and a choice is asked again when `CONSENT_VERSION` changes or after `CONSENT_MAX_AGE`.
 */
export const CONSENT_COOKIE='tresor-consent';
/** Raise when the categories or what they cover change, so every visitor is asked again. */
export const CONSENT_VERSION=1;
/** Six months, in seconds. */
export const CONSENT_MAX_AGE=60*60*24*182;

export const consentCategories=['necessary','analytics','marketing'] as const;
export type ConsentCategory=(typeof consentCategories)[number];
export type Consent={analytics:boolean;marketing:boolean;/** When the choice was made (ms since epoch). */at:number};

export const acceptAll=(at:number):Consent=>({analytics:true,marketing:true,at});
export const rejectAll=(at:number):Consent=>({analytics:false,marketing:false,at});

/** The cookie value: version, analytics, marketing and time, e.g. `1.1.0.1765584000000`. */
export function serializeConsent(consent:Consent){
 return `${CONSENT_VERSION}.${consent.analytics?1:0}.${consent.marketing?1:0}.${Math.max(0,Math.floor(consent.at))}`;
}

/** Reads a stored choice; anything malformed, from another version or older than the cookie's life counts as no choice. */
export function parseConsent(value:string|null|undefined,now=Date.now()):Consent|null{
 const match=/^(\d+)\.([01])\.([01])\.(\d{1,15})$/.exec(value??'');
 if(!match||Number(match[1])!==CONSENT_VERSION) return null;
 const at=Number(match[4]);
 if(at>now+60_000||now-at>CONSENT_MAX_AGE*1000) return null;
 return {analytics:match[2]==='1',marketing:match[3]==='1',at};
}

/** Whether a category may run under the given choice. Necessary storage always may; nothing else without a choice. */
export function allows(consent:Consent|null,category:ConsentCategory){
 if(category==='necessary') return true;
 return Boolean(consent?.[category]);
}

/** Finds the consent cookie in a `document.cookie` string. */
export function consentFromCookies(cookies:string,now=Date.now()){
 const part=cookies.split(/;\s*/).find(item=>item.startsWith(`${CONSENT_COOKIE}=`));
 return parseConsent(part?decodeURIComponent(part.slice(CONSENT_COOKIE.length+1)):null,now);
}
