# SEO sayfaları

- **Metinler:** `docs/seo/sayfa-icerikleri.md` kaynak metindir. Sitede gösterilen hâli `messages/tr.json` ve
  `messages/en.json` içinde: kategori/özel gün sayfaları `SeoPages.pages.<anahtar>`, rehber yazıları
  `Guides.articles.<anahtar>`. Biçim `src/lib/rich-text.ts` başında anlatılıyor (paragraf, `- ` liste, tablo,
  `**kalın**`, `*italik*`, `[metin](/turkce/yol)`, `{discount}`).
- **Adresler:** kategori kimliği ↔ TR/EN slug eşlemesi yalnızca `src/lib/collection-pages.ts` içinde. Mağaza
  kategorileri `/koleksiyonlar/<slug>` (`/en/collections/<slug>`), özel günler `/ozel-gunler/<slug>`
  (`/en/occasions/<slug>`). Eski `/koleksiyonlar?category=` ve `?occasion=` adresleri `src/proxy.ts` içinde 308 ile
  yeni adrese gider.
- **Koşullu cümleler:** `[[if:anahtar]] … [[/if]]` içindeki metin yalnızca koşul sağlanırken görünür. Koşullar
  `src/lib/seo-content.ts` içinde: `discount` (paneldeki mağazadan teslim indirimi > 0), `builder` (Kutunu Tasarla
  açık), ürün anahtarları (ürün katalogda ve fiyatlı; kimlik ya da Türkçe adla eşleşir). Bir bölümün ya da SSS
  cevabının metni tamamen düşerse başlığıyla birlikte gösterilmez.
- **Yeni rehber yazısı:** `src/lib/guides.ts` listesine bir kayıt, iki dil dosyasına `Guides.articles.<anahtar>`.
- **Sitemap:** metni ya da en az bir ürünü olan kategori ve özel gün sayfaları girer; boş sayfalar ürün eklenene
  kadar `noindex, follow` kalır.
