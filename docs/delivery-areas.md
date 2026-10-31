# Teslimat bölgesi ve hızlı sepete ekleme

İlk kapsam Adana ili içinde Seyhan, Çukurova, Yüreğir ve Sarıçam ilçeleridir. Bu dört ilçenin toplam 300 kayıtlı mahallesi seçime açıktır. Diğer 11 Adana ilçesinin mahalleleri veritabanında kapalı tutulur.

- Ürün kartındaki **Sepete ekle**, bölge seçiliyse bir adet ürünü doğrudan sepete ekler. Seçim yoksa önce il/ilçe/mahalle alanları açılır; seçimden sonra düğmeye tekrar basılır. Kişisel mesaj ve adet seçimi ürün detayındadır.
- Ürün detayında bölge seçimi görünür. İlçe değişince mahalle temizlenir. Bölge seçilmeden ürünü sepete ekleme etkinleşmez.
- Seçim `tresor-delivery-v1` ile cihazda tutulur; adres veya telefon saklanmaz. Geçerliliğini yitiren bölge yeniden seçilmelidir.
- Ödeme adımı aynı seçimi kullanır. Kaydedilmiş adres seçildiğinde mahalle hâlâ açıksa seçim otomatik yapılır; eski veya kapsam dışı adres için yeniden bölge seçimi istenir.
- Test siparişi RPC'si bölge kimliğini ve il/ilçe/mahalle zincirini sunucuda doğrular. Kapalı bölgeye veya değiştirilmiş bir zincire sipariş verilemez. Seçim teslimat tarihi/saati, ücret veya aynı gün teslimat garantisi oluşturmaz; test ödeme/teslimat sınırlamaları geçerlidir.
- **Panel → Teslimat bölgeleri** bölümünde bir ilçeyi açıp kapatabilirsiniz. Bu işlem o ilçenin tüm kayıtlı mahallelerine uygulanır. Yönetici yetkisi gerekir.
- Yeni şehir eklenmesi `store_delivery_areas` kayıtlarıyla mümkündür; seçim arayüzü şehir adına sabitlenmemiştir. Yeni şehre ait kayıtları eklemek için henüz panelde bir içe aktarma ekranı yoktur.

## Veri kaynağı ve kurulum

Adres adları [TurkiyeAPI v2](https://docs.turkiyeapi.dev/en/v2/api-reference/neighborhoods) kaynağından alındı. Dataset sürümü 2025; API'nin bildirdiği son güncelleme 2026-05-21, çekim tarihi 2026-10-31. Kaynak bir açık veri servisidir; işyeri teslimat kapsamını belirlemez. Kapsam yönetici tarafından belirlenir.

Kaynak sorguları:

- `https://api.turkiyeapi.dev/v2/neighborhoods?provinceId=1&limit=1000&fields=id,name,districtId,provinceId`
- `https://api.turkiyeapi.dev/v2/districts?provinceId=1&limit=1000&fields=id,name,provinceId`

832 mahalle, 15 ilçe. Mahalle isimleri kaynakta dönen biçimiyle korunmuştur. Lisans: `docs/licenses/turkiyeapi-MIT.txt`.

`20261031181909_delivery_areas.sql` migration'ından sonra `supabase/delivery-areas-seed.sql` çalıştırılır. Seed `ON CONFLICT DO NOTHING` kullanır; panelden değiştirilen kapsamı tekrar çalıştırıldığında ezmez. İstemci veya ödeme akışı dış adres API'sine bağımlı değildir; listeler Supabase'den gelir. Mahalle birleşme/ad değişiklikleri gerektiğinde veri kaynağı tekrar denetlenmelidir.
