'use client';
import {Fragment} from 'react';
import {useTranslations} from 'next-intl';

/**
 * Loading outlines drawn in the shape of the page that is on its way: the same cards,
 * rows and columns, so nothing jumps when the real content replaces them.
 */
function Frame({children}: {children: React.ReactNode}) {
  const t = useTranslations('AdminShell');
  return <div className="admin-skeleton" role="status" aria-live="polite" aria-busy="true">
    <span className="sr-only">{t('loading')}</span>
    {children}
  </div>;
}

const widths = ['62%', '48%', '71%', '55%', '66%', '44%', '58%', '69%'];

function Head({action, back}: {action?: boolean; back?: boolean}) {
  return <div className="sk-head">
    <div className="sk-head-copy">
      <i className="sk-eyebrow" style={{width: back ? 70 : 56}}/>
      <i className="sk-title" style={{width: back ? 260 : 190}}/>
      <i className="sk-line" style={{width: 'min(420px, 80%)'}}/>
    </div>
    {action && <i className="sk-button"/>}
  </div>;
}

function Toolbar({tabs = 4, search = true}: {tabs?: number; search?: boolean}) {
  return <div className="sk-toolbar">
    <div className="sk-tabs">{Array.from({length: tabs}, (_, i) => <i key={i} style={{width: i === 0 ? 64 : 76}}/>)}</div>
    {search && <i className="sk-search"/>}
  </div>;
}

type Column = 'text' | 'money' | 'pill';
function Table({rows = 7, thumb, columns}: {rows?: number; thumb?: boolean; columns: Column[]}) {
  const template = `${thumb ? '44px ' : ''}minmax(0, 2.2fr) ${columns.map((c) => c === 'text' ? 'minmax(0, 1fr)' : '96px').join(' ')} 20px`;
  return <div className="sk-table">
    <div className="sk-table-head" style={{gridTemplateColumns: template}}>
      {thumb && <span/>}<i style={{width: 70}}/>{columns.map((c, i) => <i key={i} style={{width: c === 'text' ? 80 : 54}}/>)}<span/>
    </div>
    {Array.from({length: rows}, (_, r) => <div key={r} className="sk-row" style={{gridTemplateColumns: template}}>
      {thumb && <i className="sk-thumb"/>}
      <div className="sk-stack"><i style={{width: widths[r % widths.length], height: 13}}/><i style={{width: '38%', height: 10}}/></div>
      {columns.map((c, i) => <i key={i} className={`sk-cell-${c}`} style={c === 'text' ? {width: widths[(r + i + 3) % widths.length]} : undefined}/>)}
      <i className="sk-chevron"/>
    </div>)}
  </div>;
}

function CardHead({wide}: {wide?: boolean}) {
  return <div className="sk-card-head"><i className="sk-icon"/><div className="sk-stack"><i style={{width: wide ? 150 : 110, height: 15}}/><i style={{width: wide ? 240 : 170, height: 11}}/></div></div>;
}

function Field({tall}: {tall?: boolean}) {
  return <div className="sk-field"><i style={{width: 96, height: 11}}/><i className={tall ? 'sk-textarea' : 'sk-input'}/></div>;
}

export function ListSkeleton({thumb, action, tabs, columns}: {thumb?: boolean; action?: boolean; tabs?: number; columns: Column[]}) {
  return <Frame>
    <Head action={action}/>
    {tabs !== 0 && <Toolbar tabs={tabs}/>}
    <Table thumb={thumb} columns={columns}/>
  </Frame>;
}

export function ProductEditorSkeleton() {
  return <Frame>
    <Head back/>
    <div className="sk-editor">
      <div className="sk-col">
        <div className="sk-card">
          <div className="sk-card-row"><CardHead wide/><i className="sk-segment"/></div>
          <Field/><Field tall/><Field tall/>
        </div>
        <div className="sk-card">
          <CardHead wide/>
          <div className="sk-gallery">{Array.from({length: 5}, (_, i) => <i key={i}/>)}</div>
        </div>
        <div className="sk-card">
          <CardHead/>
          <div className="sk-two"><Field/><Field/></div>
          <i className="sk-note"/>
        </div>
      </div>
      <div className="sk-col">
        <div className="sk-card">
          <CardHead/>
          {Array.from({length: 3}, (_, i) => <div key={i} className="sk-option"><i className="sk-icon"/><div className="sk-stack"><i style={{width: 70, height: 12}}/><i style={{width: 130, height: 10}}/></div></div>)}
          <Field/>
        </div>
        <div className="sk-card">
          <CardHead/>
          <Field/>
          <div className="sk-chips">{[74, 92, 66, 84, 58, 96, 70, 62].map((w, i) => <i key={i} style={{width: w}}/>)}</div>
        </div>
      </div>
    </div>
  </Frame>;
}

export function FormSkeleton({cards = 3}: {cards?: number}) {
  return <Frame>
    <Head/>
    <div className="sk-col sk-narrow">
      {Array.from({length: cards}, (_, c) => <div key={c} className="sk-card">
        <CardHead wide/>
        <div className="sk-two"><Field/><Field/></div>
        {c === 0 && <Field tall/>}
      </div>)}
    </div>
  </Frame>;
}

export function OrderSkeleton() {
  return <Frame>
    <Head back action/>
    <div className="sk-card od-progress sk-plain"><ol>{Array.from({length: 5}, (_, i) => <li key={i}><i className="sk-avatar" style={{width: 44, height: 44}}/><Plain h={12} w={76}/><Plain h={10} w={58}/></li>)}</ol></div>
    <div className="od-layout">
      <div className="od-main">
        <div className="sk-card"><CardHead/>
          {Array.from({length: 2}, (_, i) => <div key={i} className="sk-line-item"><i className="sk-thumb sk-thumb-lg"/><div className="sk-stack"><i style={{width: widths[i], height: 16}}/><i style={{width: '30%', height: 10}}/><span className="sk-pills"><i/><i/><i/></span></div><i className="sk-cell-money"/></div>)}
          {Array.from({length: 4}, (_, i) => <div key={i} className="sk-total"><i style={{width: 80}}/><i style={{width: 56}}/></div>)}
        </div>
        <div className="sk-card"><CardHead/>{Array.from({length: 3}, (_, i) => <div key={i} className="sk-line-item"><i className="sk-avatar sk-avatar-sm"/><div className="sk-stack"><i style={{width: 120, height: 12}}/><i style={{width: 90, height: 10}}/></div></div>)}</div>
      </div>
      <div className="od-side">
        <div className="sk-card"><CardHead/><Field/><Field tall/><i className="sk-button sk-block"/></div>
        <div className="sk-card"><CardHead/><div className="sk-line-item"><i className="sk-avatar sk-avatar-md"/><div className="sk-stack"><i style={{width: 120, height: 13}}/><i style={{width: 160, height: 10}}/></div></div>{Array.from({length: 2}, (_, i) => <Field key={i}/>)}</div>
        <div className="sk-card"><CardHead/>{Array.from({length: 4}, (_, i) => <Field key={i}/>)}</div>
      </div>
    </div>
  </Frame>;
}

export function DashboardSkeleton() {
  return <Frame>
    <div className="sk-head">
      <div className="sk-head-copy"><i className="sk-title" style={{width: 220}}/><i className="sk-line" style={{width: 150}}/></div>
      <div className="sk-tabs">{[52, 60, 60].map((w, i) => <i key={i} style={{width: w}}/>)}</div>
    </div>
    <div className="sk-dashboard">
      <div className="sk-hero">
        <i style={{width: 130, height: 12}}/><i style={{width: 150, height: 44}}/>
        <i className="sk-chart"/>
        <div className="sk-stats">{Array.from({length: 4}, (_, i) => <div key={i} className="sk-stack"><i style={{width: 70, height: 11}}/><i style={{width: 60, height: 24}}/><i style={{width: '80%', height: 6}}/></div>)}</div>
      </div>
      <div className="sk-card sk-today">
        <i style={{width: 60, height: 14}}/>
        <i className="sk-ring"/>
        <i style={{width: '70%', height: 11, justifySelf: 'center'}}/>
        <div className="sk-two"><i className="sk-tile"/><i className="sk-tile"/></div>
        <i className="sk-input"/>
      </div>
    </div>
    <div className="sk-dashboard">
      <div className="sk-card"><CardHead/><div className="sk-plan-slots">{[3, 2].map((count, i) => <div key={i} className="sk-slot sk-plain">
        <Plain h={14} w={96}/>
        {Array.from({length: count}, (_, r) => <div key={r} className="sk-row"><Plain h={12} w={32}/><span className="sk-stack" style={{flex: 1}}><Plain h={12} w={widths[r + i]}/><Plain h={10} w="60%"/></span><Pill w={70}/></div>)}
      </div>)}</div></div>
      <div className="sk-card"><CardHead/>{Array.from({length: 4}, (_, r) => <div key={r} className="sk-row"><i className="sk-thumb"/><Plain h={12} w={widths[r + 1]}/></div>)}</div>
    </div>
    <div className="sk-grid">{Array.from({length: 3}, (_, i) => <div key={i} className="sk-card"><CardHead/><i className="sk-block-chart"/></div>)}</div>
    <div className="sk-card"><CardHead/>{rows(4, (r, style) => <div className="ov-order" style={{...style, padding: '10px 0'}}>
      <span className="ol-ref"><Plain h={14} w={56}/><Plain h={10} w={74}/></span>
      <span className="ol-customer"><i className="sk-avatar sk-avatar-sm"/><span className="sk-stack" style={{flex: 1}}><Plain h={12} w={widths[r]}/><Plain h={10} w="60%"/></span></span>
      <span className="ol-delivery"><Plain h={12} w={110}/><Plain h={10} w={84}/></span>
      <span className="ol-status"><Pill w={88}/></span>
      <i className="ol-total sk-cell-money"/>
      <i className="sk-chevron"/>
    </div>)}</div>
  </Frame>;
}

export function AnalyticsSkeleton() {
  return <Frame>
    <Head/>
    <Toolbar tabs={3} search={false}/>
    <div className="sk-grid sk-grid-4">{Array.from({length: 4}, (_, i) => <div key={i} className="sk-card sk-kpi"><i style={{width: 80, height: 11}}/><i style={{width: 90, height: 26}}/><i style={{width: '100%', height: 26}}/></div>)}</div>
    <div className="sk-card"><CardHead wide/><i className="sk-chart"/></div>
    <div className="sk-grid">{Array.from({length: 2}, (_, i) => <div key={i} className="sk-card"><CardHead/><i className="sk-block-chart"/></div>)}</div>
  </Frame>;
}

/* ---- Page-specific outlines ------------------------------------------------------------------ */

function Pill({w = 72}: {w?: number}) { return <i className="sk-cell-pill" style={{width: w}}/>; }
function Plain({h = 15, w = 150}: {h?: number; w?: number | string}) { return <i style={{width: w, height: h}}/>; }
function Select() { return <div className="sk-field"><i style={{width: 80, height: 11}}/><i className="sk-input"/></div>; }
function Switch() { return <div className="sk-switch"><div className="sk-stack"><Plain h={13} w={160}/><Plain h={10} w="min(320px, 70%)"/></div><i className="sk-toggle"/></div>; }

/** Orders: filter card, result count, one card per order with reference, state and total. */
/** Orders: four work-queue tiles, status tabs, search with the live/test switch, then the order table. */
export function OrdersSkeleton() {
  return <Frame>
    <Head action/>
    <div className="ol-tiles">{['pending_payment', 'confirmed', 'preparing', 'today'].map(key => <div key={key} className={`ol-tile ol-tile-${key} sk-plain`}><Plain h={11} w={96}/><Plain h={26} w={40}/><Plain h={10} w={130}/></div>)}</div>
    <Toolbar tabs={7} search={false}/>
    <div className="pl-filters"><i className="sk-input sk-grow"/><div className="sk-tabs">{[48, 96, 84].map((w, i) => <i key={i} style={{width: w}}/>)}</div><i className="sk-input" style={{width: 72}}/></div>
    <Plain h={11} w={190}/>
    <div className="pl-table ol-table sk-plain">
      <div className="ol-head">{[54, 70, 48, 62, 50, 46, 44].map((w, i) => <i key={i} className={['', '', 'ol-col-items', '', 'ol-col-payment', '', 'ol-col-total'][i]} style={{width: w, height: 10}}/>)}<span/></div>
      {rows(6, (r, style) => <div className="ol-row" style={style}>
        <span className="ol-ref"><Plain h={14} w={56}/><Plain h={10} w={74}/></span>
        <span className="ol-customer"><i className="sk-avatar sk-avatar-sm"/><span className="sk-stack" style={{flex: 1}}><Plain h={12} w={widths[r]}/><Plain h={10} w="70%"/></span></span>
        <span className="ol-items"><Plain h={12} w={widths[(r + 2) % widths.length]}/></span>
        <span className="ol-delivery"><Plain h={12} w={110}/><Plain h={10} w={84}/></span>
        <span className="ol-payment"><Plain h={12} w={70}/><Plain h={10} w={56}/></span>
        <span className="ol-status"><Pill w={88}/></span>
        <i className="ol-total sk-cell-money"/>
        <i className="sk-chevron"/>
      </div>)}
    </div>
  </Frame>;
}

/** Products list: status tabs and the attention filter, search with category and sort, then the product table. */
export function ProductsSkeleton() {
  return <Frame>
    <Head action/>
    <div className="pl-toolbar"><div className="sk-tabs">{[64, 88, 70, 62].map((w, i) => <i key={i} style={{width: w}}/>)}</div><i className="sk-chip-button"/></div>
    <Filters selects={2}/>
    <Plain h={11} w={170}/>
    <div className="pl-table sk-plain">
      <div className="pl-head">{[54, 70, 40, 44, 58, 66].map((w, i) => <i key={i} className={['', 'pl-col-categories', 'pl-col-price', '', '', 'pl-col-updated'][i]} style={{width: w, height: 10}}/>)}<span/></div>
      {rows(7, (r, style) => <div className="pl-row" style={style}>
        <span className="pl-product"><i className="sk-thumb sk-thumb-lg"/><span className="sk-stack" style={{flex: 1}}><Plain h={13} w={widths[r]}/><Plain h={10} w="42%"/></span></span>
        <span className="pl-categories"><Pill w={r % 3 ? 92 : 70}/></span>
        <span className="pl-price"><i className="sk-cell-money"/></span>
        <span className="pl-status"><Pill w={78}/></span>
        <span className="pl-ready">{r % 3 === 0 ? <span className="sk-squares"><i/><i/><i/></span> : <Plain h={12} w={52}/>}</span>
        <span className="pl-updated"><Plain h={11} w={44}/></span>
        <span className="pl-actions"><i className="sk-chevron"/></span>
      </div>)}
    </div>
  </Frame>;
}

/** The search row shared by the list pages: a wide search box, labelled selects and the search button. */
function Filters({selects}: {selects: number}) {
  return <div className="pl-filters">
    <i className="sk-input sk-grow"/>
    {Array.from({length: selects}, (_, i) => <div key={i} className="pl-select"><Plain h={9} w={54}/><i className="sk-input"/></div>)}
    <i className="sk-input" style={{width: 72}}/>
  </div>;
}

/** Rows fade towards the bottom so the outline reads as "more below" rather than a fixed count. */
function rows(count: number, row: (index: number, style: React.CSSProperties) => React.ReactElement) {
  return Array.from({length: count}, (_, r) => <Fragment key={r}>{row(r, {opacity: 1 - r * (0.55 / count)})}</Fragment>);
}

/** Form on the left, saved records on the right (coupons, sets, cross-sells). */
function Split({form, children}: {form: React.ReactNode; children: React.ReactNode}) {
  return <div className="sk-split">
    <div className="sk-card"><Plain h={16} w={130}/>{form}</div>
    <div className="sk-card sk-flush"><div className="sk-flush-head"><Plain h={16} w={120}/><Plain h={11} w={80}/></div>{children}</div>
  </div>;
}

export function CouponsSkeleton() {
  return <Frame>
    <Head/>
    <Split form={<><Field/><div className="sk-two"><Select/><Field/></div><div className="sk-two"><Field/><Field/></div><div className="sk-two"><Field/><Field/></div><i className="sk-button"/></>}>
      {Array.from({length: 6}, (_, i) => <div key={i} className="sk-coupon">
        <div className="sk-stack"><i className="sk-code"/><Plain h={10} w={widths[i]}/></div>
        <div className="sk-stack"><Plain h={14} w={60}/><Plain h={10} w={90}/></div>
        <div className="sk-stack"><Plain h={11} w={70}/><i className="sk-meter"/></div>
        <Pill/><i className="sk-chevron"/>
      </div>)}
    </Split>
  </Frame>;
}

export function SetsSkeleton() {
  return <Frame>
    <Head/>
    <div className="sk-card">
      <div className="sk-stack"><Plain h={16} w={150}/><Plain h={11} w="min(380px, 80%)"/></div>
      <div className="sk-addons">{Array.from({length: 6}, (_, i) => <div key={i} className="sk-addon"><i className="sk-thumb"/><div className="sk-stack"><Plain h={13} w={widths[i]}/><Plain h={10} w={56}/></div><i className="sk-ghost"/></div>)}</div>
    </div>
    <Split form={<><Select/><Field/><div className="sk-two"><Field/><Field/></div><div className="sk-chips">{[90, 110, 80, 100].map((w, i) => <i key={i} style={{width: w}}/>)}</div><i className="sk-button"/></>}>
      {Array.from({length: 4}, (_, i) => <div key={i} className="sk-set">
        <div className="sk-set-visual"><i className="sk-thumb sk-thumb-lg"/><div><i/><i/><i/></div></div>
        <div className="sk-stack"><Plain h={14} w={widths[i]}/><Plain h={10} w="80%"/></div>
        <div className="sk-stack sk-end"><Plain h={10} w={56}/><Plain h={14} w={70}/></div>
        <Pill w={64}/><i className="sk-chevron"/>
      </div>)}
    </Split>
  </Frame>;
}

export function CrossSellSkeleton() {
  return <Frame>
    <Head/>
    <Split form={<><Select/><Select/><Select/><i className="sk-button"/></>}>
      <div className="sk-table sk-bare">
        <div className="sk-table-head" style={{gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr) 96px'}}><i style={{width: 60}}/><i style={{width: 60}}/><i style={{width: 50}}/></div>
        {Array.from({length: 5}, (_, i) => <div key={i} className="sk-row sk-row-short" style={{gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr) 96px'}}>
          <Plain h={13} w={widths[i]}/><Plain h={13} w={widths[(i + 3) % 8]}/><Pill w={70}/>
        </div>)}
      </div>
    </Split>
  </Frame>;
}

/** Customers: three summary tiles, sort tabs and search, then a table led by an initial circle. */
/** Customers: four summary tiles, group tabs, search and sort, then one row per customer. */
export function CustomersSkeleton() {
  return <Frame>
    <Head/>
    <div className="sk-tiles">{Array.from({length: 4}, (_, i) => <div key={i} className="sk-stack"><Plain h={11} w={90}/><Plain h={26} w={i === 1 || i === 3 ? 64 : 100}/><Plain h={10} w={120}/></div>)}</div>
    <div className="pl-toolbar"><div className="sk-tabs">{[56, 104, 56, 64, 82].map((w, i) => <i key={i} style={{width: w}}/>)}</div><i className="sk-chip-button" style={{width: 190}}/></div>
    <Filters selects={1}/>
    <Plain h={11} w={170}/>
    <div className="pl-table cl-table sk-plain">
      <div className="cl-head">{[70, 52, 44, 56, 56, 72].map((w, i) => <i key={i} className={['', 'cl-col-place', 'cl-col-num', 'cl-col-num', 'cl-col-num cl-col-avg', ''][i]} style={{width: w, height: 10}}/>)}<span/></div>
      {rows(6, (r, style) => <div className="cl-row" style={style}>
        <span className="cl-person"><i className="sk-avatar sk-avatar-md"/><span className="sk-stack" style={{flex: 1}}><Plain h={13} w={widths[r]}/><Plain h={10} w="64%"/><span className="sk-pills"><i/>{r % 2 === 0 && <i/>}</span></span></span>
        <span className="cl-place"><Plain h={12} w={90}/></span>
        <i className="cl-num sk-cell-money" style={{width: 20}}/>
        <i className="cl-num cl-spent sk-cell-money"/>
        <i className="cl-num cl-avg sk-cell-money"/>
        <span className="cl-last sk-stack"><Plain h={12} w={70}/><Plain h={10} w={110}/></span>
        <i className="sk-chevron"/>
      </div>)}
    </div>
  </Frame>;
}

/** Delivery: coverage tiles, filter and search, then one row per district with coverage bar and switch. */
export function DeliverySkeleton() {
  return <Frame>
    <Head/>
    <div className="sk-tiles">{Array.from({length: 3}, (_, i) => <div key={i} className="sk-stack"><Plain h={11} w={130}/><Plain h={26} w={i === 2 ? 90 : 70}/>{i === 1 && <i className="sk-meter"/>}</div>)}</div>
    <Toolbar tabs={3}/>
    <div className="sk-card sk-flush">{Array.from({length: 7}, (_, i) => <div key={i} className="sk-dz-row">
      <i className="sk-pin"/>
      <div className="sk-stack"><Plain h={14} w={widths[i]}/><Plain h={10} w="45%"/></div>
      <div className="sk-stack"><Plain h={11} w={54}/><i className="sk-meter"/></div>
      <Pill w={92}/><i className="sk-toggle-lg"/><i className="sk-chevron"/>
    </div>)}</div>
  </Frame>;
}

/** Team: members and invite side by side, then the role cards. */
export function TeamSkeleton() {
  return <Frame>
    <Head/>
    <div className="sk-team">
      <div className="sk-card sk-flush">
        <div className="sk-flush-head"><Plain h={16} w={90}/><Plain h={11} w={60}/></div>
        <div className="sk-members">{Array.from({length: 4}, (_, i) => <div key={i} className="sk-member">
          <i className="sk-avatar"/><div className="sk-stack"><Plain h={13} w={widths[i]}/><Plain h={10} w="60%"/></div><Pill w={84}/><i className="sk-dot"/>
        </div>)}</div>
      </div>
      <div className="sk-card"><Plain h={16} w={110}/><Plain h={11} w="90%"/><Field/><Select/><i className="sk-button"/></div>
    </div>
    <div className="sk-stack"><Plain h={28} w={170}/><Plain h={12} w="min(520px, 90%)"/></div>
    <div className="sk-roles">{Array.from({length: 4}, (_, i) => <div key={i} className="sk-card">
      <div className="sk-card-row"><div className="sk-stack"><Plain h={16} w={100}/><Plain h={10} w={140}/></div><Pill w={56}/></div>
      <div className="sk-chips">{[80, 96, 70, 88, 64].slice(0, 3 + (i % 3)).map((w, j) => <i key={j} style={{width: w}}/>)}</div>
    </div>)}</div>
  </Frame>;
}

/** New product: the long one-column form with titled sections, two folded sections and the save row. */
export function NewProductSkeleton() {
  return <Frame>
    <Head action/>
    <div className="sk-col sk-form-wide">
      <div className="sk-card"><Plain h={18} w={140}/><div className="sk-two"><Field/><Field/></div><div className="sk-two"><Field/><Field/></div><Field tall/></div>
      <div className="sk-card"><Plain h={18} w={110}/><Field/><Plain h={10} w="60%"/></div>
      <div className="sk-card"><Plain h={18} w={120}/><div className="sk-chips">{[90, 110, 80, 100, 96, 84].map((w, i) => <i key={i} style={{width: w}}/>)}</div></div>
      <div className="sk-card"><Plain h={18} w={150}/><div className="sk-two"><Field/><Field/></div></div>
      <div className="sk-card sk-folded"><Plain h={15} w={130}/></div>
      <div className="sk-card sk-folded"><Plain h={15} w={110}/></div>
      <i className="sk-button"/>
    </div>
  </Frame>;
}

/** Store settings: switch rows that reveal text fields, then plain field cards; sticky save bar. */
export function SettingsSkeleton() {
  return <Frame>
    <Head/>
    <div className="sk-col sk-narrow">
      <div className="sk-card"><CardHead wide/><Switch/><div className="sk-two"><Field/><Field/></div><Switch/></div>
      <div className="sk-card"><CardHead wide/><div className="sk-two"><Field/><Field/></div></div>
      <div className="sk-card"><CardHead wide/><div className="sk-two"><Field/><Field/></div><div className="sk-two"><Field/><Field/></div><Field/></div>
      <div className="sk-savebar"><Plain h={11} w={180}/><i className="sk-button"/></div>
    </div>
  </Frame>;
}

/** Payments: VAT chips, the method list, bank accounts and card on delivery. */
export function PaymentsSkeleton() {
  return <Frame>
    <Head/>
    <div className="sk-col sk-narrow">
      <div className="sk-card"><CardHead wide/><div className="sk-chips">{[56, 56, 56, 56].map((w, i) => <i key={i} className="sk-chip-sq" style={{width: w}}/>)}<i className="sk-chip-sq" style={{width: 110}}/></div><i className="sk-note"/></div>
      <div className="sk-card"><div className="sk-card-row"><CardHead wide/><Pill w={90}/></div>{Array.from({length: 3}, (_, i) => <div key={i} className="sk-option"><i className="sk-icon"/><div className="sk-stack"><Plain h={12} w={110}/><Plain h={10} w={220}/></div><Pill w={110}/></div>)}</div>
      <div className="sk-card"><CardHead wide/><Switch/><div className="sk-account"><i className="sk-avatar sk-avatar-sm"/><Field/><Field/><Field/></div><i className="sk-button"/><div className="sk-two"><Field tall/><Field tall/></div></div>
      <div className="sk-card"><CardHead wide/><Switch/></div>
      <div className="sk-savebar"><Plain h={11} w={180}/><i className="sk-button"/></div>
    </div>
  </Frame>;
}

/** Own profile: photo and personal details, then e-mail and password side by side. */
export function ProfileSkeleton() {
  return <Frame>
    <Head/>
    <div className="sk-col sk-narrow">
      <div className="sk-card">
        <Plain h={17} w={110}/><Plain h={11} w="min(360px, 80%)"/>
        <div className="sk-avatar-row"><i className="sk-avatar sk-avatar-lg"/><div className="sk-stack"><Plain h={13} w={110}/><Plain h={10} w={220}/><i className="sk-button sk-button-sm"/></div></div>
        <div className="sk-two"><Field/><Field/></div><div className="sk-two"><Select/></div><Switch/><i className="sk-button"/>
      </div>
      <div className="sk-card"><Plain h={17} w={140}/>
        <div className="sk-two sk-top"><div className="sk-col"><Plain h={15} w={100}/><Field/><i className="sk-button"/></div><div className="sk-col"><Plain h={15} w={110}/><Field/><div className="sk-two"><Field/><Field/></div><i className="sk-button"/></div></div>
      </div>
    </div>
  </Frame>;
}
