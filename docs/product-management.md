# Panelden yeni ürün ekleme

1. `/panel` adresinde yönetici hesabıyla giriş yapın.
2. **Yeni ürün ekle** düğmesine basın.
3. Ürün adı, satış fiyatı, açıklama ve ürün türünü girin.
4. Görselleri seçin; ilk seçilen kapak olur. En fazla 5 JPG/PNG/WebP, dosya başına 10 MB ve toplam 20 MB.
5. Uygun kategorileri işaretleyin. Porsiyon, gramaj ve ölçü alanları isteğe bağlıdır.
6. İsterseniz İngilizce bilgileri girin. Boşsa Türkçe metin kullanılır.
7. **Yayında** seçip **Ürünü kaydet** düğmesine basın. Taslak seçilirse yalnızca panelde görünür.

URL ve SKU boş bırakılabilir. Aynı URL zaten kullanılıyorsa form hata gösterir; gelişmiş bölümünden farklı URL girilebilir. Kaydetme yönetici yetkisi ister. Fiyatlar TL olarak girilir, veritabanında kuruş olarak saklanır.

Panelde **Ürünler** bölümünde mevcut ürünün **Kategoriler** alanını açın. Birden fazla kutucuğu işaretleyebilir veya işaretlerini kaldırabilirsiniz. Aynı satırdaki **Kaydet** düğmesi kategorileri, fiyatı ve yayın durumunu birlikte kaydeder; başarı mesajı görünür. Hiç kategori seçilmezse ürünün tüm kategori atamaları kaldırılır. Mevcut seçimler sayfa açıldığında işaretli gelir. Ürün metinleri ve galerisini sonradan düzenleme, sıralama ve silme ayrı bir sonraki geliştirmedir.

Supabase güvenlik danışmanında Auth parola sızıntısı korumasının kapalı olduğu uyarısı vardır; şema ve Storage için erişim uyarısı yoktur. Bu hesap güvenliği ayarı Supabase Auth yapılandırmasında ayrıca etkinleştirilebilir: https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection


## Müşteri ve misafir siparişleri

- `/odeme`: üyelik zorunlu değildir. Misafir e-posta, alıcı telefonu ve teslimat adresini girer. İsteğe bağlı giriş/kayıt bağlantısı sepeti korur; girişten sonra ödeme adımına döner.
- `/hesabim`: e-posta/parola ile üyelik ve giriş. Kayıt doğrulama e-postası PKCE callback üzerinden aynı tarayıcıda oturum açar. E-posta sağlayıcısı gönderim kısıtları Supabase Auth ayarlarına bağlıdır; halka açılmadan önce özel SMTP yapılandırılmalıdır.
- `NEXT_PUBLIC_SITE_URL` yayın alan adına ayarlanmalı; Supabase Auth Redirect URLs listesine `<alan-adı>/auth/callback` ve `<alan-adı>/en/auth/callback` eklenmelidir. Yerel geliştirmede varsayılan `http://localhost:3000` kullanılır.
- Üye, Hesabım sayfasında son 50 siparişini ve kayıtlı adreslerini görür. Siparişte isteğe bağlı adres kaydı ve sonraki siparişte adres seçimi vardır. Yönetim paneli bağlantısı yalnızca yetkili personele gösterilir.
- Sipariş e-postası üyeler için doğrulanmış Auth adresinden alınır; misafir için formdan gelir. Gönderilen `user_id`, fiyat ve ödeme durumu kabul edilmez. Misafir siparişleri aynı e-postayla açılan hesaba otomatik aktarılmaz.
- `store_create_test_order` yalnızca test taslağı üretir. Tutar veritabanında yeniden hesaplanır ve ekrandaki tutarla uyuşmazsa işlem reddedilir. Standart ürünler güncel `store_products` fiyatını kullanır; özel kutuların bileşen kuralları checkout migration dosyasındadır. Tekrarlanan istek aynı anahtarla aynı kaydı döndürür.
- RLS sipariş ve adres erişimini sahipleri ve yetkili personelle sınırlar. Misafirler sipariş tablolarını okuyamaz; sonuç ekranında yalnızca test referansı ve tutar döner. Test kayıtları panelde açıkça etiketlenir.
- Canlı ödeme, sipariş onayı, kargo/teslimat planlama ve misafir sipariş takip doğrulaması bu akışta etkin değildir.
