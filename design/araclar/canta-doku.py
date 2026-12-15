"""
Carrier bag textures: a bag's print without its knife lines, cropped to one piece's knife outline.

    python3 -P design/araclar/canta-doku.py <bag.pdf> <fogra39.icc> <work dir> <out.jpg> [palais | ortak]

palais (the default): TRESOR-02-VOTRE-PALAIS-CANTA-LOGO-ORANI-DUZELTILMIS.pdf, as private/ambalaj/palais-canta-dis.jpg.
ortak: TRESOR-03-ORTAK-CANTA-ROZETLER-ESIT-DAIRE.pdf, as private/ambalaj/ortak-canta-dis.jpg.

The knife has no layer to hide: its strokes (cuts 0 1 1 0, creases .75 0 .75 0, guides 1 0 1 0, CMYK) are dropped
from the page's artwork stream (the Artwork XObject, or the page's own contents). Drawn as CMYK with -O 0 (the
spot colours overprint) at 180 dpi, turned into sRGB through FOGRA39.
"""
import re, subprocess, sys
pdf, icc, work, out = sys.argv[1:5]
bag = sys.argv[5] if len(sys.argv) > 5 else 'palais'
source = 'pages/1/Resources/XObject/Artwork' if bag == 'palais' else 'pages/1/Contents'
DIE = {'0 1 1 0', '0.75 0 0.75 0', '1 0 1 0'}
art = subprocess.run(['mutool', 'show', '-b', pdf, source], capture_output=True, check=True).stdout.decode('latin-1')
lines, stack, die, dropped = [], [], False, 0
for line in art.split('\n'):
    t = line.strip()
    if t == 'q': stack.append(die)
    elif t == 'Q': die = stack.pop() if stack else False
    m = re.fullmatch(r'([\d.\-]+ [\d.\-]+ [\d.\-]+ [\d.\-]+) K', t)
    if m: die = m.group(1) in DIE
    elif t.endswith((' SCN', ' CS', ' RG', ' G')): die = False
    if die and t in ('S', 's'): line = 'n'; dropped += 1
    lines.append(line)
print('knife strokes dropped', dropped)
open(f'{work}/art.txt', 'w', encoding='latin-1').write('\n'.join(lines))
open(f'{work}/swap.js', 'w').write(f'''var doc = new PDFDocument({pdf!r});
doc.findPage(0).{'get("Resources").get("XObject").get("Artwork")' if bag == 'palais' else 'get("Contents")'}.writeStream(readFile({work + "/art.txt"!r}));
doc.save({work + "/nodie.pdf"!r});''')
subprocess.run(['mutool', 'run', f'{work}/swap.js'], check=True)
subprocess.run(['mutool', 'draw', '-q', '-O', '0', '-c', 'cmyk', '-r', '180', '-o', f'{work}/dis.pam', f'{work}/nodie.pdf', '1'], check=True)
# One piece's knife outline, device points (y down).
x0, y0, x1, y1 = {'palais': (26.78, 26.07, 1614.19, 1400.87), 'ortak': (33.504, 20.532, 2016.339, 1664.627)}[bag]
DS = 180 / 72
crop = f'{round((x1 - x0) * DS)}x{round((y1 - y0) * DS)}+{round(x0 * DS)}+{round(y0 * DS)}'
subprocess.run(['magick', f'{work}/dis.pam', '-crop', crop, '+repage', '-profile', icc, '-profile',
                '/System/Library/ColorSync/Profiles/sRGB Profile.icc', '-strip', '-quality', '88', out], check=True)
