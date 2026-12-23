"""Two runs of tools/shine/shots.cjs against each other, in numbers.
  python3 tools/shine/glints.py <before dir> <after dir> [view[:x0,y0,x1,y1] ...]
For each view (or a box in it, as shares of the picture): the mean brightness, the brightest one per cent, the share of
clipped pixels (every channel 250 or more) of each, and the share of pixels more than 24 of 255 apart. Brightness is the
display's (0 to 255, Rec. 709). Needs Pillow and NumPy."""
import os
import sys

import numpy as np
from PIL import Image

a, b, *want = sys.argv[1:]
views = want or sorted(f[:-4] for f in os.listdir(a) if f.endswith('.png') and os.path.exists(f'{b}/{f}'))


def load(d, spec):
    name, _, box = spec.partition(':')
    im = np.asarray(Image.open(f'{d}/{name}.png').convert('RGB')).astype(float)
    if box:
        x0, y0, x1, y1 = (float(v) for v in box.split(','))
        h, w = im.shape[:2]
        im = im[int(y0 * h):int(y1 * h), int(x0 * w):int(x1 * w)]
    return im


def read(im):
    lum = im @ np.array([0.2126, 0.7152, 0.0722])
    return lum.mean(), np.sort(lum.ravel())[-max(1, lum.size // 100):].mean(), 100 * (im.min(axis=2) >= 250).mean()


print(f'{"view":34} {"mean":>13} {"brightest 1%":>15} {"clipped %":>13} {">24 apart %":>12}')
for v in views:
    p, q = load(a, v), load(b, v)
    m, n = read(p), read(q)
    print(f'{v:34} {m[0]:6.1f} {n[0]:6.1f} {m[1]:8.1f} {n[1]:6.1f} {m[2]:7.2f} {n[2]:5.2f} {100 * (np.abs(p - q).max(axis=2) > 24).mean():10.2f}')
