'use client';
import {useActionState, useId, useState} from 'react';
import {useLocale, useTranslations} from 'next-intl';
import {savePayments} from '@/app/[locale]/panel/odeme-ayarlari/actions';
import type {SettingsState} from '@/app/[locale]/panel/ayarlar/actions';
import type {BankAccount, StoreSettings} from '@/lib/settings';
import {formatIban, validIban, vatIncluded, vatPresets} from '@/lib/commerce/payment';
import {money} from '@/lib/catalog';
import {AdminIcon, type AdminIconName} from './admin-nav';
import {AdminSubmit} from './submit';
import {Switch, Text} from './settings-form';

const idle: SettingsState = {ok: false, message: ''};
const windows = [6, 12, 24, 48, 72] as const;
type Row = BankAccount & {key: string};

function Head({id, icon, title, intro, badge}: {id: string; icon: AdminIconName; title: string; intro: string; badge?: React.ReactNode}) {
  return <header className="admin-card-head pe-head">
    <div className="pe-head-title"><span className="pe-icon"><AdminIcon name={icon}/></span><div><h2 id={id}>{title}</h2><p className="admin-muted">{intro}</p></div></div>
    {badge}
  </header>;
}

export function PaymentsForm({settings, accounts}: {settings: StoreSettings; accounts: BankAccount[]}) {
  const t = useTranslations('Payments'), locale = useLocale(), uid = useId();
  const [state, action] = useActionState(savePayments, idle);
  const [live, setLive] = useState(settings.sales_live);
  const [vat, setVat] = useState(settings.vat_rate);
  const [transfer, setTransfer] = useState(settings.transfer_enabled), [cod, setCod] = useState(settings.cod_enabled);
  const [rows, setRows] = useState<Row[]>(() => (accounts.length ? accounts : [{bank: '', holder: '', iban: ''}]).map((row, i) => ({...row, iban: formatIban(row.iban), key: `${uid}-${i}`})));
  const [hours, setHours] = useState(settings.transfer_hours);
  const custom = !(vatPresets as readonly number[]).includes(vat);
  const sample = 100000;
  const update = (key: string, field: keyof BankAccount, value: string) => setRows(list => list.map(row => row.key === key ? {...row, [field]: value} : row));
  const active = [transfer && 'transfer', cod && 'cod'].filter(Boolean).length;

  return <form action={action} className="settings-form payments-form">
    <section className="admin-card settings-card" aria-labelledby="pay-mode">
      <Head id="pay-mode" icon="payments" title={t('modeTitle')} intro={t('modeHint')}
        badge={<span className="settings-state" data-state={settings.sales_live ? 'open' : 'paused'}>{t('savedMode', {mode:t(settings.sales_live ? 'liveMode' : 'testMode')})}</span>}/>
      <div className="sales-modes" role="radiogroup" aria-labelledby="pay-mode">
        {(['test','live'] as const).map(mode => <label key={mode}>
          <input type="radio" name="sales_mode" value={mode} checked={live === (mode === 'live')} onChange={()=>setLive(mode === 'live')}/>
          <span><strong>{t(mode === 'live' ? 'liveMode' : 'testMode')}</strong>
            <small>{t(mode === 'live' ? 'liveHint' : 'testHint')}</small></span>
        </label>)}
      </div>
      {live && !active && <p className="admin-error" role="alert">{t('needMethod')}</p>}
      {live && <label className="sales-confirm"><input type="checkbox" name="confirm_live" required/> {t('confirmLive')}</label>}
    </section>

    <section className="admin-card settings-card" aria-labelledby="pay-vat">
      <Head id="pay-vat" icon="percent" title={t('vatTitle')} intro={t('vatIntro')}/>
      <div className="pay-vat">
        <div className="pay-chips" role="radiogroup" aria-label={t('vatRate')}>
          {vatPresets.map(rate => <button key={rate} type="button" role="radio" aria-checked={vat === rate} onClick={() => setVat(rate)}>%{rate}</button>)}
          <label className="pay-custom" data-active={custom || undefined}>
            <span>{t('vatOther')}</span>
            <span className="pe-money"><input type="number" name="vat_rate" min={0} max={100} step={1} required value={vat} onChange={event => setVat(Math.max(0, Math.min(100, Math.round(Number(event.currentTarget.value) || 0))))} aria-label={t('vatRate')}/><i>%</i></span>
          </label>
        </div>
        <p className="pe-price-preview">{t('vatExample', {price: money(sample, locale), vat: money(vatIncluded(sample, vat), locale), rate: vat})}</p>
        <p className="admin-muted pay-note"><AdminIcon name="alert"/>{t('vatAdvice')}</p>
      </div>
    </section>

    <section className="admin-card settings-card" aria-labelledby="pay-methods-summary">
      <Head id="pay-methods-summary" icon="payments" title={t('methodsTitle')} intro={t('methodsIntro')} badge={<span className="settings-state" data-state={active ? 'open' : 'paused'}>{active ? t('methodsActive', {count: active}) : t('methodsTest')}</span>}/>
      <div className="pay-method pay-method-locked">
        <span className="pay-method-icon"><AdminIcon name="payments"/></span>
        <div><strong>{t('cardTitle')}</strong><small>{t('cardText')}</small></div>
        <span className="pay-pill">{t('cardPending')}</span>
      </div>
    </section>

    <section className="admin-card settings-card" aria-labelledby="pay-transfer">
      <Head id="pay-transfer" icon="bank" title={t('transferTitle')} intro={t('transferIntro')}/>
      <Switch name="transfer_enabled" checked={transfer} onChange={setTransfer} label={t('transferSwitch')} hint={t('transferHint')}/>
      <div className="settings-reveal" hidden={!transfer}>
        <ol className="pay-accounts">
          {rows.map((row, index) => {
            const ibanState = !row.iban ? undefined : validIban(row.iban) ? 'ok' : 'bad';
            return <li key={row.key} className="pay-account">
              <span className="pay-account-number" aria-hidden="true">{index + 1}</span>
              <label className="admin-field"><span>{t('bank')}</span><input name="bank" value={row.bank} onChange={event => update(row.key, 'bank', event.currentTarget.value)} maxLength={60} placeholder={t('bankPlaceholder')} autoComplete="off"/></label>
              <label className="admin-field"><span>{t('holder')}</span><input name="holder" value={row.holder} onChange={event => update(row.key, 'holder', event.currentTarget.value)} maxLength={100} placeholder={t('holderPlaceholder')} autoComplete="off"/></label>
              <label className="admin-field pay-iban" data-state={ibanState}>
                <span>{t('iban')}</span>
                <input name="iban" value={row.iban} inputMode="text" autoCapitalize="characters" spellCheck={false} maxLength={40} placeholder="TR00 0000 0000 0000 0000 0000 00" aria-invalid={ibanState === 'bad' || undefined}
                  onChange={event => update(row.key, 'iban', event.currentTarget.value.toUpperCase())} onBlur={event => {const value = event.currentTarget.value; if (validIban(value)) update(row.key, 'iban', formatIban(value));}}/>
                {ibanState === 'bad' && <small className="admin-error">{t('ibanCheck')}</small>}
              </label>
              <button type="button" className="admin-icon-button pay-remove" aria-label={t('removeAccount', {n: index + 1})} title={t('removeAccount', {n: index + 1})}
                onClick={() => setRows(list => list.length > 1 ? list.filter(item => item.key !== row.key) : [{bank: '', holder: '', iban: '', key: row.key}])}><AdminIcon name="trash"/></button>
            </li>;
          })}
        </ol>
        {rows.length < 5 && <button type="button" className="button button-outline pay-add" onClick={() => setRows(list => [...list, {bank: '', holder: '', iban: '', key: `${uid}-${Date.now()}`}])}><AdminIcon name="newProduct"/>{t('addAccount')}</button>}
        <label className="admin-field pay-window">
          <span>{t('window')}</span>
          <select name="transfer_hours" value={hours} onChange={event => setHours(Number(event.currentTarget.value))}>
            {[...new Set([...windows, hours])].sort((a, b) => a - b).map(value => <option key={value} value={value}>{t('hours', {count: value})}</option>)}
          </select>
          <small>{t('windowHint')}</small>
        </label>
        <div className="admin-form-grid">
          <Text name="transfer_note_tr" label={t('noteTr')} value={settings.transfer_note_tr} max={500} multiline placeholder={t('transferNotePlaceholder')}/>
          <Text name="transfer_note_en" label={t('noteEn')} value={settings.transfer_note_en} max={500} multiline/>
        </div>
      </div>
    </section>

    <section className="admin-card settings-card" aria-labelledby="pay-cod">
      <Head id="pay-cod" icon="door" title={t('codTitle')} intro={t('codIntro')}/>
      <Switch name="cod_enabled" checked={cod} onChange={setCod} label={t('codSwitch')} hint={t('codHint')}/>
      <div className="settings-reveal" hidden={!cod}>
        <div className="admin-form-grid">
          <Text name="cod_note_tr" label={t('noteTr')} value={settings.cod_note_tr} max={300} multiline placeholder={t('codNotePlaceholder')}/>
          <Text name="cod_note_en" label={t('noteEn')} value={settings.cod_note_en} max={300} multiline/>
        </div>
      </div>
    </section>

    <div className="settings-bar">
      <p className="admin-muted">{live ? t('barLive') : t('barTest')}</p>
      {state.message && <p className={state.ok ? 'admin-ok' : 'admin-error'} role={state.ok ? 'status' : 'alert'}>{state.message}</p>}
      <AdminSubmit label={t('save')} pendingLabel={t('saving')}/>
    </div>
  </form>;
}
