# Trésor — Marka Görsel Kimliği

> Kaynak: logo dosyası, mekân (café) render'ları ve özel gün kutusu konseptleri.
> Hex değerleri görsellerden **okunarak tahmin edilmiştir** — orijinal tasarım
> dosyalarıyla doğrulanıp burada güncellenmelidir.

## Marka

- **İsim:** Trésor
- **Slogan:** L'art d'offrir (hediye etme sanatı)
- **Kategoriler:** Douceurs · Fleurs · Cadeaux (tatlılar · çiçekler · hediyeler)
  Her kategori **kendi kutusuna** sahip: tatlı kutusu, çiçek kutusu, balon
  kutusu. Ayrıca kategorileri birleştiren set/paket satışı yapılacak.
- **Ton:** Fransız patisserie zarafeti; sıcak, törensel, el yapımı. Gösterişli
  değil — "keşfedilen bir hazine" hissi.

## Renk paleti

### Marka çekirdeği (kabuk: header, footer, hero, kurumsal yüzeyler)

| Rol | Hex | Kullanım |
| --- | --- | --- |
| Bordo — derin | `#2E1520` | En koyu zemin, tabela, footer |
| Bordo — orta | `#5B2639` | Ana marka yüzeyi, duvar tonu, kart zemini |
| Bordo — açık | `#7A3A52` | Hover, ikincil yüzey, ayraç |
| Altın — vurgu | `#C9A24A` | Metin vurgusu, ince çizgi, ikon |
| Altın — parlak | `#E4C376` | Gradyan üst ucu, ışık, aktif durum |
| Altın — derin | `#9A7431` | Gradyan alt ucu, kenarlık |

### Nötr (içerik: ürün, katalog, konfigüratör)

| Rol | Hex | Kullanım |
| --- | --- | --- |
| Krem | `#F7F1E6` | Açık zemin, ürün kanvası |
| Krem — koyu | `#EDE3D2` | İkincil yüzey, ayraç |
| Metin — koyu | `#3A2A2E` | Açık zeminde ana metin (saf siyah değil) |
| Metin — açık | `#F2E9DC` | Koyu zeminde ana metin (saf beyaz değil) |

### Özel gün aksanları (yalnızca ürün/kutu bağlamında)

| Gün | Hex |
| --- | --- |
| Öğretmenler Günü — koyu yeşil | `#2E4636` |
| Anneler Günü — tozlu pembe | `#E9A8B4` / koyu `#C9788A` |
| Sevgililer Günü — derin kırmızı | `#A32530` |

Bu aksanlar **markanın rengi değildir**; kutu ve o güne ait koleksiyon
sayfalarında kullanılır. Site kabuğu her zaman bordo + altın kalır.

## Tipografi

- **Display:** yüksek kontrastlı, ince serifli didone/garamond ailesi
  (logodaki karakter). Öneri: Cormorant Garamond veya Playfair Display.
  Başlıklarda geniş harf aralığı (`letter-spacing`), büyük harf kullanımı.
- **UI:** nötr, geometrik sans (Inter benzeri). Gövde metni, form, buton.
- **Zorunlu:** her iki aile de `latin-ext` desteklemeli (ğ ı ş ç ö ü İ).

## Görsel dil kuralları

1. **Koyu kabuk / açık kanvas.** Header, footer, hero ve kurumsal bölümler
   bordo; ürün katalogu ve konfigüratör krem. Böylece kutuların kendi pastel
   paletleri markayla çarpışmaz.
2. **Altın = çizgi, metal değil.** 1px altın hairline kenarlıklar ve ince
   ayraçlar. Dolu altın yüzeyden kaçının.
3. **Işık, gölge değil.** Mekân render'larındaki gibi sıcak, yumuşak ışıma
   (`box-shadow` yerine düşük opaklıkta altın glow).
4. **Saf siyah/beyaz yok.** En koyu `#2E1520`, en açık `#F7F1E6`.
5. **Cömert boşluk.** Lüks hissi yoğunluktan değil, nefes alan düzenden gelir.
6. **Ürün fotoğrafı kahraman.** Görseller büyük, kırpılmamış, sıcak ışıklı.


## Ambalaj sistemi

Üç değişken var — **her biri ayrı bir taşıyıcıya** bağlanır. Karıştırılmazsa
sistem büyüdükçe dağılmaz.

| Değişken | Taşıyıcı | Örnek |
| --- | --- | --- |
| **Marka** | Altın line-art bezeme | Her kutuda aynı; hiç değişmez |
| **Özel gün** | Zemin rengi (colorway) | Anneler `#E9A8B4`, Sevgililer `#A32530` |
| **Kategori** | Kutunun formu / silueti | Tatlı: geniş-alçak · Çiçek: yüksek · Balon: derin küp |

### Colorway kuralı

Line-art ve yaldız **tek kalıptır**. Özel günden özel güne yalnızca zemin
baskısı değişir. Üretim maliyeti düşer, raf ve site görünümü dağınık bir ürün
yığını değil, bir koleksiyon olur.

### Modüler cephe

Farklı kategorilerin kutuları yan yana/üst üste geldiğinde tek bir mimari
kompozisyon — Trésor butiğinin cephesi — oluşturacak şekilde oranlanır.
Set satın alan müşteri parçaları değil, bütünü alır. Sepet büyüklüğünü
görsel olarak motive eder.

### Üç katmanlı derinlik

| Katman | İçerik | Ton |
| --- | --- | --- |
| Kabuk (kutu dışı) | Renkli zemin + altın line-art | Ağırbaşlı, sessiz |
| Eşik (kapak içi) | Line-art devam, monogram, mesaj plaketi | Geçiş |
| Sahne (pop-up) | Sıcak, renkli, illüstratif, güne özel | Tek duygusal an |

Renk ve sıcaklık yalnızca en içte açılır.
