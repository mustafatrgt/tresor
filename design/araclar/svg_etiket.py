"""Düz renkli bir illüstrasyonu renk bölgelerine ayırır (svg-ciz.py kullanır).

- Görsel 2× büyütülür; her piksel ölçülmüş paletteki en yakın dolgu rengine atanır.
- İnce çizgi rengi (ör. altın kontur) iki modelle ayrılır: piksel "dolgu + çizgi" karışımıyla mı,
  "iki dolgunun" kenar yumuşatma karışımıyla mı daha iyi açıklanıyor? Yalnızca birincisinde ve
  çizgi payı eşiği geçince çizgidir.
- Dolgu renklerinden biri ince çizgi olarak da kullanılıyorsa (kemerlerdeki krem çizgiler) aynı
  testle ayrıca bulunur.
- Çizgi altındaki pikseller komşu dolgudan doldurulur; renk sınırlarındaki ince kenar şeritleri
  (kırmızı–bordo arasında oluşan koyu kırmızı gibi) ve küçük AI benekleri silinir.
"""
import numpy as np
from PIL import Image

K = 2

# Ölçülmüş renkler (referanstaki düz alanların ortalaması)
FILLS = [
    ('#fcf9f1', 'krem'), ('#6d2435', 'bordo'), ('#f53d34', 'kirmizi'),
    ('#c42a36', 'koyuKirmizi'), ('#037f55', 'yesil'), ('#99e6c7', 'mint'),
]
LINE = ('#eaac4e', 'altin')
LINE_W_MIN = 0.42   # çizgi kaplama eşiği
SLIVER_R = 2.0      # bu yarıçaptan (2× px) ince renk şeritleri kenar yumuşatması sayılır
THIN_FILLS = ['krem']  # ince çizgi olarak da kullanılan dolgu renkleri
MIN_ISLAND = 120   # 2× ızgarada px; daha küçük renk adacıkları komşuya katılır


def hexrgb(h):
    return [int(h[i:i + 2], 16) for i in (1, 3, 5)]


pal = np.array([hexrgb(h) for h, _ in FILLS], dtype=np.float32)
gold = np.array(hexrgb(LINE[0]), dtype=np.float32)
NF = len(FILLS)


def blur(x, s):
    r = int(3 * s + 0.5)
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / s) ** 2)
    k /= k.sum()
    for ax in (0, 1):
        p = np.pad(x, [(r, r) if i == ax else (0, 0) for i in range(2)], mode='edge')
        out = np.zeros_like(x)
        for i, kv in enumerate(k):
            sl = [slice(None), slice(None)]
            sl[ax] = slice(i, i + x.shape[ax])
            out += kv * p[tuple(sl)]
        x = out
    return x


def shift(arr, dy, dx, fill):
    out = np.full_like(arr, fill)
    h, w = arr.shape
    ys, yd = (slice(0, h - dy), slice(dy, h)) if dy >= 0 else (slice(-dy, h), slice(0, h + dy))
    xs, xd = (slice(0, w - dx), slice(dx, w)) if dx >= 0 else (slice(-dx, w), slice(0, w + dx))
    out[yd, xd] = arr[ys, xs]
    return out


def dilate(m, r):
    R = int(np.ceil(r))
    out = m.copy()
    for dy in range(-R, R + 1):
        for dx in range(-R, R + 1):
            if 0 < dx * dx + dy * dy <= r * r:
                out |= shift(m, dy, dx, False)
    return out


def fill_from_neighbors(arr, iters=60):
    for _ in range(iters):
        unknown = arr == -1
        if not unknown.any():
            break
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            src = shift(arr, dy, dx, -1)
            take = unknown & (src >= 0)
            arr[take] = src[take]
            unknown &= ~take
    arr[arr == -1] = 0
    return arr


def components(key):
    # Aynı değerli 4-komşu bağlı bileşenler (scipy yok): minimum yayma + işaretçi atlama
    h, w = key.shape
    big = h * w
    lab = np.arange(big, dtype=np.int64).reshape(h, w)
    while True:
        prev = lab
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nb = shift(lab, dy, dx, big)
            same = shift(key, dy, dx, -2) == key
            lab = np.where(same, np.minimum(lab, nb), lab)
        flat = np.append(lab.ravel(), big)
        for _ in range(6):
            flat[:-1] = flat[flat[:-1]]
        lab = flat[:-1].reshape(h, w)
        if np.array_equal(lab, prev):
            return lab


def fit(p, f, g):
    v = g - f
    t = (((p - f) * v).sum(-1) / np.maximum((v * v).sum(-1), 1)).clip(0, 1)
    r = ((p - f - t[..., None] * v) ** 2).sum(-1)
    return t, r


def etiketle(src):
    """→ (col: 2× dolgu indeksleri, line: altın çizgi maskesi, thin: [(maske, dolgu indeksi)])"""
    img = Image.open(src).convert('RGB')
    W, H = img.width * K, img.height * K
    a = np.asarray(img.resize((W, H), Image.LANCZOS), dtype=np.float32)
    # 1) en yakın dolgu
    d = ((a[:, :, None, :] - pal[None, None]) ** 2).sum(-1)
    lab0 = d.argmin(-1).astype(np.int16)
    
    # 2) ince çizgi: "dolgu + çizgi" mi, "iki dolgu" karışımı mı?
    cands = [lab0] + [shift(lab0, s * k, 0, 0) for k in (3, 6) for s in (1, -1)] \
                  + [shift(lab0, 0, s * k, 0) for k in (3, 6) for s in (1, -1)]
    e_line = np.full((H, W), np.inf, np.float32)
    t_line = np.zeros((H, W), np.float32)
    for c in cands:
        t, r = fit(a, pal[c], gold)
        better = r < e_line
        e_line[better], t_line[better] = r[better], t[better]
    e_mix = np.full((H, W), np.inf, np.float32)
    for c1 in cands[:5]:
        for c2 in cands[5:]:
            _, r = fit(a, pal[c1], pal[c2])
            e_mix = np.minimum(e_mix, r)
    alpha = np.where(e_line + 40 < e_mix, t_line, 0)
    line = blur(alpha, 0.9) > LINE_W_MIN
    
    
    def thin_lines(role):
        # Dolgu renklerinden biri ince çizgi olarak da kullanılıyorsa (kemerlerdeki krem çizgiler) aynı
        # "dolgu + çizgi" testiyle ayrı bulunur ve dolguların üstüne ayrı katman olarak çizilir.
        j = [r for _, r in FILLS].index(role)
        others = [i for i in range(NF) if i != j]
        lab_o = np.array(others)[d[:, :, others].argmin(-1)]
        cs = [lab_o] + [shift(lab_o, s * k, 0, others[0]) for k in (3, 6) for s in (1, -1)] \
                     + [shift(lab_o, 0, s * k, others[0]) for k in (3, 6) for s in (1, -1)]
        e_l = np.full((H, W), np.inf, np.float32)
        t_l = np.zeros((H, W), np.float32)
        for c in cs:
            t, r = fit(a, pal[c], pal[j])
            better = r < e_l
            e_l[better], t_l[better] = r[better], t[better]
        e_m = np.full((H, W), np.inf, np.float32)
        for c1 in cs[:5]:
            for c2 in cs[5:]:
                e_m = np.minimum(e_m, fit(a, pal[c1], pal[c2])[1])
        m = blur(np.where(e_l + 40 < e_m, t_l, 0), 0.9) > LINE_W_MIN
        m &= ~(dilate(~dilate(~m, 3), 3) & m) & ~line
        # kenar yumuşatmasının kestiği küçük boşluklar kapanır (kapama, r = 2)
        m = ~dilate(~dilate(m, 2), 2) & ~line
        return m, j
    
    
    THIN = [thin_lines(r) for r in THIN_FILLS]
    
    # 3) dolgular: çizgi altı komşudan, ince kenar şeritleri ve benekler temizlenir
    col = np.where(line, -1, lab0).astype(np.int16)
    col = fill_from_neighbors(col)
    # İnce şerit yalnızca iki komşu rengin karışımıyla açıklanıyorsa kenar yumuşatmasıdır
    # (kırmızı–bordo arasındaki koyu kırmızı gibi); gerçek ince çizgiler (kemerlerdeki krem
    # çizgi) kendi renklerine çok daha yakındır ve korunur.
    for _ in range(2):
        thin = np.zeros((H, W), bool)
        for i in range(NF):
            m = col == i
            opened = dilate(~dilate(~m, SLIVER_R), SLIVER_R) & m
            thin |= m & ~opened
        nbs = [shift(col, s * k, 0, -1) for k in (2, 4, 6) for s in (1, -1)] \
            + [shift(col, 0, s * k, -1) for k in (2, 4, 6) for s in (1, -1)]
        r_own = ((a - pal[col]) ** 2).sum(-1)
        r_pair = np.full((H, W), np.inf, np.float32)
        for x, c1 in enumerate(nbs):
            for c2 in nbs[x + 1:]:
                ok = (c1 >= 0) & (c2 >= 0) & (c1 != col) & (c2 != col) & (c1 != c2)
                _, r = fit(a, pal[np.maximum(c1, 0)], pal[np.maximum(c2, 0)])
                r_pair = np.where(ok, np.minimum(r_pair, r), r_pair)
        thin &= r_pair < r_own
        col = fill_from_neighbors(np.where(thin, -1, col).astype(np.int16))
        cc = components(col)
        _, inv, cnt = np.unique(cc.ravel(), return_inverse=True, return_counts=True)
        small = (cnt[inv] < MIN_ISLAND).reshape(col.shape)
        col = fill_from_neighbors(np.where(small, -1, col).astype(np.int16))
    
    # 4) sınırları yumuşat (Gauss ağırlıklı çoğunluk)
    best = np.full((H, W), -1.0, np.float32)
    out = col.copy()
    for i in range(NF):
        b = blur((col == i).astype(np.float32), 1.0)
        take = b > best
        best[take], out[take] = b[take], i
    col = out
    # ince çizgilerin altı komşu dolgudan (çizgi ayrıca kontur olarak çekilir); yumuşatmanın
    # bıraktığı küçük adacıklar komşuya katılır
    for m, j in THIN:
        col = fill_from_neighbors(np.where(m, -1, col).astype(np.int16))
    cc = components(col)
    _, inv, cnt = np.unique(cc.ravel(), return_inverse=True, return_counts=True)
    col = fill_from_neighbors(np.where((cnt[inv] < MIN_ISLAND).reshape(col.shape), -1, col).astype(np.int16))
    return col, line, THIN
