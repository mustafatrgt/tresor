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
