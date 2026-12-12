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



function CardHead({wide}: {wide?: boolean}) {
  return <div className="sk-card-head"><i className="sk-icon"/><div className="sk-stack"><i style={{width: wide ? 150 : 110, height: 15}}/><i style={{width: wide ? 240 : 170, height: 11}}/></div></div>;
}

function Field({tall}: {tall?: boolean}) {
  return <div className="sk-field"><i style={{width: 96, height: 11}}/><i className={tall ? 'sk-textarea' : 'sk-input'}/></div>;
}


/** Product editor: copy, photos, price, measures and allergens on the left; status and code on the right. */
export function ProductEditorSkeleton() {
  return <Frame>
    <Head back action/>
    <div className="product-editor">
      <div className="product-editor-main">
        <section className="admin-card product-editor-card sk-plain"><div className="sk-card-row"><Heading icon w={150}/><i className="sk-segment"/></div><AField/><AField tall/><AField tall/></section>
        <section className="admin-card product-editor-card sk-plain"><Heading icon w={110}/><div className="sk-gallery">{Array.from({length: 4}, (_, i) => <i key={i}/>)}</div></section>
        <section className="admin-card product-editor-card sk-plain"><Heading icon w={100}/><div className="admin-form-grid"><AField/><AField/></div><i className="sk-note"/><AField hint/></section>
        <section className="admin-card product-editor-card sk-plain"><Heading icon w={150}/><div className="sk-two"><Field/><Field/></div><div className="sk-two"><Field/><Field/></div></section>
        <section className="admin-card product-editor-card sk-plain"><Heading icon w={130}/><div className="sk-chips">{[80, 96, 70, 88, 76, 92, 66, 84].map((w, i) => <i key={i} style={{width: w}}/>)}</div></section>
      </div>
      <aside className="product-editor-side">
        <section className="admin-card product-editor-card sk-plain"><Heading icon w={90}/>{Array.from({length: 3}, (_, i) => <div key={i} className="sk-option"><i className="sk-icon"/><div className="sk-stack"><Plain h={12} w={70}/><Plain h={10} w={130}/></div></div>)}<AField/></section>
        <section className="admin-card product-editor-card sk-plain"><Heading icon w={110}/><AField/><AField/><div className="sk-chips">{[74, 92, 66, 84, 58, 96].map((w, i) => <i key={i} style={{width: w}}/>)}</div></section>
      </aside>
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

/** Analytics: the six-figure tile strip, visitors chart, heatmap and sources, three splits, the product table, pages and coupons. */
export function AnalyticsSkeleton() {
  return <Frame>
    <Head action/>
    <Tiles count={6}/>
    <section className="admin-card sk-plain"><Heading/><i className="sk-chart" style={{height: 220}}/></section>
    <div className="admin-grid admin-grid-wide">
      <section className="admin-card sk-plain"><Heading intro={false}/><div className="sk-heat">{Array.from({length: 7 * 24}, (_, i) => <i key={i}/>)}</div></section>
      <section className="admin-card sk-plain"><Heading intro={false}/>{Array.from({length: 5}, (_, i) => <div key={i} className="sk-bar-row"><Plain h={11} w={widths[i]}/><i className="sk-meter" style={{width: `${90 - i * 15}%`}}/></div>)}</section>
    </div>
    <div className="admin-grid admin-grid-3">{Array.from({length: 3}, (_, i) => <section key={i} className="admin-card sk-plain"><Heading intro={false} w={110}/><i className="sk-segbar"/><div className="sk-legend"><Plain h={10} w={70}/><Plain h={10} w={60}/></div></section>)}</div>
    <section className="admin-card sk-plain"><Heading/>{Array.from({length: 5}, (_, i) => <div key={i} className="sk-line-item"><i className="sk-thumb"/><div className="sk-stack"><Plain h={13} w={widths[i]}/><Plain h={10} w="30%"/></div><span className="sk-nums">{Array.from({length: 4}, (_, j) => <i key={j}/>)}</span></div>)}</section>
    <div className="admin-grid admin-grid-wide">
      <section className="admin-card sk-plain"><Heading intro={false}/>{Array.from({length: 5}, (_, i) => <div key={i} className="sk-bar-row"><Plain h={11} w={widths[i + 2]}/><i className="sk-meter" style={{width: `${85 - i * 14}%`}}/></div>)}</section>
      <section className="admin-card sk-plain"><Heading intro={false}/>{Array.from({length: 3}, (_, i) => <div key={i} className="sk-total"><i style={{width: 80}}/><i style={{width: 56}}/></div>)}</section>
    </div>
  </Frame>;
}

/* ---- Page-specific outlines ------------------------------------------------------------------ */

function Pill({w = 72}: {w?: number}) { return <i className="sk-cell-pill" style={{width: w}}/>; }
function Plain({h = 15, w = 150}: {h?: number; w?: number | string}) { return <i style={{width: w, height: h}}/>; }
function Select() { return <div className="sk-field"><i style={{width: 80, height: 11}}/><i className="sk-input"/></div>; }
function Switch() { return <div className="sk-switch"><div className="sk-stack"><Plain h={13} w={160}/><Plain h={10} w="min(320px, 70%)"/></div><i className="sk-toggle"/></div>; }

/* ---- Pieces drawn with the pages' own classes, so cards, grids and rows land where the real ones will ---- */

/** A card title with its muted intro line, as admin-card-head renders it. */
function Heading({intro = true, icon, w = 140, children}: {intro?: boolean; icon?: boolean; w?: number; children?: React.ReactNode}) {
  const text = <div className="sk-stack"><Plain h={16} w={w}/>{intro && <Plain h={11} w="min(300px, 70%)"/>}</div>;
  return <header className={`admin-card-head${icon ? ' pe-head' : ''}`}>
    {icon ? <div className="pe-head-title"><span className="pe-icon sk-plain"><i style={{width: 18, height: 18}}/></span>{text}</div> : text}
    {children}
  </header>;
}
/** A labelled input as admin-field lays it out. */
function AField({span, tall, hint}: {span?: boolean; tall?: boolean; hint?: boolean}) {
  return <div className={`admin-field${span ? ' admin-span-2' : ''}`}><Plain h={11} w={90}/><i className={tall ? 'sk-textarea' : 'sk-input'}/>{hint && <Plain h={10} w="55%"/>}</div>;
}
/** The switch row used on the settings and payment pages. */
function SettingSwitch() {
  return <div className="settings-switch sk-plain"><span className="settings-switch-text"><Plain h={13} w={170}/><Plain h={10} w="min(340px, 75%)"/></span><i className="sk-toggle"/></div>;
}
/** The sticky save bar at the bottom of the settings forms. */
function SaveBar() {
  return <div className="settings-bar sk-plain"><Plain h={11} w={200}/><i className="sk-button"/></div>;
}
/** Summary tiles in the admin-tiles strip. */
function Tiles({count, className = ''}: {count: number; className?: string}) {
  return <div className={`admin-tiles ${className} sk-plain`}>{Array.from({length: count}, (_, i) => <div key={i}><Plain h={11} w={[90, 110, 80, 100, 96, 70][i % 6]}/><Plain h={26} w={[70, 56, 90, 64, 80, 60][i % 6]}/></div>)}</div>;
}

/** Orders: filter card, result count, one card per order with reference, state and total. */
/** Orders: four work-queue tiles, status tabs, search with the live/test switch, then the order table. */
export function OrdersSkeleton() {
  return <Frame>
    <Head action/>
    <div className="ol-tiles">{['pending_payment', 'confirmed', 'preparing', 'today'].map(key => <div key={key} className={`ol-tile ol-tile-${key} sk-plain`}><Plain h={11} w={96}/><Plain h={26} w={40}/><Plain h={10} w={130}/></div>)}</div>
    <div className="pl-toolbar"><div className="sk-tabs">{[56, 110, 86, 96, 84, 92, 80, 76].map((w, i) => <i key={i} style={{width: w}}/>)}</div></div>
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


/** Coupons: the new-coupon form beside the coupon list, each row with code, value, usage, dates and state. */
export function CouponsSkeleton() {
  return <Frame>
    <Head/>
    <div className="admin-columns admin-columns-form">
      <section className="admin-card sk-plain"><Heading intro={false} w={120}/>
        <div className="admin-form-grid"><AField span hint/><div className="admin-field admin-span-2"><Plain h={11} w={70}/><div className="sk-two"><i className="sk-input"/><i className="sk-input"/></div></div><AField/><AField/><AField/><AField hint/><AField/><AField/>
          <div className="admin-span-2 sk-checks"><i className="sk-toggle"/><Plain h={12} w={150}/><i className="sk-toggle"/><Plain h={12} w={90}/></div>
          <div className="admin-span-2"><i className="sk-button"/></div></div>
      </section>
      <section className="admin-card admin-card-flush sk-plain"><Heading intro={false} w={110}><Plain h={11} w={80}/></Heading>
        <ul className="admin-coupons">{rows(6, (i, style) => <li style={style}><details><summary>
          <span className="admin-coupon-code"><i className="sk-code"/><Plain h={10} w={widths[i]}/></span>
          <span className="admin-coupon-value"><Plain h={14} w={60}/><Plain h={10} w={90}/></span>
          <span className="admin-coupon-use"><Plain h={11} w={70}/><i className="sk-meter"/></span>
          <span className="admin-coupon-dates"><Plain h={11} w={120}/></span>
          <Pill w={70}/><span className="admin-chevron" aria-hidden="true"/>
        </summary></details></li>)}</ul>
      </section>
    </div>
  </Frame>;
}

/** Sets: the add-on list card, then the new-set form beside the saved sets. */
export function SetsSkeleton() {
  return <Frame>
    <Head/>
    <section className="admin-card sk-plain"><Heading w={130}/>
      <ul className="admin-addon-list">{Array.from({length: 4}, (_, i) => <li key={i}><i className="sk-thumb sk-thumb-lg"/><div className="sk-stack"><Plain h={13} w={widths[i]}/><Plain h={10} w={56}/></div><i className="sk-ghost"/></li>)}</ul>
    </section>
    <div className="admin-columns admin-columns-form">
      <section className="admin-card sk-plain"><Heading intro={false} w={110}/>
        <div className="admin-form-grid"><AField span/><div className="admin-field admin-span-2"><Plain h={11} w={80}/><div className="sk-picks">{Array.from({length: 4}, (_, i) => <i key={i}/>)}</div></div><AField/><AField/><AField/><div className="admin-field"><Plain h={11} w={120}/><Plain h={11} w={100}/><Plain h={11} w={80}/></div>
          <div className="admin-span-2 sk-checks"><i className="sk-toggle"/><Plain h={12} w={110}/><i className="sk-toggle"/><Plain h={12} w={130}/></div>
          <div className="admin-span-2"><i className="sk-button"/></div></div>
      </section>
      <section className="admin-card admin-card-flush sk-plain"><Heading intro={false} w={100}/>
        <ul className="admin-sets">{rows(4, (i, style) => <li style={style}><details><summary>
          <span className="admin-set-visual"><i className="sk-thumb sk-thumb-lg"/><span className="admin-set-addons"><i/><i/><i/></span></span>
          <span className="admin-set-copy"><Plain h={14} w={widths[i]}/><Plain h={10} w="80%"/></span>
          <span className="admin-set-price"><Plain h={10} w={56}/><Plain h={14} w={70}/></span>
          <span className="admin-set-flags"><Pill w={64}/></span><span className="admin-chevron" aria-hidden="true"/>
        </summary></details></li>)}</ul>
      </section>
    </div>
  </Frame>;
}

/** Cross-sells: the three-select rule form beside the rule table. */
export function CrossSellSkeleton() {
  return <Frame>
    <Head/>
    <div className="admin-columns admin-columns-form">
      <section className="admin-card sk-plain"><Heading intro={false} w={110}/><div className="sk-col"><Select/><Select/><Select/><i className="sk-button"/></div></section>
      <section className="admin-card sk-plain"><Heading intro={false} w={90}/>
        <div className="sk-table sk-bare">
          <div className="sk-table-head" style={{gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr) 96px'}}><i style={{width: 60}}/><i style={{width: 60}}/><i style={{width: 50}}/></div>
          {Array.from({length: 5}, (_, i) => <div key={i} className="sk-row sk-row-short" style={{gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr) 96px'}}><Plain h={13} w={widths[i]}/><Plain h={13} w={widths[(i + 3) % 8]}/><Pill w={70}/></div>)}
        </div>
      </section>
    </div>
  </Frame>;
}

/** Customers: three summary tiles, sort tabs and search, then a table led by an initial circle. */
/** Customers: four summary tiles, group tabs, search and sort, then one row per customer. */
export function CustomersSkeleton() {
  return <Frame>
    <Head/>
    <Tiles count={4} className="cl-tiles"/>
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

/** Delivery: the delivery hours card, coverage tiles, filter and search, then one row per district. */
export function DeliverySkeleton() {
  return <Frame>
    <Head/>
    <section className="admin-card settings-card dh-card sk-plain"><Heading icon w={150}/>
      <div className="dh-preview"><Plain h={11} w={70}/><Pill w={110}/><Pill w={110}/></div>
      <div className="dh-rows"><ol>{Array.from({length: 2}, (_, i) => <li key={i}><i className="pay-account-number sk-num"/><AField/><i className="dh-dash" style={{width: 10, height: 2}}/><AField/><i className="admin-icon-button sk-icon"/></li>)}</ol>
        <i className="sk-button pay-add" style={{width: 170}}/><div className="admin-field pay-window"><Plain h={11} w={90}/><i className="sk-input"/><Plain h={10} w="55%"/></div></div>
      <div className="dh-actions"><i className="sk-button"/></div>
    </section>
    <div className="dz">
      <Tiles count={3} className="dz-tiles"/>
      <div className="admin-toolbar"><div className="sk-tabs">{[56, 70, 70].map((w, i) => <i key={i} style={{width: w}}/>)}</div><i className="sk-search"/></div>
      <section className="admin-card admin-card-flush dz-card sk-plain"><ul className="dz-list">{rows(7, (i, style) => <li className="dz-district" style={style}><div className="dz-row">
        <span className="dz-expand"><span className="dz-pin"><i style={{width: 18, height: 18}}/></span><span className="dz-name sk-stack"><Plain h={14} w={widths[i]}/><Plain h={10} w="45%"/></span></span>
        <div className="dz-coverage"><Plain h={11} w={54}/><i className="sk-meter"/></div>
        <Pill w={92}/><i className="sk-toggle-lg"/><i className="sk-chevron"/>
      </div></li>)}</ul></section>
    </div>
  </Frame>;
}

/** Team: members beside the invite form, then the role cards. */
export function TeamSkeleton() {
  return <Frame>
    <Head/>
    <div className="admin-grid team-layout">
      <section className="admin-card admin-card-flush sk-plain"><Heading intro={false} w={90}><Plain h={11} w={60}/></Heading>
        <ul className="team-list">{Array.from({length: 4}, (_, i) => <li key={i} className="team-member">
          <i className="sk-avatar"/><div className="team-who sk-stack"><Plain h={13} w={widths[i]}/><Plain h={10} w="55%"/></div>
          <div className="team-controls"><i className="sk-input" style={{width: 150}}/><i className="sk-toggle"/></div>
        </li>)}</ul>
      </section>
      <section className="admin-card team-invite-card sk-plain"><Heading intro={false} w={110}/><Plain h={11} w="90%"/><div className="team-invite"><AField/><AField/><i className="sk-button"/></div></section>
    </div>
    <section className="team-roles">
      <header className="team-roles-head sk-stack"><Plain h={26} w={170}/><Plain h={12} w="min(520px, 90%)"/></header>
      <div className="team-role-grid">{Array.from({length: 4}, (_, i) => <article key={i} className="team-role-card sk-plain">
        <div className="sk-card-row"><div className="sk-stack"><Plain h={16} w={100}/><Plain h={10} w={140}/></div><Plain h={11} w={90}/></div>
        <Plain h={11} w="70%"/><Plain h={13} w={110}/>
      </article>)}</div>
    </section>
  </Frame>;
}

/** New product: the one-column form with titled sections, two folded sections and the save row. */
export function NewProductSkeleton() {
  return <Frame>
    <Head action/>
    <div className="product-editor">
      <section className="editor-section sk-plain"><Plain h={18} w={140}/><div className="editor-grid"><Field/><Field/><Field/><Field/></div><Field tall/><Field tall/></section>
      <section className="editor-section sk-plain"><Plain h={18} w={110}/><Field/><Plain h={10} w="60%"/></section>
      <section className="editor-section sk-plain"><Plain h={18} w={120}/><div className="sk-chips">{[90, 110, 80, 100, 96, 84].map((w, i) => <i key={i} style={{width: w}}/>)}</div></section>
      <section className="editor-section sk-plain"><Plain h={18} w={150}/><Plain h={10} w="70%"/><div className="sk-two"><Field/><Field/></div><div className="sk-two"><Field/><Field/></div></section>
      <section className="editor-section sk-plain"><Plain h={18} w={130}/><Plain h={10} w="70%"/><div className="sk-chips">{[80, 96, 70, 88, 76, 92, 66, 84].map((w, i) => <i key={i} style={{width: w}}/>)}</div></section>
      <div className="editor-section sk-plain sk-folded"><Plain h={15} w={130}/></div>
      <div className="editor-section sk-plain sk-folded"><Plain h={15} w={110}/></div>
      <div className="editor-save"><i className="sk-button"/><Plain h={11} w={220}/></div>
    </div>
  </Frame>;
}

/** Store settings: shop status with its switches, the announcement, contact details, then the save bar. */
export function SettingsSkeleton() {
  return <Frame>
    <Head/>
    <div className="settings-form">
      <section className="admin-card settings-card sk-plain"><Heading w={130}><Pill w={90}/></Heading><SettingSwitch/><SettingSwitch/></section>
      <section className="admin-card settings-card sk-plain"><Heading w={110}/><div className="admin-form-grid"><AField/><AField/></div></section>
      <section className="admin-card settings-card sk-plain"><Heading w={140}/><div className="admin-form-grid"><AField/><AField/><AField hint/><AField hint/></div><AField tall/></section>
      <SaveBar/>
    </div>
  </Frame>;
}

/** Payments: VAT chips, the card method, bank transfer with its accounts, cash on delivery, then the save bar. */
export function PaymentsSkeleton() {
  return <Frame>
    <Head/>
    <div className="settings-form payments-form">
      <section className="admin-card settings-card sk-plain"><Heading icon w={110}/><div className="sk-chips">{[56, 56, 56, 56].map((w, i) => <i key={i} className="sk-chip-sq" style={{width: w}}/>)}<i className="sk-chip-sq" style={{width: 130}}/></div><Plain h={12} w="60%"/><i className="sk-note"/></section>
      <section className="admin-card settings-card sk-plain"><Heading icon w={140}><Pill w={90}/></Heading><div className="sk-option"><i className="sk-icon"/><div className="sk-stack sk-fill"><Plain h={12} w={110}/><Plain h={10} w="min(240px, 90%)"/></div><Pill w={90}/></div></section>
      <section className="admin-card settings-card sk-plain"><Heading icon w={120}/><SettingSwitch/><div className="sk-account"><i className="sk-avatar sk-avatar-sm"/><Field/><Field/><Field/></div><i className="sk-button" style={{width: 150}}/><AField hint/><div className="admin-form-grid"><AField tall/><AField tall/></div></section>
      <section className="admin-card settings-card sk-plain"><Heading icon w={130}/><SettingSwitch/></section>
      <SaveBar/>
    </div>
  </Frame>;
}

/** Own profile: photo and personal details, then e-mail and password side by side. */
export function ProfileSkeleton() {
  return <Frame>
    <Head/>
    <div className="panel-profile">
      <section className="account-section sk-plain">
        <Plain h={20} w={110}/><Plain h={11} w="min(360px, 80%)"/>
        <div className="sk-avatar-row"><i className="sk-avatar sk-avatar-lg"/><div className="sk-stack"><Plain h={13} w={110}/><Plain h={10} w={220}/><i className="sk-button sk-button-sm"/></div></div>
        <div className="sk-two"><Field/><Field/></div><div className="sk-two"><Select/></div><Switch/><i className="sk-button"/>
      </section>
      <section className="account-section sk-plain"><Plain h={20} w={140}/>
        <div className="account-security"><div className="sk-col"><Plain h={15} w={100}/><Field/><i className="sk-button"/></div><div className="sk-col"><Plain h={15} w={110}/><Field/><div className="sk-two"><Field/><Field/></div><i className="sk-button"/></div></div>
      </section>
    </div>
  </Frame>;
}

/** Reviews: the three state tabs, then review cards with their buttons. */
export function ReviewsSkeleton() {
  return <Frame>
    <Head/>
    <div className="admin-segments rv-segments sk-plain"><div className="sk-tabs">{[128, 84, 96].map((w, i) => <i key={i} style={{width: w}}/>)}</div></div>
    <ul className="rv-list">{rows(4, (i, style) => <li className="admin-card rv-card sk-plain" style={style}>
      <div className="rv-head"><i className="sk-avatar"/><span className="sk-stack" style={{flex: 1}}><Plain h={13} w={120}/><Plain h={10} w={170}/></span><Plain h={14} w={84}/></div>
      <Plain h={12} w={150}/>
      <span className="sk-stack"><Plain h={12} w="94%"/><Plain h={12} w={widths[i]}/></span>
      <div className="rv-actions"><i className="sk-button"/><i className="sk-button"/></div>
    </li>)}</ul>
  </Frame>;
}
