import sys, glob, os
import numpy as np
from PIL import Image
# glitch.py <frames root> [shot ...]: frames with a solid patch that is black in this frame only (not in the one
# before or after): whole 8x8 blocks of it (at 640 wide; scaled with the frame), four or more.
root = sys.argv[1]
only = sys.argv[2:]
L = lambda f: np.asarray(Image.open(f).convert('L'), np.int16)
for d in sorted(os.listdir(root)):
    if only and d not in only: continue
    fs = sorted(glob.glob(os.path.join(root, d, 'f_*.jpg')))
    if len(fs) < 3: continue
    out = []
    a = [L(fs[0]), L(fs[1])]
    B = max(8, a[0].shape[1] // 80)
    H, W = a[0].shape[0] // B * B, a[0].shape[1] // B * B
    for i in range(1, len(fs) - 1):
        nxt = L(fs[i + 1])
        m = (a[1] < 10) & (a[0] > 40) & (nxt > 40)
        blocks = m[:H, :W].reshape(H // B, B, W // B, B).mean(axis=(1, 3)) > 0.9
        n = int(blocks.sum())
        if n >= 4:
            ys, xs = np.nonzero(blocks)
            out.append('%d:%d@(%d,%d)' % (i, n, xs.mean() * B, ys.mean() * B))
        a = [a[1], nxt]
    print(d, len(fs), out)
