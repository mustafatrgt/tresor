# Kategori karşılama görselleri

Koleksiyon ve kategori sayfalarında `CategoryHero` bileşeni gösterilir. Menü kategorileri ve özel gün parametreleri `src/lib/category-presentation.ts` üzerinden temaya bağlanır. Her kategori kendi başlığını ve TR/EN kısa metnini kullanır. İletişim bağlantısı kategori değil, yardım sayfasına yönlenen bağlantıdır.

Dört özgün kampanya sahnesi imagegen ile Trésor için üretildi; referans firmanın görseli kullanılmadı:

- celebration: doğum günü, yeni iş ve tebrik.
- flowers: çiçekler, sevgiliye özel, yıldönümü, teşekkür, geçmiş olsun ve benzeri duygusal kategoriler.
- gifts: çocuk, bebek, balon ve peluş kategorileri.
- patisserie: tatlılar, genel koleksiyon, kurumsal, mesleklere özel ve Öğretmenler Günü.

Varlıklar `public/images/categories/` içinde 1800 px genişliğinde WebP olarak saklanır. Bunlar kategori atmosferini anlatan dekoratif kampanya görselleridir; belirli bir ürünün fotoğrafı olarak kullanılmaz. Metinler raster görsele gömülmez; erişilebilir HTML başlık ve açıklamalardır. Mobilde görsel üstte, metin altta yer alır. Next Image yalnızca etkin kategorinin görselini öncelikli yükler.

Doğrulama: ESLint, TypeScript, 15 mağaza testi (çeviri anahtarlarının eşliği dahil) ve Next.js üretim derlemesi.
