# Trésor e-ticaret yol haritası

## Karar ve kapsam

Next.js 16.4.3 App Router, React 19, TypeScript strict, next-intl ve Tailwind 4 korunur. Supabase üzerinde PostgreSQL 17, Auth ve Storage kullanılır. PostgreSQL işlem bütünlüğü, ilişkisel katalog/sipariş modeli ve satır bazlı erişim için uygundur. ORM zorunlu değildir; tipli Supabase istemcisi ve SQL geçişleri kullanılır. İlk sürüm tek mağaza, TRY ve TR/EN içindir. Ödeme entegrasyonu kapsam dışıdır. Henüz sadece planlanan özellikler tamamlanmış kabul edilmez.

## Aşamalar ve kabul ölçütleri

1. **Veri ve güvenlik temeli (başlandı):** mevcut üretim verilerinden ayrı `store_` tabloları, sürümlü şema, RLS, personel rolleri, ürün aktarımı, oturum istemcisi. Müşteri başka müşterinin adres/siparişini okuyamaz; müşteri personel rolü atayamaz; anonim kullanıcı taslak ürün okuyamaz.
2. **Katalog ve panel:** ürün/çeviri/görsel/varyant/kategori CRUD, stok hareketleri, paket bileşenleri, çapraz satış kuralları. Panel verileri gerçek kaynaktan gelir; boş sipariş tablosu sahte ciro üretmez. Sunucu eylemleri kimlik ve rol kontrol eder.
3. **Mağaza bağlantısı:** bütün katalog, ürün, arama, filtre ve fiyatlar tek veri katmanına taşınır. Panelde fiyat değişikliği mağaza/sepet/sipariş hesabına tutarlı yansır. Eski ürün kimlikleri ve URL'ler korunur. Veritabanı hatasında eski fiyatla sessiz sipariş verilmez.
4. **Üyelik ve müşteri ekranları:** kayıt, giriş, doğrulama, parola yenileme, profil, adresler, favoriler, sipariş geçmişi/takibi. Mevcut menüdeki bilgi düğmeleri bu ekranlara bağlanır. E-posta teslimatı ve yönlendirme adresleri gerçek ortamda doğrulanır.
5. **Sipariş ve teslimat:** sunucuda fiyatlandırma, kupon ve teslimat hesapları, stok rezervasyonu, idempotent sipariş oluşturma, zaman dilimleri/kapasite, durum geçmişi, iptal/iade iş akışı. Ödenmemiş sipariş hazırlanmaz. Ödeme adaptörü bağlanana kadar ödeme alınmaz.
6. **Özel kutu ve çapraz satış:** kapasite ve uyumluluk kuralları, paket stok türetme; üründe/sepette yönetilebilir öneriler. Sepetteki ürün önerilmez; aktif ve stokta olan öneriler gösterilir. 'Birlikte al' fiyatları sunucuda tekrar doğrulanır.
7. **Panel operasyonları:** sipariş/teslimat panosu, müşteri, kupon, stok uyarıları, raporlar, audit kayıtları, personel izinleri, görsel yükleme. Ürün görselleri Storage'a taşınır; erişim kuralları test edilir.
8. **Yayın öncesi:** RLS negatif testleri, eşzamanlı son stok testi, uçtan uca mobil akış, erişilebilirlik, gerçek Lighthouse/PageSpeed ölçümü, sitemap/canonical/JSON-LD, arama motoru ve GEO içerik kontrolü, yedekleme/geri yükleme, izleme. Ödeme entegrasyonu tek dış geliştirme işi olarak bırakılmadan önce diğer kabul ölçütleri tamamlanır.

## Veri modeli

- `store_products`: sabit ID, slug, SKU, ürün türü, durum, kuruş fiyatı, para birimi, görünüm özellikleri, stok takip politikası, SEO.
- `store_product_translations`: TR/EN ad, özet, açıklama, detay metinleri; ürün+dil benzersiz.
- `store_product_media`: dosya yolu, sıralama, boyut, alt metin.
- `store_categories`, `store_product_categories`: kategori ağacı ve çoklu ürün eşlemesi.
- `store_variants`: SKU, seçenekler, fiyat, aktiflik; her satılabilir ürün için varyant.
- `store_bundle_items`: paket varyantı, bileşen varyantı, miktar; stok rezervasyonunda bileşenlere ayrılacak.
- `store_inventory`, `store_stock_movements`: eldeki/rezerve miktar, stok defteri; negatif kullanılabilir stok engeli.
- `store_cross_sells`: kaynak/önerilen ürün, konum, sıra, aktiflik ve tarih aralığı; kendini önerme ve tekrar kuralı yok.
- `store_profiles`, `store_addresses`, `store_favorites`: Auth kullanıcısına bağlı müşteri verileri; sadece sahibi ve yetkili personel.
- `store_staff`: ayrı ve kullanıcı tarafından düzenlenemeyen owner/admin/operator rolleri.
- `store_orders`, `store_order_items`, `store_order_events`: sipariş, fiyat/ad/adres anlık kopyaları, ödeme/teslimat durumları, değişmez geçmiş. Sipariş kaydı ödeme kanıtı değildir.
- `store_delivery_zones`, `store_delivery_slots`: bölge, ücret, saat ve kapasite.
- `store_coupons`, `store_coupon_redemptions`: tarih/sınır/indirim ve kullanım kaydı; sunucu işleminde uygulanacak.
- `store_audit_log`: personel değişiklikleri; müşteri yazamaz.

## Sınırlar

Mevcut Supabase projesi `Tresor Yönetim` (PostgreSQL 17) Tokyo bölgesindedir. Kullanıcı ayrı proje istedi: `Tresorwebyönetim`, Frankfurt (`liccbqsjmdqftwftxmbf`) oluşturuldu. Eski üretim projesi değiştirilmedi. Üretim uygulamasının mevcut `products`, `orders`, `app_users` tabloları değiştirilmez. E-posta, teslimat bölgeleri, vergi/fatura kuralları ve yönetici hesabı gerçek değerlerle yapılandırılmalıdır. Secret/service-role anahtarı tarayıcıya gönderilmez.

## Güncel kaynaklar

- https://supabase.com/docs/guides/auth/server-side/creating-a-client
- https://supabase.com/docs/guides/database/postgres/row-level-security
- https://nextjs.org/docs/app/getting-started/server-and-client-components

## İlk uygulama durumu

- Yeni projede şema uygulandı; 30 ürün, 60 çeviri ve 12 ürün sayfası öneri kuralı aktarıldı.
- RLS ve negatif yetki testleri PGlite üzerinde geçti; uzak güvenlik danışmanında bulgu yok.
- `/panel`: personel girişi, katalog fiyat/durum düzenleme, son siparişler ve çapraz satış kuralı ekleme hazır. İlk yönetici adresi özel şemada yapılandırıldı; yalnızca o e-postanın doğrulanmasıyla bir defalık owner ataması yapılır. Henüz Auth kullanıcısı oluşturulmadı.
- 30 Ekim güncellemesi: mağaza, ürün sayfası, kategori ve sepet Supabase kataloğuna bağlandı; panelde fiyat/durum değişiklikleri mağazaya yansır. Öneriler yalnızca statik/uzak fiyatları eşleşiyorsa ve stok takipsiz aktif ürünlerse gösterilir.
- Üyelik/adres/favori ekranları, stok işlemleri, teslimat, kupon, gerçek sipariş oluşturma, Storage görsel yükleme ve tam ürün CRUD sonraki aşamalardır. **Ödeme tek eksik haline henüz gelinmedi.**
- İlk yetkili kişi `/hesabim` sayfasında kendisi parola belirleyip hesabını ve e-postasını doğrular. Güvenilir Auth tetikleyicisi, özel şemada yapılandırılmış e-posta ile eşleşen ilk doğrulanmış hesaba owner atar. E-posta kişisel veri olduğu için Git içine yazılmaz.

## Çalıştırma ve doğrulama

Node 24 kullanın (`.nvmrc`). `npm run test:db` gerçek PostgreSQL motorunda (PGlite) dört geçişi, aktarımı ve RLS negatif senaryolarını çalıştırır. `npm test` mağaza iş kurallarını kontrol eder. `npm run db:seed:generate` mevcut statik katalogdan SQL üretir; uzaktaki panel değişikliklerini ezmez. `npm run build -- --webpack` üretim kontrolüdür.

Güvenlik danışmanı: bulgu yok. Performans danışmanında eksik FK indeksi ve tekrarlanan okuma politikaları giderildi. Yeni projede henüz kullanılmamış indeks bilgilendirmeleri var; gerçek sorgu yükü ölçülmeden indeksler silinmez. [Danışman açıklaması](https://supabase.com/docs/guides/database/database-linter?lint=0005_unused_index).

Uzak API kontrolü: anonim kullanıcı 30 yayındaki ürünü görebiliyor; geçici siparişle yapılan işlem içi RLS testinde siparişi göremiyor (test kaydı rollback ile kaldırıldı). İlk owner ataması, doğrulanmamış e-postaya yetki vermediği senaryoyla yerelde doğrulandı. Gerçek yönetici oturumuyla panel CRUD uçtan uca testi, kullanıcının hesabını oluşturmasını bekliyor.

## 30 Ekim: Panelden ürün ekleme

- `/panel/urun-ekle`: TR/EN ad, açıklama, fiyat, kategori, porsiyon/gramaj/ölçü, bakım/alerjen, SKU ve URL formu.
- En fazla 5 görsel yüklenebilir; Sharp ile WebP dönüştürülüp Supabase Storage `product-media` alanına alınır. İlk görsel kapaktır.
- Ürün, çeviriler, varyant, kategoriler ve görseller tek yetkili `store_create_product` SQL işlemiyle oluşturulur. Hata halinde DB satırları geri alınır; yüklenen dosyalar temizlenir.
- Mağaza ve sepet artık Supabase kataloğunu kullanır. Taslak/arşiv ürünler halka görünmez. Fiyat/durum güncellemesi etiketli katalog önbelleğini ve sayfaları yeniler.
- Ürün yayınlama ve sepette kalıcılık geçici bir uzak kayıtla tarayıcıda doğrulandı; test ürünü temizlendi. SQL testleri yetkisiz ürün oluşturmayı reddetme ve hatada tüm işlemin geri alınmasını kapsar.
- Oturum kapalı tarayıcıda form yönetici girişine yönlendirir. Gerçek yönetici oturumuyla dosya seçip gönderme testi ayrıca yapılmalıdır; SQL ve herkese açık mağaza/sepet akışı doğrulandı.
