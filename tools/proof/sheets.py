# Contact sheets and pairs for a review of the picture (agent proof3).   python3 -I tools/proof/sheets.py …
#   sheet <out.jpg> <dir> <pattern>            three across, 560x315 each, named, in the order of their names
#   both <out.jpg> <old sheet.jpg> <new dir> <names, by commas>   an old sheet's pictures on the left, today's on the right;
#                                              the names are the old sheet's own, in its order; '-' leaves one out
#   side <out.jpg> <a.jpg> <b.jpg> [<c.jpg> …] pictures side by side at 800 wide
import re, sys, os
from PIL import Image, ImageDraw
W, H = 560, 315
def name(im, s):
    d = ImageDraw.Draw(im); d.rectangle([0, 0, 7 * len(s) + 8, 13], fill=0); d.text((3, 1), s, fill=(255, 255, 255))
    return im
def fit(p, w=W, h=H): return Image.open(p).convert('RGB').resize((w, h), Image.LANCZOS)
def save(ims, cols, out):
    w, h = ims[0].size
    s = Image.new('RGB', (cols * w, -(-len(ims) // cols) * h))
    for i, m in enumerate(ims): s.paste(m, (i % cols * w, i // cols * h))
    s.save(out, quality=84)
how, out, *a = sys.argv[1:]
if how == 'sheet':
    fs = sorted(f for f in os.listdir(a[0]) if re.search(a[1], f) and f.endswith(('.jpg', '.png')))
    save([name(fit(f'{a[0]}/{f}'), f[:-4]) for f in fs], 3, out)
elif how == 'both':
    old = Image.open(a[0]).convert('RGB'); ims = []
    for i, n in enumerate(a[2].split(',')):
        if n.startswith('-') or not os.path.exists(f'{a[1]}/{n}.jpg'): continue
        ims += [old.crop((i % 3 * W, i // 3 * H, i % 3 * W + W, i // 3 * H + H)), name(fit(f'{a[1]}/{n}.jpg'), 'now ' + n)]
    save(ims, 4, out)
else:
    save([name(fit(p, 800, 450), os.path.basename(p)[:-4]) for p in a], min(len(a), 3), out)
