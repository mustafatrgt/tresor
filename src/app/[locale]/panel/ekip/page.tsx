import {getTranslations, setRequestLocale} from 'next-intl/server';
import {redirect} from '@/i18n/panel-navigation';
import {staffSession} from '@/lib/supabase/server';
import {cleanPermissions} from '@/lib/admin/permissions';
import {AdminPageHeader} from '@/components/admin/page-header';
import {InviteForm, InviteRow, MemberRow, NewRoleCard, RoleCard, type Invite, type Member, type Role} from '@/components/admin/team';
export const dynamic = 'force-dynamic';
export const metadata = {robots: {index: false, follow: false}};

/** Team and roles: who may sign in to the panel and what each role is allowed to do. Owners only. */
export default async function TeamPage({params}: PageProps<'/[locale]/panel/ekip'>) {
  const {locale} = await params;
  setRequestLocale(locale);
  const session = await staffSession();
  if (!session?.owner) return redirect({href: '/panel', locale});
  const t = await getTranslations('Team');
  const [teamResult, roleResult] = await Promise.all([
    session.client.rpc('store_team'),
    session.client.from('store_roles').select('key,name,description,permissions,system,created_at').order('system', {ascending: false}).order('created_at')
  ]);
  if (teamResult.error || roleResult.error) return <><AdminPageHeader title={t('title')} intro={t('intro')}/><p className="notice" role="alert">{t('setup')}</p></>;

  const team = teamResult.data as unknown as {members: Member[]; invites: Invite[]};
  const order = ['owner', 'admin', 'operator'];
  const roles: Role[] = roleResult.data.map(r => ({key: r.key, name: r.name, description: r.description, system: r.system, permissions: cleanPermissions(r.permissions)}))
    .sort((a, b) => (a.system ? order.indexOf(a.key) : 9) - (b.system ? order.indexOf(b.key) : 9));
  const day = new Intl.DateTimeFormat(locale === 'tr' ? 'tr-TR' : 'en-GB', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Istanbul'});
  const using = (key: string) => team.members.filter(m => m.role === key).length;

  return <>
    <AdminPageHeader title={t('title')} intro={t('intro')}/>

    <div className="admin-grid team-layout">
      <section className="admin-card admin-card-flush" aria-labelledby="members-title">
        <header className="admin-card-head"><h2 id="members-title">{t('membersTitle')}</h2><span className="admin-muted">{t('membersCount', {count: team.members.length})}</span></header>
        <ul className="team-list">{team.members.map((member, i) => <MemberRow key={member.user_id} member={member} roles={roles} index={i}
          date={member.last_sign_in_at ? day.format(new Date(member.last_sign_in_at)) : null}/>)}</ul>
        {team.invites.length > 0 && <>
          <h3 className="team-subhead">{t('pendingTitle')}</h3>
          <ul className="team-list">{team.invites.map((invite, i) => <InviteRow key={invite.email} invite={invite} roles={roles} index={i}/>)}</ul>
        </>}
      </section>

      <section className="admin-card team-invite-card" aria-labelledby="invite-title">
        <header className="admin-card-head"><h2 id="invite-title">{t('inviteTitle')}</h2></header>
        <p className="admin-muted">{t('inviteIntro')}</p>
        <InviteForm roles={roles}/>
      </section>
    </div>

    <section className="team-roles" aria-labelledby="roles-title">
      <header className="team-roles-head"><h2 id="roles-title">{t('rolesTitle')}</h2><p>{t('rolesIntro')} {t('viewNote')}</p></header>
      <div className="team-role-grid">
        {roles.map((role, i) => <RoleCard key={role.key} role={role} members={using(role.key)} index={i}/>)}
        <NewRoleCard/>
      </div>
    </section>
  </>;
}
