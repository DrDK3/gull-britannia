"""How far the gull stands out from the picture round it, in the frames shoot.cjs wrote (agent skies, O-131 part 5c).
   python3 tools/night6/contrast.py <dir> today,dusk,moon,dark
The bird is where _mark differs from _none; the ring is 4 to 24 pixels round it. Lightness is CIE L* (0 to 100) of what
is on the screen. Given: the difference of the two means (+ a pale bird), and of the bird's lightest quarter."""
import sys, glob, os
import numpy as np
from PIL import Image, ImageFilter
d, nights = sys.argv[1], sys.argv[2].split(',')
px = lambda p: np.asarray(Image.open(p).convert('RGB')).astype(float) / 255
def light(a):
    y = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4) @ [0.2126, 0.7152, 0.0722]
    return np.where(y > 0.008856, 116 * np.cbrt(y) - 16, 903.3 * y)
grow = lambda m, r: np.asarray(Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.MaxFilter(2 * r + 1))) > 0
print('stop'.ljust(18), 'pixels', *(n.rjust(16) for n in nights))
least = {n: (1e9, '') for n in nights}
for f in sorted(glob.glob(d + '/*_mark.png')):
    stop = os.path.basename(f)[:-9]
    bird = np.abs(px(f) - px(f'{d}/{stop}_none.png')).max(axis=2) > 0.12
    if bird.sum() < 20: print(stop, 'no gull'); continue
    ring = grow(bird, 24) & ~grow(bird, 4)
    row = []
    for n in nights:
        p = f'{d}/{stop}_{n}.png'
        if not os.path.exists(p): row.append('-'); continue
        L = light(px(p)); b, r = L[bird], L[ring].mean()
        c = b.mean() - r; top = np.sort(b)[-len(b) // 4:].mean() - r
        row.append(f'{c:+.1f} ({top:+.1f})')
        if abs(c) < least[n][0]: least[n] = (abs(c), stop)
    print(stop.ljust(18), str(int(bird.sum())).rjust(6), *(x.rjust(16) for x in row))
print('least', {n: (round(v[0], 1), v[1]) for n, v in least.items()})
