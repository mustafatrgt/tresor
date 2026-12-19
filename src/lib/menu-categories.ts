const newSpecialDayCategories = [
  {
    "id": "ogretmenler-gunu",
    "key": "teachersDay",
    "productIds": [
      "teacher"
    ]
  },
  {
    "id": "anneler-gunu",
    "key": "mothersDay",
    "productIds": [
      "mother"
    ]
  },
  {
    "id": "babalar-gunu",
    "key": "fathersDay",
    "productIds": []
  },
  {
    "id": "doktorlar-gunu",
    "key": "doctorsDay",
    "productIds": []
  },
  {
    "id": "hemsireler-gunu",
    "key": "nursesDay",
    "productIds": []
  },
  {
    "id": "kadinlar-gunu",
    "key": "womensDay",
    "productIds": []
  },
  {
    "id": "eczacilar-gunu",
    "key": "pharmacistsDay",
    "productIds": []
  },
  {
    "id": "dis-hekimleri-gunu",
    "key": "dentistsDay",
    "productIds": []
  },
  {
    "id": "muhendisler-gunu",
    "key": "engineersDay",
    "productIds": []
  },
  {
    "id": "avukatlar-gunu",
    "key": "lawyersDay",
    "productIds": []
  },
  {
    "id": "polisler-gunu",
    "key": "policeDay",
    "productIds": []
  },
  {
    "id": "veteriner-hekimler-gunu",
    "key": "vetsDay",
    "productIds": []
  },
  {
    "id": "yilbasi",
    "key": "newYear",
    "productIds": []
  },
  {
    "id": "ramazan-bayrami",
    "key": "eidFitr",
    "productIds": []
  },
  {
    "id": "kurban-bayrami",
    "key": "eidAdha",
    "productIds": []
  },
  {
    "id": "mezuniyet",
    "key": "graduation",
    "productIds": []
  },
  {
    "id": "soz-nisan",
    "key": "engagement",
    "productIds": []
  },
  {
    "id": "dugun-nikah",
    "key": "wedding",
    "productIds": []
  },
  {
    "id": "dostluk-gunu",
    "key": "friendshipDay",
    "productIds": []
  },
  {
    "id": "buyuklerimize-ozel",
    "key": "grandparents",
    "productIds": []
  }
];
// Empty product lists remain explicit until products are assigned to a category.
export const menuCategories: {id: string; key: string; productIds: readonly string[]; href?: {pathname: '/yardim'; hash: string}}[] = [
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
  {id: 'cicek-ve-tatli', key: 'flowersAndDesserts', productIds: ['sanSebastianBouquet', 'cheesecakeBouquet', 'cheesecakeBouquetBearBalloon', 'sanSebastianPandaFlowers', 'mermaidTiramisuFlowersBalloon', 'chickBouquet']},
  {id: 'ucan-balon', key: 'balloons', productIds: ['pinkStarBalloons', 'redHeartBalloon', 'blueHeartStarBalloons', 'rainbowBalloon', 'catBalloons', 'plushKangarooBalloons']},
  {id: 'pelus-oyuncak', key: 'plush', productIds: ['plushPanda', 'plushKangarooBalloons']},
  {id: 'kurumsal', key: 'corporate', productIds: []},
  {id: 'mesleklere-ozel', key: 'professions', productIds: ['teacher']},
  ...newSpecialDayCategories,
  {id: 'iletisim', key: 'contact', productIds: [], href: {pathname: '/yardim', hash: 'iletisim'}}
];

export const specialDayGroups = [
 {key:'family',ids:['anneler-gunu','babalar-gunu','kadinlar-gunu','dostluk-gunu','buyuklerimize-ozel','sevgiliye-ozel']},
 {key:'professions',ids:['ogretmenler-gunu','doktorlar-gunu','hemsireler-gunu','eczacilar-gunu','dis-hekimleri-gunu','muhendisler-gunu','avukatlar-gunu','polisler-gunu','veteriner-hekimler-gunu']},
 {key:'celebrations',ids:['dogum-gunu','yil-donumu','mezuniyet','soz-nisan','dugun-nikah','yilbasi','ramazan-bayrami','kurban-bayrami']}
] as const;
export const specialDayCategories = specialDayGroups.flatMap(group=>group.ids.map(id=>menuCategories.find(category=>category.id===id)!));

/** Special days that also stand in the menu on their own; the rest are reached from the collection only. */
export const menuSpecialDayIds: readonly string[] = ['sevgiliye-ozel', 'dogum-gunu', 'yil-donumu', 'buyuklerimize-ozel'];
