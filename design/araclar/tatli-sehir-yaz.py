"""İzlenmiş katmanları (tatli-sehir-izle.py çıktısı) design/tatli-sehir.html içindeki
<izlenmis-veri> bloğuna yazar.

Kullanım: tatli-sehir-yaz.py izli.json design/tatli-sehir.html
"""
import json, re, sys
j = json.load(open(sys.argv[1])); path = sys.argv[2]
html = open(path).read()
layers = j['layers']
ref = {'name': 'Referans renkleri', **{l['role']: l['hex'] for l in layers}}
tresor = {'name': 'Trésor — bordo & altın', 'sky': '#2e1520', 'blue': '#5b2639', 'cloud': '#7a3a52',
  'cream': '#f7f1e6', 'butter': '#ede3d2', 'peach': '#e4c376', 'peachLight': '#f1dfb6', 'pink': '#e9a8b4',
  'pinkLight': '#f3cdd4', 'coral': '#c9788a', 'raspberry': '#a32530', 'raspberryDark': '#6e2236',
  'maroon': '#3a1a28', 'yellow': '#c9a24a', 'green': '#2e4636', 'greenLight': '#5f7f5a', 'mint': '#a9c19f',
  'line': '#1f0e16'}
assert set(ref) <= set(tresor)
block = ("// <izlenmis-veri>\nconst PALETTES = {\n  referans: " + json.dumps(ref, ensure_ascii=False) +
  ",\n  tresor: " + json.dumps(tresor, ensure_ascii=False) + "\n};\n\n// [rol, potrace dönüşümü (2× ızgara), path verisi]\nconst LAYERS = [\n" +
  ',\n'.join(json.dumps([l['role'], l['transform'], l['d']]) for l in layers) + "\n];\n// </izlenmis-veri>")
new, n = re.subn(r"const PALETTES = \{.*?\n\];\n|// <izlenmis-veri>.*?// </izlenmis-veri>", lambda m: block + ('\n' if m.group(0).endswith('\n') else ''), html, count=1, flags=re.S)
assert n == 1
open(path, 'w').write(new)
print(f'{len(layers)} katman yazıldı, dosya {len(new)/1024:.0f} KB')
