import {createNavigation} from 'next-intl/navigation';
import {routing} from './routing';

// Dil önekini otomatik yöneten sarmalayıcılar.
// next/link ve next/navigation yerine BUNLARI kullanın.
export const {Link, redirect, permanentRedirect, usePathname, useRouter, getPathname} =
  createNavigation(routing);
