'use client';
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
    <Head back/>
    <div className="sk-editor">
      <div className="sk-col">
        <div className="sk-card">
          <CardHead/>
          {Array.from({length: 3}, (_, i) => <div key={i} className="sk-line-item"><i className="sk-thumb"/><div className="sk-stack"><i style={{width: widths[i], height: 13}}/><i style={{width: '30%', height: 10}}/></div><i className="sk-cell-money"/></div>)}
        </div>
        <div className="sk-card"><CardHead/><div className="sk-two"><Field/><Field/></div><Field tall/></div>
      </div>
      <div className="sk-col">
        <div className="sk-card"><CardHead/>{Array.from({length: 4}, (_, i) => <div key={i} className="sk-total"><i style={{width: 80}}/><i style={{width: 56}}/></div>)}</div>
        <div className="sk-card"><CardHead/><Field/><i className="sk-button sk-block"/></div>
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
    <div className="sk-grid">{Array.from({length: 3}, (_, i) => <div key={i} className="sk-card"><CardHead/><i className="sk-block-chart"/></div>)}</div>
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
