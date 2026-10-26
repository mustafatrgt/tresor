# Tasarım kaynakları

Claude Design'da üretilen kanvaslar ve onları besleyen referans görseller.
Koddaki tasarım tokenleri (`src/app/globals.css`) ve marka kılavuzu
(`docs/brand-brief.md`) bu kanvaslardan türetilmiştir.

## Kanvaslar

| Dosya | İçerik |
| --- | --- |
| `tresor-arayuz.dc.html` | 7 artboard: stil sayfası, ana sayfa, katalog, ürün detay, konfigüratör, sepet/ödeme, mobil |
| `tresor-ambalaj.dc.html` | 3 artboard: line-art motif seti, ambalaj sistemi (colorway + modüler cephe), marka stil sayfası |

### Nasıl açılır

Kanvaslar `support.js` ve `assets/` klasörünü göreli yolla yükler. Tarayıcıda
doğrudan çift tıklamak çoğu zaman çalışır; görseller gelmezse yerel bir sunucu
üzerinden açın:

```bash
npx serve design
```

Ardından tarayıcıda `tresor-arayuz.dc.html` ya da `tresor-ambalaj.dc.html`
dosyasını seçin.

## Klasörler

- `assets/` — kanvasların kullandığı görseller (logo, mağaza render'ı, kutu
  görselleri, pop-up sahneler, mekanizma şeması). **Silmeyin**, kanvaslar bozulur.
- `referans/` — tasarıma girdi olan kaynak görseller:
  - `konsept-*` — Trésor kutu konsepti (nihai tasarım değil, fikir referansı)
  - `rakip-*` — Bonne Nuit örnekleri. **Kopyalanmayacak**; yalnızca hangi
    tekniklerin alınıp hangilerinden kaçınılacağını anlamak için. Gerekçe
    `docs/brand-brief.md` içinde.

## Bilinen eksikler

Arayüz kanvasında henüz tasarlanmamış olanlar:

- Konfigüratörün 5 adımından yalnızca 3. adım (İçindekiler) var
- Fleurs ve Cadeaux kategorilerinde ürün yok; balon kutusu hiç yok
- İngilizce düzen sınanmadı
- Fiziksel café siteye dahil edilmedi
