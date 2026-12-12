import type {ReactNode} from 'react';

/** Product page accordion heading: an icon, the title with an optional one-line preview, and a drawn +/− toggle. */
export function InfoSummary({icon, title, hint}: {icon: ReactNode; title: ReactNode; hint?: ReactNode}) {
  return <summary className="info-summary">
    <span className="info-summary-icon" aria-hidden="true">{icon}</span>
    <span className="info-summary-text"><span>{title}</span>{hint ? <small>{hint}</small> : null}</span>
    <span className="info-summary-toggle" aria-hidden="true"/>
  </summary>;
}
