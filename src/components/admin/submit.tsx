'use client';
import {useFormStatus} from 'react-dom';
export function AdminSubmit({label,pendingLabel}: {label:string;pendingLabel:string}) {const {pending}=useFormStatus();return <button className="button" disabled={pending}>{pending?pendingLabel:label}</button>;}
