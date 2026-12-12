'use client';

/** Opens the browser's print dialog, where the page can also be saved as a PDF. */
export function PrintButton({label}: {label: string}) {
  return <button type="button" className="legal-tool" onClick={() => window.print()}>
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 9V3.5h10V9"/><rect x="3.5" y="9" width="17" height="8" rx="1.5"/><path d="M7 14h10v6.5H7z"/></svg>
    {label}
  </button>;
}
