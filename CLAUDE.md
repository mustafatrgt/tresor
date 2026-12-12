@AGENTS.md

# Tresor

Lüks tatlılar ve özel tasarım hediye kutuları için, özel günlerde online sipariş
alan e-ticaret sitesi. İleride aynı backend'i kullanan bir mobil uygulama
planlanıyor — bu yüzden iş mantığı UI'dan ayrı tutulmalı.

## Teknoloji

| Katman | Seçim |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack) |
| Dil | TypeScript (strict) |
| Stil | Tailwind CSS v4 (`@import "tailwindcss"`, CSS-first config) |
| Çok dillilik | next-intl v4 |
| Lint | ESLint (`eslint-config-next`) |

## Komutlar

```bash
npm run dev      # geliştirme sunucusu
npm run build    # üretim derlemesi
npm run start    # derlenmiş uygulamayı çalıştır
npm run lint     # ESLint
```

## Çok dillilik (TR / EN)

- Yapılandırma: `src/i18n/routing.ts` — diller `['tr', 'en']`, varsayılan `tr`.
- `localePrefix: 'as-needed'` → Türkçe `/` üzerinde, İngilizce `/en` üzerinde.
  `/tr` otomatik olarak `/` adresine yönlenir. Simetrik URL istenirse
  `localePrefix`'i `'always'` yapın.
- Mağaza sayfalarının İngilizce adresleri `routing.ts` içindeki `pathnames` tablosunda
  (`/koleksiyonlar` → `/en/collections`, `/urun/[slug]` → `/en/product/[slug]`).
  Bağlantılarda her zaman Türkçe (iç) yolu yazın; sorgu ve `#` için nesne biçimi:
  `{pathname: '/koleksiyonlar', query: {category}}`. Ürün bağlantıları için
  `productHref(product, locale)` (`src/lib/product-path.ts`): ürünün İngilizce
  slug'ı `store_product_translations.slug` (locale `en`) alanındadır.
- Panel dosyaları `@/i18n/panel-navigation` kullanır (panel yolları iki dilde aynı,
  düz metin yol yazılabilir); panelden mağazaya giden bağlantı `@/i18n/navigation`.
- Çeviriler `messages/tr.json` ve `messages/en.json` içinde. **İki dosya her
  zaman aynı anahtar ağacına sahip olmalı.**
- Dil algılama/yönlendirme `src/proxy.ts` içinde yapılır. Next.js 16'da
  `middleware.ts` kuralı `proxy.ts` olarak yeniden adlandırıldı; next-intl hâlâ
  `next-intl/middleware` paketinden içe aktarılıyor.

### Kurallar

- Bağlantı ve yönlendirme için **`next/link` / `next/navigation` değil**,
  `@/i18n/navigation` içindeki `Link`, `redirect`, `useRouter`, `usePathname`
  kullanın — dil öneki bunlarda otomatik yönetilir.
- Sunucu bileşenlerinde `getTranslations`, istemci bileşenlerinde `useTranslations`.
- Her sayfa/layout başında `setRequestLocale(locale)` çağırın; aksi halde
  statik üretim (SSG) devre dışı kalır.
- `params` bir Promise'tir: `const {locale} = await params;`
- Kullanıcıya görünen hiçbir metni koda gömmeyin; her zaman çeviri anahtarı.

## Klasör yapısı

```
design/              # Claude Design kanvasları + referans görseller (README'ye bakın)
docs/                # brand-brief.md — palet, tipografi, ambalaj sistemi
messages/            # tr.json, en.json — çeviri kaynakları
src/
  app/[locale]/      # tüm rotalar dil segmenti altında (root layout burada)
  components/
    layout/          # header, footer, navigasyon
    ui/              # yeniden kullanılabilir arayüz parçaları
  i18n/              # routing, request, navigation yapılandırması
  lib/               # iş mantığı, veri erişimi, yardımcılar (UI'dan bağımsız)
  types/             # paylaşılan TypeScript tipleri
  proxy.ts           # dil algılama/yönlendirme (eski adıyla middleware)
```

## Tasarım sistemi

Karara bağlandı — kaynak `design/` kanvasları, özet `docs/brand-brief.md`.
Renkler ve fontlar `src/app/globals.css` içinde Tailwind `@theme` tokeni olarak
tanımlı (`bg-bordo`, `text-gold`, `font-display` vb.). Hex değeri koda
gömmeyin; token kullanın.

## Henüz karara bağlanmamış

Bunlar bilinçli olarak ertelendi — uygulamadan önce kullanıcıya sorun:

- Veritabanı ve ORM (ürün, sipariş, müşteri şeması)
- Ödeme sağlayıcısı (TR pazarı için iyzico/PayTR, uluslararası için Stripe)
- İçerik yönetimi: ürünler koddan mı, CMS'ten mi gelecek
- Kimlik doğrulama ve müşteri hesapları
