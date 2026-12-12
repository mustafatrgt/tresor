import {notFound} from 'next/navigation';
import {getTranslations} from 'next-intl/server';

// Any address that matches no page lands here, so the visitor sees the site's own 404 inside the header and footer.
export async function generateMetadata({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: 'Error'});
  return {title: t('metaTitle'), robots: {index: false, follow: false}};
}
export default function CatchAllPage() {
  notFound();
}
