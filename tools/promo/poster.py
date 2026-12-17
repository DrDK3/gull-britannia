#!/usr/bin/env python3
"""A still for the post: one of the film's frames, graded as the film is, with the game's name laid over it.

  python3 tools/promo/poster.py <frames dir> <shot> <frame> <out.jpg> [--plain] [--right] [--top] [--stamp=br]

The name stands on the game's ink plate at the lower left (--right, --top: the other side, the upper edge), with what
it is and where to find it under it, and the stamp on a slip of the game's paper in the corner across from it
(--stamp=tl, tr, bl, br or none). --plain gives the frame graded and nothing over it. The type, paper and colours are
the film's own (film.py).
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

from film import ACCENT, H, INK, PAPER, PAPER_LIGHT, STAMP, W, draw_text, font, grade, stamp_image, text_w


def main():
    a = sys.argv[1:]
    flags = [x for x in a if x.startswith('--')]
    a = [x for x in a if not x.startswith('--')]
    src = os.path.join(a[0], a[1], 'f_%05d.jpg' % int(a[2]))
    im = Image.open(src).convert('RGB')
    if im.size != (W, H):
        im = im.resize((W, H), Image.LANCZOS)
    pic = Image.fromarray(np.uint8(grade(np.asarray(im, np.float32))))
    if '--plain' not in flags:
        layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        fn, fs, fu = font('bold', 108), font('type', 38), font('bold', 38)
        name, what, free, where = 'GULL BRITANNIA', 'A seagull stealth comedy. Dartmouth, June 1967.', 'Free, in your browser.', 'drdk3.github.io/gull-britannia'
        tn = 5
        w = int(max(text_w(name, fn, tn), text_w(what, fs, 1), text_w(free, fs, 1) + 34 + text_w(where, fu, 1))) + 2 * 40
        h = 28 + 138 + 54 + 52 + 26
        x0 = W - 96 - w if '--right' in flags else 96
        y0 = 84 if '--top' in flags else H - 84 - h
        d.rectangle((x0, y0, x0 + w, y0 + h), fill=INK + (244,))
        d.rectangle((x0, y0, x0 + 9, y0 + h), fill=STAMP + (255,))
        draw_text(d, (x0 + 40, y0 + 28), name, fn, PAPER_LIGHT + (255,), tn)
        d.rectangle((x0 + 40, y0 + 28 + 120, x0 + w - 40, y0 + 28 + 123), fill=ACCENT + (255,))
        draw_text(d, (x0 + 40, y0 + 28 + 138), what, fs, PAPER_LIGHT + (255,), 1)
        draw_text(d, (x0 + 40, y0 + 28 + 138 + 54), free, fs, PAPER_LIGHT + (255,), 1)
        draw_text(d, (x0 + 40 + text_w(free, fs, 1) + 34, y0 + 28 + 138 + 54), where, fu, ACCENT + (255,), 1)
        pic.paste(layer, (0, 0), layer)
        at = ([f[8:] for f in flags if f.startswith('--stamp=')] or [('b' if '--top' in flags else 't') + ('l' if '--right' in flags else 'r')])[0]
        if at != 'none':
            # The stamp is red on whatever is behind it: a slip of the game's paper under it, so it reads over a roof or a tree.
            flat = stamp_image(['SECTION G', 'MOST SECRET'], 38, 18, 250)
            st = flat.rotate(-7, expand=True, resample=Image.BICUBIC)
            slip = Image.new('RGBA', flat.size, PAPER + (238,)).rotate(-7, expand=True, resample=Image.BICUBIC)
            sx = 96 if at[1] == 'l' else W - 96 - st.size[0]
            sy = 84 if at[0] == 't' else H - 84 - st.size[1]
            pic.paste(slip, (sx, sy), slip)
            pic.paste(st, (sx, sy), st)
    pic.save(a[3], quality=93)
    print(a[3], pic.size)
    return 0


if __name__ == '__main__':
    sys.exit(main())
