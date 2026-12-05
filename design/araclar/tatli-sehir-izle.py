"""Referans illüstrasyonu renk katmanlarına ayırıp potrace ile vektöre izler.

Çıktı: katman listesi JSON (renk, rol, path verisi, dönüşüm) — HTML sahnesine gömülür.
Kullanım: tatli-sehir-izle.py referans.webp izli.json  (python3, Pillow, NumPy, potrace)
"""
import json
import os
import re
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image, ImageDraw

SRC, OUT = sys.argv[1], sys.argv[2]
# Elle rötuş listesi (sanatçı temizliği); koordinatlar referansın 1254 px ızgarasında
FIX = sys.argv[3] if len(sys.argv) > 3 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tatli-sehir-duzeltmeler.json')
K = 2  # 2x büyütmede izlenir: eğriler daha pürüzsüz çıkar

# Ölçülmüş gerçek renkler (24 kümeli k-means; kenar yumuşatma kümeleri hariç) ve rolleri
COLORS = [
    ('#2c5cd6', 'sky'), ('#fb7266', 'coral'), ('#539d58', 'green'), ('#eb5a67', 'raspberry'),
    ('#561b32', 'maroon'), ('#fcb57f', 'peach'), ('#fdebd5', 'cream'),
    ('#fc8391', 'pink'), ('#aacefb', 'cloud'), ('#4679e9', 'blue'), ('#fce1ae', 'butter'),
    ('#fcc5a3', 'peachLight'), ('#cee4a6', 'mint'), ('#fcaab7', 'pinkLight'), ('#fcc843', 'yellow'),
    ('#7dba66', 'greenLight'), ('#8e3146', 'raspberryDark'),
]
DARK = ['#090300']  # kontur rengi: sınıflandırmaya katılır, katman olarak ayrı izlenir
LINE = '#090300'

img = Image.open(SRC).convert('RGB')
W = img.width * K
a = np.asarray(img.resize((W, W), Image.LANCZOS), dtype=np.float32)
lum = a @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
HEXES = [h for h, _ in COLORS] + DARK
pal = np.array([[int(h[i:i + 2], 16) for i in (1, 3, 5)] for h in HEXES], dtype=np.float32)
NB = len(COLORS)  # bu indeks = kontur

lab = np.empty((W, W), dtype=np.int16)
dmin = np.empty((W, W), dtype=np.float32)
for y0 in range(0, W, 256):
    blk = a[y0:y0 + 256]
    d = ((blk[:, :, None, :] - pal[None, None]) ** 2).sum(-1)
    lab[y0:y0 + 256] = d.argmin(-1)
    dmin[y0:y0 + 256] = d.min(-1)

# Kontur: yarı kaplama eşiği → referanstaki çizgi kalınlığı korunur
# Bordo (#561b32) ve koyu teal de koyu: kontur, en yakın rengi siyah olan ya da çok koyu pikseldir
black = lab == NB
# Güvenli renk pikselleri; kenar yumuşatma pikselleri (-1) komşudan doldurulur
# Güvenli piksel: palet rengine yakın VE düz bir yüzeyde (kenar yumuşatma kenarlarda olur)
grad = np.zeros(lum.shape, dtype=np.float32)
for ax, sh in ((0, 1), (0, -1), (1, 1), (1, -1)):
    grad = np.maximum(grad, np.abs(a - np.roll(a, sh, ax)).sum(-1))
col = np.where((dmin < 38 ** 2) & (grad < 36) & ~black, lab, -1).astype(np.int16)


def fill_from_neighbors(arr, iters):
    for _ in range(iters):
        unknown = arr == -1
        if not unknown.any():
            break
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            src = np.roll(np.roll(arr, dy, 0), dx, 1)
            take = unknown & (src >= 0)
            arr[take] = src[take]
            unknown &= ~take
    return arr


def fill_by_color(arr, iters=3, r=2):
    # Belirsiz (kenar yumuşatma) pikseli, 5×5 komşulukta bilinen renklerden kendisine en yakın
    # olanı alır: iki renk sınırı %50 noktasına oturur, yön kayması olmaz.
    for _ in range(iters):
        unk = arr == -1
        best_d = np.full(arr.shape, np.inf, dtype=np.float32)
        best = np.full(arr.shape, -1, dtype=np.int16)
        for dy in range(-r, r + 1):
            for dx in range(-r, r + 1):
                c = np.roll(np.roll(arr, dy, 0), dx, 1)
                dd = ((a - pal[np.maximum(c, 0)]) ** 2).sum(-1)
                take = unk & (c >= 0) & (dd < best_d)
                best_d[take] = dd[take]
                best[take] = c[take]
        arr = np.where(unk, best, arr).astype(np.int16)
    return arr


col = np.where(black, -2, col).astype(np.int16)
col = fill_by_color(col)
col[col == -2] = -1
# Renk katmanları konturun altına da uzanır: komşu renkler çizginin ortasında buluşur
col = fill_from_neighbors(col, 40)
col[col == -1] = lab[col == -1]
col[col == NB] = 0


def mode_filter(arr, r, n):
    # Her pikseli (2r+1)² penceredeki en sık renge çeker: AI dokusundaki benekleri siler
    best = np.full(arr.shape, -1.0, dtype=np.float32)
    out = arr.copy()
    for i in range(n):
        m = (arr == i).astype(np.float32)
        c = np.pad(m, ((r + 1, r), (r + 1, r))).cumsum(0).cumsum(1)
        k = 2 * r + 1
        box = c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]
        take = box > best
        best[take] = box[take]
        out[take] = i
    return out


col = mode_filter(col, 4, NB)


def components(mask, key=None):
    # Bağlı bileşenler (scipy yok): komşu minimumu yayma + işaretçi atlama.
    # key verilirse yalnızca aynı değerli komşular bağlanır (renk adacıkları için).
    h, w = mask.shape
    lab = np.where(mask, np.arange(h * w, dtype=np.int64).reshape(h, w), h * w)
    big = h * w
    while True:
        prev = lab
        for ax, sh in ((0, 1), (0, -1), (1, 1), (1, -1)):
            nb = np.roll(lab, sh, ax)
            nm = np.roll(mask, sh, ax)
            if ax == 0:
                (nm[0] if sh == 1 else nm[-1])[:] = False
            else:
                (nm[:, 0] if sh == 1 else nm[:, -1])[:] = False
            link = mask & nm
            if key is not None:
                link &= key == np.roll(key, sh, ax)
            lab = np.where(link, np.minimum(lab, nb), lab)
        flat = np.append(lab.ravel(), big)
        for _ in range(6):
            flat[:-1] = flat[flat[:-1]]
        lab = flat[:-1].reshape(h, w)
        if np.array_equal(lab, prev):
            return lab


# Kontur çizgileriyle çevrili her hücrede, baskın renge yakın tonlar (AI dokusu/geçişi)
# baskın renge çekilir; belirgin farklı renkler korunur.
# Hücre sınırı: kontur + kenar yumuşatması, 1 px genişletilmiş (kontur boşluklarından sızmayı önler)
wall = black.copy()
for _ in range(2):
    w0 = wall.copy()
    for ax, sh in ((0, 1), (0, -1), (1, 1), (1, -1)):
        wall |= np.roll(w0, sh, ax)
comp = components(~wall)
ids, inv = np.unique(comp.ravel(), return_inverse=True)
cnt = np.bincount(inv * NB + col.ravel(), minlength=len(ids) * NB).reshape(len(ids), NB)
dom_c = cnt.argmax(1)
dom = dom_c[inv].reshape(col.shape)
pd = np.sqrt(((pal[:NB, None] - pal[None, :NB]) ** 2).sum(-1))
# Birleştirilmeyecek ton çiftleri: sarı her şeyden ayrı; yapraklardaki iki yeşil ayrı
HEX = [h for h, _ in COLORS]
KEEP = np.zeros((NB, NB), bool)
KEEP[HEX.index('#fcc843'), :] = KEEP[:, HEX.index('#fcc843')] = True
KEEP[HEX.index('#539d58'), HEX.index('#7dba66')] = KEEP[HEX.index('#7dba66'), HEX.index('#539d58')] = True
# Hücredeki payı küçük olan renk (leke, gölge benekleri) daha uzak tonda olsa da baskına katılır
cshare = (cnt / np.maximum(cnt.sum(1, keepdims=True), 1))
own_share = cshare[inv, col.ravel()].reshape(col.shape)
YEL = HEX.index('#fcc843')
near = ((pd[col, dom] < 75) & ~KEEP[col, dom]) | ((pd[col, dom] < 100) & (own_share < 0.3))
near &= (col != YEL) & (dom != YEL)
col = np.where(near & ~wall, dom, col)


# Duvar bölgesindeki pikseller en yakın hücrenin rengini alır
tmp = np.where(wall, -1, col).astype(np.int16)
col = fill_from_neighbors(tmp, 12)
col[col == -1] = 0

# Hücre sınırı sızdıysa diye yerel tur: her piksel, yakın tonlar arasında çevresinde (≈12 px)
# en çok bulunan tona çekilir.
R = 24
KW = 2 * R + 1


def box(m):
    c = np.pad(m, ((R + 1, R), (R + 1, R))).cumsum(0).cumsum(1)
    return c[KW:, KW:] - c[:-KW, KW:] - c[KW:, :-KW] + c[:-KW, :-KW]


own_n = np.zeros(col.shape, dtype=np.float32)
for i in range(NB):
    own_n = np.where(col == i, box((col == i).astype(np.float32)), own_n)
best_n = np.full(col.shape, -1.0, dtype=np.float32)
best_i = col.copy()
for i in range(NB):
    n = box((col == i).astype(np.float32))
    # yakın ton → çoğunluk kazanır; daha uzak ton → yalnızca çevrede ezici çoğunluksa (leke)
    ok = ((pd[col, i] < 75) & ~KEEP[col, i]) | ((pd[col, i] < 100) & (n > 4 * own_n))
    ok &= (col != YEL) & (i != YEL)
    take = ok & (n > best_n)
    best_n[take] = n[take]
    best_i[take] = i
col = np.where(best_n > own_n, best_i, col).astype(np.int16)


def blur(x, s):
    # Ayrılabilir Gauss bulanıklığı (scipy yok)
    r = int(3 * s + 0.5)
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / s) ** 2)
    k /= k.sum()
    for ax in (0, 1):
        pad = [(r, r) if i == ax else (0, 0) for i in range(2)]
        p = np.pad(x, pad, mode='edge')
        out = np.zeros_like(x)
        for i, kv in enumerate(k):
            sl = [slice(None), slice(None)]
            sl[ax] = slice(i, i + x.shape[ax])
            out += kv * p[tuple(sl)]
        x = out
    return x


# Küçük renk adacıkları (çizgi kenarındaki kesik lekeler, AI benekleri) çevredeki renge katılır
MIN_ISLAND = 300  # 2× ızgarada piksel (~9×9 px orijinalde)
cc = components(np.ones(col.shape, bool), key=col)
_, inv2, sizes = np.unique(cc.ravel(), return_inverse=True, return_counts=True)
small = (sizes[inv2] < MIN_ISLAND).reshape(col.shape)
col = fill_from_neighbors(np.where(small, -1, col).astype(np.int16), 40)
col[col == -1] = 0

# Renk sınırlarını yumuşat: her piksel Gauss ağırlıklı komşulukta en baskın renge (tırtık giderme)
best = np.full(col.shape, -1.0, dtype=np.float32)
out = col.copy()
for i in range(NB):
    b = blur((col == i).astype(np.float32), 1.0)
    take = b > best
    best[take] = b[take]
    out[take] = i
col = out

# Son kontur: her pikselin mürekkep kaplama oranı, altındaki dolgu rengi ile siyah arasındaki
# konumundan hesaplanır; bulanıklaştırılıp %50'de kesilir. Böylece çizgi kalınlığı referansla
# aynı kalır ama kenardaki piksel tırtıkları ve AI titremesi düzelir.
# Piksel iki modelle açıklanır: (1) bir dolgu rengi + siyah karışımı, (2) iki dolgu renginin
# karışımı (ör. bordo–krem dama sınırı). Yalnızca (1) daha iyi açıklıyor ve siyah payı %50'yi
# geçiyorsa çizgidir. Aday dolgular pikselin kendisi ve 4 yöndeki komşularından alınır.
ink = pal[NB]
cands = [col] + [np.roll(col, s * d, ax) for d in (3, 7) for s in (1, -1) for ax in (0, 1)]


def fit(p, f, g):
    # p'yi f→g doğrusu üzerinde en yakın noktaya izdüşür: (oran, kalan uzaklık²)
    v = g - f
    t = (((p - f) * v).sum(-1) / np.maximum((v * v).sum(-1), 1)).clip(0, 1)
    r = ((p - f - t[..., None] * v) ** 2).sum(-1)
    return t, r


e_ink = np.full(col.shape, np.inf, dtype=np.float32)
t_ink = np.zeros(col.shape, dtype=np.float32)
for c in cands:
    t, r = fit(a, pal[c], ink)
    better = r < e_ink
    e_ink[better] = r[better]
    t_ink[better] = t[better]
e_mix = np.full(col.shape, np.inf, dtype=np.float32)
for c in cands[1:]:
    _, r = fit(a, pal[col], pal[c])
    e_mix = np.minimum(e_mix, r)
alpha = np.where(e_ink <= e_mix + 60, t_ink, 0)
black = blur(alpha.astype(np.float32), 1.2) > 0.5


def unify_cells(col, black):
    # Kesinleşmiş (pürüzsüz, kapalı) konturla çevrili her hücrede lekeleri baskın renge kat
    wall = black.copy()
    for ax, sh in ((0, 1), (0, -1), (1, 1), (1, -1)):
        wall |= np.roll(black, sh, ax)
    comp = components(~wall)
    ids, inv = np.unique(comp.ravel(), return_inverse=True)
    cnt = np.bincount(inv * NB + col.ravel(), minlength=len(ids) * NB).reshape(len(ids), NB)
    dom = cnt.argmax(1)[inv].reshape(col.shape)
    share = (cnt / np.maximum(cnt.sum(1, keepdims=True), 1))[inv, col.ravel()].reshape(col.shape)
    # Bir bölme içinde yakın tonlar (AI renk geçişi) her zaman tek renge iner: sanatçı düz boyar.
    # Belirgin farklı renkler (dama, şerit) korunur; sarı yalnızca küçük bir lekeyse birleşir.
    merge = (pd[col, dom] < 100) | ((pd[col, dom] < 140) & (share < 0.15))
    merge &= ((col != YEL) & (dom != YEL)) | (share < 0.2)
    out = np.where(merge & ~wall, dom, col).astype(np.int16)
    out = fill_from_neighbors(np.where(wall, -1, out).astype(np.int16), 12)
    out[out == -1] = 0
    return out


col = unify_cells(col, black)


# ---------------------------------------------------------------------------
# Rötuşlar (tatli-sehir-duzeltmeler.json). İşlemler:
#   {"ink":  [[x,y],...], "w": 5}                  çizgi ekle (yarım kalan kontur)
#   {"erase": [[x,y],...], "w": 6, "color": rol}   çizgiyi sil, altını o renkle boya
#   {"grid": [x0,y0,x1,y1], "rows": r, "cols": c, "first": rol, "second": rol}
#        dama tahtasını kusursuz ızgaraya oturt (yalnızca o tahtanın bölmesinde)
#   {"fill": [x,y], "color": rol, "box": [x0,y0,x1,y1]}   tıklanan bölmeyi boya
#   {"paint": [[x,y],...], "color": rol}           çokgeni düz boya (konturu da siler)
#   {"keep": [x0,y0,x1,y1]}    son düzleştirme bu kutuya dokunmaz
#   {"clean": [x0,y0,x1,y1]}   kutudaki her bölmeyi kendi baskın rengine indir (benek)
#   {"reseg": [x0,y0,x1,y1], "colors": [rol,...], "esik": 0.7, "golge": [rol], "kontur": true}   kutuyu yalnızca bu renkler + konturla
#        referanstan yeniden ayır (gölgeli küçük nesneler: sandalye, tente şeritleri)
#   {"cizim": [x0,y0,x1,y1], "colors": [{"rol": r, "ton": [rol], "box": [..], "konveks": [[..]]}], "bg": rol, "golge": [rol], "w": 2.2}
#        nesneleri referanstaki şekliyle yeniden çiz, konturu her yerde aynı kalınlıkta çek (sonraki renk önde;
#        "konveks" kutularında şekil dışbükey zarfa tamamlanır: önündeki nesnenin kestiği masa üstü gibi)
# ---------------------------------------------------------------------------
ROLE = {r: i for i, (_, r) in enumerate(COLORS)}
fixes = json.load(open(FIX)) if os.path.exists(FIX) else []


def stroke(pts, w):
    im = Image.new('L', (W, W), 0)
    ImageDraw.Draw(im).line([(x * K, y * K) for x, y in pts], fill=255, width=int(round(w * K)), joint='curve')
    for x, y in (pts[0], pts[-1]):
        r = w * K / 2
        ImageDraw.Draw(im).ellipse([x * K - r, y * K - r, x * K + r, y * K + r], fill=255)
    return np.asarray(im) > 127


def polymask(pts):
    im = Image.new('L', (W, W), 0)
    ImageDraw.Draw(im).polygon([(x * K, y * K) for x, y in pts], fill=255)
    return np.asarray(im) > 127


def boxmask(b):
    m = np.zeros((W, W), bool)
    m[int(b[1] * K):int(b[3] * K), int(b[0] * K):int(b[2] * K)] = True
    return m


fixed = np.zeros((W, W), bool)  # rötuşla kesinleşen pikseller sonradan yeniden doldurulmaz


def reseg(b, roles, poly=None, esik=0.7, shade=(), keep_ink=False):
    # Bölgeyi yalnızca verilen renkler + kontur arasından yeniden ayır: aday kısıtlı olunca AI'nin
    # gölge/geçiş pikselleri yanlış renge düşmez, nesne referanstaki temiz şekliyle çıkar.
    # shade: gölge tonları; kontur tespitinde aday olur (gölge çizgi sanılmaz) ama ilk renge boyanır.
    m = 6
    x0, y0, x1, y1 = [int(v * K) for v in b]
    X0, Y0, X1, Y1 = max(x0 - m, 0), max(y0 - m, 0), min(x1 + m, W), min(y1 + m, W)
    sub = np.stack([blur(a[Y0:Y1, X0:X1, ch].copy(), 0.8) for ch in range(3)], -1)
    ids = [ROLE[r] for r in roles] + [NB]
    d = ((sub[:, :, None, :] - pal[ids][None, None]) ** 2).sum(-1)
    lb = d.argmin(-1)
    # Her piksel "dolgu + siyah karışımı" olarak açıklanır: kenar yumuşatma pikselleri de doğru
    # dolguya düşer (krem+siyah karışımı maviye yakın görünse de kremdir).
    # kontur: siyah payı bulanıklaştırılıp eşikte kesilir
    best_r = np.full(lb.shape, np.inf, dtype=np.float32)
    near = np.zeros(lb.shape, dtype=np.int16)
    t = np.zeros(lb.shape, dtype=np.float32)
    for i in ids[:-1] + [ROLE[r] for r in shade]:
        ti, ri = fit(sub, pal[i][None, None], pal[NB][None, None])
        take = ri < best_r
        best_r[take] = ri[take]
        near[take] = i
        t[take] = ti[take]
    for r in shade:
        near[near == ROLE[r]] = ids[0]
    ink_m = blur((t > esik).astype(np.float32), 1.2) > 0.5
    # dolgu: her renk Gauss ağırlıklı çoğunlukla (pürüzsüz sınır); kontur altındaki pikseller
    # en yakın dolgu rengini alır
    best = np.full(lb.shape, -1.0, dtype=np.float32)
    out = near.copy()
    for k, i in enumerate(ids[:-1]):
        s = blur((near == i).astype(np.float32), 1.5)
        take = s > best
        best[take] = s[take]
        out[take] = i
    sel = boxmask(b)[Y0:Y1, X0:X1]
    if poly is not None:
        sel &= polymask(poly)[Y0:Y1, X0:X1]
    col[Y0:Y1, X0:X1] = np.where(sel, out, col[Y0:Y1, X0:X1])
    if not keep_ink:  # kontur=false: yalnızca renkler yeniden ayrılır, kontur ana izden gelir
        black[Y0:Y1, X0:X1] = np.where(sel, ink_m, black[Y0:Y1, X0:X1])
    full = np.zeros((W, W), bool)
    full[Y0:Y1, X0:X1] = sel
    return full


def dilate_disk(m, r):
    # Disk ile genişletme; kenarlardan sarmaz (np.roll yerine dolgulu kaydırma)
    R = int(np.ceil(r))
    h, w = m.shape
    p = np.pad(m, R)
    out = m.copy()
    for dy in range(-R, R + 1):
        for dx in range(-R, R + 1):
            if 0 < dx * dx + dy * dy <= r * r:
                out |= p[R + dy:R + dy + h, R + dx:R + dx + w]
    return out


def hull_mask(m):
    # Maskenin dışbükey zarfı (masa üstü gibi önündeki nesnenin kestiği düzgün şekiller için)
    ys, xs = np.nonzero(m)
    if len(xs) < 3:
        return m
    pts = sorted(set(zip(xs.tolist(), ys.tolist())))

    def half(seq):
        h = []
        for p in seq:
            while len(h) >= 2 and (h[-1][0] - h[-2][0]) * (p[1] - h[-2][1]) - (h[-1][1] - h[-2][1]) * (p[0] - h[-2][0]) <= 0:
                h.pop()
            h.append(p)
        return h
    hull = half(pts)[:-1] + half(pts[::-1])[:-1]
    im = Image.new('L', (m.shape[1], m.shape[0]), 0)
    ImageDraw.Draw(im).polygon(hull, fill=255)
    return np.asarray(im) > 127


def cizim(f):
    # Gölgeli küçük nesneleri yeniden çiz: şekil referanstan (yalnızca verilen renkler + zemin),
    # kontur ise şeklin çevresine her yerde aynı kalınlıkta (w) çekilir. Listede sonra gelen renk öndedir.
    x0, y0, x1, y1 = [int(v * K) for v in f['cizim']]
    sub = np.stack([blur(a[y0:y1, x0:x1, ch].copy(), 0.8) for ch in range(3)], -1)
    # "ton": nesnenin gölgeli tonları (ör. kremin turuncuya kaçan gölgesi) o nesneye sayılır
    bg = ROLE[f['bg']]
    cand = []  # (renk indeksi, hangi girişe ait: k / -1 zemin / -2 kontur)
    for k, c in enumerate(f['colors']):
        cand += [(ROLE[r], k) for r in [c['rol']] + c.get('ton', [])]
    cand += [(bg, -1)] + [(ROLE[r], -1) for r in f.get('golge', [])] + [(NB, -2)]
    lab = ((sub[:, :, None, :] - pal[[i for i, _ in cand]][None, None]) ** 2).sum(-1).argmin(-1)
    owner = np.array([o for _, o in cand])[lab]
    main = np.array([i for i, _ in cand])[lab]
    out_col = np.full(lab.shape, bg, dtype=np.int16)
    ink_m = np.zeros(lab.shape, bool)
    for k, c in enumerate(f['colors']):
        raw = owner == k
        if 'box' in c:  # kutulu nesne: kutusundaki kendi rengi (başkasının tonu olsa da) onundur
            raw |= boxmask(c['box'])[y0:y1, x0:x1] & (main == ROLE[c['rol']])
        # öndeki kutulu bir nesnenin ana rengi, arkadakinin tonu sayılmaz (masadaki top)
        for c2 in f['colors'][k + 1:]:
            if 'box' in c2:
                raw &= ~(boxmask(c2['box'])[y0:y1, x0:x1] & (main == ROLE[c2['rol']]))
        m = blur(raw.astype(np.float32), 1.6) > 0.5
        if 'box' in c:
            m &= boxmask(c['box'])[y0:y1, x0:x1]
        # küçük kırıntılar (pencere kenarı vb.) atılır
        cp = components(m)
        _, inv_c, cnt_c = np.unique(cp.ravel(), return_inverse=True, return_counts=True)
        m &= (cnt_c[inv_c] >= f.get('kirinti', 200)).reshape(m.shape)
        for kb in c.get('konveks', []):
            bm = boxmask(kb)[y0:y1, x0:x1]
            if (m & bm).any():
                m = (m & ~bm) | hull_mask(m & bm)
        # şeklin içindeki küçük delikler (AI parlama/gölge benekleri) doldurulur
        holes = components(~m)
        ids_h, inv_h, cnt_h = np.unique(holes.ravel(), return_inverse=True, return_counts=True)
        edge = set(np.unique(np.concatenate([holes[0], holes[-1], holes[:, 0], holes[:, -1]])).tolist())
        small = np.array([(n < f.get('delik', 160)) and (i not in edge) for i, n in zip(ids_h, cnt_h)])
        m |= small[inv_h].reshape(m.shape) & ~m
        ink_m &= ~m
        ink_m |= dilate_disk(m, f.get('w', 2.2) * K) & ~m
        out_col[m] = ROLE[c['rol']]
    col[y0:y1, x0:x1] = out_col
    black[y0:y1, x0:x1] = ink_m
    full = np.zeros((W, W), bool)
    full[y0:y1, x0:x1] = True
    return full


for f in fixes:
    if 'cizim' in f:
        fixed |= cizim(f)
    elif 'reseg' in f:
        fixed |= reseg(f['reseg'], f['colors'], f.get('poly'), f.get('esik', 0.7), f.get('golge', ()),
                       not f.get('kontur', True))
    elif 'ink' in f:
        black |= stroke(f['ink'], f.get('w', 5))
    elif 'paint' in f:
        m = polymask(f['paint'])
        black &= ~m
    elif 'erase' in f:
        m = stroke(f['erase'], f.get('w', 6))
        black &= ~m
        if 'color' in f:
            col[m] = ROLE[f['color']]

if any(k in f for f in fixes for k in ('grid', 'fill', 'clean', 'paint', 'reseg')):
    cwall = black.copy()
    for ax, sh in ((0, 1), (0, -1), (1, 1), (1, -1)):
        cwall |= np.roll(black, sh, ax)

    def local(b, seeds):
        # Kutunun içinde, kontur ile ayrılmış bölmeler; tohum noktalarını içerenler seçilir
        x0, y0, x1, y1 = [int(v * K) for v in b]
        free = ~cwall[y0:y1, x0:x1]
        cp = components(free)
        ids = {cp[int(y * K) - y0, int(x * K) - x0] for x, y in seeds}
        m = np.zeros((W, W), bool)
        m[y0:y1, x0:x1] = np.isin(cp, list(ids)) & free
        return m

    for f in fixes:
        if 'grid' in f:
            x0, y0, x1, y1 = f['grid']
            cw, ch = (x1 - x0) / f['cols'], (y1 - y0) / f['rows']
            first, second = ROLE[f['first']], ROLE[f['second']]
            over = [first, second] + [ROLE[r] for r in f.get('over', ['raspberryDark'])]
            m = boxmask(f['grid'])
            for poly in f.get('not', []):
                m &= ~polymask(poly)
            # tahtanın içindeki sahte kontur beneklerini sil (kenardan 2 px içeride)
            inner = boxmask([x0 + 2, y0 + 2, x1 - 2, y1 - 2]) & m
            black &= ~inner
            yy, xx = np.mgrid[0:W, 0:W]
            r = np.clip(((yy / K - y0) / ch).astype(int), 0, f['rows'] - 1)
            c = np.clip(((xx / K - x0) / cw).astype(int), 0, f['cols'] - 1)
            ideal = np.where((r + c) % 2 == 0, first, second)
            sel = m & np.isin(col, over)
            # "force" renkleri (ör. tahtaya sızmış gökyüzü) hariç tutulan alanda da düzeltilir
            sel |= boxmask(f['grid']) & np.isin(col, [ROLE[r] for r in f.get('force', [])])
            col = np.where(sel, ideal, col).astype(np.int16)
            fixed |= sel
        elif 'paint' in f:
            m = polymask(f['paint'])
            col[m] = ROLE[f['color']]
            fixed |= m
        elif 'fill' in f:
            m = local(f['box'], [f['fill']])
            col[m] = ROLE[f['color']]
            fixed |= m
        elif 'clean' in f:
            x0, y0, x1, y1 = [int(v * K) for v in f['clean']]
            free = ~cwall[y0:y1, x0:x1]
            cp = components(free)
            sub = col[y0:y1, x0:x1]
            for i in np.unique(cp[free]):
                cm = (cp == i) & free
                sub[cm] = np.bincount(sub[cm], minlength=NB).argmax()
            col[y0:y1, x0:x1] = sub
            fixed[y0:y1, x0:x1] |= free
    col = fill_from_neighbors(np.where(cwall & ~black & ~fixed, -1, col).astype(np.int16), 6)
    col[col == -1] = 0


# Son düzleştirme: sanatçının çiziminde iki renk arasında her zaman kontur vardır (dama hariç).
# Kesinleşmiş konturla çevrili her bölme tek renge iner; rötuşla kesinleşen pikseller ve
# "keep" kutuları (konturu olmayan bilinçli renk sınırları) korunur.
if 'fixed' not in globals():
    fixed = np.zeros((W, W), bool)
for f in fixes:
    if 'keep' in f:
        fixed |= boxmask(f['keep'])
fwall = black.copy()
for ax, sh in ((0, 1), (0, -1), (1, 1), (1, -1)):
    fwall |= np.roll(black, sh, ax)
fcomp = components(~fwall)
free = ~fwall & ~fixed
ids, inv = np.unique(fcomp.ravel(), return_inverse=True)
cnt = np.bincount(inv[free.ravel()] * NB + col.ravel()[free.ravel()], minlength=len(ids) * NB).reshape(len(ids), NB)
domc = cnt.argmax(1)[inv].reshape(col.shape)
before = col.copy()
# Konturda boşluk olan yerlerde iki gerçek nesne aynı bölmeye düşebilir; bu yüzden yalnızca
# (a) baskın renge yakın tonlar (AI geçişi) ya da (b) küçük lekeler baskın renge katılır.
isl = components(free, key=col)
_, iinv, isz = np.unique(isl.ravel(), return_inverse=True, return_counts=True)
isz = isz[iinv].reshape(col.shape)
SMALL = 1600  # 2× ızgarada px (~20×20 px orijinalde)
near_tone = (pd[col, domc] < 100) & ~KEEP[col, domc] & (col != YEL) & (domc != YEL)
merge = free & (near_tone | (isz < SMALL))
col = np.where(merge, domc, col).astype(np.int16)
col = fill_from_neighbors(np.where(fwall & ~black & ~fixed, -1, col).astype(np.int16), 6)
col[col == -1] = 0
flat_changed = (col != before) & ~black


if os.environ.get('IZLE_DEBUG'):
    np.savez_compressed(os.environ['IZLE_DEBUG'], col=col, black=black, changed=flat_changed)


def trace(mask, turd=10, alphamax=0.8):
    with tempfile.TemporaryDirectory() as td:
        pbm, svg = os.path.join(td, 'm.pbm'), os.path.join(td, 'm.svg')
        Image.fromarray(np.where(mask, 0, 255).astype(np.uint8)).convert('1').save(pbm)
        subprocess.run(['potrace', '-s', '-z', 'white', '-t', str(turd), '-a', str(alphamax), '-O', '0.6', '-o', svg, pbm], check=True)
        txt = open(svg).read()
    tr = re.search(r'<g transform="([^"]+)"', txt).group(1)
    paths = re.findall(r'<path d="([^"]+)"', txt)
    return tr, ' '.join(p.replace('\n', ' ') for p in paths)


layers = []
# Büyük alanlar önce, küçük ayrıntılar üstte; aynı role düşen tonlar ayrı kalır (gerçek renk korunur)
# Katmanlar üst üste biner: her katman kendisiyle birlikte üstündeki tüm renkleri de kapsar.
# Böylece renkler arasında boşluk/ek yeri kalmaz, ayrıntıyı üstteki katman keser.
order = [i for i in sorted(range(len(COLORS)), key=lambda i: -(col == i).sum()) if (col == i).sum() >= 50]
for k, i in enumerate(order):
    m = np.isin(col, order[k:])
    tr, d = trace(m)
    layers.append({'hex': COLORS[i][0], 'role': COLORS[i][1], 'transform': tr, 'd': d})
tr, d = trace(black, 40, 1.0)
layers.append({'hex': LINE, 'role': 'line', 'transform': tr, 'd': d})

json.dump({'scale': 1 / K, 'layers': layers}, open(OUT, 'w'))
size = sum(len(l['d']) for l in layers)
print(f'{len(layers)} katman, toplam path verisi {size / 1024:.0f} KB')
