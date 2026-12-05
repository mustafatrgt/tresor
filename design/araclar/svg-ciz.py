"""Düz renkli bir illüstrasyonu temiz vektör çizim olarak yeniden çizer.

Kullanım: python3 svg-ciz.py girdi.webp cikti.svg [geometri.json] [--onbellek etiket.npz]
                             [--olcu 300] [--tasma 3]
Gerekenler: Python + Pillow + NumPy

Baskı: --olcu kesim boyutudur (mm, kare kenar), --tasma her kenardaki taşma payıdır (mm).
Çıktı mm ölçülüdür; viewBox'ta 0…genişlik kesim alanı, eksi ve fazlası taşma payıdır. Taşma
payı, kenara değen renk ve çizgilerin kenara dik olarak devam ettirilmesiyle doldurulur.
Her renk ayrı bir katmandadır; altın kontur ayrı katmandır (yaldız/özel renk için).

İz sürmeden farkı: renk bölgeleri piksel piksel kopyalanmaz. Bunun yerine
1. Referans renk bölgelerine ayrılır (svg_etiket.py). geometri.json'daki ölçülmüş şekiller
   (dama ızgarası, kemer, yonca…) bu haritaya kusursuz geometriyle yazılır.
2. İki bölge arasındaki her sınır TEK bir ortak eğri olarak çıkarılır: komşu renkler aynı
   eğriyi paylaştığı için aralarında boşluk ya da taşma olmaz.
3. Her sınır köşelerinden bölünür; AI'nin titremesi uçlar sabit tutularak yumuşatılır, sonra
   düz çizgi ya da az düğümlü kübik Bézier eğrisine oturtulur.
4. Altın kontur, referansta altın çizgi taşıyan sınırların üstüne eşit kalınlıkta çekilir
   (referansta yarım kalan çizgiler de tamamlanır). İnce krem çizgiler orta çizgilerinden
   eşit kalınlıkta kontur olarak çekilir.
"""
import importlib.util
import json
import math
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('svg_etiket', os.path.join(HERE, 'svg_etiket.py'))
E = importlib.util.module_from_spec(spec)
spec.loader.exec_module(E)

def opt(name, default):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default


CACHE = opt('--onbellek', None)
TRIM_MM = float(opt('--olcu', 300))
BLEED_MM = float(opt('--tasma', 3))
vals = {sys.argv[i + 1] for i, x in enumerate(sys.argv[:-1]) if x.startswith('--')}
args = [x for x in sys.argv[1:] if not x.startswith('--') and x not in vals]
SRC, OUT = args[0], args[1]
GEO = args[2] if len(args) > 2 else None

K = E.K
GOLD_W = 1.9       # altın kontur kalınlığı (px, referanstan ölçüldü)
GOLD_COLOR = '#edad5c'  # altın konturun referanstaki dolu tonu (çizgi ortası)
THIN_W = 1.5       # ince krem çizgi kalınlığı
SMOOTH = 6.0       # sınır yumuşatma (px, Gauss sigma üst sınırı; kısa sınırlarda uzunluğa göre azalır)
TOL = 0.35         # Bézier oturtma toleransı (px)
LINE_TOL = 0.45    # bu sapmadan düz olan sınır doğru parçası çizilir
GOLD_EDGES = os.environ.get('ALTIN', 'sinir') == 'sinir'  # altın: sınır eğrisi mi, orta çizgi mi
CORNER_DEG = 35    # bu açıdan keskin dönüş köşedir

# ---------------------------------------------------------------- 1) bölge haritası
if CACHE and os.path.exists(CACHE):
    z = np.load(CACHE)
    col, line, thin_m, thin_j = z['col'], z['line'], z['thin'], int(z['thinj'])
else:
    col, line, THIN = E.etiketle(SRC)
    thin_m, thin_j = THIN[0]
    if CACHE:
        np.savez_compressed(CACHE, col=col, line=line, thin=thin_m, thinj=thin_j)
H, W = col.shape
ROLE = {r: i for i, (_, r) in enumerate(E.FILLS)}


def raster(fn):
    # 2× ızgarada piksel merkezleri için (x, y) → bool fonksiyonu (1× koordinat)
    yy, xx = np.mgrid[0:H, 0:W]
    return fn((xx + 0.5) / K, (yy + 0.5) / K)


# küçük bölgeler (AI benekleri, kenar kıymıkları) komşuya katılır; ardından sınırlar hafif
# çoğunluk süzgecinden geçer: kavşaklarda sahte minik bölgeler kalmaz
MIN_REGION = 260   # 2× px (≈ 8×8 px)
for _ in range(2):
    cc = E.components(col)
    _, inv, cnt = np.unique(cc.ravel(), return_inverse=True, return_counts=True)
    col = E.fill_from_neighbors(np.where((cnt[inv] < MIN_REGION).reshape(col.shape), -1, col).astype(np.int16))
    best = np.full(col.shape, -1.0, np.float32)
    out_ = col.copy()
    for i in range(E.NF):
        b = E.blur((col == i).astype(np.float32), 1.6)
        take = b > best
        best[take], out_[take] = b[take], i
    col = out_
# ince krem çizgi: yalnızca uzun ve altın çizgiden uzak olanlar (altın kenarındaki açık pikseller değil)
thin_m &= ~E.dilate(line, 3)

geo = json.load(open(GEO)) if GEO else []
gold_extra = []
near_gold_extra = np.zeros((H, W), bool)
overlay = []   # doğrudan vektör çizilen nesneler (pasta dilimleri): dolguların üstünde, altının altında
thin_extra = []   # geometriden gelen ince çizgiler: (polyline, kapalı mı)
for g in geo:
    t = g['tip']
    if t == 'izgara':   # dama: kutu, satır/sütun, renkler; yalnızca kutunun içi
        x0, y0, x1, y1 = g['kutu']
        a_, b_ = ROLE[g['renkler'][0]], ROLE[g['renkler'][1]]
        def f(x, y, x0=x0, y0=y0, x1=x1, y1=y1, g=g):
            return (x >= x0) & (x < x1) & (y >= y0) & (y < y1)
        m = raster(f)
        yy, xx = np.mgrid[0:H, 0:W]
        r = np.clip((((yy + 0.5) / K - y0) / ((y1 - y0) / g['satir'])).astype(int), 0, g['satir'] - 1)
        c = np.clip((((xx + 0.5) / K - x0) / ((x1 - x0) / g['sutun'])).astype(int), 0, g['sutun'] - 1)
        m &= np.isin(col, [ROLE[x] for x in g['renkler'] + g.get('ustune', [])])
        col = np.where(m, np.where((r + c) % 2 == 0, a_, b_), col).astype(np.int16)
        line &= ~raster(lambda x, y: (x > x0 + 1.5) & (x < x1 - 1.5) & (y > y0 + 1.5) & (y < y1 - 1.5))
    elif t == 'kemer':
        # U biçimli katlar, dıştan içe. Her kat: [renk, sol x, sağ x, tepe x, cy, b, n]
        # cy altında bacaklar dik; üstte sol ve sağ yarı ayrı genişlikte süperelips
        # (|u|^n + |v|^n = 1), böylece referanstaki hafif eğik tepe de birebir oturur.
        # "kenar" verilirse kat o sınırdan içe (+) / dışa (−) kaydırılır (ince krem çizgiler).
        cx, yb = g['cx'], g['alt']
        col0 = col.copy()
        for kat in g['katlar']:
            rol, xl, xr, xt, cy, b_, n_ = kat[:7]
            o_ = kat[7] if len(kat) > 7 else 0.0
            xl, xr, b_ = xl + o_, xr - o_, b_ - o_
            def f(x, y, xl=xl, xr=xr, xt=xt, cy=cy, b_=b_, n_=n_):
                a = np.where(x < xt, xt - xl, xr - xt)
                u = np.abs(x - xt) / a
                v = np.abs(np.minimum(y - cy, 0)) / b_
                return (x >= xl) & (x <= xr) & (y <= yb) & ((y >= cy) | (u ** n_ + v ** n_ <= 1))
            m = raster(f) & raster(lambda x, y: (y >= g['ust']))
            if 'kes' in g:  # altındaki nesnenin ölçülmüş üst kenarı: kemer onun altına girmez
                kx, ky = np.array(g['kes'], float).T
                m &= raster(lambda x, y: y < np.interp(x, kx, ky))
            m &= np.isin(col0, [ROLE[x] for x in g['ustune']])
            col = np.where(m, ROLE[rol], col).astype(np.int16)
        for a_, b_, cy in g.get('ince', []):
            ts = np.linspace(math.pi, 0, 80)
            arc = [(cx - a_, yb)] + [(cx + a_ * math.cos(t_), cy - b_ * math.sin(t_)) for t_ in ts] + [(cx + a_, yb)]
            thin_extra.append((np.array(arc), False))
        if 'altin_sag' in g:   # dış katın sağ kenarı boyunca tek parça altın (tepeden 'kes'e kadar)
            _, xl, xr, xt, cy, b_, n_ = g['katlar'][0][:7]
            ths = np.linspace(g['altin_sag'], 0, 60)
            arc = [(xt + (xr - xt) * math.cos(h * math.pi / 2) ** (2 / n_),
                    cy - b_ * math.sin(h * math.pi / 2) ** (2 / n_)) for h in ths]
            ye = float(np.interp(xr, *np.array(g['kes'], float).T)) if 'kes' in g else yb
            arc += [(xr, y) for y in np.linspace(cy, ye, 20)[1:]]
            gold_extra.append(np.array(arc))
            from PIL import Image, ImageDraw
            im = Image.new('L', (W, H), 0)
            ImageDraw.Draw(im).line([(x * K, y * K) for x, y in arc], fill=255, width=int(8 * K))
            near_gold_extra |= np.asarray(im) > 0
        thin_m &= ~raster(lambda x, y: (x >= g['katlar'][0][1] - 2) & (x <= g['katlar'][0][2] + 2) & (y <= yb) & (y >= g['ust']))
    elif t == 'altin':  # referanstan takip edilmiş uzun altın çizgi: tek parça eğri olarak çekilir
        gold_extra.append(np.array(g['noktalar'], float))
        from PIL import Image, ImageDraw
        im = Image.new('L', (W, H), 0)
        ImageDraw.Draw(im).line([(x * K, y * K) for x, y in g['noktalar']], fill=255, width=int(8 * K))
        near_gold_extra |= np.asarray(im) > 0
    elif t == 'dilim':  # pasta dilimi: tepe üçgeni + ölçülmüş eğik bantlar, eşit kalınlıkta kontur
        from PIL import Image, ImageDraw
        L, R = g['L'], g['R']
        tx, ty = g['tepe']
        k = g['katlar']
        bot = g['alt']
        outer = [(tx, ty), (R, g['ucgen_sag']), (R, bot[1]), (L, bot[0]), (L, k[0][1])]
        im = Image.new('L', (W, H), 0)
        ImageDraw.Draw(im).polygon([(x * K, y * K) for x, y in outer], fill=255)
        under = E.dilate(np.asarray(im) > 0, 5 * K)
        col = np.where(under, ROLE[g['zemin']], col).astype(np.int16)
        line &= ~under
        thin_m &= ~under
        F = E.FILLS
        o = [f'<path fill="{F[ROLE[g.get("ucgen", "krem")]][0]}" d="M{tx} {ty}L{R} {g["ucgen_sag"]}L{R} {k[0][2]}L{L} {k[0][1]}Z"/>']
        for n, (rol, yl, yr) in enumerate(k):
            yl2, yr2 = (k[n + 1][1], k[n + 1][2]) if n + 1 < len(k) else bot
            o.append(f'<path fill="{F[ROLE[rol]][0]}" d="M{L} {yl}L{R} {yr}L{R} {yr2}L{L} {yl2}Z"/>')
        c_, w_ = g['kontur_ust']
        o.append(f'<path fill="none" stroke="{F[ROLE[c_]][0]}" stroke-width="{w_}" stroke-linejoin="round" '
                 f'stroke-linecap="round" d="M{L} {k[0][1]}L{tx} {ty}L{R} {g["ucgen_sag"]}"/>')
        c_, w_ = g['ayrac']
        o.append(f'<path fill="none" stroke="{F[ROLE[c_]][0]}" stroke-width="{w_}" stroke-linecap="round" '
                 f'd="M{L} {k[0][1]}L{R} {k[0][2]}"/>')
        c_, w_ = g['kontur_yan']
        d_ = f'M{R} {g["ucgen_sag"]}L{R} {bot[1]}' + (f'L{L} {bot[0]}' if g.get('alt_kontur', True) else f'M{L} {bot[0]}') + f'L{L} {k[0][1]}'
        o.append(f'<path fill="none" stroke="{F[ROLE[c_]][0]}" stroke-width="{w_}" stroke-linejoin="round" '
                 f'stroke-linecap="round" d="{d_}"/>')
        overlay.append(f'<g id="{g.get("ad", "dilim")}">' + ''.join(o) + '</g>')
    elif t == 'yonca':
        # yapraklı motif: her yaprak merkezden uca uzanan, iki yarısı ayrı renkli sivri yaprak.
        # Genişlik profili h(t) = w·t^a·(1−t)^b (t: merkezden uca 0…1, en geniş yerde w).
        from PIL import Image, ImageDraw
        cx_, cy_ = g['merkez']
        a_, b_ = g['profil']
        w_ = g['genislik']
        tt = np.linspace(0, 1, 120)
        m_ = a_ / (a_ + b_)
        hh = w_ * tt ** a_ * (1 - tt) ** b_ / (m_ ** a_ * (1 - m_) ** b_)
        allm = np.zeros((H, W), bool)
        for aci, boy, sol, sag in g['yapraklar']:
            d_ = np.array([math.cos(math.radians(aci)), math.sin(math.radians(aci))])
            n_ = np.array([-d_[1], d_[0]])
            ax = np.array([cx_, cy_]) + (tt * boy)[:, None] * d_
            for side, rol in ((-1, sol), (1, sag)):
                poly = np.vstack([ax, (ax + side * hh[:, None] * n_)[::-1]])
                im = Image.new('L', (W, H), 0)
                ImageDraw.Draw(im).polygon([(x * K, y * K) for x, y in poly], fill=255)
                m = np.asarray(im) > 127
                col = np.where(m, ROLE[rol], col).astype(np.int16)
                allm |= m
        near = E.dilate(allm, 2 * K)
        line &= ~near
        thin_m &= ~near
    elif t == 'cizgi-sil':  # referanstaki yanlış/fazla altın lekeyi siler (çokgen içinde)
        from PIL import Image, ImageDraw
        im = Image.new('L', (W, H), 0)
        ImageDraw.Draw(im).polygon([(x * K, y * K) for x, y in g['noktalar']], fill=255)
        line &= ~(np.asarray(im) > 0)
    elif t == 'cokgen':  # ölçülmüş çokgeni düz boya
        from PIL import Image, ImageDraw
        im = Image.new('L', (W, H), 0)
        ImageDraw.Draw(im).polygon([(x * K, y * K) for x, y in g['noktalar']], fill=255)
        col = np.where(np.asarray(im) > 127, ROLE[g['renk']], col).astype(np.int16)

# ---------------------------------------------------------------- taşma payı
# Kenara değen her şey taşma payına kenara dik devam eder. Koordinatlar bundan sonra
# OFF kadar kaydırılmış çerçevededir; SVG'de geri kaydırılır (kesim alanı 0…w0).
w0, h0 = W // K, H // K
PB = int(round(BLEED_MM / TRIM_MM * W)) if BLEED_MM > 0 else 0
OFF = PB / K
if PB:
    col = np.pad(col, PB, mode='edge')
    line = np.pad(line, PB, mode='edge')
    thin_m = np.pad(thin_m, PB, mode='edge')
    near_gold_extra = np.pad(near_gold_extra, PB, mode='edge')
    gold_extra = [p + OFF for p in gold_extra]
    thin_extra = [(p + OFF, c) for p, c in thin_extra]
    H, W = col.shape

# ---------------------------------------------------------------- 2) ortak sınırlar
Lp = np.pad(col, 1, constant_values=-1)
Cp = E.components(Lp)
HP, WP = Lp.shape
hc = np.zeros((HP + 1, WP + 1), bool)   # hc[cy,cx]: (cx,cy)→(cx+1,cy), pikseller (cy-1,cx) / (cy,cx)
vc = np.zeros((HP + 1, WP + 1), bool)   # vc[cy,cx]: (cx,cy)→(cx,cy+1), pikseller (cy,cx-1) / (cy,cx)
hc[1:HP, 0:WP] = Lp[:-1, :] != Lp[1:, :]
vc[0:HP, 1:WP] = Lp[:, :-1] != Lp[:, 1:]
deg = np.zeros((HP + 1, WP + 1), np.int8)
deg += hc                                  # sağ
deg[:, 1:] += hc[:, :-1]                   # sol
deg += vc                                  # aşağı
deg[1:, :] += vc[:-1, :]                   # yukarı
is_v = deg >= 3
hv, vv = np.zeros_like(hc), np.zeros_like(vc)


def moves(cx, cy):
    out = []
    if hc[cy, cx] and not hv[cy, cx]:
        out.append((1, 0))
    if cx > 0 and hc[cy, cx - 1] and not hv[cy, cx - 1]:
        out.append((-1, 0))
    if vc[cy, cx] and not vv[cy, cx]:
        out.append((0, 1))
    if cy > 0 and vc[cy - 1, cx] and not vv[cy - 1, cx]:
        out.append((0, -1))
    return out


def step(cx, cy, d):
    dx, dy = d
    if dx == 1:
        hv[cy, cx] = True
        return cx + 1, cy, Cp[cy - 1, cx], Cp[cy, cx]
    if dx == -1:
        hv[cy, cx - 1] = True
        return cx - 1, cy, Cp[cy, cx - 1], Cp[cy - 1, cx - 1]
    if dy == 1:
        vv[cy, cx] = True
        return cx, cy + 1, Cp[cy, cx], Cp[cy, cx - 1]
    vv[cy - 1, cx] = True
    return cx, cy - 1, Cp[cy - 1, cx - 1], Cp[cy - 1, cx]


edges = []  # dict: pts (padded köşe), left, right, closed


def walk(cx, cy, d, closed=False):
    pts = [(cx, cy)]
    nx, ny, left, right = step(cx, cy, d)
    pts.append((nx, ny))
    while True:
        if is_v[ny, nx] or (closed and (nx, ny) == pts[0]):
            break
        mv = moves(nx, ny)
        if not mv:
            break
        nx, ny, _, _ = step(nx, ny, mv[0])
        pts.append((nx, ny))
    edges.append({'pts': np.array(pts, float), 'left': int(left), 'right': int(right),
                  'closed': pts[0] == pts[-1] and not is_v[pts[0][1], pts[0][0]]})


for cy, cx in zip(*np.nonzero(is_v)):
    for d in moves(cx, cy):
        walk(cx, cy, d)
rest_h = np.argwhere(hc & ~hv)
for cy, cx in rest_h:
    if not hv[cy, cx]:
        walk(cx, cy, (1, 0), closed=True)
rest_v = np.argwhere(vc & ~vv)
for cy, cx in rest_v:
    if not vv[cy, cx]:
        walk(cx, cy, (0, 1), closed=True)
print(f'{len(edges)} sınır', file=sys.stderr)

# ---------------------------------------------------------------- 3) yumuşatma + oturtma


def gsmooth(p, s, closed):
    if s < 0.5 or len(p) < 5:
        return p
    r = int(3 * s)
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / s) ** 2)
    k /= k.sum()
    if closed:
        q = np.concatenate([p[-r - 1:-1], p, p[1:r + 1]]) if len(p) > 2 * r + 2 else np.concatenate([p] * 3)
        off = r if len(p) > 2 * r + 2 else len(p)
        out = np.stack([np.convolve(q[:, i], k, 'same') for i in range(2)], -1)
        return out[off:off + len(p)]
    # uçlar sabit: kirişten sapma tek (odd) yansımayla yumuşatılır
    n = len(p)
    t = np.linspace(0, 1, n)[:, None]
    chord = p[0] + (p[-1] - p[0]) * t
    res = p - chord
    if n <= r + 1:
        r = n - 2
        k = np.exp(-0.5 * (np.arange(-r, r + 1) / s) ** 2)
        k /= k.sum()
    q = np.concatenate([-res[r:0:-1], res, -res[-2:-r - 2:-1]])
    sm = np.stack([np.convolve(q[:, i], k, 'valid') for i in range(2)], -1)
    return chord + sm


def resample(p, ds=0.5, closed=False):
    if closed and not np.allclose(p[0], p[-1]):
        p = np.vstack([p, p[:1]])
    seg = np.hypot(*np.diff(p, axis=0).T)
    L = np.concatenate([[0], np.cumsum(seg)])
    if L[-1] < 1e-6:
        return p[:1]
    n = max(int(L[-1] / ds), 2)
    u = np.linspace(0, L[-1], n + 1)
    return np.stack([np.interp(u, L, p[:, 0]), np.interp(u, L, p[:, 1])], -1)


def corners(p, k=10):
    n = len(p)
    if n < 2 * k + 3:
        return []
    a = p[k:-k] - p[:-2 * k]
    b = p[2 * k:] - p[k:-k]
    ang = np.degrees(np.abs(np.arctan2(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0], (a * b).sum(1))))
    out = []
    for i in range(len(ang)):
        if ang[i] > CORNER_DEG and ang[i] == ang[max(0, i - k):i + k + 1].max():
            j = i + k
            if k <= j < n - k and (not out or j - out[-1] > k):
                out.append(j)
    return out


def bez_fit(p, tol, t_start=None, t_end=None):
    # Schneider: kiriş-uzunluğu parametreli kübik oturtma, gerekirse en kötü noktadan böl
    def tangent(i, fwd):
        j = min(i + 4, len(p) - 1) if fwd else max(i - 4, 0)
        v = p[j] - p[i]
        nrm = np.hypot(*v)
        return v / nrm if nrm > 1e-9 else np.array([1.0, 0.0])

    def fit(lo, hi, t0, t1, depth=0):
        q = p[lo:hi + 1]
        if len(q) <= 2:
            d = np.hypot(*(q[-1] - q[0])) / 3
            return [(q[0], q[0] + t0 * d, q[-1] + t1 * d, q[-1])]
        seg = np.hypot(*np.diff(q, axis=0).T)
        u = np.concatenate([[0], np.cumsum(seg)])
        u /= u[-1] if u[-1] > 0 else 1
        b0, b1, b2, b3 = (1 - u) ** 3, 3 * u * (1 - u) ** 2, 3 * u ** 2 * (1 - u), u ** 3
        A1, A2 = b1[:, None] * t0, b2[:, None] * t1
        C = np.array([[(A1 * A1).sum(), (A1 * A2).sum()], [(A1 * A2).sum(), (A2 * A2).sum()]])
        tmp = q - (b0 + b1)[:, None] * q[0] - (b2 + b3)[:, None] * q[-1]
        X = np.array([(A1 * tmp).sum(), (A2 * tmp).sum()])
        det = C[0, 0] * C[1, 1] - C[0, 1] ** 2
        chord = np.hypot(*(q[-1] - q[0]))
        if abs(det) > 1e-9:
            al = (X[0] * C[1, 1] - X[1] * C[0, 1]) / det
            ar = (C[0, 0] * X[1] - C[0, 1] * X[0]) / det
        else:
            al = ar = chord / 3
        if al < chord * 0.05 or ar < chord * 0.05 or al > chord * 2 or ar > chord * 2:
            al = ar = chord / 3
        c = (q[0], q[0] + t0 * al, q[-1] + t1 * ar, q[-1])
        bez = b0[:, None] * c[0] + b1[:, None] * c[1] + b2[:, None] * c[2] + b3[:, None] * c[3]
        err = np.hypot(*(bez - q).T)
        i = int(err.argmax())
        if err[i] <= tol or depth > 12 or hi - lo < 6:
            return [c]
        i = min(max(i, 3), len(q) - 4) + lo
        tm = p[min(i + 2, len(p) - 1)] - p[max(i - 2, 0)]
        tm = tm / max(np.hypot(*tm), 1e-9)
        return fit(lo, i, t0, -tm, depth + 1) + fit(i, hi, tm, t1, depth + 1)

    t0 = tangent(0, True) if t_start is None else t_start
    t1 = tangent(len(p) - 1, False) if t_end is None else -t_end
    return fit(0, len(p) - 1, t0, t1)


def smooth_pieces(p, closed, smooth=SMOOTH):
    """Köşelerden bölünmüş, uçları sabit yumuşatılmış parçalar (0.5 px örnek aralığı)."""
    p = resample(p, 0.5, closed)
    if len(p) < 3:
        return [p], closed
    pre = gsmooth(p, 2.0, closed)
    cs = corners(pre)
    if closed and not cs:
        sm = gsmooth(p, min(2 * smooth, len(p) * 0.5 / 8), True)
        sm[-1] = sm[0]
        return [sm], True
    if closed:  # köşeden başlat
        p = np.vstack([p[cs[0]:-1], p[:cs[0] + 1]])
        pre = gsmooth(p, 2.0, False)
        cs = corners(pre)
    cs = [0] + cs + [len(p) - 1]
    out = []
    for a, b in zip(cs[:-1], cs[1:]):
        q = p[a:b + 1]
        if len(q) >= 2:
            out.append(gsmooth(q, min(2 * smooth, (len(q) - 1) * 0.5 / 5), False))
    return out, False


def fit_curve(p, closed, smooth=SMOOTH, t_start=None, t_end=None):
    """→ kübik segment listesi [(p0, c1, c2, p3)] (düz parçalar da kübik olarak)"""
    pieces, loop = smooth_pieces(p, closed, smooth)
    if len(pieces[0]) < 3 and len(pieces) == 1:
        q = pieces[0]
        return [(q[0], q[0], q[-1], q[-1])]
    if loop:
        return bez_fit(pieces[0], TOL)
    out = []
    for k, sm in enumerate(pieces):
        ch = sm[-1] - sm[0]
        cl = np.hypot(*ch)
        if cl > 1e-6:
            dev = np.abs((sm[:, 0] - sm[0, 0]) * ch[1] - (sm[:, 1] - sm[0, 1]) * ch[0]) / cl
            if dev.max() < LINE_TOL:
                out.append((sm[0], sm[0] + ch / 3, sm[-1] - ch / 3, sm[-1]))
                continue
        out += bez_fit(sm, TOL, t_start if k == 0 else None, t_end if k == len(pieces) - 1 else None)
    return out


# Kavşaktan düz devam eden sınırlar (kubbe dış çizgisi gibi) tek eğri olarak yumuşatılır:
# kavşak noktası ve oradaki teğet bu sürekli eğriden alınır, böylece kavşakta kırılma olmaz.
def end_dir(e, at_start):
    q = e['pts'] if at_start else e['pts'][::-1]
    j = min(len(q) - 1, 16)
    v = q[j] - q[0]
    n = np.hypot(*v)
    return v / n if n > 0 else v


ends_at = {}
for i, e in enumerate(edges):
    e['a'] = tuple(e['pts'][0].astype(int))
    e['b'] = tuple(e['pts'][-1].astype(int))
    if e['closed']:
        continue
    ends_at.setdefault(e['a'], []).append((i, True))
    ends_at.setdefault(e['b'], []).append((i, False))
link = {}
for v, lst in ends_at.items():
    cand = []
    for x in range(len(lst)):
        for y in range(x + 1, len(lst)):
            (i, si), (j, sj) = lst[x], lst[y]
            if i == j:
                continue
            dot = float(end_dir(edges[i], si) @ end_dir(edges[j], sj))
            if dot < -0.77:
                cand.append((dot, lst[x], lst[y]))
    for dot, u, w in sorted(cand):
        if u not in link and w not in link:
            link[u], link[w] = w, u

VPOS, VTAN = {}, {}
done = set()
for i0, e0 in enumerate(edges):
    if e0['closed'] or i0 in done:
        continue
    # zincirin başına git
    i, at_start = i0, True
    seen_loop = False
    while (i, at_start) in link:
        j, sj = link[(i, at_start)]
        i, at_start = j, not sj
        if i == i0:
            seen_loop = True
            break
    if seen_loop:
        continue  # kapalı zincirler: kavşak noktaları ham kalır
    seq = []
    cur, fwd = i, at_start
    while True:
        seq.append((cur, fwd))
        done.add(cur)
        end = (cur, not fwd)
        if end not in link:
            break
        cur, sj = link[end]
        fwd = sj
        if cur in done:
            break
    if len(seq) < 2:
        continue
    pts, joints = [], []
    for k, (ii, f) in enumerate(seq):
        q = (edges[ii]['pts'] - 1) / K
        q = q if f else q[::-1]
        if k:
            joints.append((len(pts) - 1, edges[ii]['a'] if f else edges[ii]['b']))
            q = q[1:]
        pts.extend(q.tolist())
    pts = np.array(pts)
    seg = np.hypot(*np.diff(pts, axis=0).T)
    L = np.concatenate([[0], np.cumsum(seg)])
    pieces, _ = smooth_pieces(pts, False)
    sm = np.vstack([pieces[0]] + [pc[1:] for pc in pieces[1:]])
    for idx, v in joints:
        k = min(int(round(L[idx] / 0.5)), len(sm) - 1)
        VPOS[v] = sm[k]
        t = sm[min(k + 4, len(sm) - 1)] - sm[max(k - 4, 0)]
        VTAN[v] = t / max(np.hypot(*t), 1e-9)


for i, e in enumerate(edges):
    pts = (e['pts'] - 1) / K   # padded köşe → 1× koordinat
    ts = te = None
    if not e['closed']:
        # uçları kavşağın sürekli eğrideki yerine taşı (doğrusal harmanla)
        da = VPOS[e['a']] - pts[0] if e['a'] in VPOS else np.zeros(2)
        db = VPOS[e['b']] - pts[-1] if e['b'] in VPOS else np.zeros(2)
        t = np.linspace(0, 1, len(pts))[:, None]
        pts = pts + (1 - t) * da + t * db
        if (i, True) in link and e['a'] in VTAN:
            v = VTAN[e['a']]
            ts = v if v @ (pts[min(8, len(pts) - 1)] - pts[0]) > 0 else -v
        if (i, False) in link and e['b'] in VTAN:
            v = VTAN[e['b']]
            te = v if v @ (pts[-1] - pts[max(len(pts) - 9, 0)]) > 0 else -v
    e['bez'] = fit_curve(pts, e['closed'], t_start=ts, t_end=te)

# ---------------------------------------------------------------- 4) bölgeler


def fmt(v):
    return f'{v:.2f}'.rstrip('0').rstrip('.')


def seg_d(bez, move=True):
    s = f'M{fmt(bez[0][0][0])} {fmt(bez[0][0][1])}' if move else ''
    for p0, c1, c2, p3 in bez:
        if np.allclose(c1, p0 + (p3 - p0) / 3, atol=1e-6) and np.allclose(c2, p3 - (p3 - p0) / 3, atol=1e-6):
            s += f'L{fmt(p3[0])} {fmt(p3[1])}'
        else:
            s += f'C{fmt(c1[0])} {fmt(c1[1])} {fmt(c2[0])} {fmt(c2[1])} {fmt(p3[0])} {fmt(p3[1])}'
    return s


def rev(bez):
    return [(p3, c2, c1, p0) for p0, c1, c2, p3 in bez[::-1]]


comp_label = {}
ys, xs = np.nonzero(np.ones_like(Lp, bool))
flatC, flatL = Cp.ravel(), Lp.ravel()
u, idx = np.unique(flatC, return_index=True)
comp_label = dict(zip(u.tolist(), flatL[idx].tolist()))
comp_size = dict(zip(*np.unique(flatC, return_counts=True)))

by_region = {}
for i, e in enumerate(edges):
    for rg, fwd in ((e['left'], True), (e['right'], False)):
        if comp_label.get(rg, -1) < 0:
            continue
        by_region.setdefault(rg, []).append((i, fwd))

regions = []
for rg, lst in by_region.items():
    # yönlü kenarları uç noktalarından zincirle
    start = {}
    for i, fwd in lst:
        e = edges[i]
        a, b = (e['a'], e['b']) if fwd else (e['b'], e['a'])
        start.setdefault(a, []).append((i, fwd, b))
    used = set()
    d = ''
    for i, fwd in lst:
        if (i, fwd) in used:
            continue
        e = edges[i]
        if e['closed']:
            used.add((i, fwd))
            bez = e['bez'] if fwd else rev(e['bez'])
            d += seg_d(bez) + 'Z'
            continue
        first = (e['a'], e['b']) if fwd else (e['b'], e['a'])
        cur = (i, fwd, first[1])
        d += seg_d(e['bez'] if fwd else rev(e['bez']))
        used.add((i, fwd))
        while True:
            nxt = [c for c in start.get(cur[2], []) if (c[0], c[1]) not in used]
            if not nxt or cur[2] == first[0]:
                break
            j, f2, endp = nxt[0]
            used.add((j, f2))
            bz = edges[j]['bez'] if f2 else rev(edges[j]['bez'])
            d += seg_d(bz, move=False)
            cur = (j, f2, endp)
        d += 'Z'
    regions.append((comp_size[rg], comp_label[rg], d))
regions.sort(key=lambda r: -r[0])

# ---------------------------------------------------------------- 5) altın ve ince çizgiler
gold_d = E.dilate(line, 2.5)
gold_paths = []
for e in edges:
    if comp_label.get(e['left'], -1) < 0 or comp_label.get(e['right'], -1) < 0:
        continue
    pts = (e['pts'] - 1)
    yy = np.clip(pts[:, 1].astype(int), 0, H - 1)
    xx = np.clip(pts[:, 0].astype(int), 0, W - 1)
    if near_gold_extra[yy, xx].mean() > 0.6:
        continue
    if GOLD_EDGES and len(pts) >= 4 and gold_d[yy, xx].mean() > 0.35:
        gold_paths.append(seg_d(e['bez']))
        e['gold'] = True


def skeleton(m):
    # Zhang–Suen inceltme
    m = m.copy()
    while True:
        changed = False
        for it in range(2):
            P = [E.shift(m, dy, dx, False) for dy, dx in ((1, 0), (1, -1), (0, -1), (-1, -1), (-1, 0), (-1, 1), (0, 1), (1, 1))]
            # komşular: p2=yukarı ... saat yönü
            p2, p3, p4, p5, p6, p7, p8, p9 = P[0], P[7], P[6], P[5], P[4], P[3], P[2], P[1]
            nb = [p2, p3, p4, p5, p6, p7, p8, p9]
            B = sum(x.astype(np.int8) for x in nb)
            A = sum(((~nb[i]) & nb[(i + 1) % 8]).astype(np.int8) for i in range(8))
            if it == 0:
                cond = ~(p2 & p4 & p6) & ~(p4 & p6 & p8)
            else:
                cond = ~(p2 & p4 & p8) & ~(p2 & p6 & p8)
            rm = m & (B >= 2) & (B <= 6) & (A == 1) & cond
            if rm.any():
                m &= ~rm
                changed = True
        if not changed:
            return m


def chains(sk):
    pts = set(map(tuple, np.argwhere(sk)))
    nb8 = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
    def nbs(p):
        return [(p[0] + a, p[1] + b) for a, b in nb8 if (p[0] + a, p[1] + b) in pts]
    deg = {p: len(nbs(p)) for p in pts}
    seen = set()
    out = []
    for s in [p for p in pts if deg[p] != 2] + list(pts):
        if s in seen and deg[s] == 2:
            continue
        for n in nbs(s):
            if (s, n) in seen:
                continue
            path = [s, n]
            seen |= {(s, n), (n, s)}
            prev, cur = s, n
            while deg.get(cur) == 2:
                nx = [q for q in nbs(cur) if q != prev and (cur, q) not in seen]
                if not nx:
                    break
                seen |= {(cur, nx[0]), (nx[0], cur)}
                prev, cur = cur, nx[0]
                path.append(cur)
                if cur == s:
                    break
            seen.add(s)
            out.append(np.array(path, float)[:, ::-1])
    return out


# sınırla açıklanmayan altın çizgiler (aynı renkteki iki alanı ayıranlar) orta çizgiden çekilir
from PIL import Image as _I, ImageDraw as _D
_im = _I.new('L', (W, H), 0)
_dr = _D.Draw(_im)
for e in edges:
    if e.get('gold'):
        _dr.line([tuple(x) for x in (e['pts'] - 1)], fill=255, width=7)
covered = (np.asarray(_im) > 0) | near_gold_extra
line_c = ~E.dilate(~E.dilate(line, 2), 2)   # kenar yumuşatmasının kestiği küçük boşluklar kapanır
res = [(c + 0.5) / K for c in chains(skeleton(line_c & ~covered)) if len(c) >= 10]


def tip(p, end):
    q = p if end else p[::-1]
    j = max(len(q) - 8, 0)
    v = q[-1] - q[j]
    return q[-1], v / max(np.hypot(*v), 1e-9)


# AI'de yer yer silikleşen altın çizginin parçaları uç uca eklenir (aynı doğrultuda, ≤ 40 px).
# Uygun tüm uç çiftleri bir kez hesaplanır, en yakından başlayarak birleştirilir (union-find).
tips = []
for i, p in enumerate(res):
    for e_ in (True, False):
        q, dv = tip(p, e_)
        tips.append((i, e_, q, dv))
TP = np.array([t[2] for t in tips])
pairs = []
for x, (i, ei, pi, di) in enumerate(tips):
    dist = np.hypot(*(TP - pi).T)
    for y in np.nonzero((dist <= 40) & (dist > 1e-6))[0]:
        j, ej, pj, dj = tips[y]
        if j == i or y < x:
            continue
        g = (pj - pi) / dist[y]
        if di @ g > 0.9 and -dj @ g > 0.9:
            pairs.append((dist[y], x, y))
pairs.sort()
link_t = {}
for _, x, y in pairs:
    if x not in link_t and y not in link_t:
        link_t[x], link_t[y] = y, x
seen_c = set()
joined = []
# tips[2i] = i. zincirin sonu, tips[2i+1] = başı
for i in range(len(res)):
    if i in seen_c:
        continue
    cur, entry = i, 2 * i + 1
    visited = {i}
    while entry in link_t:
        o = link_t[entry]
        c = tips[o][0]
        if c in visited or c in seen_c:
            break
        visited.add(c)
        cur, entry = c, o ^ 1
    pts_ = []
    c, e_ = cur, entry
    while c not in seen_c:
        seen_c.add(c)
        pts_.append(res[c] if e_ % 2 == 1 else res[c][::-1])
        ex = e_ ^ 1
        if ex not in link_t:
            break
        o = link_t[ex]
        c, e_ = tips[o][0], o
    joined.append(np.vstack(pts_))
res = joined
for p in gold_extra:
    gold_paths.append(seg_d(fit_curve(p, False, smooth=8.0)))
for p in res:
    if np.hypot(*np.diff(p, axis=0).T).sum() < 14:
        continue
    gold_paths.append(seg_d(fit_curve(p, False, smooth=3.0)))

thin_paths = []
sk = skeleton(thin_m)
for ch in chains(sk):
    p = (ch + 0.5) / K
    if len(p) < 40:
        continue
    closed = np.hypot(*(p[0] - p[-1])) < 1.5 and len(p) > 20
    thin_paths.append(seg_d(fit_curve(p, closed, smooth=2.0)) + ('Z' if closed else ''))
for p, closed in thin_extra:
    thin_paths.append(seg_d(fit_curve(p, closed, smooth=0)))

# ---------------------------------------------------------------- 6) SVG
mm = TRIM_MM / w0
tot = TRIM_MM + 2 * BLEED_MM
vb = f'{fmt(-OFF)} {fmt(-OFF)} {fmt(w0 + 2 * OFF)} {fmt(h0 + 2 * OFF)}'
sh = f' transform="translate({fmt(-OFF)} {fmt(-OFF)})"' if PB else ''
name = os.path.splitext(os.path.basename(OUT))[0]
out = [f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" '
       f'width="{fmt(tot)}mm" height="{fmt(tot)}mm" viewBox="{vb}">',
       f'<title>{name}</title>',
       f'<desc>Baskı dosyası. Kesim {fmt(TRIM_MM)}×{fmt(TRIM_MM)} mm (viewBox 0…{w0}), her kenarda '
       f'{fmt(BLEED_MM)} mm taşma payı. {E.NF} düz renk + altın kontur; gradyan, filtre, kırpma maskesi ve '
       f'gömülü resim yok. Her renk ayrı katman.</desc>']
for i, (hx, rol) in enumerate(E.FILLS):
    ps = [d for _, lab, d in regions if lab == i]
    if not ps:
        continue
    out.append(f'<g id="renk-{rol}" inkscape:groupmode="layer" inkscape:label="{rol} {hx}" fill="{hx}" '
               f'stroke="{hx}" stroke-width="0.35" stroke-linejoin="round"{sh}>')
    out += [f'<path d="{d}"/>' for d in ps]
    out.append('</g>')
out.append('<g id="pasta-dilimleri" inkscape:groupmode="layer" inkscape:label="pasta dilimleri">')
out += overlay
out.append('</g>')
out.append(f'<g id="ince-cizgiler" inkscape:groupmode="layer" inkscape:label="ince krem çizgiler" fill="none" '
           f'stroke="{E.FILLS[thin_j][0]}" stroke-width="{THIN_W}" stroke-linecap="round" stroke-linejoin="round"{sh}>')
out += [f'<path d="{d}"/>' for d in thin_paths]
out.append('</g>')
out.append(f'<g id="altin-kontur" inkscape:groupmode="layer" inkscape:label="altın kontur {GOLD_COLOR}" fill="none" '
           f'stroke="{GOLD_COLOR}" stroke-width="{GOLD_W}" stroke-linecap="round" stroke-linejoin="round"{sh}>')
out += [f'<path d="{d}"/>' for d in gold_paths]
out.append('</g></svg>')
open(OUT, 'w').write('\n'.join(out) + '\n')
print(f'{len(regions)} bölge, {len(gold_paths)} altın, {len(thin_paths)} ince çizgi, '
      f'{os.path.getsize(OUT) / 1024:.0f} KB')
