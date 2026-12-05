# Trésor sitesi — Değişiklik raporu

**Tarih:** 5 Aralık 2026
**Kimin için:** Teknik bilgisi olmayan herkes. Sondaki "Geliştiriciler için" bölümü dışında teknik terim yoktur.

---

## Kısaca

Sitenin tamamı baştan sona incelendi. Bulunan sorunlar düzeltildi ve büyük online mağazalarda alışılmış birkaç kolaylık eklendi. Site şu an hâlâ **test mağazası**: gerçek ödeme alınmıyor ve gerçek sipariş oluşmuyor.

---

## 1. Müşterinin göreceği yenilikler

### Yenilenen ürün kartları
Ürünlerin listelendiği her yerde (ana sayfa, koleksiyon, favoriler, öneriler) kartlar yenilendi. Önceden kartlarda yalnızca ürün adı ve fiyat vardı; artık her kartta şunlar var:
- ürün hangi özel gün içinse o gün (örneğin "Doğum günü"),
- ürün adı ve içinde ne olduğunu anlatan kısa bir açıklama,
- fiyat ve hediye kutusunu andıran bordo-altın **"Sepete ekle"** düğmesi. Düğmeye basınca bir anlığına **"Eklendi"** yazar,
- fotoğrafın sağ üstünde **kalp** (favorilere ekle) ve **göz** (hızlı bak) düğmeleri.

### Sıralama, indirimler ve etiketler
Koleksiyon sayfasındaki **sıralama** menüsünde artık altı seçenek var:
- **Önerilen:** mağazanın belirlediği sıra.
- **Çok satanlar:** en çok satılandan aza doğru.
- **Fiyat: düşükten yükseğe** ve **Fiyat: yüksekten düşüğe.**
- **En yeniler:** siteye en son eklenen ürünler önce.
- **En yüksek indirim:** indirim oranı en büyük olan ürünler önce.

**İndirimli ürünler** şöyle görünür:
- eski fiyat üstü çizili,
- yeni fiyat kırmızı,
- fotoğrafın köşesinde altın renkli **"%13 indirim"** gibi bir etiket.

Bu görünüm kartta, hızlı bakış penceresinde ve ürün sayfasında aynıdır.

Ürün fotoğraflarında iki etiket daha çıkabilir:
- **Çok satan:** son 90 günde en çok sipariş edilen 4 ürüne otomatik verilir. Yönetim panelinden elle de verilebilir.
- **Yeni:** son 30 gün içinde eklenen ürünlerde görünür.

Bir üründe en fazla iki etiket gösterilir. Öncelik sırası indirim, çok satan, yeni.

**Yönetim panelinden nasıl kullanılır:** Ürün satırında iki yeni alan var.
- **"İndirimden önceki fiyat":** buraya eski fiyat yazılır. Bu fiyat satış fiyatından yüksekse ürün indirimli görünür ve indirim oranı kendiliğinden hesaplanır. İndirimi bitirmek için alanı boşaltmanız yeterli.
- **"Çok satan etiketiyle göster":** işaretlenirse ürün, sipariş sayısından bağımsız olarak "Çok satan" olarak görünür. Yeni açılan bir mağazada henüz yeterli sipariş olmadığı için işe yarar.

### Hızlı bakış
Göz düğmesine basınca ürün, sayfadan ayrılmadan küçük bir pencerede açılır. Pencerede ürünün fotoğrafı, fiyatı, açıklaması, adet seçimi ve "Sepete ekle" düğmesi bulunur. Müşteri henüz teslimat bölgesini ya da mağazadan teslim almayı seçmemişse, bu seçim de aynı pencerede yapılır. Kartlardaki "Sepete ekle" düğmesi de bu durumda hızlı bakışı açar.

### Sepeti sayfadan ayrılmadan görme
Sağ üstteki **sepet simgesine** tıklayınca ekranın sağından bir panel açılır. Panelde müşteri şunları yapabilir:
- sepetindeki ürünleri fotoğraflarıyla görür,
- ürün adedini artırıp azaltır ya da ürünü sepetten çıkarır,
- ara toplamı görür; mağazadan teslim seçtiyse indirimli toplamı da görür,
- **"Teslimat ve ödeme"** ile doğrudan ödemeye geçer ya da **"Sepeti görüntüle"** ile sepet sayfasına gider.

Panel; sağ üstteki ✕ işaretiyle, panelin dışına tıklayarak ya da klavyede **Esc** tuşuyla kapanır. Kapanınca müşteri bulunduğu sayfada, kaldığı yerde olur. Sepet ve ödeme sayfalarında sepet zaten ekranda olduğu için simge eskisi gibi sepet sayfasına götürür.

### "Sepete eklendi" ve "Favorilere eklendi" bildirimleri
Müşteri bir işlem yaptığında ekranda kısa bir bildirim kutusu belirir. Kutu bilgisayarda sağ üstte, telefonda ekranın altında çıkar.
- Ürün sepete eklenince: **"Sepete eklendi"**, ürünün adı ve **"Sepeti görüntüle"** düğmesi. Düğmeye basınca yukarıdaki sepet paneli açılır.
- Kalbe basınca: **"Favorilere eklendi"** ve **"Favorilerime git"** düğmesi.
- Kalbe tekrar basınca: **"Favorilerden çıkarıldı"**.

Bildirimler birkaç saniye sonra kendiliğinden kaybolur. Fare üzerindeyken kaybolmaz; ✕ ile hemen de kapatılabilir. Aynı anda birden çok ürün eklenirse (örneğin "Kutunu tasarla" bölümünde) tek bildirimde "3 ürün eklendi" gibi toplu gösterilir.

### Favoriler
Daha önce menüde "Favorilerim" yazıyordu ama tıklayınca "henüz etkin değil" uyarısı çıkıyordu. Artık çalışıyor:
- Her ürün fotoğrafının sağ üstünde ve ürün sayfasında bir **kalp** var.
- Beğenilen ürünler yeni **Favorilerim** sayfasında listelenir. Menüde kaç favori olduğu da yazar.
- Üye olmadan da kullanılabilir. Favoriler müşterinin kendi cihazında (telefon ya da bilgisayar) saklanır.

### Son baktıklarınız
Ürün sayfasının altında, müşterinin daha önce incelediği ürünler gösterilir. Böylece müşteri az önce baktığı bir ürüne kolayca geri dönebilir.

### Paylaş düğmesi
Ürün sayfasında **"Paylaş"** düğmesi var. Telefonda WhatsApp, Instagram gibi uygulamalarla paylaşma menüsünü açar. Bilgisayarda ürünün bağlantısını kopyalar ve "Bağlantı kopyalandı" yazar.

### Sayfanın başına dön
Uzun sayfalarda aşağı inildiğinde sağ altta yukarı ok işaretli yuvarlak bir düğme belirir. Basınca sayfanın en üstüne çıkılır.

### Teslimat adresi artık kaybolmuyor
Önceden müşteri adresini yazıp sayfayı yenilediğinde ya da başka bir sayfaya geçtiğinde adres siliniyordu. Artık sekme kapanana kadar hatırlanıyor.

---

## 2. Arka planda yapılan güvenlik düzeltmeleri

Bunlar müşterinin göremeyeceği ama mağazayı koruyan işlerdir.

| Ne yapıldı | Neden önemli (basit anlatım) |
|---|---|
| Sitenin altyapısı (Next.js) en güncel güvenli sürüme yükseltildi | Kullanılan sürümde bilinen güvenlik açıkları vardı. Telefonun güvenlik güncellemesini yüklemek gibi düşünülebilir. |
| Sitenin başka bir sitenin içine gizlice yerleştirilmesi engellendi | Kötü niyetli biri sahte bir sayfanın içine bizim ödeme sayfamızı gömüp müşteriyi kandıramaz. |
| Mağaza sahipliği (en yetkili hesap) yalnızca e-postası **doğrulanmış** hesaba verilebiliyor | Bir ayar ileride değiştirilirse, mağaza e-postasıyla ilk kaydolan bir yabancının sahip olmasının önü kapatıldı. |
| Aynı e-postayla 1 saatte en fazla 5 sipariş verilebiliyor | Birinin otomatik programla binlerce sahte sipariş oluşturup paneli doldurması engellendi. Sınır aşılırsa müşteri bunu açıkça söyleyen bir mesaj görür. |
| Siparişe yalnızca beklenen bilgiler (ad, telefon, adres vb.) kaydediliyor | Sipariş formuna gizlice zararlı ya da çok büyük veri eklenemez. |
| Müşteri hesabı silinebiliyor, sipariş kayıtları korunuyor | KVKK gereği "verilerimi silin" talebi artık yerine getirilebilir. Önceden siparişi olan müşteri silinemiyordu. |
| "Operatör" yetkisindeki çalışan yalnızca **siparişleri** görebiliyor | Müşterilerin adres defteri, telefonları ve kupon bilgileri artık sadece yöneticilere açık. |
| Müşteri, pazarlama izni tarihini kendisi değiştiremiyor | İzin kayıtları (İYS/KVKK) güvenilir kalır. |
| Satışa açılmamış (taslak) ürünler dışarıdan fark edilemiyor | Henüz duyurulmamış ürünler yorumlar ya da favoriler üzerinden ortaya çıkmaz. |

### Kontrol edilip sorunsuz bulunanlar
- **Fiyatlar kurcalanamaz.** Sepette fiyat saklanmaz; her seferinde güncel fiyat listesinden hesaplanır. Ödeme sırasında toplam bir kez daha mağaza tarafında kontrol edilir.
- **Yönetim paneli korumalı.** Paneldeki her sayfa giriş ve yetki istiyor.
- **Sipariş takibi güvenli.** Sipariş takibi için sipariş numarasının yanında tahmin edilemeyecek bir kod da gerekiyor. Takip ekranında kişisel bilgi görünmüyor.
- **Sepet birden çok sekmede uyumlu.** İki sekme açıksa sepet ikisinde de aynı görünür. Satıştan kalkan ürünler sepetten otomatik temizlenir.
- **Hız.** Sayfaların çoğu önceden hazırlanıp hızlı sunuluyor. Fotoğraflar otomatik küçültülüp modern formatta gönderiliyor. Ürün listesi kısa süreli hafızada tutuluyor ve panelden değişiklik yapılınca hemen yenileniyor.

---

## 3. Nasıl test edildi

- Bütün değişiklikler gerçek bir tarayıcıda, hem bilgisayar hem telefon ekran boyutunda, Türkçe ve İngilizce olarak denendi.
- Sitenin otomatik kontrolleri (24 ayrı senaryo) ve veritabanı güvenlik kontrollerinin hepsi başarılı.
- Site yayına hazır hâle getirilip (derlenip) denendi; hata çıkmadı.

---

## 4. Henüz yapılmayanlar — sizin kararınızı bekleyenler

Bunlar kasıtlı olarak yapılmadı, çünkü her biri bir iş kararı ya da sizden bilgi gerektiriyor:

1. **Ödeme sistemi.** Gerçek ödeme için iyzico, PayTR ya da Stripe arasından seçim yapılmalı. Şu an ödeme sayfası sadece deneme amaçlı.
2. **Teslimat ücreti.** Henüz belirlenmedi. Bir "ücretsiz teslimat sınırı" belirlenirse sepet paneline "X TL daha ekleyin, teslimat ücretsiz" göstergesi eklenebilir.
3. **İndirim kuponu.** Altyapı hazır, sadece müşterinin kupon gireceği alan eksik.
4. **WhatsApp destek düğmesi.** Bunun için kullanılacak telefon numarası gerekiyor.
5. **E-bülten kaydı.** Bunun için İYS/KVKK uyumlu bir izin metni gerekiyor.
6. **Stok bilgisi ("son 2 ürün" gibi).** Şu an sipariş sırasında stok kontrol edilmiyor.
7. **Ürün adı yazım hatası.** "Kaleıdo Cheesecake" adı muhtemelen yanlış yazılmış. Yönetim panelinden düzeltilebilir.

---

## 5. Yapılması gerekenler

1. **Veritabanı güvenlik güncellemesini canlıya almak.** 2. bölümdeki güvenlik düzeltmelerinin çoğu, mağaza veritabanının (Supabase) güncellenmesiyle devreye girer. Bu adım henüz uygulanmadı. Projeyi yöneten kişinin (Zekeriya) bunu Supabase üzerinden uygulaması gerekir.
   İndirim, "Çok satan" ve "Yeni" etiketleri de bu güncellemeyi bekliyor. Güncelleme yapılana kadar site sorunsuz çalışır, yalnızca bu etiketler ve paneldeki iki yeni alan görünmez.
2. **Değişiklikleri ortak projeye kaydetmek.** Değişiklikler şu an yalnızca bu bilgisayarda. Zekeriya da aynı proje üzerinde çalıştığı için birlikte gözden geçirip ortak projeye kaydetmek gerekiyor.
3. **Bağlantı adresini düzeltmek.** Kayıt ve şifre sıfırlama e-postalarındaki bağlantı şu an Zekeriya'nın kendi ağındaki bir adrese gidiyor. Site yayına alınırken sitenin gerçek adresi girilmeli.

---

## Geliştiriciler için (teknik ek)

**Yeni dosyalar**
- `src/components/shop/cart-drawer.tsx`: sağdan açılan sepet paneli (native `<dialog>`).
- `src/components/ui/toast-provider.tsx`, `src/components/shop/toaster.tsx`: bildirim sistemi.
- `src/components/shop/favorites-provider.tsx`, `favorites-list.tsx`, `src/app/[locale]/favorilerim/page.tsx`: favoriler (localStorage `tresor-favorites-v1`).
- `src/components/shop/recently-viewed.tsx`, `src/lib/product-lists.ts`: son bakılanlar (localStorage `tresor-recent-v1`).
- `src/components/shop/card-actions.tsx`, `src/components/shop/quick-view.tsx`: yeni ürün kartı düğmeleri ve tek ortak hızlı bakış penceresi. `quick-add.tsx` kaldırıldı.
- `src/components/shop/product-share.tsx`, `src/components/layout/back-to-top.tsx`.
- `src/lib/merchandising.ts`: sıralama, indirim yüzdesi, etiket kuralları (birim testli). `src/components/shop/merch.tsx`: `ProductBadges`, `PriceTag`.
- `src/lib/merchandising-demo.ts`: yalnızca `next dev` altında birkaç ürüne örnek indirim/rozet ekler; üretim derlemesinde ve gerçek veri oluştuğunda devre dışı. `MERCH_DEMO=off` ile kapatılır.
- `supabase/migrations/20261205130000_product_merchandising.sql`: `store_products.compare_at_price_cents`, `bestseller_pinned`, `store_bestsellers()` RPC (security definer; yalnızca sıra döner, adet/ciro değil). **Uzak veritabanına uygulanmadı.** Kolonlar/RPC yoksa katalog ve panel bunsuz çalışır.
- `supabase/migrations/20261205120000_security_hardening.sql`: RLS, FK `on delete set null`, sipariş girdisi temizleme, `PT429` hız sınırı, owner bootstrap kısıtı. **Uzak veritabanına uygulanmadı.**

**Değişen dosyalar**
- `cart-provider.tsx`: panel durumu ve sepete ekleme bildirimi.
- `header.tsx`: sepet simgesi paneli açar; menüdeki favoriler bağlantısı.
- `delivery-provider.tsx`: adres sessionStorage'da tutuluyor.
- `odeme/actions.ts`: `PT429` için anlaşılır hata mesajı.
- `next.config.ts`: `X-Frame-Options` ve `frame-ancestors`.
- `package.json`: `next` 16.4.6.
- `messages/*.json`: yeni çeviriler; TR ve EN anahtarları birebir aynı.
- `globals.css`.
- Testler: `scripts/test-shop.mjs`, `scripts/test-commerce-db.mjs`.

**Bilinen açık konu:** `20261130171549_product_media_editing.sql` içinde Supabase proje adresi sabit yazılı. Başka bir ortamda (staging/prod) panelden görsel düzenleme hata verir.
