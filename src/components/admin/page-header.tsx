import type {ReactNode} from 'react';

/** Panel sayfalarının ortak başlığı: üstte bulunulan bölüm, başlık, kısa açıklama ve sağda sayfa işlemleri. */
export function AdminPageHeader({section, title, intro, actions}: {section?: ReactNode; title: ReactNode; intro?: ReactNode; actions?: ReactNode}) {
  return <header className="admin-page-head">
    <div>
      {section && <p className="admin-page-section">{section}</p>}
      <h1>{title}</h1>
      {intro && <p>{intro}</p>}
    </div>
    {actions && <div className="admin-page-actions">{actions}</div>}
  </header>;
}
