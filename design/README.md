# Tasarım kaynakları

Claude Design'da üretilen kanvaslar ve onları besleyen referans görseller.
Koddaki tasarım tokenleri (`src/app/globals.css`) ve marka kılavuzu
(`docs/brand-brief.md`) bu kanvaslardan türetilmiştir.

## Kanvaslar

| Dosya | İçerik |
| --- | --- |
| `tresor-arayuz.dc.html` | 7 artboard: stil sayfası, ana sayfa, katalog, ürün detay, konfigüratör, sepet/ödeme, mobil |
| `tresor-ambalaj.dc.html` | 3 artboard: line-art motif seti, ambalaj sistemi (colorway + modüler cephe), marka stil sayfası |

### Nasıl açılır

Kanvaslar `support.js` ve `assets/` klasörünü göreli yolla yükler. Tarayıcıda
doğrudan çift tıklamak çoğu zaman çalışır; görseller gelmezse yerel bir sunucu
üzerinden açın:

```bash
npx serve design
```

Ardından tarayıcıda `tresor-arayuz.dc.html` ya da `tresor-ambalaj.dc.html`
dosyasını seçin.

## Desen üretici

`desen-uretici.html` — geometrik desen kompozisyonlarını (dama, şerit, puantiye,
eşkenar dörtgen, dalga, pul, zikzak, güneş ışını, iç içe halka, çiçek ve 3B
katlanmış formlar) **kodla, tamamen vektör** üretir. AI görsel üreticilerinin
aksine şekiller bozulmaz; çıktı baskıya doğrudan gider.

- Tarayıcıda açın (yukarıdaki gibi `npx serve design` ile de olur), ayarlarla
  oynayın, **SVG** ya da 2400 px **PNG** indirin.
- **Varyasyon numarası** aynı kaldıkça aynı görsel üretilir. Beğendiğiniz bir
  sonucu tekrar elde etmek için adres çubuğundaki bağlantıyı saklamanız yeter
  (`#s=42&p=tresor…`).
- Paletler: referans pop paleti, Trésor bordo/altın ve üç özel gün paleti.
  Yeni palet eklemek için dosyadaki `PALETTES` nesnesine bir satır ekleyin.
- **Derinlik** ayarı kompozisyonu değiştirmez, yalnızca ışığı ekler: üstteki
  parçaların düşen gölgesi, yüzlerde ışık geçişi, katlanan üçgenlerin gölgeli
  yarısı, 3B formlarda aydınlık/karanlık yüzler.
  - *Düz*: gölgesiz.
  - *Vektör*: keskin gölge + ışık geçişleri. Tamamen vektör, **baskı için bunu kullanın.**
  - *Yumuşak*: bulanık gölge (SVG filtresi). Ekran ve PNG için en gerçekçisi;
    Illustrator'da açıldığında gölgeler piksele dönüşür.

## Ürün kartları (öneriler)

`urun-kartlari.html` — ürün ızgarasındaki kart için beş yaklaşım, mevcut kartla
yan yana: **Niş** (kemer yalnızca görselde), **Revak** (birleşik kemer sırası; iki ucunda satırlar boyunca kesintisiz sade İyon sütunu, ürün yazısı çizgisiz olarak kemerli pencerenin içinde),
**Vitrin** (köşesi kırık çerçeve), **Menü** (yatay satır) ve **Sade** (çerçevesiz,
bir ürün öne çıkar). Altıncı bir deneme olarak **Stoa**: ürünlerin arasında tek
çizgiyle çizilmiş yivli İyon sütunları, üstte saçaklık, altta basamak. Gerçek ürün adları, açıklamaları ve fiyatlarıyla çalışır;
favori, hızlı bakış ve sepete ekle etkileşimlidir.

- Üstteki düğmeler önizleme genişliğini (masaüstü / tablet / mobil) ve görselsiz
  hâli değiştirir. Dört sütunu görmek için sayfayı geniş bir pencerede açın.
- Birden fazla fotoğrafı olan ürünlerde galeri sitedeki kart gibi çalışır: fareyle
  görselin üzerinde gezinmek, dokunmatik ekranda yana kaydırmak ya da görselin
  altındaki çizgilere basmak fotoğrafı değiştirir.
- Kart oranı, yükseklik ve "800 px'te kaç ürün" değerleri ekrandaki karttan
  ölçülür; CSS değişince kendiliğinden güncellenir.
- Ürün görselleri `referans/urun/` altında, `public/images/` içindekilerin kopyasıdır.

## Ana sayfa karşılama alanı (prototipler)

Ana sayfadaki hero için iki animasyon denemesi. İkisi de tek dosyadır, yalnızca
CSS + birkaç satır JS kullanır ve aynı hero içeriğini gösterir; sol alttaki
**Tekrar oynat** düğmesi animasyonu baştan başlatır.

| Dosya | Fikir |
| --- | --- |
| `hero-perde.html` | Bordo kadife sahne perdesi iki yana toplanır, spot ışığı yanar, içerik belirir. Perde kenarlarda ve üstte farbala olarak kalır. |
| `hero-perde-kumas.html` | Aynı sahne, ama perde **gerçek zamanlı kumaş benzetimi**: parçacık ızgarası + yerçekimi + uzama kısıtları (WebGL, kütüphanesiz). Etek geriden gelir, sallanıp durulur; fare/parmak kumaşı iter. Kadife gölgelendirmesi ışığa göre hesaplanır, renkler CSS tokenlerinden okunur. **Sahne ışığı da hesaplanır** (ikinci, hafif bir WebGL tuvali): kıvrımlı fon perdesine düşen üç projektör, cilalı zemindeki yansıma, pus içinde belli belirsiz huzmeler; ışık perde aralanınca kehribar tonda yanıp beyaza döner. **Üst perde (farbala)** boyalı dilimler değil, askı noktaları arasında zincir eğrisiyle sarkan drape: üst üste binen kıvrımlar, ton üstü ton koyu bordo şerit ve bükümlü saçak (altın değil) ve birleşim yerlerinde pilili sarkıtlar; perde açılırken etekleri hafifçe salınır. WebGL yoksa perde ve ışık çizilmez, içerik sade bir zemin üzerinde doğrudan görünür. Kıvrımlar iki ölçeklidir: kapalıyken sık ince pililer, perde toplandıkça taşıyıcılar arasında az sayıda geniş kat (`pleatWidth`, `foldWidth`). **Ana sayfaya taşındı:** `src/components/home/` (`stage-curtain.ts` motor, `stage-shaders.ts` gölgelendiriciler, `hero-stage.tsx` bileşen); görünüm değişiklikleri önce burada denenip oraya aktarılır. Araç çubuğundaki "Görselli sahne" düğmesi arka duvara görsel koyar (ana sayfada `HeroStage` bileşeninin `image` özelliği). |
| `hero-kurdele.html` | Altın saten fiyonk çözülür, şeritler kayıp gider, ambalaj kâğıdı dört kanat hâlinde açılır ve kutunun içi görünür. |

Ortak davranış: "Geç" düğmesi, kaydırma, tuş ya da dokunma animasyonu hemen
bitirir; `prefers-reduced-motion` açık olan ziyaretçi doğrudan bitmiş hâli
görür. Renkler `globals.css` tokenleriyle aynıdır. Seçilen sürüm ana sayfaya
taşınırken sayfa altındaki "Prototip araçları" bölümü alınmaz.

## Kalemlik Kule

`kalemlik-kule.html` — dikey duran, 5 kare pastalı, alt bölmesinde güne özel
2B kâğıt sahnesi olan ve pastalar bitince kalemliğe dönüşen kutunun konsepti.
Tek dosya, tamamen vektör; doğrudan tarayıcıda açılır. Gün seçiciyle
Öğretmenler, Anneler, Sevgililer, Babalar Günü ve Yılbaşı colorway'leri
arasında geçiş yapılır. Üç kullanım aşaması, sahne katmanları ve teknik
kesit aynı sayfadadır. Yeni gün eklemek için `THEMES` ve `SCENES`
nesnelerine birer giriş eklemek yeterli.

Üretim çizimleri `teknik/` altında (SVG + PDF, gerçek mm ölçekli):

- `pafta-1-genel` (A2) — ön/yan/üst görünüş 1:2, kesit A–A 1:1, pencere
  detayı, parça listesi, mukavva kesim listesi
- `pafta-2-acinimlar` (A1) — gıda gömleği, tepsi, yükseltici, sahne taşıyıcı
  ve sahne katmanlarının 1:1 açınımları, montaj sırası

Ölçüler `teknik/kalemlik-kule-teknik.mjs` başındaki sabitlerden gelir;
değiştirip `node design/teknik/kalemlik-kule-teknik.mjs` ile yeniden üretin,
PDF için `inkscape <dosya>.svg --export-type=pdf --export-text-to-path`.

## Tatlı şehir

`tatli-sehir.html` — `referans/tatli-sehir-ai.webp` illüstrasyonunun birebir
vektör izi. Elle yeniden çizilmedi; görsel doğrudan vektöre izlendi, böylece
bulutlar, nesneler ve çizgi kalınlıkları referansla aynıdır.

- Tamamen vektör, filtre içermez; baskıya doğrudan gider. SVG'de her renk ayrı
  bir katman (`<g id="sky-…">`, `cream-…` vb.), kontur (`line-…`) en üstte.
- Renkler referanstan ölçüldü; AI görselindeki hafif renk geçişleri ve
  lekeler her hücrede tek düz renge indirildi. İsteğe bağlı Trésor
  (bordo/altın) renk seçeneği aynı katmanları marka renkleriyle boyar.
- Yeniden üretmek için (`potrace`, Python + Pillow + NumPy gerekir):

  ```bash
  brew install potrace
  python3 design/araclar/tatli-sehir-izle.py design/referans/tatli-sehir-ai.webp /tmp/izli.json
  python3 design/araclar/tatli-sehir-yaz.py /tmp/izli.json design/tatli-sehir.html
  ```

  İzleme ayarları (renk listesi, leke temizleme, kontur eşiği)
  `tatli-sehir-izle.py` başındadır.
- **Rötuşlar** `araclar/tatli-sehir-duzeltmeler.json` içinde: otomatik izin
  AI görselinden taşıdığı kusurlar elle düzeltilir. Dama tahtaları kusursuz
  ızgaraya oturtulur (`grid`), yarım kalan konturlar tamamlanır (`ink`),
  bozuk bölgeler ölçülmüş çokgenle yeniden boyanır (`paint`), bölmeler tek
  renge boyanır (`fill`, `clean`), gölgeli küçük nesneler (sandalyeler, tente
  şeritleri) yalnızca kendi renkleriyle yeniden ayrılır (`reseg`), gölgesi şekli bozan
  nesneler (kafedeki sandalyeler ve masa) referanstaki şekilleriyle yeniden çizilip her
  yerde aynı kalınlıkta konturlanır (`cizim`). Her girişte ne düzelttiğini anlatan bir
  `aciklama` var; koordinatlar referansın 1254 px ızgarasındadır. Yeni bir
  kusur görürseniz buraya bir satır ekleyip iki komutu yeniden çalıştırın. Aynı yöntemle başka bir illüstrasyon da
  izlenebilir; yalnızca `COLORS` listesini o görselin ölçülmüş renkleriyle
  değiştirin.

## Yılbaşı girdabı

`yilbasi-girdap.svg` — `referans/yilbasi-girdap-ai.webp` desenini piksel kopyalamadan
**yeniden çizen** temiz vektör. Kompozisyon ve renkler referansla aynı; AI'nin titrek
kenarları, yarım kalan altın çizgileri ve kayık kareleri düzeltilmiş halidir.

- Altı düz renk + ince altın kontur; renkler referanstan ölçüldü.
- İki renk arasındaki her sınır tek bir ortak eğridir: komşu alanlar arasında boşluk ya
  da taşma olmaz. Sınırlar köşelerinden bölünüp yumuşatılır, düz kısımlar doğru, kalanı az
  düğümlü Bézier eğrisi olur.
- Altın kontur her yerde aynı kalınlıktadır; referansta silik kalan parçalar tamamlanır.
- Düzenli nesneler ölçülmüş geometriyle çizilir (`araclar/yilbasi-girdap-geometri.json`):
  dama tahtaları kusursuz ızgara, kemer elips üstlü U'lar, pasta dilimleri eğik bantlar,
  alttaki kubbenin altın çizgisi tek parça eğri.
- Yeniden üretmek için (Python + Pillow + NumPy; birkaç dakika sürer):

  ```bash
  python3 design/araclar/svg-ciz.py design/referans/yilbasi-girdap-ai.webp design/yilbasi-girdap.svg design/araclar/yilbasi-girdap-geometri.json
  ```

  Aynı yöntem başka düz renkli illüstrasyonlara da uygulanır: `araclar/svg_etiket.py`
  başındaki `FILLS` / `LINE` renklerini o görselin ölçülmüş renkleriyle değiştirin.

## Votre Palais kutu (3B maket)

Panelde `/panel/ambalaj/votre-palais`. Kalın mukavvaya kaplanmış (yapıştırma) baskı, beş bölmeli kademeli kale:
bölmeler 1-2-3-2-1 kat yüksekliğinde, dış ölçü 40,8 × 8,6 × 24,6 cm (bir kat 8,2 cm). Ölçüler
`TRESOR-04-VOTRE-PALAIS-KADEMELI-CMYK-BASKI.pdf` bıçak çizgilerinden (`src/lib/packaging/palais-dieline.ts`).

- **Açılım:** ortada taban; önüne süslü cephe (bıçakta baş aşağı çizilir, kalkınca düz okunur),
  arkasına mesaj cephesi bağlı. Yan duvarlar süslü cephenin kenarlarından, her kat ayrı katlanır.
  Taban düz bordo. Yan duvarların deseni ayrı dosyada
  (`VOTRE-PALAIS-YAN-DUVAR-KADEMELI-SUTUN-TABANLARI-R2.pdf`): sütunlar arasında kemerli pencere ve iki kalp;
  dosyanın iki katlama çizgisi arasındaki paneli (85 × 81 mm, bir katın yan duvarı) her katın iki yan
  duvarına, cephe gibi ters çevrilerek basılır. Dosyada sütunlar panelin tüm boyunu kaplıyor (başlık
  en üstte), cephede ise katın 12 pt altından başlıyor; köşede hizalı dursunlar diye desen her katta dikeyde
  cephedeki sütunun boyuna oturtulur. Kalıcı çözüm: yan duvar çizimindeki sütunu cephe ölçüsünde çizmek. Baskı mukavvayı kenarlarından da
  sardığı için mukavva hiçbir yerde görünmez: kesim kenarları, iç yüzler, kapak ve kapı kanatlarının arkası bordo.
- **Mesaj kapağı:** mesaj cephesinin üstüne yapıştırılan ince baskılı katman. Dört kemerli pencere
  (her biri iki kanatlı kapı) fotoğrafları, borazanlı tırtıklı şerit mesajı örter. Panelde
  "Mesaj katmanı → Açık" ya da "Açık" görünümü: kapılar açılır, şerit yırtılıp düşer.
- **Pasta kutuları** (`VOTRE-PALAIS-KALE-IC-PASTA-KUTUSU-…pdf`): 7,6 × 8,3 cm taban, 8 cm duvar,
  baskısı dışta, içi düz bordo. Beşi bölmelerin açık tepelerine, üst kenarın 1 mm altına oturur. Yüksek
  bölmelerdeki (2 ve 3 katlı) pasta kutuları **destek tabanlarına** oturur: kale içi boş olduğu için
  bunlar olmadan kutular tabana düşer. Taban, bölme genişliğinde, üstü kapalı altı açık, bordo baskı
  kaplı bir mukavva sütundur; yerden pasta kutusunun altına kadar yükselir. Tek katlı uç bölmelerde
  kutu doğrudan zemine oturur. Destek tabanları PDF'lerde yok; ölçüleri maketten
  (`SUPPORTED_BAYS`, `palais-model.ts`). Katlama sırası: kapak, destek tabanları, pasta kutuları.
- **Şeffaf PET kaplama:** her pasta kutusu, tatlıyı havadan koruyan şeffaf, kilitli kapaklı kare bir
  PET kutunun içindedir. PET kutu pasta kutusundan 0,6 mm geniş ve 32 mm yüksektir (tatlı kutunun
  ağzından taşar); bölmenin üstünden yükselir. Pasta kutusuyla birlikte yerine iner. Tatlının kendisi
  makette yok.
- Dokular `design/araclar/palais-doku.py` ile üretilir. Önce üç PDF (yan duvar 180 dpi, `-z 1`) `-O 0` ile CMYK çizilir, sonra FOGRA39
  üzerinden sRGB'ye çevrilir: dış 180 dpi, iç `-z 1` ile (bıçak gizli) 216 dpi. Bıçak
  çizgisinin cephe kenarındaki kırmızı izi zemin rengiyle örtülür. Çıktılar `private/ambalaj/`
  altında: `palais-dis.jpg` (bütün açılım), `palais-kapak.jpg`, `palais-kutu.jpg`.
  `-O 0` şart: logo, kalpler ve süslerin bir kısmı "ALTIN VARAK" spot rengiyle ve **üst baskı**
  (overprint) ayarıyla basılı. Varsayılan çizim üst baskıyı taklit edip altını bordonun üstüne
  mürekkep gibi karıştırıyor; logo koyu kahve görünüyor. Gerçekte yaldız örtücü olduğu için
  `-O 0` ile altın tonunda çizilir.
- **Altın yaldız:** baskılardaki bütün altın çizgiler (cephe, kapak, pasta kutuları) maket açılırken
  dokunun renginden ayıklanır: sıcak, doygun, parlak altın tonu. Bu alanlar metal ve pürüzsüz gösterilir;
  stüdyonun ışıklarını yansıtır ve bakış açısıyla parlar. Hafif bir öz parlaklıkları da var, köşelerde
  kahveye dönmesinler diye (`parts.ts` → `foilTexture`, `applyFoil`). Sıcak yaldız baskıdaki gibi kâğıda
  çok hafif gömülüdür (kenarları yumuşak bir çukur); yaldızın kendisi pürüzsüzdür, kâğıt dokusu taşımaz.

## Votre Palais çanta (3B maket)

Panelde `/panel/ambalaj/votre-palais-canta`. Baskılı kâğıt taşıma çantası, dış ölçü 43 × 11 × 36 cm;
Votre Palais kutusu (40,8 × 8,6 × 24,6 cm) içine sığar. Ölçüler
`TRESOR-02-VOTRE-PALAIS-CANTA-LOGO-ORANI-DUZELTILMIS.pdf` bıçağından (kırmızı kesim, yeşil kırım;
`src/lib/packaging/bag-dieline.ts` → `PALAIS_BAG`; model `bag-model.ts`).

- **Yapı:** iki eş parça (ön ve arka) birbirine yapıştırılır. Her parça soldan sağa yapıştırma payı, yüz
  ve ortasından kırımlı yan körükten oluşur. Bordo basılı yapıştırma payı, ötekinin körüğünün ucunun
  üstüne dıştan katlanıp yapışır: çantanın dört köşesi de kırımdır, köşede kesik (beyaz) kenar görünmez.
  Açık çantada körük, kesimdeki kırımlarla şekillenir: orta kırımından boydan boya içe girer (her yarısı 10°,
  `tuck`; daha derini içindeki 408 mm'lik kale kutusuna değer). Altta, köşelerden orta kırıma çıkan
  çaprazların altındaki üçgen dikdörtgen tabana açılır. Yüzlerdeki yatay kırımın (tabandan 5,5 cm) altındaki
  şerit tabanın kenarına uzanır; üstünde yüzler birbirine 0,8'er mm yakın durur.
- **Üst bant:** 5 cm'lik bant içe katlanır. Mazgallar bandın kırımının iki yanına eşit kesildiği için
  katlanınca üst kenar kale dişli kalır. İçeriden bakınca bant bordo görünür.
- **İç yüz:** kâğıdın arkası da dıştaki bordo zeminle basılı, desensiz; kesik kenarlar da bordo görünür.
- **Taban:** yüzün altındaki 7,5 cm'lik kapaklar içe katlanır; ön ve arka kapak ortada üst üste biner.
  Körüklerin alt kapakları önce, onların üstüne ön, en son arka kapak katlanır.
- **Baskı:** yalnızca TRÉSOR logosu (yazı ve altındaki L'ART D'OFFRIR) altın yaldızdır. Diğer altın çizgiler
  altın mürekkep baskı, üstünde kabarık parlak UV lak (spot lak): metalik değil, ama pürüzsüz ve kâğıttan hafif
  kabarık. Logonun baskıdaki yeri `bag-model.ts` içinde `BAG_LOGOS`. Mat seçimde lak yalnızca çizgilerde
  kalır, parlak seçimde tüm çanta laklanır.
- **İp saplar:** her yüzdeki iki delikten (5 mm) kalın bordo ip geçer, uçları içeride düğümlüdür.
- **İçindeki kutu:** son adımda Votre Palais kutusu (katlanmış, kapağı kapalı, pasta kutuları ve PET
  kaplamalarıyla) iki sapın arasından inip çantanın tabanına oturur. Kutu kendi baskılarıyla çizilir
  (`catalog.ts` → `carries`).
- Doku `design/araclar/canta-doku.py` ile üretilir: bıçak çizgileri sayfa içeriğinden silinir (katmanı yok),
  `-O 0` ile CMYK çizilir, FOGRA39 üzerinden sRGB'ye çevrilir, bir parçanın bıçak sınırından kırpılır:
  `private/ambalaj/palais-canta-dis.jpg`.

## Ortak çanta (3B maket)

Panelde `/panel/ambalaj/ortak-canta`. Kaleido, Fiesta ve Dolce'nin ortak taşıma çantası. Ölçüler
`TRESOR-03-ORTAK-CANTA-ROZETLER-ESIT-DAIRE.pdf` bıçağından (`bag-dieline.ts` → `SHARED_BAG`). Sayfanın sağ
yarısındaki iki pano baskının kırpılmamış önizlemesidir, parçaya dahil değildir.

**Bıçaktan değiştirildi:** bıçak 38 × 30 (derinlik) × 38 cm (yükseklik), ama çanta 38 × 38 × 30 cm olacak:
taşıdığı pizza kutuları (35 × 35 × 6 cm) tatlılar bozulmasın diye yatık durur. Makette körüğün her yarısı
15 cm'den 19 cm'ye çıkarıldı, çanta 8 cm alçaltıldı; yüzlerdeki yatay kırım, alt kapaklar, üst bant ve ip
delikleri buna uyar. Baskı yeni ölçüye çizilene kadar: körük baskısı yeni genişliğe yatay gerilir, yüzlerde
baskının üst 30 cm'si görünür (kale ve logo tam; alttaki 8 cm kesilir), alt kapaklar desensiz (`print`).
Baskıda desensiz olan yapıştırma payı, dıştan örttüğü körük ucunun deseniyle çizilir; böylece körük deseni
köşeye kadar kesintisiz uzanır. Yeni baskıda yapıştırma payına da körük ucunun deseni konmalı.

- **Yapı:** Votre Palais çantasıyla aynı: iki eş parça, yapıştırma payı (2 cm), yüz (38 cm), ortasından
  kırımlı körük (2 × 19 cm). Körükler aynı kırım mantığıyla 2,5° içe girer (daha derini kutulara değer);
  yüzlerdeki yatay kırım tabandan 19 cm yukarıda.
- **Üst bant:** 4 cm, düz kesim (mazgal yok), içe katlanır. İp delikleri yüzün ortasından 7,5'er cm.
- **Taban:** 20 cm'lik kapaklar (bıçakta 16). Yüz kapağındaki iki kısa kesik maketde gösterilmez (alttan görünmez).
- **Baskı:** bordo zemin; yüzde kale ve kemer desenleri, körükte hediye, balon ve pasta dilimi simgeleri.
  Altın çizgiler `ALTIN LAK` ayrımında: altın mürekkep, üstünde kabarık parlak lak. TRÉSOR logosu `KABARTMA`
  ayrımında: altın yaldız, kabartmalı (kâğıttan yukarı kalkık).
- **İçindeki kutular:** son adımda Kaleido, Dolce ve Fiesta kutuları kapalı, yatık ve üst üste (alttan
  üste bu sırayla, en üstte Fiesta) çantanın tabanına iner; yanlarda 2, önde ve arkada 14 mm pay kalır (`catalog.ts` →
  `carries`).
- Doku: `python3 -P design/araclar/canta-doku.py <pdf> <fogra39.icc> <çalışma> private/ambalaj/ortak-canta-dis.jpg ortak`.

## Fiesta kutu (3B maket)

Panelde `/panel/ambalaj/fiesta`. Fiesta, Kaleido ile **aynı bıçakla** kesilir (35,9 × 35,2 × 6 cm); son
baskı dosyaları (`FIESTA-*-SON-CMYK-BASKI.pdf`) Kaleido sayfa düzeninde ve FOGRA39 profilinde, dokular
Kaleido'nunkiler gibi üretilir. İçindekiler farklı (`insert: 'fiesta'`, `src/lib/packaging/kaleido-inserts.ts`):

- **Ayırıcı** (`FIESTA-SEPARATOR-SON-CMYK-BASKI.pdf`): dış hattı Kaleido'nunkiyle birebir; yuvalar yıldızın
  çevresinde 8 dilim, ucu merkeze bakan, 125 mm boy × 73 mm geniş uç (`FIESTA_OPENINGS`).
- **Porsiyon kabı** (`FIESTA-PORSIYON-DUVAR-DESENLERI-DIP-HIZALI.pdf`): pasta dilimi biçiminde; üçgen taban
  (uçtan geniş uca 120 mm, geniş uç 70 mm), 45 mm duvarlar. Uzun duvarlar eğik kenarlardan katlanır
  (`Hinge` artık eğik çizgi de olabilir: `axis: 'line'`); geniş uçtaki kulakları uç duvarın içine, uç
  duvarın yan dilleri uzun duvarların içine, sivri uçtaki kulak ve kilit dili karşı duvarın içine katlanır
  (açılar dilimin açısından: 90° + yarım açı, 180° − tam açı). Kap yuvaya ucundan geniş ucunun ortasına
  doğru oturur (`aim: 'tip'`). Baskı dışa bakar: duvarlarda üçgen desen, tabanın altında logo (`FIESTA_PORTION`).
- Dokular (`private/ambalaj/`):

  ```bash
  mutool draw -z 1 -r 117.9 -o /tmp/dis.png FIESTA-DIS-SON-CMYK-BASKI.pdf 1   # iç dosyası da aynı
  magick /tmp/dis.png -resize 2854x4096! -quality 90 private/ambalaj/fiesta-dis.jpg
  mutool draw -z 1 -r 144 -o /tmp/ayirici.png FIESTA-SEPARATOR-SON-CMYK-BASKI.pdf 1
  magick /tmp/ayirici.png -crop 2262x2273+26+29 +repage -resize 2048x2048! -quality 90 private/ambalaj/fiesta-ayirici.jpg
  mutool draw -z 1 -r 288 -o /tmp/porsiyon.png FIESTA-PORSIYON-DUVAR-DESENLERI-DIP-HIZALI.pdf 1
  magick /tmp/porsiyon.png -crop 2157x1773+115+74 +repage -resize 2048x1684! -quality 90 private/ambalaj/fiesta-porsiyon.jpg
  ```

## Dolce kutu (3B maket)

Panelde `/panel/ambalaj/dolce`. Dış, iç ve ayırıcı dosyaları Kaleido ile aynı sayfa ve **aynı bıçak**
(35,9 × 35,2 × 6 cm), bu yüzden maket Kaleido geometrisini kullanır. Farklı olan, içindekiler
(`insert: 'dolce'`, `src/lib/packaging/kaleido-inserts.ts`):

- **Ayırıcı** (`DOLCE-SEPARATOR-SON-CMYK-BASKI.pdf`): dış hattı ve ayakları Kaleido'nunkiyle birebir;
  yuvalar 3 × 2 düzende altı adet, 90 × 100 mm (`DOLCE_OPENINGS`).
- **Porsiyon kabı** (`DOLCE-PORSIYON-DUVARLAR-RENKLI-YELPAZE-R2.pdf`): Kaleido kabıyla aynı yapı
  (kulaklı uzun duvarlar, iç paneli ve dili olan uç duvarlar), taban 98 × 88 mm, duvar 40 mm. Yuvaya
  uzun kenarı yuvanın 100 mm'lik kenarı boyunca oturur. Baskı dışa bakar: her duvarda bir yelpaze,
  tabanın altında logo (`DOLCE_PORTION`).
- Dokular (`private/ambalaj/`):

  ```bash
  mutool draw -z 1 -r 117.9 -o /tmp/dis.png DOLCE-DIS-SON-CMYK-BASKI.pdf 1   # iç dosyası da aynı
  magick /tmp/dis.png -resize 2854x4096! -quality 90 private/ambalaj/dolce-dis.jpg
  mutool draw -z 1 -r 144 -o /tmp/ayirici.png DOLCE-SEPARATOR-SON-CMYK-BASKI.pdf 1
  magick /tmp/ayirici.png -crop 2262x2273+26+29 +repage -resize 2048x2048! -quality 90 private/ambalaj/dolce-ayirici.jpg
  mutool draw -z 2 -r 288 -o /tmp/porsiyon.png DOLCE-PORSIYON-DUVARLAR-RENKLI-YELPAZE-R2.pdf 1
  magick /tmp/porsiyon.png -crop 3254x1905+149+129 +repage -resize 2048x1199! -quality 90 private/ambalaj/dolce-porsiyon.jpg
  ```

  Porsiyon dosyasında bıçak 2. katman (`-z 2`); 1. katman (ölçü notları) zaten kapalı.

## Kaleido kutu (3B maket)

`kaleido-kutu-3d.html` — Kaleido baskı dosyalarının pizza tipi (FEFCO 0427 benzeri)
kutuya katlanmış, gerçek zamanlı 3B maketi (three.js, CDN'den yüklenir; yerel sunucuyla açın).

- Panel sınırları ve katlama çizgileri PDF'lerin **bıçak katmanından** birebir alındı:
  dış ölçü 35,9 × 35,2 × 6,0 cm, 1,5 mm E dalga mukavva. Çift kat yan duvarlar, kilit
  dilleri/yuvaları, ön kapak kulakları gerçek kutudaki gibi katlanır.
- Dokular: `assets/kaleido-dis-doku.jpg` (dış baskı) ve `assets/kaleido-ic-doku.jpg`
  (iç baskı) — PDF'lerin yalnızca tasarım katmanı, bıçak gizli. İç baskı içeriden
  bakılarak çizildiği için yatayda aynalanarak giydirilir. Baskı dosyası değişirse:

  ```bash
  mutool draw -z 1 -r 117.9 -o /tmp/dis.png KALEIDO-DIS-SON-CMYK-BASKI.pdf 1
  magick /tmp/dis.png -resize 2854x4096! -quality 90 design/assets/kaleido-dis-doku.jpg
  ```

- **Ayırıcı** (`KALEIDO-SEPARATOR-SON-CMYK-BASKI.pdf`): kenarları 3 cm **aşağı** katlanıp ayak
  olan, kutunun içinde duran baskılı platform (üst 33,9 × 34,1 cm). Tasarımdaki 8 dikdörtgen
  (112 × 42 mm) kesilip boşaltılır; tatlılar bu yuvalara oturur.
- **Porsiyon kabı** (`KALEIDO-PORSIYON-DUVARLAR-SOS-DESENI-LOGOLU.pdf`): ayırıcının 8 yuvasına
  oturan ince karton tepsi (taban 10,9 × 4 cm, duvar 4 cm). Kırmızı kesim, yeşil katlama. Baskı
  dışa bakar: sos damlaları kenardan dış duvarlara akar, logo tabanın altında kalır. Doku:
  `mutool draw -r 288 -z 1` → `magick -crop 3390x1361+129+116 +repage -resize 2048x822!`
  → `private/ambalaj/kaleido-porsiyon.jpg`.
  Yalnızca paneldeki maket gösterir (`/panel/ambalaj/kaleido`, Ayırıcı: Göster / Gizle).
  Doku bıçağın sınır kutusuna kırpılır ve `private/ambalaj/` altında durur:

  ```bash
  mutool draw -z 1 -r 144 -o /tmp/ayirici.png KALEIDO-SEPARATOR-SON-CMYK-BASKI.pdf 1
  magick /tmp/ayirici.png -crop 2262x2273+26+29 +repage -resize 2048x2048! -quality 90 private/ambalaj/kaleido-ayirici.jpg
  ```

- Düğmeler: açılım / açık / kapalı / üstten pozlar, **Katla** (düz bıçaktan kapalı kutuya
  animasyon), katlama sürgüsü, iç yüz (baskılı / beyaz / kraft), selefon (mat / parlak) ve
  **Görsel indir** (2× PNG — sosyal medya görselleri için).

## Klasörler

- `assets/` — kanvasların kullandığı görseller (logo, mağaza render'ı, kutu
  görselleri, pop-up sahneler, mekanizma şeması). **Silmeyin**, kanvaslar bozulur.
- `referans/` — tasarıma girdi olan kaynak görseller:
  - `konsept-*` — Trésor kutu konsepti (nihai tasarım değil, fikir referansı)
  - `rakip-*` — Bonne Nuit örnekleri. **Kopyalanmayacak**; yalnızca hangi
    tekniklerin alınıp hangilerinden kaçınılacağını anlamak için. Gerekçe
    `docs/brand-brief.md` içinde.

## Bilinen eksikler

Arayüz kanvasında henüz tasarlanmamış olanlar:

- Konfigüratörün 5 adımından yalnızca 3. adım (İçindekiler) var
- Fleurs ve Cadeaux kategorilerinde ürün yok; balon kutusu hiç yok
- İngilizce düzen sınanmadı
- Fiziksel café siteye dahil edilmedi
