'use client';
import {useActionState} from 'react';
import {useTranslations} from 'next-intl';
import {saveDeliveryDistrict} from '@/app/[locale]/panel/actions';
import {AdminSubmit} from './submit';
export function DeliveryAreaForm({city,district,active,count}:{city:string;district:string;active:boolean;count:number}) {
 const t=useTranslations('DeliveryAdmin'),a=useTranslations('Admin');const [state,action]=useActionState(saveDeliveryDistrict,{message:'',ok:false});
 return <form action={action} className="delivery-admin-row"><input type="hidden" name="city" value={city}/><input type="hidden" name="district" value={district}/><div><strong>{district}</strong><small>{city} · {t('neighborhoods',{count})}</small></div><label className="field"><span>{a('status')}</span><select name="active" defaultValue={String(active)}><option value="true">{t('active')}</option><option value="false">{t('inactive')}</option></select></label><AdminSubmit label={a('save')} pendingLabel={a('pending')}/>{state.message&&<p role={state.ok?'status':'alert'}>{state.message}</p>}</form>;
}
