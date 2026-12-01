export function recoveryDestination(value:unknown) {return value==='account'?'account':'panel';}
export function recoveryCallback(origin:string,locale:string,destination:unknown) {
 const url=new URL(`${locale==='en'?'/en':''}/auth/callback`,origin);
 url.searchParams.set('next','recovery');url.searchParams.set('destination',recoveryDestination(destination));return url.toString();
}
export function validNewPassword(password:string,confirmation:string) {return password.length>=12&&password.length<=128&&password===confirmation;}
