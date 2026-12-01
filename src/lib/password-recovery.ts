export function recoveryDestination(value:unknown) {return value==='account'?'account':'panel';}
export function recoveryCallback(origin:string,locale:string) {
 return new URL(`${locale==='en'?'/en':''}/auth/recovery`,origin).toString();
}
export function validNewPassword(password:string,confirmation:string) {return password.length>=12&&password.length<=128&&password===confirmation;}
