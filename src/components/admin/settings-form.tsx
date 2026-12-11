'use client';
import {useActionState, useState} from 'react';
import {useTranslations} from 'next-intl';
import {previewShop, saveSettings, type SettingsState} from '@/app/[locale]/panel/ayarlar/actions';
import type {StoreSettings} from '@/lib/settings';
import {AdminSubmit} from './submit';

const idle: SettingsState = {ok: false, message: ''};
type Field = keyof StoreSettings;

export function Switch({name, checked, onChange, label, hint}: {name: string; checked: boolean; onChange: (on: boolean) => void; label: string; hint: string}) {
  return <label className="settings-switch">
    <span className="settings-switch-text"><strong>{label}</strong><small>{hint}</small></span>
    <input type="checkbox" role="switch" name={name} checked={checked} onChange={event => onChange(event.currentTarget.checked)}/>
    <span className="settings-switch-track" aria-hidden="true"/>
  </label>;
}

export function Text({name, label, value, max, multiline, type = 'text', placeholder, hint}: {name: Field; label: string; value: string; max: number; multiline?: boolean; type?: string; placeholder?: string; hint?: string}) {
  return <label className="admin-field">
    <span>{label}</span>
    {multiline ? <textarea name={name} defaultValue={value} maxLength={max} rows={3} placeholder={placeholder}/> : <input name={name} type={type} defaultValue={value} maxLength={max} placeholder={placeholder}/>}
    {hint && <small>{hint}</small>}
  </label>;
}

export function SettingsForm({settings, updated}: {settings: StoreSettings; updated: string | null}) {
  const t = useTranslations('Settings'), [state, action] = useActionState(saveSettings, idle);
  const [maintenance, setMaintenance] = useState(settings.maintenance), [ordersOpen, setOrdersOpen] = useState(settings.orders_open);
  const status = maintenance ? 'maintenance' : ordersOpen ? 'open' : 'paused';
  return <form action={action} className="settings-form">
    <section className="admin-card settings-card" aria-labelledby="settings-status">
      <header className="admin-card-head">
        <div><h2 id="settings-status">{t('statusTitle')}</h2><p className="admin-muted">{t('statusIntro')}</p></div>
        <span className="settings-state" data-state={status}>{t(`state.${status}`)}</span>
      </header>
      <Switch name="maintenance" checked={maintenance} onChange={setMaintenance} label={t('maintenance')} hint={t('maintenanceHint')}/>
      <div className="settings-reveal" hidden={!maintenance}>
        <div className="admin-form-grid">
          <Text name="maintenance_title_tr" label={t('titleTr')} value={settings.maintenance_title_tr} max={120} placeholder={t('maintenanceTitlePlaceholder')}/>
          <Text name="maintenance_title_en" label={t('titleEn')} value={settings.maintenance_title_en} max={120}/>
          <Text name="maintenance_message_tr" label={t('messageTr')} value={settings.maintenance_message_tr} max={600} multiline placeholder={t('maintenanceMessagePlaceholder')}/>
          <Text name="maintenance_message_en" label={t('messageEn')} value={settings.maintenance_message_en} max={600} multiline/>
        </div>
        <div className="settings-preview"><p className="admin-muted">{t('previewHint')}</p><button type="submit" formAction={previewShop} formNoValidate className="button button-outline">{t('preview')}</button></div>
      </div>
      <Switch name="orders_open" checked={ordersOpen} onChange={setOrdersOpen} label={t('ordersOpen')} hint={t('ordersOpenHint')}/>
      <div className="settings-reveal" hidden={ordersOpen}>
        <div className="admin-form-grid">
          <Text name="orders_closed_message_tr" label={t('messageTr')} value={settings.orders_closed_message_tr} max={300} multiline placeholder={t('ordersClosedPlaceholder')}/>
          <Text name="orders_closed_message_en" label={t('messageEn')} value={settings.orders_closed_message_en} max={300} multiline/>
        </div>
      </div>
    </section>

    <section className="admin-card settings-card" aria-labelledby="settings-announcement">
      <header className="admin-card-head"><div><h2 id="settings-announcement">{t('announcementTitle')}</h2><p className="admin-muted">{t('announcementIntro')}</p></div></header>
      <div className="admin-form-grid">
        <Text name="announcement_tr" label={t('textTr')} value={settings.announcement_tr} max={140} placeholder={t('announcementPlaceholder')}/>
        <Text name="announcement_en" label={t('textEn')} value={settings.announcement_en} max={140}/>
      </div>
    </section>

    <section className="admin-card settings-card" aria-labelledby="settings-contact">
      <header className="admin-card-head"><div><h2 id="settings-contact">{t('contactTitle')}</h2><p className="admin-muted">{t('contactIntro')}</p></div></header>
      <div className="admin-form-grid">
        <Text name="contact_phone" label={t('phone')} value={settings.contact_phone} max={32} type="tel" placeholder="+90 322 000 00 00"/>
        <Text name="contact_email" label={t('email')} value={settings.contact_email} max={254} type="email" placeholder="merhaba@tresor.com.tr"/>
        <Text name="whatsapp" label={t('whatsapp')} value={settings.whatsapp} max={32} type="tel" placeholder="+90 5xx xxx xx xx" hint={t('whatsappHint')}/>
        <Text name="instagram" label={t('instagram')} value={settings.instagram} max={64} placeholder="@tresor" hint={t('instagramHint')}/>
      </div>
      <Text name="address" label={t('address')} value={settings.address} max={300} multiline/>
    </section>

    <div className="settings-bar">
      <p className="admin-muted">{updated ? t('updated', {date: updated}) : t('neverSaved')}</p>
      {state.message && <p className={state.ok ? 'admin-ok' : 'admin-error'} role={state.ok ? 'status' : 'alert'}>{state.message}</p>}
      <AdminSubmit label={t('save')} pendingLabel={t('saving')}/>
    </div>
  </form>;
}
