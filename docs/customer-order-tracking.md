# Müşteri sipariş takibi

`/siparis-takibi` sol menüdeki Sipariş takibi bağlantısından, alt menüden, Hesabım sayfasından ve sipariş sonuç ekranından açılır.

- Üyeler doğrulanmış oturum ve `user_id` filtresiyle yalnızca kendi son 50 siparişini görür; RLS ikinci erişim katmanıdır.
- Misafirler sipariş referansı ile bağımsız, rastgele UUID v4 takip kodunu birlikte kullanır. Kod yeni siparişin sonuç ekranında gösterilir. E-posta veya telefonla tahmin edilebilir sorgu yapılmaz.
- Kod erişim sağlayan bir sırdır; URL'ye, localStorage'a veya çereze yazılmaz. Müşteri sonucu terk etmeden numarayla birlikte saklamalıdır. Otomatik e-posta/SMS gönderimi ve kayıp kod kurtarma bu değişikliğin kapsamında değildir.
- Önceki kayıtlara veritabanı varsayılanıyla kod atanır, ancak eski misafir müşteriye bu kod otomatik ulaştırılmaz. Hesabına bağlı eski siparişler üyelik oturumuyla görünür.
- Misafir RPC yanıtı sadece referans, mevcut durum/ödeme, tutar, test işareti, teslim yöntemi, tarihler ve ürün adı/adet içerir. Adres, telefon, e-posta, hediye notu, iç durum notu ve kullanıcı kimliği dışarı verilmez.
- Sipariş durumu her sorguda okunur. Üretim aşamaları yalnızca gerçek siparişlerde mevcut durumdan türetilir; test kaydı hazırlık/teslimat başlamış gibi gösterilmez.

`store_private.track_order` özel şemada dar kapsamlı SECURITY DEFINER işlevidir; yetki, rastgele koda ve eşleşen referansa sahip olmaktır. Açık şemadaki wrapper SECURITY INVOKER çalışır. Mevcut tablo RLS kuralları değişmez. Tracking kodu, sipariş kimliğinden ve idempotency anahtarından ayrıdır.

Doğrulama: izole Postgres testinde doğru kod/referans, yanlış kod, yanlış referans, test/gerçek önek uyuşmazlığı, tekrar denemede sabit kod, herkese açık yanıtta kişisel alan bulunmaması ve mevcut müşteri sahipliği sınırları. Canlı projede anonim rolün doğrudan sipariş sorgusunda 0 satır gördüğü ve bilinmeyen kodun sonuç döndürmediği doğrulandı. Mevcut danışman bulguları değişmedi: özel review tablosunda kasıtlı RLS/no-policy bilgisi ve Auth leaked-password protection uyarısı. Parola koruması için: https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection
