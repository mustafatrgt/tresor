# Türk sunucusuna geçiş planı

Amaç: müşteri kişisel verilerini (ad, telefon, adres, sipariş) yurt dışına çıkarmadan Türkiye'deki bir sunucuda
tutmak; KVKK'nın yurt dışı aktarım yükümlülüklerinden (standart sözleşme + 5 iş günü içinde Kurula bildirim) kurtulmak.
Çalışma şekli değişmez: kod GitHub'a gönderilir, sunucu kendisi yayınlar.

## Bugünkü durum (21 Aralık 2026)

| Parça | Nerede |
| --- | --- |
| Site (Next.js) | Vercel, `fra1` (Frankfurt) |
| Veritabanı, giriş, dosyalar | Supabase bulut, proje `liccbqsjmdqftwftxmbf` (“Tresorwebyönetim”), `eu-central-1` (Frankfurt) |
| Eski proje | Supabase “Tresor Yönetim” (`mjgthncvfekdgehcblhy`), `ap-northeast-1` (Tokyo), duraklatılmış. İçinde veri varsa yedekleyip silin. |

Hedef: Türkiye'de veri merkezi olan bir VPS + Coolify. Site ve Supabase aynı sunucuda, Supabase kendi
sunucumuzda (self-hosted).

## Şimdiden uyulacak kural: veritabanı değişikliği = migration dosyası

- Her şema değişikliği `supabase/migrations/<YYYYMMDDHHMMSS>_<ad>.sql` dosyasıdır. Panelden veya SQL
  editöründen elle şema değişikliği yapılmaz.
- Dosya adındaki sürüm, canlı veritabanındaki kayıtla (`supabase_migrations.schema_migrations`) aynı olmalı.
  21 Aralık 2026'da 41 dosyanın tamamı canlıyla eşleştirildi; sıfırdan kurulan şema canlıdakiyle birebir aynı
  çıkıyor (fonksiyonlar, tablolar, kısıtlar, indeksler, RLS politikaları, yetkiler, Storage kovaları).
- `npm run test:migrations` tüm dosyaları boş bir veritabanında sırayla çalıştırır. Yeni sunucu ilk açılışta
  aynısını yapacağı için, yalnızca bulut projesinde çalışan bir migration burada yakalanır.

## Taşınma günü kontrol listesi

### 1. Sunucu ve güvenlik duvarı
- Ubuntu 24.04, en az 4 GB RAM, Türkiye'de veri merkezi, sağlayıcının DDoS koruması.
- Sağlayıcı panelinde yalnızca 22 (SSH), 80 ve 443 açık.
- SSH yalnızca anahtarla, root ile parola girişi kapalı; fail2ban; otomatik güvenlik güncellemeleri.
- Docker, `ufw` kurallarını atlayarak yayınlanan portları açar: veritabanı (5432), Coolify paneli (8000) ve
  Supabase Studio dışarıya port olarak yayınlanmaz. Coolify paneline kendi alan adından, HTTPS ve iki adımlı
  doğrulamayla girilir.

### 2. Coolify
- Supabase şablonunu kurun (pg_cron dahil gelir; `security_log_retention` migration'ı buna ihtiyaç duyar).
- Siteyi GitHub reposundan uygulama olarak ekleyin: Node 24 (`.nvmrc`), `npm ci && npm run build`,
  `npm run start`. `main` dalına her gönderimde otomatik yayın açık.

### 3. Şema
- Migration'ları yeni veritabanına sunucunun iç ağından uygulayın (`supabase db push --db-url <iç adres>`).
  Veritabanı internete açılmaz; GitHub'dan değil, sunucunun içinden çalıştırılır.

### 4. Veri
- Bakım modunu açın (`/bakim` sayfası), yeni sipariş gelmesin.
- `pg_dump --data-only` ile `public` ve `store_private` şemalarını ve `auth.users` / `auth.identities`
  tablolarını taşıyın (parolalar hash olarak taşınır, müşteriler yeniden kayıt olmaz).
- Storage dosyaları: `product-media` ve `avatars` kovalarındaki tüm dosyaları aynı yollarla kopyalayın.

### 5. Supabase adresine sabit bağlı yerler
Bulut adresi `liccbqsjmdqftwftxmbf.supabase.co` şu yerlerde geçiyor; yeni adresle güncellenmeli:
- `next.config.ts`: **hazır.** Görsel adresi artık `NEXT_PUBLIC_SUPABASE_URL`'den okunuyor.
- `public.store_update_product_media(jsonb)`: yüklenen görsellerin kabul edildiği adres önekini sabit yazıyor
  (`20261212130000_product_media_formats.sql`). Yeni migration ile güncellenecek.
- `store_private.valid_product_flavors(jsonb)`: tat görsellerini yalnızca `*.supabase.co` adreslerinde kabul ediyor.
  Yeni migration ile güncellenecek.
- Veritabanında kayıtlı görsel adresleri (`store_product_media`, ürünlerin tat listesi, profil fotoğrafları):
  veri taşındıktan sonra tek bir `update` ile yeni adrese çevrilecek.
- `scripts/test-commerce-db.mjs` içindeki test öneki.

### 6. Ortam değişkenleri (Coolify'da)
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: yeni Supabase'in adresi ve anon anahtarı.
- `TRESOR_SERVER_KEY`: yeni bir değer üretin ve yeni veritabanında `select store_private.set_server_key('<değer>');`
- `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_ALLOW_INDEXING`: canlı alan adı için.

### 7. Giriş (Auth) ayarları
- Site URL ve yönlendirme adresleri (`/auth/callback`, `/auth/recovery`, şifre sıfırlama).
- E-posta gönderimi (SMTP): giden e-postalar da kişisel veri taşır; mümkünse Türkiye'deki bir e-posta servisi.
- Sızdırılmış parola koruması ve oturum süreleri bulut projesindekiyle aynı.

### 8. Yedek
- Veritabanı için günlük otomatik yedek (Coolify), Storage dosyaları için düzenli kopya; yedekler de Türkiye'de.
- Taşınmadan önce bir geri yükleme denemesi yapın.

### 9. Geçiş ve kapanış
- DNS'i yeni sunucuya çevirin, HTTPS sertifikasını Coolify alır; sipariş, giriş, görsel yükleme ve ödeme
  akışlarını deneyin; bakım modunu kapatın.
- Birkaç gün sorunsuz çalıştıktan sonra Supabase bulut projesindeki verileri silin ve projeyi kapatın,
  Vercel projesini kaldırın. Yurt dışında kişisel veri kopyası kalmamalı.
