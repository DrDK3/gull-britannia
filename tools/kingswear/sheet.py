"""Resample a National Library of Scotland map layer into the game's frame, with today's data drawn over it.

  python3 -I tools/kingswear/sheet.py <layer> <zoom> e0 n0 e1 n1 <out.png> [px/m] [de dn] [--no-overlay]

<layer> is a path in the public tile bucket (os/britain10knatgrid, os/6inchsecond, 25_inch/devon2nd, ...). Tiles are
cached in $KW_TILES (default: a `tiles` folder beside the output). de, dn shift the sheet (m) to register it by eye.
Over it: today's building footprints (red), railway lines (cyan), roads (white), a 50 m grid. Nothing from the maps is
kept in the repository: run it into a scratch folder. Run from the repository root.
"""
import json
import math
import os
import sys
import urllib.request

from PIL import Image, ImageDraw

args = [a for a in sys.argv[1:] if not a.startswith('--')]
overlay = '--no-overlay' not in sys.argv
layer, z = args[0], int(args[1])
e0, n0, e1, n1 = map(float, args[2:6])
out = args[6]
s = float(args[7]) if len(args) > 7 else 1.0
sde, sdn = (float(args[8]), float(args[9])) if len(args) > 9 else (0.0, 0.0)
cache = os.environ.get('KW_TILES') or os.path.join(os.path.dirname(os.path.abspath(out)), 'tiles')

LAT0, LON0 = 50.34801, -3.57339
phi = math.radians(LAT0)
M_LAT = 111132.954 - 559.822 * math.cos(2 * phi) + 1.175 * math.cos(4 * phi)
M_LON = 111412.84 * math.cos(phi) - 93.5 * math.cos(3 * phi)


def latlon(e, n):
    return LAT0 + n / M_LAT, LON0 + e / M_LON


def tilexy(lat, lon):
    N = 2 ** z
    return (lon + 180) / 360 * N * 256, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * N * 256


tiles = {}


def tile(tx, ty):
    k = (tx, ty)
    if k in tiles:
        return tiles[k]
    p = os.path.join(cache, layer.replace('/', '_'), str(z), f'{tx}_{ty}.png')
    if not os.path.exists(p):
        os.makedirs(os.path.dirname(p), exist_ok=True)
        url = f'https://mapseries-tilesets.s3.amazonaws.com/{layer}/{z}/{tx}/{ty}.png'
        try:
            with urllib.request.urlopen(url, timeout=30) as r:
                open(p, 'wb').write(r.read())
        except Exception:
            open(p, 'wb').close()
    try:
        im = Image.open(p).convert('RGB') if os.path.getsize(p) else None
    except Exception:
        im = None
    tiles[k] = im
    return im


W, H = int((e1 - e0) * s), int((n1 - n0) * s)
img = Image.new('RGB', (W, H), (40, 40, 40))
px = img.load()
for j in range(H):
    n = n1 - (j + 0.5) / s - sdn
    for i in range(W):
        e = e0 + (i + 0.5) / s - sde
        x, y = tilexy(*latlon(e, n))
        t = tile(int(x // 256), int(y // 256))
        if t is None:
            continue
        px[i, j] = t.getpixel((int(x % 256), int(y % 256)))

if overlay:
    d = ImageDraw.Draw(img, 'RGBA')

    def P(e, n):
        return ((e - e0) * s, (n1 - n) * s)

    f = json.load(open('public/geo/features.json'))
    for b in f['buildings']:
        r = b['r']
        if all(p[0] < e0 or p[0] > e1 or p[1] < n0 or p[1] > n1 for p in r):
            continue
        d.polygon([P(*p) for p in r], outline=(255, 40, 40, 200))
    for r in json.load(open('public/geo/roads.json'))['roads']:
        d.line([P(*p) for p in r['l']], fill=(255, 255, 255, 110), width=1)
    for l in f['railway']['lines']:
        d.line([P(*p) for p in l['line']], fill=(0, 200, 255, 200), width=1)
    for x in range(int(e0 // 50 * 50), int(e1) + 1, 50):
        d.line([P(x, n0), P(x, n1)], fill=(0, 0, 255, 120))
        d.text(P(x + 2, n1 - 2), str(x), fill=(0, 0, 160))
    for y in range(int(n0 // 50 * 50), int(n1) + 1, 50):
        d.line([P(e0, y), P(e1, y)], fill=(0, 0, 255, 120))
        d.text(P(e0 + 2, y - 2), str(y), fill=(0, 0, 160))
img.save(out)
print('wrote', out, W, H)
