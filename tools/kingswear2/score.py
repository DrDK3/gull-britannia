"""Which of today's Kingswear footprints the old sheets show as buildings (docs/1967/kingswear-audit.md section 1).

  python3 -I tools/kingswear2/score.py <scratch dir>

The scratch dir holds blds.json (tools/kingswear2/dump.ts), c1960n.png (sheet.py os/britain10knatgrid 16 -60 -220 420
420 at 1.5 px/m, shift 1 1, --no-overlay) and c1904n.png (25_inch/devon2nd 18, 2 px/m, shift -1 -2, --no-overlay).
Writes score.json (per footprint: f60 hatched share on the c. 1960 sheet, f60m the same with thin lines filtered out,
f04 inked share on the 1904 sheet) and missing.json (hatched blobs with no footprint), and prints the kept footprints
from the least hatched. Nothing from the maps goes into the repository.
"""
import json, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

D = sys.argv[1]
E0, N0, E1, N1 = -60, -220, 420, 420
blds = json.load(open(D + '/blds.json'))


def load(name, s):
    a = np.asarray(Image.open(D + '/' + name).convert('RGB'), dtype=np.int16)
    return a, s


def mask_of(r, s, W, H, shrink=0):
    m = Image.new('L', (W, H), 0)
    ImageDraw.Draw(m).polygon([((p[0] - E0) * s, (N1 - p[1]) * s) for p in r], fill=255)
    if shrink:
        m = m.filter(ImageFilter.MinFilter(shrink * 2 + 1))
    return np.asarray(m) > 0


a60, s60 = load('c1960n.png', 1.5)
a04, s04 = load('c1904n.png', 2)


def hatch60(a):
    mx = a.max(axis=2); mn = a.min(axis=2)
    return (mn > 95) & (mx < 222) & (mx - mn < 32)


def ink04(a):
    return a.mean(axis=2) < 150


h60 = hatch60(a60)
i04 = ink04(a04)
H60, W60 = h60.shape
H04, W04 = i04.shape
rows = []
for b in blds:
    m = mask_of(b['r'], s60, W60, H60, 1)
    if m.sum() < 3:
        m = mask_of(b['r'], s60, W60, H60, 0)
    f60 = float(h60[m].mean()) if m.sum() else -1
    m4 = mask_of(b['r'], s04, W04, H04, 1)
    if m4.sum() < 3:
        m4 = mask_of(b['r'], s04, W04, H04, 0)
    f04 = float(i04[m4].mean()) if m4.sum() else -1
    area = 0.0
    r = b['r']
    for k in range(len(r)):
        x0, y0 = r[k]; x1, y1 = r[(k + 1) % len(r)]
        area += x0 * y1 - x1 * y0
    rows.append(dict(i=b['i'], c=[round(b['c'][0]), round(b['c'][1])], area=round(abs(area) / 2), f60=round(f60, 2), f04=round(f04, 2), gone=b['gone'], t=b['t'], b=b['b'], n=b.get('n'), cl=b.get('cl')))
json.dump(rows, open(D + '/score.json', 'w'))

# Missing: hatched blobs on the 1960 sheet not covered by any kept footprint (dilated 2 m).
fp = Image.new('L', (W60, H60), 0)
d = ImageDraw.Draw(fp)
for b in blds:
    if not b['gone']:
        d.polygon([((p[0] - E0) * s60, (N1 - p[1]) * s60) for p in b['r']], fill=255)
fpd = np.asarray(fp.filter(ImageFilter.MaxFilter(7))) > 0
hm = Image.fromarray((h60 * 255).astype(np.uint8)).filter(ImageFilter.ModeFilter(5))
hb = np.asarray(hm) > 0
from collections import deque
grid = hb & ~fpd
seen = np.zeros_like(grid)
comps = []
Hh, Ww = grid.shape
for y0 in range(Hh):
    for x0 in range(Ww):
        if grid[y0, x0] and not seen[y0, x0]:
            q = deque([(y0, x0)]); seen[y0, x0] = True; px = []
            while q:
                y, x = q.popleft(); px.append((y, x))
                for dy, dx in ((1,0),(-1,0),(0,1),(0,-1)):
                    yy, xx = y+dy, x+dx
                    if 0 <= yy < Hh and 0 <= xx < Ww and grid[yy, xx] and not seen[yy, xx]:
                        seen[yy, xx] = True; q.append((yy, xx))
            comps.append(px)
out = []
for px in comps:
    ys = np.array([p[0] for p in px]); xs = np.array([p[1] for p in px])
    if len(xs) < 25:
        continue
    e = E0 + xs.mean() / s60; n = N1 - ys.mean() / s60
    out.append(dict(c=[round(e), round(n)], m2=round(len(xs) / s60 / s60), w=round((xs.max() - xs.min()) / s60), h=round((ys.max() - ys.min()) / s60)))
json.dump(out, open(D + '/missing.json', 'w'))
print(len(rows), 'footprints;', len(out), 'unmatched hatched blobs')
for b, row in zip(blds, rows):
    m = mask_of(b['r'], s60, W60, H60, 1)
    if m.sum() < 3:
        m = mask_of(b['r'], s60, W60, H60, 0)
    row['f60m'] = round(float(hb[m].mean()), 2) if m.sum() else -1
json.dump(rows, open(D + '/score.json', 'w'))
r = [x for x in rows if not x['gone']]
r.sort(key=lambda x: x['f60m'])
for x in r:
    print(x['i'], x['c'], x['area'], 'm', x['f60m'], 'f', x['f60'], '04', x['f04'], x['t'], x['n'] or '', x['cl'] or '')
