"""Slope map from tools/grounds/ground.ts's JSON: level ground pale, steep dark, contours every 5 m in red.
python3 tools/grounds/slope.py in.json out.png [px per cell]"""
import json
import sys

from PIL import Image, ImageDraw

g = json.load(open(sys.argv[1]))
s = int(sys.argv[3]) if len(sys.argv) > 3 else 4
rows = g['rows']
ny, nx = len(rows), len(rows[0])
img = Image.new('RGB', (nx * s, ny * s))
d = ImageDraw.Draw(img)
st = g['step']
for j in range(1, ny - 1):
    for i in range(1, nx - 1):
        h = rows[j][i]
        sl = ((rows[j][i + 1] - rows[j][i - 1]) ** 2 + (rows[j + 1][i] - rows[j - 1][i]) ** 2) ** 0.5 / (2 * st)
        c = int(max(0, 255 - sl * 600))
        col = (c, c, c)
        if int(h // 5) != int(rows[j][i + 1] // 5) or int(h // 5) != int(rows[j + 1][i] // 5):
            col = (255, 0, 0)
        y = (ny - 1 - j) * s
        d.rectangle([i * s, y, i * s + s - 1, y + s - 1], fill=col)
for i in range(0, nx, max(1, int(50 / st))):
    d.text((i * s + 2, 2), str(int(g['e0'] + i * st)), fill=(0, 0, 255))
for j in range(0, ny, max(1, int(50 / st))):
    d.text((2, (ny - 1 - j) * s), str(int(g['n0'] + j * st)), fill=(0, 0, 255))
img.save(sys.argv[2])
