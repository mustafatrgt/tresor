# Özel günler

Ana sayfadaki beş büyük kart yerine tek bir davet alanı `/ozel-gunler` sayfasına yönlendirir. Sayfa 23 kategoriyi aile/sevdiklerimiz, meslekler ve kutlamalar/bayramlar olarak gruplar. Aynı günler sol menüde Özel günler başlığı altında ve koleksiyon kategori şeridinde bulunur.

20 yeni kategori veritabanına eklenir; Sevgiliye Özel, Doğum Günü ve Yıl Dönümü mevcut kategorilerdir. Öğretmenler ve Anneler Günü mevcut ilgili ürünlerle eşleştirilir. Diğer yeni kategorilere ürünler panelde atanmalıdır; boş kategoriler ilgisiz ürünlerle doldurulmaz. Günlerin tarihleri veya dinamik kampanyalar bu değişiklikte gösterilmez.

Yeni bir özel gün eklemek için `menu-categories.ts` içindeki kategori ve grup listelerini, TR/EN CategoryMenu çevirilerini ve store_categories kayıtlarını birlikte güncelleyin. Kutunu Tasarla ekranı da aynı 23 günü destekler. Eski beş anahtar korunur; diğer günler kategori kimlikleriyle kaydedilir. Aranabilir, gruplu seçim alanındaki kartlar iki sütunlu ve eşit boyuttadır. Yeni günlerin sipariş doğrulaması ve sepet geri yüklemesi de güncellenmiştir. Genel görsel bir tasarım konseptidir; yeni günler için Öğretmenler Günü yazılı kutu gösterilmez.
