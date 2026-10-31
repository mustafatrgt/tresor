export type CustomerAddress={id:string;label:string;recipient:string;phone:string;street:string;city:string;district:string;neighborhood:string|null;building_no:string|null;floor:string|null;apartment_no:string|null};
export type CheckoutCustomer={email:string;addresses:CustomerAddress[]}|null;
