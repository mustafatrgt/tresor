# Trésor test mağazası

Bu sürüm, `design/tresor-arayuz.dc.html` içindeki “Ana Sayfa · 1440 · uzun kaydırma” tasarımını çalışan ana sayfaya dönüştürür. Logo ve görseller mevcut marka kaynaklarından gelir. Türkçe `/`, İngilizce `/en` altında çalışır.

## Yerel kullanım

```sh
npm install
npm run dev
```

Geliştirme ortamında Turbopack süreç/port kısıtına takılırsa `npm run dev -- --webpack` kullanılabilir. Bu ortamda üretim derlemesi `npm run build -- --webpack` ile doğrulandı. ESLint'in geçişli bağımlılığı nedeniyle yeni kurulumlarda Node 20.19+ önerilir; mevcut Node 20.18 ile kontroller geçti.

```sh
npm run lint
npm test
npm run build -- --webpack
npm run start
```

## Test akışları

- Koleksiyon: özel gün filtreleri, Türkçe/İngilizce arama, fiyat sıralaması, boş sonuç durumu.
- Ürün: galeri, içerik/alerjen bilgileri, 120 karakterlik hediye mesajı, adet ve sepete ekleme.
- Özel kutu: özel gün, renk/boyut, kapasite sınırlı içerikler, mesaj ve onay. Fiyatlar kuruş cinsinden hesaplanır. Önizleme görseli bir konsepttir; seçilen parçaların fotoğrafını oluşturmaz.
- Sepet: adet değiştirme, kaldırma, ürün ve özel kutu toplamları. `localStorage` üzerinden bu tarayıcıda tutulur ve sekmeler arası güncellenir. Bozuk/stale kayıtlar doğrulanarak ayıklanır. Saklanan fiyatlara güvenilmez; fiyatlar katalogdan yeniden hesaplanır.
- Ödeme: alıcı alanları, telefon/tarih kontrolü, başarılı veya reddedilen test ödemesi. Reddedilen senaryo formu ve sepeti korur. Başarılı senaryo `TEST-` referansı gösterir ve sepeti temizler.

**Supabase üzerinde misafir ve üye test siparişleri kaydedilir; canlı ödeme ve teslimat henüz yoktur.** Kart bilgisi istenmez. İletişim ve teslimat bilgileri sipariş anlık görüntüsü olarak saklanır. Üye siparişleri `auth.uid()` ile bağlanır ve Hesabım bölümünde görünür. Misafir siparişleri hesapsız kalır; e-posta eşleşmesiyle otomatik sahiplik verilmez. Test kayıtları `is_test=true`, `status=draft`, `payment_status=unpaid` olarak oluşur. Gerçek teslimat bedeli ve uygunluk kontrolü yoktur. Testte teslimat ücreti eklenmez, teslimat taahhüdü verilmez. Özel kutu bileşen fiyatları test kataloğudur; sunucudaki SQL fiyat kurallarıyla birlikte güncellenmelidir.

İş mantığı `src/lib/catalog.ts`, `cart.ts`, `checkout.ts` içinde, UI'dan ayrıdır. Gerçek backend eklenirken fiyat, stok, kapasite ve sipariş tutarı sunucuda tekrar doğrulanmalı; ödeme sonucu imzalı sağlayıcı webhook'undan alınmalıdır.

## Performans

- Ana sayfa, ürün detayları ve bilgi sayfaları statik üretilir. Katalog ve konfigüratör query parametreleri için sunucuda render edilir.
- Kaynak görsellere dokunulmadan `public/images` için WebP kopyaları üretildi: 8.995.090 bayttan 810.900 bayta, yaklaşık %91 küçülme. Yeniden üretim: `node scripts/optimize-images.mjs` (Next.js ile kurulan sharp kullanılır).
- `next/image` ile cihaz boyutuna göre AVIF/WebP sunumu, belirlenmiş oranlar ve aşağıdaki görsellerde lazy loading. Hero LCP görseli preload edilir.
- Fontlar `next/font` üzerinden self-host edilir; latin-ext desteği korunur. Büyük animasyon veya carousel bağımlılığı eklenmez. `prefers-reduced-motion` desteklenir.
- Hedefler: LCP ≤2,5 sn, INP ≤200 ms, CLS ≤0,1. Bunlar **ölçülmüş sonuç veya garanti değildir**. PageSpeed Insights/Lighthouse puanı bu çalışmada ölçülmedi; dışarıdan erişilebilir bir test URL'siyle mobil ve masaüstü ölçülmeli. Yerel derleme veya ekran kontrolü gerçek kullanıcı verisinin yerini tutmaz.

## SEO ve GEO

- Sayfaya özgü başlık/açıklama, Open Graph, Twitter kartları; doğrulanmış alan adı tanımlandığında canonical ve hreflang.
- Ürün ve BreadcrumbList JSON-LD, site alan adı tanımlanırsa üretilir. Test ürünlerine gerçek stok/ödeme teklifi veya hayali yorum eklenmez. FAQPage yalnızca görünür soru-cevaplarla eşleşir; zengin sonuç uygunluğu garanti edilmez.
- Açıklayıcı sunucu HTML'i, gerçek ürün açıklamaları, alerjen ve teslimat bilgileri, iç bağlantılar ve semantik başlıklar kullanılır. Özel bir “AI şeması” veya sıralama garantisi yoktur.
- Test ortamı varsayılan olarak `noindex`; robots tüm taramayı kapatır. Sepet/ödeme her zaman `noindex`.
- Yayın öncesi `.env.example` incelenmeli. `NEXT_PUBLIC_SITE_URL` gerçek HTTPS alan adına ayarlanmalı ve **yalnızca gerçek mağaza yayına hazır olduğunda** `NEXT_PUBLIC_ALLOW_INDEXING=true` yapılmalı. Sitemap TR/EN sayfalarını o zaman listeler. Ortam değişiklikleri yeni derleme gerektirir.

## Doğrulama

- ESLint, TypeScript, üretim derlemesi ve altı otomatik test geçti.
- Otomatik testler: fiyat hesaplama, bozuk sepet, adet sınırları, kutu kapasitesi, geçersiz içerik, kayıtlı fiyat manipülasyonu, telefon/tarih biçimi, test referansı ve TR/EN anahtar eşitliği.
- Tarayıcıda özel kutu oluşturma → sepet, adet artırma → sayfa yenileme, ürün galerisi → sepete ekleme, katalog filtre/arama, reddedilen ödeme → tekrar deneme ve başarılı test referansı doğrulandı.
- 320 ve 390 pikselde ana sayfada yatay taşma kontrol edildi; 1440 pikselde masaüstü görünümü ve üretim HTML'indeki tek H1/noindex/görsel yüklemeleri kontrol edildi.
- Bağımlılıklar Next.js 16.4.3'e yükseltildi; güncelleme sonrası `npm audit`: 0 açık.

Kaynaklar: [Core Web Vitals](https://developers.google.com/search/docs/appearance/core-web-vitals), [Google AI özellikleri ve siteler](https://developers.google.com/search/docs/appearance/ai-features).

## Geliştirme ve üretim çıktıları

Geliştirme sunucusu `.next`, üretim derlemesi ve `next start` `.next-build` kullanır. Böylece açık geliştirme sunucusunun manifest dosyaları üretim kontrolü sırasında yeniden yazılmaz; geçici JSON okuma ve sayfa yükleme hataları önlenir.
