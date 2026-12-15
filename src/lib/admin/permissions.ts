/**
 * What a staff role may do in the panel. The same keys are enforced by the database (store_private.can), so the UI
 * only hides what the server would refuse anyway. Owners hold every permission and are the only ones who manage the team.
 */
export const permissionKeys = ['orders.view', 'orders.manage', 'orders.cancel', 'customers.view', 'catalog.edit', 'coupons.manage', 'analytics.view', 'delivery.manage'] as const;
export type Permission = typeof permissionKeys[number];

/** Grouped the way the team page lays them out. `needs` is switched on together with the permission that depends on it. */
export const permissionGroups: {key: 'sales' | 'catalog' | 'insight' | 'operations'; items: {key: Permission; needs?: Permission}[]}[] = [
  {key: 'sales', items: [{key: 'orders.view'}, {key: 'orders.manage', needs: 'orders.view'}, {key: 'orders.cancel', needs: 'orders.manage'}, {key: 'customers.view'}, {key: 'coupons.manage'}]},
  {key: 'catalog', items: [{key: 'catalog.edit'}]},
  {key: 'insight', items: [{key: 'analytics.view'}]},
  {key: 'operations', items: [{key: 'delivery.manage'}]}
];

export const systemRoles = ['owner', 'admin', 'operator'] as const;
export type SystemRole = typeof systemRoles[number];
export const isSystemRole = (key: string): key is SystemRole => (systemRoles as readonly string[]).includes(key);
/** Owners and the admin role: the only ones who see unreleased material such as packaging mockups. */
export const isAdminRole = (role: string) => role === 'owner' || role === 'admin';

/** Message-key form of a permission ("orders.view" → "orders_view"); message paths cannot contain dots. */
export const permissionSlug = (key: Permission) => key.replace('.', '_') as PermissionSlug;
export type PermissionSlug = 'orders_view' | 'orders_manage' | 'orders_cancel' | 'customers_view' | 'catalog_edit' | 'coupons_manage' | 'analytics_view' | 'delivery_manage';

/** What the three original roles could do, used only until the roles migration is applied to a database. */
export const legacyPermissions: Record<SystemRole, Permission[]> = {
  owner: [...permissionKeys], admin: [...permissionKeys], operator: ['orders.view', 'orders.manage', 'analytics.view']
};

export const cleanPermissions = (values: unknown): Permission[] =>
  Array.isArray(values) ? permissionKeys.filter(key => values.includes(key)) : [];
