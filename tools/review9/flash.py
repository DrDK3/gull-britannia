# flash.py <frames root>: solid patches, black or pale, that are in one frame only (tools/promo/glitch.py finds the
# black ones; this finds pale ones too, as the cream river of the ninth review's Z-5).
import sys, glob, os
import numpy as np
from PIL import Image
root = sys.argv[1]
L = lambda f: np.asarray(Image.open(f).convert('L'), np.int16)
for d in sorted(os.listdir(root)):
    fs = sorted(glob.glob(os.path.join(root, d, 'f_*.jpg')))
    if len(fs) < 3: continue
    a, b, out = L(fs[0]), L(fs[1]), []
    for i in range(1, len(fs) - 1):
        c = L(fs[i + 1])
        for name, m in (('black', (b < 10) & (a > 40) & (c > 40)), ('pale', (b > 200) & (a < 150) & (c < 150))):
            H, W = m.shape[0] // 8 * 8, m.shape[1] // 8 * 8
            n = int((m[:H, :W].reshape(H // 8, 8, W // 8, 8).mean(axis=(1, 3)) > 0.9).sum())
            if n >= 4: out.append(f'{i}:{name}:{n}')
        a, b = b, c
    print(d, len(fs), out)
