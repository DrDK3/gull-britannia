#!/usr/bin/env python3
"""The gull cut out of see.cjs's pictures and enlarged, side by side (agent plumage).
  sheet.py <out.jpg> <columns> <scale> <label=picture.png|label=picture.png:json> ...
  sheet.py --strip <out.jpg> <columns> <scale> <dir> <json> <pattern>
The cut is centred on her box in the run's json (named after the preset, beside the picture) and is CUT px wide (150).
"""
import json, os, re, sys
from PIL import Image, ImageDraw, ImageFont
args = sys.argv[1:]
if args[0] == '--strip':
    out, cols, scale, d, js, pat = args[1:7]
    names = sorted(k for k in json.load(open(os.path.join(d, js))) if re.search(pat, k))
    items = [(n, os.path.join(d, n + '.png'), os.path.join(d, js)) for n in names]
else:
    out, cols, scale = args[:3]
    items = []
    for a in args[3:]:
        label, p = a.split('=', 1); label = label.replace(':', ' ')
        p, _, js = p.partition(':')
        d = os.path.dirname(p)
        js = os.path.join(d, js) if js else next(os.path.join(d, f) for f in ('balanced.json', 'performance.json', 'ultra.json') if os.path.exists(os.path.join(d, f)))
        items.append((label, p, js))
cols, scale = int(cols), float(scale)
W = int(os.environ.get('CUT', 150)); H = int(os.environ.get('CUTH', round(W * 0.5)))
font = ImageFont.load_default(13)
tiles = []
for label, p, js in items:
    row = json.load(open(js)).get(os.path.basename(p)[:-4], {})
    im = Image.open(p).convert('RGB')
    b = row.get('box') or [im.width // 2, im.height // 2, 0, 0]
    k = im.width / 960 if im.width < 960 else 1
    cx, cy = b[0] + b[2] / 2, b[1] + b[3] / 2
    x = int(min(max(cx - W / 2, 0), im.width - W)); y = int(min(max(cy - H / 2, 0), im.height - H))
    t = im.crop((x, y, x + W, y + H)).resize((int(W * scale), int(H * scale)), Image.LANCZOS if scale <= 1 else Image.NEAREST if os.environ.get('HARD') else Image.BICUBIC)
    c = Image.new('RGB', (t.width, t.height + 18), 'white'); c.paste(t, (0, 18))
    ImageDraw.Draw(c).text((4, 1), label, fill='black', font=font)
    tiles.append(c)
w, h = tiles[0].size
rows = -(-len(tiles) // cols)
S = Image.new('RGB', (cols * w + 4 * (cols - 1), rows * (h + 4)), 'white')
for i, t in enumerate(tiles): S.paste(t, (i % cols * (w + 4), i // cols * (h + 4)))
S.save(out, quality=86)
print(out, S.size)
