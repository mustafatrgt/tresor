# Ürün değerlendirmeleri

Ürün detay sayfasındaki değerlendirme bölümü tüm ziyaretçilere açıktır. Her kullanıcı ürün başına bir kez 1–5 yıldız ve 10–2000 karakter yorum paylaşabilir. Kimlik, sipariş ve e-posta bilgileri yayınlanmaz; kayıtlar “Doğrulanmış satın alma” etiketiyle gösterilir. Son 50 yorum listelenir; ortalama ve adet tüm yorumları kapsar.

Yazma yetkisi sunucuda oturum ve veritabanında satın alma kaydıyla doğrulanır. Siparişin kullanıcının hesabına bağlı, `delivered`, `paid` ve `is_test=false` olması gerekir. Misafir siparişleri otomatik olarak e-posta eşleştirmesiyle sahiplenilmez. Bu siparişler için doğrulanmış hesap bağlama akışı ayrıca gereklidir. Mevcut test ödeme akışı değerlendirme hakkı vermez.

Veri `store_private.store_reviews` tablosundadır. Doğrudan tablo erişimi kapalıdır; RLS ek koruma sağlar. Bu nedenle danışmanın “RLS enabled no policy” bilgi kaydı beklenir: erişim yalnızca dar kapsamlı RPC üzerinden sağlanır. Açık şemadaki fonksiyonlar SECURITY INVOKER; özel şemadaki işlevler sabit search_path ile çalışır. Kullanıcı/order kimliği istemciden kabul edilmez. Ekleme dışında güncelleme/silme API'si verilmez.

Kontroller: `npm run test:db` anonim ve satın almayan kullanıcı reddi, satın alma hakkı, test ve iade hariç tutma, puan/metin sınırları, mükerrer değerlendirme ve kişisel veri yayınlanmaması senaryolarını doğrular. `npm run build` üretim derlemesini doğrular.
