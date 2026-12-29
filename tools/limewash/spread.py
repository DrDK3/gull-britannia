# python3 -I tools/limewash/spread.py <dir> [<dir> ...]: how far apart the town's fronts stand, from the pictures of
# FRONTS=1 SWAP=tools/limewash/fronts.js tools/cinema/frames.cjs. Needs Pillow and numpy.
# A front is a patch of one house's plain walling that looks one way, 8 pixels or more, no pixel beside another thing.
# For the picture ("seen") and for the paint with no light on it ("paint"), over the painted fronts (render, roughcast
# and stucco; not hung slate) and over all: L*, the mean, the standard deviation, how many in a hundred lie within a tenth of the mean, the
# palest and the darkest twentieth from it; and the spread of a* and b* (the hue), with how many are cool or pink.
import json
import os
import sys
from collections import deque
import numpy as np
from PIL import Image

MIN = 8


def lab(rgb):
    c = rgb / 255.0
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    m = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    x = (c @ m.T) / np.array([0.9505, 1.0, 1.089])
    f = np.where(x > 0.008856, np.cbrt(x), 7.787 * x + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def fronts(d, name):
    im = {k: np.asarray(Image.open(os.path.join(d, '%s_%s.png' % (name, k))).convert('RGB')).astype(np.int32) for k in ('view', 'id', 'paint')}
    i = im['id']
    key = np.where((i[..., 2] == 200) & (i[..., 1] >= 128) & (i[..., 0] > 0) & (i[..., 0] < 102), i[..., 0] * 256 + i[..., 1], 0)
    same = key > 0
    for ax, s in ((0, 1), (0, -1), (1, 1), (1, -1)):
        same &= np.roll(key, s, ax) == key
    key = np.where(same, key, 0)
    seen = np.zeros(key.shape, bool)
    h, w = key.shape
    out = []
    for y, x in zip(*np.nonzero(key)):
        if seen[y, x]:
            continue
        k = key[y, x]
        seen[y, x] = True
        q = deque([(y, x)])
        pts = []
        while q:
            a, b = q.popleft()
            pts.append((a, b))
            for da in range(-2, 3):  # (a sill, a pipe or a string course does not part a front)
                for db in range(-2, 3):
                    c, e = a + da, b + db
                    if 0 <= c < h and 0 <= e < w and not seen[c, e] and key[c, e] == k:
                        seen[c, e] = True
                        q.append((c, e))
        if len(pts) < MIN:
            continue
        p = np.array(pts)
        sel = (p[:, 0], p[:, 1])
        paint = (im['paint'][sel] / 255.0) ** 2
        srgb = np.where(paint <= 0.0031308, paint * 12.92, 1.055 * np.power(np.maximum(paint, 1e-6), 1 / 2.4) - 0.055) * 255
        g = int(k % 256) - 128
        out.append({'seed': int(k // 256) - 1, 'fin': g // 16, 'bear': g % 16, 'n': len(pts), 'at': [int(p[:, 1].mean()), int(p[:, 0].mean())], 'seen': lab(im['view'][sel].mean(0)).tolist(), 'paint': lab(srgb.mean(0)).tolist()})
    return out


def say(tag, fs, k):
    if len(fs) < 5:
        return
    v = np.array([f[k] for f in fs])
    L = v[:, 0]
    m = L.mean()
    lo, hi = np.percentile(L, [5, 95])
    mid = [(np.percentile(v[:, i], 84) - np.percentile(v[:, i], 16)) / 2 for i in range(3)]
    chroma = np.hypot(v[:, 1], v[:, 2])
    print('  %-14s %3d fronts  L* mean %.1f sd %.1f; within a tenth %3.0f%%; darkest twentieth %+.1f, palest %+.1f | two thirds lie within L* %.1f, a* %.1f, b* %.1f; chroma %.1f; cool or pink %2.0f%%'
          % (tag + ' ' + k, len(fs), m, L.std(), 100 * np.mean(np.abs(L - m) <= 0.1 * m), lo - m, hi - m, *mid, chroma.mean(), 100 * np.mean((v[:, 2] - np.median(v[:, 2]) < -5) | (v[:, 1] - np.median(v[:, 1]) > 3))))


for d in sys.argv[1:]:
    print(d)
    allf = {}
    for f in sorted(os.listdir(d)):
        if f.endswith('_id.png'):
            name = f[:-7]
            fs = allf[name] = fronts(d, name)
            print(' ' + name)
            painted = [x for x in fs if x['fin'] in (0, 1, 5)]
            # One way the light falls: the bearing most fronts look, with its two neighbours.
            if painted:
                b = np.bincount([x['bear'] for x in painted], minlength=16)
                top = int(np.argmax(b + np.roll(b, 1) + np.roll(b, -1)))
                say('one light', [x for x in painted if (x['bear'] - top + 1) % 16 < 3], 'seen')
            say('painted', painted, 'seen')
            say('painted', painted, 'paint')
            say('all', fs, 'seen')
    json.dump(allf, open(os.path.join(d, 'fronts.json'), 'w'))
