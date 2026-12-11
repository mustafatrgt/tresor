# Güvenlik ayarları

Aralık 2026 güvenlik incelemesinin düzeltmeleri. Veritabanı tarafı:
`supabase/migrations/20261214120000_security_review_fixes.sql`. Test: `npm run test:security`.

## Canlıya alma sırası

1. **Önce uygulamayı yayınlayın.** Yeni sürüm, panele girerken iki adımlı doğrulama ister. Eski veritabanıyla
   da çalışır.
2. **Her personel bir kez panele girip kurulumu tamamlasın.** QR kodu bir doğrulama uygulamasıyla okutup
   (Google Authenticator, Microsoft Authenticator, 1Password vb.) 6 haneli kodu girer.
3. **Sonra migration'ı uygulayın.** Bundan sonra veritabanı da iki adımı tamamlanmamış personel oturumlarını
   reddeder (`aal2`). Migration uygulama yayınlanmadan önce çalışırsa personel panelde hiçbir veriyi göremez.
4. **Sunucu anahtarını kurun** (aşağıda).

## Sunucu anahtarı (`TRESOR_SERVER_KEY`)

Sipariş, kupon kontrolü ve analitik yalnızca sitenin kendi sunucusundan gelen çağrıları kabul eder. Ziyaretçi
başına sınırlar da (15 dakikada 10 yanlış kupon denemesi, saatte 10 sipariş) bu sayede gerçek IP adresine göre
uygulanır. IP adresleri ham hâliyle saklanmaz; anahtarla özetlenip bir gün içinde silinir.

1. Anahtar üretin: `openssl rand -base64 48`
2. Vercel → Project → Settings → Environment Variables: `TRESOR_SERVER_KEY` = üretilen değer
   (Production ve Preview). `NEXT_PUBLIC_` öneki **kullanmayın**. Yeniden yayınlayın.
3. Supabase → SQL Editor: `select store_private.set_server_key('<aynı değer>');`

Veritabanında anahtar yokken eski davranış sürer. Anahtar kaydedildikten sonra anahtarı göndermeyen çağrılar
reddedilir. Bu yüzden 2. adım 3. adımdan önce yapılmalı. Anahtarı değiştirmek için iki yerde de güncelleyin.

## Supabase panelinde yapılacaklar

- **Authentication → Providers → Email:** "Minimum password length" 12 olsun ve "Leaked password protection"
  açılsın. Uygulamadaki 12 karakter kuralı, API'ye doğrudan yapılan kayıtları kapsamaz.
- **Authentication → Multi-Factor:** TOTP (App Authenticator) açık kalmalı.
- **Authentication → URL Configuration:** Redirect URL listesinde yalnızca kendi alan adlarınız olsun.
- **"Confirm email" açık kalmalı.** Personel davetleri artık yalnızca e-posta doğrulandığı anda sahiplenilir;
  bu ayar kapanırsa davetler hiç sahiplenilmez (güvenli tarafta kalır).

## Doğrulama uygulamasını kaybeden personel

Supabase → Authentication → Users → kişiyi seçin → MFA factors → faktörü silin. Kişi bir sonraki girişte
kurulumu baştan yapar. Kendi faktörünü kaybeden tek sahip için de aynı yol geçerlidir.

## Diğer kurallar

- Kapıda ödeme yalnızca giriş yapmış ve e-postası doğrulanmış müşterilere açık.
- "Müşteri başına bir kez" kuponları yalnızca üyeler kullanabilir.
- Pasif ya da henüz başlamamış kupon kodları "geçersiz kod" olarak görünür; böylece planlanan kampanyalar önceden
  öğrenilemez.
- Personel davetleri 14 gün sonra geçersiz olur. Aynı e-postayı yeniden davet etmek süreyi yeniler.
- Her kişi en fazla üç profil fotoğrafı dosyası saklayabilir.
