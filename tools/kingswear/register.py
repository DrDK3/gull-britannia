"""Find the shift (de, dn) that best registers a resampled sheet on today's building footprints.

  python3 -I tools/kingswear/register.py <sheet.png made with --no-overlay> e0 n0 e1 n1 px/m [range m]

Correlates the sheet's ink (darkness) with today's footprints (filled) over shifts of up to `range` metres, and prints
the best few. Run from the repository root.
"""
import json
import sys

import numpy as np
from PIL import Image, ImageDraw

path = sys.argv[1]
e0, n0, e1, n1, s = map(float, sys.argv[2:7])
R = int(sys.argv[7]) if len(sys.argv) > 7 else 40
im = np.asarray(Image.open(path).convert('L'), dtype=np.float32)
ink = 255 - im
ink -= ink.mean()
H, W = im.shape
fp = Image.new('L', (W, H), 0)
d = ImageDraw.Draw(fp)
for b in json.load(open('public/geo/features.json'))['buildings']:
    r = b['r']
    if all(p[0] < e0 or p[0] > e1 or p[1] < n0 or p[1] > n1 for p in r):
        continue
    d.polygon([((p[0] - e0) * s, (n1 - p[1]) * s) for p in r], fill=255)
f = np.asarray(fp, dtype=np.float32)
f -= f.mean()
res = []
step = max(1, int(s))
for dn in range(-R, R + 1):
    for de in range(-R, R + 1):
        # A sheet shifted by (de, dn) puts its pixel (x, y) at (x + de*s, y - dn*s).
        dx, dy = int(round(de * s)), int(round(-dn * s))
        a = ink[max(0, -dy):H - max(0, dy), max(0, -dx):W - max(0, dx)]
        b = f[max(0, dy):H - max(0, -dy), max(0, dx):W - max(0, -dx)]
        res.append((float((a * b).mean()), de, dn))
res.sort(reverse=True)
for r in res[:8]:
    print('score %.1f  de %d  dn %d' % r)
