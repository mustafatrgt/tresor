# Mevcut ürünlere fotoğraf yükleme

Panel → Ürünler → Fotoğrafları düzenle bağlantısı `/panel/urunler/[id]/gorseller` sayfasını açar. Yalnızca owner/admin erişebilir. Mevcut fotoğraflar, yeni seçim için önizlemeler ve ilk fotoğrafın kapak olduğu bilgisi gösterilir.

1–5 JPG/PNG/WebP; dosya başına 10 MB, toplam 20 MB. Kaydetme onayı yeni seçimin mevcut galeriyi değiştireceğini açıklar. Sharp gerçek dosya içeriğini denetler, EXIF yönünü düzeltir, 40 milyon giriş pikseli sınırı uygular, en fazla 2000×2400 WebP üretir. Dosyalar rastgele isimlerle ürün klasörüne yüklenir; mevcut dosyanın üstüne yazılmaz.

`store_update_product_media` çağıranın RLS izinleriyle tek transaction içinde mevcut galeriyi değiştirir ve kapak en-boy oranını günceller. Beklenen galeri listesi farklıysa stale hatası verir. Başarısız yükleme/kayıtta yalnızca bu denemede yüklenen dosyalar temizlenir; önceki galeri korunur. Eski Storage dosyaları otomatik silinmez.

Başarıda katalog cache’i ve sayfalar yenilenir. Yeni fotoğraflar kart, sepet, kişiselleştirme ve ürün galerisine yansır. Fiyat, ürün içeriği, durum ve kategoriler değiştirilmez.

Doğrulama: anonim/müşteri/operatör retleri; kapak sırası; stale ve geçersiz dosya kaydında mevcut galerinin korunması; değiştirme sonrası fiyatın korunması; TypeScript ve üretim derlemesi.

Yükleme limitleri: Proxy tamponu ve Server Actions gövde limiti 25 MB olmalıdır (`experimental.proxyClientMaxBodySize` ve `experimental.serverActions.bodySizeLimit`). Böylece 20 MB dosya toplamı ve multipart ek yükü kesilmeden okunur. Yerel sunucuda `node scripts/test-upload-request.mjs` 12 MB ve 20 MB anonim multipart isteklerinin uygulama yetki kontrolüne kadar ulaştığını, Storage’a veya veritabanına yazmadığını doğrular.
