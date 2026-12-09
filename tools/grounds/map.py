"""Top-down map of an area: the drape, building footprints, roads and a 50 m grid with labels.

python3 tools/grounds/map.py e0 n0 e1 n1 out.png [scale px/m]   (run from the repository root)
"""
import json
import sys

from PIL import Image, ImageDraw

e0, n0, e1, n1 = map(float, sys.argv[1:5])
out = sys.argv[5]
s = float(sys.argv[6]) if len(sys.argv) > 6 else 1.5
m = json.load(open('public/geo/manifest.json'))['drape']
dr = Image.open('public/geo/drape.jpg').convert('RGB')
W, H = int((e1 - e0) * s), int((n1 - n0) * s)
cx0 = (e0 - m['e0']) / m['cell']
cx1 = (e1 - m['e0']) / m['cell']
cy0 = m['ny'] - (n1 - m['n0']) / m['cell']
cy1 = m['ny'] - (n0 - m['n0']) / m['cell']
img = dr.crop((cx0, cy0, cx1, cy1)).resize((W, H), Image.NEAREST)
d = ImageDraw.Draw(img)


def P(e, n):
    return ((e - e0) * s, (n1 - n) * s)


f = json.load(open('public/geo/features.json'))
for b in f['buildings']:
    r = b['r']
    if all(p[0] < e0 or p[0] > e1 or p[1] < n0 or p[1] > n1 for p in r):
        continue
    d.polygon([P(*p) for p in r], outline=(255, 80, 80))
col = {'f': (255, 255, 0), 'v': (0, 255, 255), 'r': (255, 255, 255), 'u': (255, 255, 255), 't': (255, 160, 0),
       's': (255, 160, 0), 'p': (255, 0, 255), 'w': (200, 200, 255), 'x': (255, 255, 0), 'l': (255, 255, 255)}
for r in json.load(open('public/geo/roads.json'))['roads']:
    d.line([P(*p) for p in r['l']], fill=col.get(r['c'], (128, 128, 128)), width=1)
for x in range(int(e0 // 50 * 50), int(e1) + 1, 50):
    d.line([P(x, n0), P(x, n1)], fill=(0, 0, 255) if x % 100 == 0 else (90, 90, 200))
    if x % 100 == 0:
        d.text(P(x + 2, n1 - 2), str(x), fill=(255, 255, 255))
for y in range(int(n0 // 50 * 50), int(n1) + 1, 50):
    d.line([P(e0, y), P(e1, y)], fill=(0, 0, 255) if y % 100 == 0 else (90, 90, 200))
    if y % 100 == 0:
        d.text(P(e0 + 2, y - 2), str(y), fill=(255, 255, 255))
for extra in sys.argv[7:]:
    # e,n,label markers
    e, n, lab = extra.split(',')
    x, y = P(float(e), float(n))
    d.ellipse([x - 3, y - 3, x + 3, y + 3], outline=(255, 0, 255))
    d.text((x + 4, y), lab, fill=(255, 0, 255))
img.save(out)
