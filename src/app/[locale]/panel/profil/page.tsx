import {getTranslations, setRequestLocale} from 'next-intl/server';
import {redirect} from '@/i18n/panel-navigation';
import {staffSession} from '@/lib/supabase/server';
import {AdminPageHeader} from '@/components/admin/page-header';
import {AvatarForm, EmailForm, PasswordForm, ProfileForm} from '@/components/shop/account-forms';
import {avatarUrl, initials} from '@/lib/avatar';
export const dynamic = 'force-dynamic';
export const metadata = {robots: {index: false, follow: false}};

/** The signed-in team member's own photo, name, contact details, e-mail and password. */
export default async function PanelProfilePage({params}: PageProps<'/[locale]/panel/profil'>) {
  const {locale} = await params;
  setRequestLocale(locale);
  const session = await staffSession();
  if (!session) return redirect({href: '/panel', locale});
  const [t, a] = await Promise.all([getTranslations('PanelProfile'), getTranslations('Account')]);
  const {data: profile} = await session.client.from('store_profiles').select('full_name,phone,locale,marketing_consent_at,avatar_path').eq('user_id', session.user.id).maybeSingle();
  const email = session.user.email ?? '', name = profile?.full_name?.trim() ?? '';
  return <>
    <AdminPageHeader title={t('title')} intro={t('intro')}/>
    <div className="panel-profile">
      <section className="account-section" aria-labelledby="profile-me">
        <h2 id="profile-me">{a('profileTitle')}</h2>
        <p className="account-hint">{t('profileHint')}</p>
        <AvatarForm url={avatarUrl(profile?.avatar_path)} initials={initials(name, email)}/>
        <ProfileForm profile={{fullName: name, phone: profile?.phone ?? '', language: profile?.locale === 'en' ? 'en' : 'tr', marketing: Boolean(profile?.marketing_consent_at)}}/>
      </section>
      <section className="account-section" aria-labelledby="profile-security">
        <h2 id="profile-security">{a('securityTitle')}</h2>
        <div className="account-security"><EmailForm email={email}/><PasswordForm email={email}/></div>
      </section>
    </div>
  </>;
}
