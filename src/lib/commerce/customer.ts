export type CustomerAddress={id:string;label:string;recipient:string;phone:string;street:string;city:string;district:string};
export type CheckoutCustomer={email:string;addresses:CustomerAddress[]}|null;
