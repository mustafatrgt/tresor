# Ürün bazlı kişiselleştirme denemesi

`/kutunu-tasarla` yeni denemeyi gösterir: standart ürün → özel gün → ek hediyeler → not → kontrol. Önceki tasarım `/kutunu-tasarla?mode=classic` adresinde korunur. Navigasyonun genel adı deneme süresince değiştirilmemiştir.

Ürünler mevcut katalogdan gelir. Temel ürünler aktif/satın alınabilir standart ürünlerdir; ekler mevcut uçan balon, peluş oyuncak ve çiçek kategorilerine atanmış satın alınabilir ürünlerdir. Henüz çiçek ürünü yoksa sanal bir çiçek veya ücret eklenmez. Ürüne özel uyumluluk/ambalaj varyantları henüz tanımlı değildir; denemede mevcut kategoriler kullanılır.

Yeni akış kutu rengi/boyutu ve genel kutu ücretini kullanmaz. Her ürün kendi standart kutusuyla sunulur. Toplam yalnızca ürün fiyatlarıdır. Seçimler sepette bağımsız ürünlerdir; müşteri adetleri değiştirebilir veya ayrı ayrı kaldırabilir. Hediye notu temel ürüne, özel gün tüm seçilen satırlara kaydedilir. Kişiselleştirme metadata’sı sepet yenilenince korunur ve sipariş detayında görünür. Backend normal katalog fiyatlarını yeniden okur; istemci tutarına güvenmez. Eski özel kutuların fiyatlandırması değişmez.

Doğrulama: gerçek katalog toplamı ve sıfır kutu ücreti, geçersiz/tekrarlı eklerin reddi, sepet geri yükleme, sipariş özel gün/not snapshot’ı, sahte fiyatın yok sayılması.
