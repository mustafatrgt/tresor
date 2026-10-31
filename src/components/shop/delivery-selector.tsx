'use client';
import {useId} from 'react';
import {useTranslations} from 'next-intl';
import {useDelivery} from './delivery-provider';
export function DeliverySelector(){
 const t=useTranslations('Delivery'),{areas,selection,area,ready,choose}=useDelivery(),hint=useId();
 const cities=[...new Set(areas.map(a=>a.city))].sort((a,b)=>a.localeCompare(b,'tr'));
 const districts=[...new Set(areas.filter(a=>a.city===selection.city).map(a=>a.district))].sort((a,b)=>a.localeCompare(b,'tr'));
 const neighborhoods=areas.filter(a=>a.city===selection.city&&a.district===selection.district).sort((a,b)=>a.neighborhood.localeCompare(b.neighborhood,'tr'));
 return <section className="delivery-selector" aria-label={t('title')}><h3>{t('title')}</h3><p id={hint}>{t('intro')}</p><div className="delivery-select-grid"><label className="field"><span>{t('city')}</span><select aria-describedby={hint} disabled={!ready||!cities.length} value={selection.city} onChange={e=>choose({city:e.target.value,district:'',areaId:''})}><option value="">{t('chooseCity')}</option>{cities.map(city=><option key={city}>{city}</option>)}</select></label><label className="field"><span>{t('district')}</span><select disabled={!ready||!selection.city} value={selection.district} onChange={e=>choose({city:selection.city,district:e.target.value,areaId:''})}><option value="">{t('chooseDistrict')}</option>{districts.map(district=><option key={district}>{district}</option>)}</select></label><label className="field"><span>{t('neighborhood')}</span><select disabled={!ready||!selection.district} value={selection.areaId} onChange={e=>choose({...selection,areaId:e.target.value})}><option value="">{t('chooseNeighborhood')}</option>{neighborhoods.map(a=><option key={a.id} value={a.id}>{a.neighborhood}</option>)}</select></label></div><p className="delivery-selection-status" role="status">{!areas.length?t('unconfigured'):area?t('selected',{area:`${area.neighborhood}, ${area.district} / ${area.city}`}):t('required')}</p></section>;
}
