# Yönetici sipariş takibi

Panelin üstünde ve gezinme alanında Siparişler bağlantısı bulunur. `/panel/siparisler` yetkili personel için siparişleri 20'şer kayıt halinde listeler. Sayısal sipariş numarası, sipariş durumu ve test/gerçek kayıt filtreleri URL üzerinden korunur. Yenile düğmesi sunucudan güncel veriyi ister; otomatik bildirim/polling uygulanmaz.

`/panel/siparisler/[id]` ürün/özel kutu seçimleri, adet, tutar kırılımı, ödeme durumu, iletişim/alıcı, teslimat ya da mağazadan teslim tercihi, adres, tercih tarihi, hediye notu ve mevcut durum geçmişini gösterir. Tarihler Europe/Istanbul saat dilimindedir.

Her iki rota, sorgudan önce `staffSession` ile personel yetkisini doğrular. Oturumsuz veya müşteri hesapları panele yönlendirilir. Veritabanının mevcut RLS personel okuma kuralları kullanılır; service-role anahtarı kullanılmaz. Geçersiz veya bulunamayan sipariş kimliği 404, sorgu hatası hata mesajı döndürür. Müşteri verileri statik üretilmez ve rotalar indekslenmez.

Bu alan sipariş izleme içindir. Durum veya ödeme değiştirme uç noktası eklemez. Test siparişlerini gerçek teslimat gibi göstermez. Canlı ödeme entegrasyonu henüz tamamlanmadığından test kayıtları taslak/ödenmedi olarak görünür. Gelecekte hazırlık ve dağıtım işlemleri için doğrulanmış durum geçişleri ve audit kayıtları ayrıca eklenmelidir.
