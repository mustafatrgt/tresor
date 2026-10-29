// Empty product lists remain explicit until products are assigned to a category.
export const menuCategories: {id: string; key: string; productIds: readonly string[]; href?: string}[] = [
  {id: 'sevgiliye-ozel', key: 'forLove', productIds: ['valentine']},
  {id: 'tesekkurler', key: 'thanks', productIds: ['teacher']},
  {id: 'icimden-geldi', key: 'justBecause', productIds: []},
  {id: 'yeni-is-tebrik', key: 'newJob', productIds: []},
  {id: 'dogum-gunu', key: 'birthday', productIds: []},
  {id: 'yil-donumu', key: 'anniversary', productIds: []},
  {id: 'ozur-dilerim', key: 'sorry', productIds: []},
  {id: 'tebrikler', key: 'congratulations', productIds: []},
  {id: 'gecmis-olsun', key: 'getWell', productIds: []},
  {id: 'cocuga-hediyeler', key: 'children', productIds: []},
  {id: 'hos-geldin-bebek', key: 'baby', productIds: []},
  {id: 'cicekler', key: 'flowers', productIds: []},
  {id: 'ucan-balon', key: 'balloons', productIds: ['pinkStarBalloons', 'redHeartBalloon', 'blueHeartStarBalloons', 'rainbowBalloon', 'catBalloons', 'plushKangarooBalloons']},
  {id: 'pelus-oyuncak', key: 'plush', productIds: ['plushPanda', 'plushKangarooBalloons']},
  {id: 'kurumsal', key: 'corporate', productIds: []},
  {id: 'mesleklere-ozel', key: 'professions', productIds: ['teacher']},
  {id: 'iletisim', key: 'contact', productIds: [], href: '/yardim#iletisim'}
];
