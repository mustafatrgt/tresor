import {redirect} from '@/i18n/panel-navigation';
/** Photos are now edited on the product page; old links land on its photo section. */
export default async function ProductMediaPage({params}: PageProps<'/[locale]/panel/urunler/[id]/gorseller'>) {
  const {locale, id} = await params;
  redirect({href: `/panel/urunler/${id}#photos`, locale});
}
