import Image from 'next/image';
import {Suspense} from 'react';
import {NavProgress} from '@/components/admin/nav-progress';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {Link} from '@/i18n/panel-navigation';
import {staffMfa, staffSession} from '@/lib/supabase/server';
import {StaffMfa} from '@/components/admin/staff-mfa';
import {cookies} from 'next/headers';
import {isAdminRole, isSystemRole} from '@/lib/admin/permissions';
import {allowedNav} from '@/lib/admin/nav';
import {AdminNav, AdminIcon, RailToggle} from '@/components/admin/admin-nav';
import {CommandPalette, CommandTrigger, type Command} from '@/components/admin/command-palette';
import {AdminEffects} from '@/components/admin/effects';
import {AdminTopbar} from '@/components/admin/topbar';
import {signOut} from './actions';
import {avatarUrl, initials} from '@/lib/avatar';

/**
 * Yönetim panelinin iskeleti. Mağazanın üst bilgisi ve alt bilgisi panelde gösterilmez (Header kendini gizler,
 * alt bilgiyi globals.css gizler). Oturum yoksa yalnızca giriş ekranının zemini çizilir.
 */
export default async function PanelLayout({children, params}: LayoutProps<'/[locale]/panel'>) {
  const {locale} = await params;
  setRequestLocale(locale);
  const t = await getTranslations('AdminShell'), session = await staffSession();
  if (!session) {
    // Staff who gave their password but not yet their authenticator code see only that step, on every panel page.
    const mfa = await staffMfa();
    if (mfa) return <main id="main" className="admin-auth"><div className="admin-login">
      <div className="admin-login-brand">
        <Image src="/images/logo-full.svg" alt="Trésor — L’art d’offrir" width={700} height={325} loading="eager"/>
        <span>{t('loginTag')}</span>
      </div>
      <div className="admin-login-card"><StaffMfa step={mfa.step} email={mfa.email}/></div>
    </div></main>;
    return <main id="main" className="admin-auth">{children}</main>;
  }
  const email = session.user.email ?? '', canEdit = session.can('catalog.edit'), admin = isAdminRole(session.role);
  const {data: profile} = await session.client.from('store_profiles').select('full_name,avatar_path').eq('user_id', session.user.id).maybeSingle();
  const displayName = profile?.full_name?.trim() || email, photo = avatarUrl(profile?.avatar_path);
  const roleName = isSystemRole(session.role) ? t(`roles.${session.role}`) : session.roleName ?? session.role;
  const rail = (await cookies()).get('tresor-rail')?.value === '1';
  const commands: Command[] = [
    ...allowedNav(session.permissions, session.owner, admin).flatMap(group => group.items.map(item => ({id: item.key, group: 'pages' as const, label: t(item.key), icon: item.key, href: item.href, words: t(group.key)}))),
    ...(session.can('coupons.manage') ? [{id: 'new-coupon', group: 'actions' as const, label: t('newCoupon'), icon: 'coupons' as const, href: '/panel/kuponlar'}] : []),
    ...(session.owner ? [{id: 'invite', group: 'actions' as const, label: t('invitePerson'), icon: 'team' as const, href: '/panel/ekip'}] : []),
    {id: 'store', group: 'actions', label: t('viewStore'), icon: 'store', href: '/panel/magazaya-git', external: true},
    {id: 'logout', group: 'actions', label: t('logout'), icon: 'logout', run: 'logout'}
  ];
  return <div className="admin-app" data-rail={rail ? '' : undefined}>
    <a href="#main" className="skip-link">{t('skip')}</a>
    <Suspense fallback={null}><NavProgress/></Suspense>
    <aside className="admin-sidebar">
      <div className="admin-sidebar-top">
        <Link href="/panel" className="admin-brand" aria-label={t('overview')}>
          <span className="brand-mark"><Image src="/images/logo.svg" alt="Trésor — L’art d’offrir" width={700} height={215} className="brand-image" priority/></span>
          <span>{t('brandTag')}</span>
        </Link>
        <RailToggle narrow={rail}/>
      </div>
      <AdminNav permissions={session.permissions} owner={session.owner} admin={admin}/>
      <div className="admin-sidebar-foot">
        <CommandTrigger compact/>
        <Link href="/panel/tasarim-onizleme" className="admin-store-link" data-tip={t('designPreview')}><AdminIcon name="photo"/><span>{t('designPreview')}</span></Link>
        <Link href="/panel/magazaya-git" className="admin-store-link" target="_blank" prefetch={false} data-tip={t('viewStore')}><AdminIcon name="store"/><span>{t('viewStore')}</span></Link>
        <div className="admin-user">
          <Link href="/panel/profil" className="admin-user-link" aria-label={t('profile')} data-tip={t('profile')}>
            <span className="admin-avatar" aria-hidden="true">{photo ? <Image src={photo} alt="" width={40} height={40}/> : initials(profile?.full_name ?? '', email)}</span>
            <span className="admin-user-text"><strong>{displayName}</strong><small>{roleName}</small></span>
          </Link>
          <form action={signOut}><button className="admin-icon-button" aria-label={t('logout')} title={t('logout')}><AdminIcon name="logout"/></button></form>
        </div>
      </div>
    </aside>
    <div className="admin-workspace">
      <AdminTopbar locale={locale} canEdit={canEdit}/>
      <main id="main" className="admin-main">{children}</main>
    </div>
    <CommandPalette commands={commands} lookups={{orders: session.can('orders.view'), customers: session.can('customers.view')}} logout={signOut}/>
    <AdminEffects/>
  </div>;
}
