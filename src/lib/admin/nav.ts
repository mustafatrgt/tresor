import type {Permission} from './permissions';

/** The panel's sections, shared by the side menu (client) and the command palette list built on the server. */
export type NavKey = 'overview' | 'analytics' | 'orders' | 'customers' | 'coupons' | 'products' | 'sets' | 'crossSells' | 'reviews' | 'newProduct' | 'delivery' | 'team' | 'settings' | 'payments';
type Item = {key: NavKey; href: string; needs?: Permission | 'owner'};
type Group = {key: 'groupStore' | 'groupSales' | 'groupCatalog' | 'groupOperations' | 'groupSettings'; items: Item[]};
export const adminNavGroups: Group[] = [
  {key: 'groupStore', items: [{key: 'overview', href: '/panel'}, {key: 'analytics', href: '/panel/analitik', needs: 'analytics.view'}]},
  {key: 'groupSales', items: [{key: 'orders', href: '/panel/siparisler', needs: 'orders.view'}, {key: 'customers', href: '/panel/musteriler', needs: 'customers.view'}, {key: 'coupons', href: '/panel/kuponlar', needs: 'coupons.manage'}]},
  {key: 'groupCatalog', items: [{key: 'products', href: '/panel/urunler'}, {key: 'sets', href: '/panel/setler'}, {key: 'crossSells', href: '/panel/capraz-satis'}, {key: 'reviews', href: '/panel/yorumlar', needs: 'catalog.edit'}, {key: 'newProduct', href: '/panel/urun-ekle', needs: 'catalog.edit'}]},
  {key: 'groupOperations', items: [{key: 'delivery', href: '/panel/teslimat'}]},
  {key: 'groupSettings', items: [{key: 'team', href: '/panel/ekip', needs: 'owner'}, {key: 'settings', href: '/panel/ayarlar', needs: 'owner'}, {key: 'payments', href: '/panel/odeme-ayarlari', needs: 'owner'}]}
];
/** Menu entries this person may open. Hiding is a courtesy; each page and the database check again. */
export const allowedNav = (permissions: Permission[], owner: boolean) => adminNavGroups
  .map(group => ({...group, items: group.items.filter(item => owner || !item.needs || (item.needs !== 'owner' && permissions.includes(item.needs)))}))
  .filter(group => group.items.length);
