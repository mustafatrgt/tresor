# Yönetici sipariş takibi

Panelin üstünde ve gezinme alanında Siparişler bağlantısı bulunur. `/panel/siparisler` yetkili personel için siparişleri 20'şer kayıt halinde listeler. Sayısal sipariş numarası, sipariş durumu ve test/gerçek kayıt filtreleri URL üzerinden korunur. Yenile düğmesi sunucudan güncel veriyi ister; otomatik bildirim/polling uygulanmaz.

`/panel/siparisler/[id]` ürün/özel kutu seçimleri, adet, tutar kırılımı, ödeme durumu, iletişim/alıcı, teslimat ya da mağazadan teslim tercihi, adres, tercih tarihi, hediye notu ve mevcut durum geçmişini gösterir. Tarihler Europe/Istanbul saat dilimindedir.

Her iki rota, sorgudan önce `staffSession` ile personel yetkisini doğrular. Oturumsuz veya müşteri hesapları panele yönlendirilir. Veritabanının mevcut RLS personel okuma kuralları kullanılır; service-role anahtarı kullanılmaz. Geçersiz veya bulunamayan sipariş kimliği 404, sorgu hatası hata mesajı döndürür. Müşteri verileri statik üretilmez ve rotalar indekslenmez.

## Durum yönetimi

Sipariş detayındaki durum formu yalnızca izin verilen sonraki adımları gösterir. `store_change_order_status` RPC personel yetkisini doğrular, siparişi `FOR UPDATE` kilitler, beklenen mevcut durumu denetler ve durumla geçmiş kaydını aynı işlemde günceller. Kaydın başka personel tarafından değiştirilmesi eski formun işlemini reddeder.

- `draft → pending_payment` yalnızca ödenmemiş kayıtta.
- `draft / pending_payment → confirmed` yalnızca ödenmiş gerçek siparişte.
- `confirmed → preparing → out_for_delivery → delivered` adrese teslim akışı.
- Mağazadan teslim: `confirmed → preparing → delivered`; dağıtım aşaması yok.
- Tamamlanmamış kayıtlar gerekçe ile yalnızca owner/admin tarafından iptal edilir. Panelde ayrıca iptal onayı gerekir. Operator teslimat aşamalarını yönetebilir, iptal edemez.
- İptal ve teslim son durumdur; geri açma yoktur. Ödeme değişmez, tahsilat/para iadesi işlemi yapılmaz. İptal edilmiş ödenmiş kayıtta iadenin ayrı olduğu açıkça gösterilir.
- Test siparişleri ödeme bekliyor/iptal dışında gerçek hazırlık ya da teslimata alınmaz; ödeme alanını değiştirerek testten gerçek siparişe geçiş sağlanmaz.

Operasyon notları müşteri tarafından okunamaz: birleştirilmiş `store_order_events.authenticated_read` politikası yalnızca staff rollerine daraltıldı. Müşterinin mevcut durumu kendi orders kaydından veya redakte edilmiş takip RPC yanıtından gelir. Misafir RPC iç not içermez.

Durum kaydedildiğinde panel listesi, detay, Hesabım ve sipariş takip rotaları yeniden doğrulanır. Müşterinin sonraki sorgusunda güncel durum görünür; push/e-posta/SMS bildirimi henüz yoktur.

İzole SQL testleri yetkisiz erişim, ödenmemiş/test sipariş, sıra atlama, eski form, mağazadan teslim, gerekçeli/yetkili iptal, son durum, değişmeyen ödeme, tek audit kaydı ve iç not gizliliğini doğrular. UI seçim kuralları ayrıca mağaza testlerinde doğrulanır.
