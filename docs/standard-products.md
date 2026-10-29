# Standart ürünler

İlk ürün: **Base Cheesecake** (`/urun/base-cheesecake`).

- Tek kutu, her lezzetten birer üçgen dilim: toplam 8 dilim.
- Kutu fiyatı: **₺1.945** (`194500` kuruş).
- 6–8 kişilik; kutu 28 × 29 × 6 cm; gramaj 1400–1750 g.
- Frambuaz, limon, çikolata, Antep fıstığı, Lotus Biscoff, Oreo, tuzlu karamel ve yaban mersini.
- Mum dahil değildir. Ürün sayfasında kullanıcı tarafından verilen mum notu yer alır; ödeme ekranındaki mum çeşitleri ve fiyatları henüz tanımlanmamıştır.

Ürün kimliği, fiyat ve görsel alanları `src/lib/catalog.ts` içinde; ad ve açıklamalar `messages/tr.json` / `messages/en.json` içindedir. Görünen ürün adı kimlikten bağımsızdır; isim değişikliği ürün kimliğini veya eski sepet kayıtlarını değiştirmeyi gerektirmez.

Görsel henüz sağlanmadığı için açıkça belirtilen bir yer tutucu kullanılır. Gerçek görsel `public/images` içine eklenip katalogdaki `image` ve `gallery` alanları güncellenmelidir. Kutudaki lezzetler sabittir; müşteri lezzet seçmez. Ürün Douceurs ve Standart Ürünler altında listelenir. Hediye kutularının pop-up, makaron ve boyut açıklamaları bu üründe gösterilmez.

## Waffle Taco

İkinci standart ürün: `/urun/waffle-taco`.

- Kutu fiyatı **₺2.245** (`224500` kuruş).
- Her çeşitten birer adet: toplam 8 Waffle Taco; müşteri lezzet seçmez.
- 6–8 kişilik; kutu 28 × 29 × 6 cm; gramaj 1100–1350 g.
- Klasik, Çikolata – Muz, Lotus Dream, Fıstık Rüyası, Bounty, Orman Meyveli, Snickers, Elma – Tarçın.
- Görsel henüz sağlanmadı; ürün görseli yer tutucusu kullanılır.

Her standart ürün katalogdaki `details.namespace`, `details.specs` ve `details.flavors` alanlarıyla kendi içeriklerini gösterir. Cheesecake'in gramajı veya mum notu diğer standart ürünlere otomatik uygulanmaz. Lezzet açıklamaları Waffle Taco için `WaffleTaco`, cheesecake için `Cheesecake` çeviri gruplarındadır.

## San Sebastian Magnum

Üçüncü standart ürün: `/urun/san-sebastian-magnum`.

- Kutu fiyatı **₺2.890** (`289000` kuruş).
- Her çeşitten birer adet: toplam 8 adet.
- Kutu 28 × 29 × 6 cm; gramaj 1800–2100 g.
- Klasik Sütlü, Bitter & Portakal, Antep Fıstığı, Lotus, Frambuaz, Kar Beyazı, Limon, Ruby.
- Kişi/porsiyon bilgisi verilmediği için bu üründe gösterilmez. Görsel henüz sağlanmadı.
- Ürüne özgü metinler `SanSebastianMagnum` çeviri grubundadır.

## Anadolu

Dördüncü standart ürün: `/urun/anadolu`.

- Kutu fiyatı **₺1.900** (`190000` kuruş).
- Sekiz lezzet: Çilekli Fraisier, Limon & Haşhaş, Lotuslu, Kara Orman, Bitter Çikolata, Fıstık Rüyası, Red Velvet, Klasik.
- Kutu 28 × 29 × 6 cm; gramaj 1400–1800 g.
- Adet dağılımı ve porsiyon bilgisi ayrıca doğrulanmadığı için sayısal adet/porsiyon belirtilmez.
- Görsel henüz sağlanmadı. Metinler `Anadolu` çeviri grubundadır.

## Tiramisu

Beşinci standart ürün: `/urun/tiramisu`.

- Kutu fiyatı **₺2.090** (`209000` kuruş).
- 8–10 kişilik; kutu 28 × 29 × 6 cm; gramaj 1600–1900 g.
- Klasik İtalyan, Lotuslu, Fıstıklı, Çilekli, Limonlu, Karamel & Ceviz.
- Adet dağılımı ve lezzetlerin içerik açıklamaları verilmedi; yalnızca lezzet isimleri gösterilir.
- Görsel bekleniyor. Metinler `Tiramisu` çeviri grubundadır.

## Magnolia Klasik

Altıncı standart ürün: `/urun/magnolia-klasik`.

- Ürün açıklaması: Klasik Magnolia Vin.
- Fiyat **₺1.800** (`180000` kuruş).
- 1–2 kişilik; gramaj 400–650 g.
- Kutu ölçüsü, içerikler ve adet bilgisi verilmediği için eklenmedi.
- Görsel bekleniyor. Metinler `MagnoliaClassic` çeviri grubundadır.

## Magnolia Vin Oreo & Çikolata

Standart ürün: `/urun/magnolia-vin-oreo-cikolata`.

- Fiyat **₺1.800** (`180000` kuruş).
- 1–2 kişilik; gramaj 400–650 g.
- Kutu ölçüsü, ayrıntılı içerikler ve adet bilgisi verilmediği için eklenmedi.
- Görsel bekleniyor. Metinler `MagnoliaOreoChocolate` çeviri grubundadır.

## Magnolia Vin Fıstık & Ahududu

Standart ürün: `/urun/magnolia-vin-fistik-ahududu`.

- Fiyat **₺2.045** (`204500` kuruş).
- 1–2 kişilik; gramaj 400–650 g.
- Kutu ölçüsü, ayrıntılı içerikler ve adet bilgisi verilmediği için eklenmedi.
- Görsel bekleniyor. Metinler `MagnoliaPistachioRaspberry` çeviri grubundadır.

## Magnolia Vin Banoffee

Standart ürün: `/urun/magnolia-vin-banoffee`.

- Fiyat **₺2.045** (`204500` kuruş).
- 1–2 kişilik; gramaj 400–650 g.
- Kutu ölçüsü, ayrıntılı içerikler ve adet bilgisi verilmediği için eklenmedi.
- Görsel bekleniyor. Metinler `MagnoliaBanoffee` çeviri grubundadır.

## La Joie Ayıcıklı Kutlama Paketi

Hediye paketi: `/urun/la-joie-ayicikli-kutlama-paketi`.

- Fiyat **₺5.390** (`539000` kuruş); tema: La Joie – Seni Seviyorum.
- Peluş ayı ölçüsü 50 × 50 × 80 cm; paketin ölçüsü değildir.
- 1 peluş ayı, 4 kırmızı kalp uçan balon, 8’li La Joie Anadolu.
- Sabit içerikli hediye paketi; kutu konfigüratörüne yönlendirilmez.
- Görsel bekleniyor; gramaj/porsiyon verilmedi. Metinler `LaJoieBearCelebration` grubundadır.

## Denizkızı Tiramisu - Çiçek - Balon

Hediye paketi: `/urun/denizkizi-tiramisu-cicek-balon`.

- Fiyat **₺2.900** (`290000` kuruş).
- 6’lı Tiramisu, taze mevsim çiçekleri ve kalpli uçan balon.
- Günlük taze çiçeklerin renk ve türlerinin mevsime göre görselden farklı olabileceği notu ürün sayfasında görünür.
- Sabit içerikli paket; görsel bekleniyor. Ölçü, gramaj ve porsiyon verilmedi.
- Metinler `MermaidTiramisuFlowersBalloon` grubundadır.

## La Joie Doğum Günü Paketi Kız Çocuk

Hediye paketi: `/urun/la-joie-dogum-gunu-paketi-kiz-cocuk`.

- Fiyat **₺5.390** (`539000` kuruş).
- 4 uçan balon, 1 sevimli peluş oyuncak, 8’li La Joie Anadolu.
- Doğum günü kategorisinde, sabit içerikli paket.
- Görsel, ölçü, gramaj, balon rengi/şekli ve peluş türü verilmedi.
- Metinler `LaJoieGirlBirthday` grubundadır.

## Magnolia Vin Klasik – Kalp Balonlu Paket

Hediye paketi: `/urun/magnolia-vin-klasik-kalp-balon`.

- Görünen adı: Magnolia Vin Klasik. Fiyat **₺2.345** (`234500` kuruş).
- Magnolia Vin Klasik ve 1 adet kalp balon.
- ₺1.800 fiyatlı balonsuz Magnolia Klasik ürünü ayrı kalır.
- Görsel bekleniyor; pakete özel ölçü, gramaj ve porsiyon verilmedi.
- Metinler `MagnoliaClassicHeartBalloon` grubundadır.

## San Sebastian Magnum, Panda, Uçan Balon, Çiçek

Hediye paketi: `/urun/san-sebastian-magnum-panda-ucan-balon-cicek`.

- Fiyat **₺4.799** (`479900` kuruş).
- 1 kalpli balon, 1 panda peluş oyuncak, 8’li San Sebastian Magnum.
- Başlıkta belirtilen çiçek pakete dahildir; tür/adet verilmediğinden belirtilmez.
- Görsel, ölçü ve pakete özel gramaj verilmedi.
- Metinler `SanSebastianPandaFlowers` grubundadır.

## San Sebastian + Buket Çiçek

Hediye paketi: `/urun/san-sebastian-buket-cicek`.

- Fiyat **₺3.089** (`308900` kuruş).
- 8’li San Sebastian Magnum ve buket çiçek.
- Buketin türü, rengi, ölçüsü ve görseli verilmedi.
- Metinler `SanSebastianBouquet` grubundadır.

## Base Cheesecake, Buket Çiçek, Peluş Ayıcık, Uçan Balon

Hediye paketi: `/urun/base-cheesecake-buket-cicek-pelus-ayicik-ucan-balon`.

- Fiyat **₺4.799** (`479900` kuruş).
- 1 uçan balon, 1 peluş ayıcık, buket çiçek ve 8’li Base Cheesecake.
- Görsel, paket ölçüsü, balon rengi/şekli ve buket türü verilmedi.
- Metinler `CheesecakeBouquetBearBalloon` grubundadır.

## Base Cheesecake + Buket Çiçek

Hediye paketi: `/urun/base-cheesecake-buket-cicek`.

- Fiyat **₺2.699** (`269900` kuruş).
- 8’li Base Cheesecake ve buket çiçek.
- Günlük taze çiçeklerin renk ve türlerinin mevsime göre görselden farklı olabileceği notu sayfada gösterilir.
- Görsel ve paket ölçüsü verilmedi. Metinler `CheesecakeBouquet` grubundadır.

## Base Cheesecake + Peluş Ayıcık

Hediye paketi: `/urun/base-cheesecake-pelus-ayicik`.

- Fiyat **₺3.299** (`329900` kuruş).
- 8’li Base Cheesecake ve 1 peluş ayıcık.
- Görsel, paket ölçüsü ve ayıcık ölçüsü verilmedi.
- Metinler `CheesecakeBear` grubundadır.

## Pembe Yıldız Balon Koleksiyonu

Ürün: `/urun/pembe-yildiz-balon-koleksiyonu`.

- Fiyat **₺1.275** (`127500` kuruş).
- Renk: pembe; şekil: yıldız. Uçan Balon kategorisine eklendi.
- Görsel, adet, ölçü, malzeme ve kullanım bilgileri verilmedi.
- Metinler `PinkStarBalloons` grubundadır.

## Civciv, Buket Çiçek, Uçan Balon

Hediye paketi: `/urun/civciv-buket-cicek-ucan-balon`.

- Fiyat **₺2.599** (`259900` kuruş).
- Civciv, buket çiçek ve uçan balon; civcivin türü, adetler ve ölçüler verilmedi.
- Günlük taze çiçeklerin mevsimsel renk/tür değişikliği notu sayfada gösterilir.
- Görsel bekleniyor. Metinler `ChickBouquetBalloon` grubundadır.

## Civciv + Buket Çiçek

Hediye paketi: `/urun/civciv-buket-cicek`.

- Fiyat **₺2.199** (`219900` kuruş).
- 1 peluş civciv ve buket çiçek.
- Günlük taze çiçeklerin mevsimsel renk/tür değişikliği notu sayfada gösterilir.
- Görsel, peluş ölçüsü ve buket türü verilmedi. Metinler `ChickBouquet` grubundadır.

## Kalpli Uçan Balon Kırmızı

Ürün: `/urun/kalpli-ucan-balon-kirmizi`.

- Fiyat **₺415** (`41500` kuruş).
- Kırmızı renkli, kalp şeklinde uçan balon; Uçan Balon kategorisinde.
- Görsel, ölçü ve malzeme bilgisi verilmedi.
- Metinler `RedHeartBalloon` grubundadır.

### Kırmızı kalpli balon görseli

Kullanıcının ekran görüntüsü, yerleşik imagegen ile sadık restorasyon isteği kullanılarak netleştirildi. Çıktı 1086 × 1448 pikseldir; sınırsız kayıpsız yakınlaştırma garantisi yoktur.

- Kaynak: `public/images/red-heart-balloon-enhanced.png`
- Web sürümü: `public/images/red-heart-balloon.webp` (quality 95).
- İstem: Orijinal tek kırmızı kalp folyo balonun şeklini, dikişlerini, yansımalarını, düğümünü, açık renk ipini ve kırmızı arka planını koruyarak çözünürlüğü/netliği artır; ekran görüntüsü kenarlarını kaldır; yazı veya nesne ekleme.

### Pembe yıldız balon görseli

Yerleşik imagegen ile kullanıcı fotoğrafı netleştirildi. PNG: `public/images/pink-star-balloons-enhanced.png`; web sürümü: `public/images/pink-star-balloons.webp` (quality 95). Galeri görselin oranını kullanır.

İstem: Fotoğraftaki üç pembe metalik yıldız balonu, yerleşimi, yansımaları, ipleri ve pembe-kırmızı arka planı koruyarak netliği artır; ekran görüntüsü kenarlarını kaldır; nesne veya yazı ekleme.

## Mavi Kalp - Yıldız Uçan Balon Koleksiyonu

Ürün: `/urun/mavi-kalp-yildiz-ucan-balon-koleksiyonu`. Fiyat **₺1.275** (`127500` kuruş).

- 1 mavi kalp uçan balon ve 2 mavi yıldız uçan balon; Uçan Balon kategorisinde.
- Yerleşik imagegen ile fotoğraf netleştirildi; PNG `public/images/blue-heart-star-balloons-enhanced.png`, WebP `public/images/blue-heart-star-balloons.webp` (quality 95). Galeri oranı 1091/1442.
- İstem: Bir mavi kalp ve iki mavi yıldız balonun yerleşimini, renklerini, dikişlerini, yansımalarını, iplerini ve arka planını koruyarak netliği artır; kenarları temizle; yazı/nesne ekleme.
- Metinler `BlueHeartStarBalloons` grubundadır.

## Gökkuşağı Uçan Balon

Ürün: `/urun/gokkusagi-ucan-balon`. Fiyat **₺619** (`61900` kuruş). Uçan Balon kategorisinde.

- Görseldeki gökkuşağı ve gülen bulut tasarımı korunarak yerleşik imagegen ile netleştirildi.
- PNG: `public/images/rainbow-balloon-enhanced.png`; WebP: `public/images/rainbow-balloon.webp` (quality 95); galeri oranı 1094/1438.
- İstem: Tek gökkuşağı balonunun pastel renklerini, iki gülen bulutunu, baskılarını, ipini, yansımalarını ve arka planını koruyarak netliği artır; ekran kenarlarını kaldır; tasarımı değiştirme.
- Ölçü ve malzeme verilmedi. Metinler `RainbowBalloon` grubundadır.

## Kedicik Uçan Balon Koleksiyonu

Ürün: `/urun/kedicik-ucan-balon-koleksiyonu`. Fiyat **₺1.090** (`109000` kuruş). Uçan Balon kategorisinde.

- Görseldeki taçlı ve kanatlı kedicik tasarımları korunarak yerleşik imagegen ile netleştirildi.
- PNG: `public/images/cat-balloons-enhanced.png`; WebP: `public/images/cat-balloons.webp` (quality 95); galeri oranı 1106/1422.
- İstem: İki kedicik balonunun baskılarını, tacını, kanatlarını, renklerini, yerleşimini, iplerini ve arka planını koruyarak netliği artır; ekran kenarlarını temizle; tasarımı değiştirme.
- Ölçü ve malzeme verilmedi. Metinler `CatBalloons` grubundadır.

### Magnolia Klasik görselleri

Kullanıcının sağladığı iki PNG, tasarımları değiştirilmeden quality 93 WebP olarak eklendi: `public/images/magnolia-classic-open.webp` (ana görsel), `public/images/magnolia-classic-closed.webp` (ikinci görsel). Galeri açık kutunun 1025/1534 oranını kullanır; iki görsel arasında geçiş yapılabilir.

## Peluş Panda

Ürün: `/urun/pelus-panda`. Fiyat **₺1.299** (`129900` kuruş). Peluş Oyuncak kategorisinde.

- Kullanıcının gönderdiği görsel değiştirilmeden WebP olarak optimize edildi: `public/images/plush-panda.webp`. Galeri oranı 428/560.
- Ölçü, malzeme ve bakım bilgileri verilmedi. Metinler `PlushPanda` grubundadır.

## Peluş Kanguru, Uçan Balon Koleksiyonu

Ürün: `/urun/pelus-kanguru-ucan-balon-koleksiyonu`. Fiyat **₺2.699** (`269900` kuruş). Peluş Oyuncak ve Uçan Balon kategorilerinde.

- Peluş kanguru, görseldeki kedicik ve yıldız tasarımlı balonlar.
- Kullanıcı görseli değiştirilmeden WebP olarak optimize edildi: `public/images/plush-kangaroo-balloons.webp`; galeri oranı 422/560.
- Ölçü, malzeme ve bakım bilgileri verilmedi. Metinler `PlushKangarooBalloons` grubundadır.
