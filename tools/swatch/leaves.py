"""The leaf atlas: sprigs laid out of single photographed leaves, on a sheet of 4 by 4 cells.

    python3 -I tools/swatch/leaves.py <folder of the maps as fetched> <atlas.webp>

The library has no British broadleaf, so each sprig is the nearest leaf it has, set on the twig in the way the
tree sets its own (opposite pairs, two ranks, a rosette at the tip, a feather of leaflets). The leaves' surfaces
and outlines are photographs; the twigs are plain strokes in a twig's colour. Every sprig stands upright with its
stem at the middle of its cell's foot. The file is one opaque picture, 1024 by 2048: the colour above, the cut-out
below as a grey, because a browser's canvas spoils the colour under a clear texel (the leaf's own colour is carried
well past its edge here, so no far copy of the sheet has a pale rim).
"""
import math
import os
import sys

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from relief import blur  # noqa: E402

CELL = 256
S = 2  # drawn at twice the size, then halved
W = CELL * S
FIT = 0.93  # every sprig a little smaller than its cell

# (box in the map, foot of the leaf, tip of the leaf); `open`, the brush that takes the maps' stray strips off.
SRC = {
    'shrub_01': (9, [((445, 10, 705, 385), (600, 370), (575, 15)), ((205, 415, 485, 775), (365, 770), (342, 420)),
                     ((725, 400, 950, 735), (833, 722), (878, 403)), ((760, 130, 905, 340), (842, 330), (805, 133)),
                     ((590, 725, 680, 897), (632, 893), (650, 727))]),
    'shrub_03': (9, [((30, 318, 318, 635), (182, 625), (168, 320)), ((488, 618, 768, 920), (634, 912), (602, 620)),
                     ((325, 122, 522, 358), (432, 350), (388, 125)), ((472, 388, 605, 567), (545, 565), (535, 390))]),
    'shrub_04': (5, [((238, 655, 338, 940), (308, 935), (293, 657)), ((383, 715, 492, 948), (463, 943), (430, 717)),
                     ((562, 700, 652, 900), (628, 895), (590, 703)), ((538, 78, 628, 330), (585, 326), (560, 80)),
                     ((135, 100, 230, 327), (138, 322), (220, 103))]),
    'nettle_plant': (11, [((375, 640, 600, 858), (497, 852), (500, 642)), ((15, 60, 186, 255), (182, 150), (20, 160)),
                          ((20, 570, 208, 740), (198, 650), (22, 640)), ((345, 155, 548, 352), (540, 228), (352, 312)),
                          ((510, 385, 672, 592), (556, 395), (628, 588)), ((30, 765, 148, 918), (142, 848), (32, 838))]),
    'tree_small_02': (39, [((40, 40, 200, 155), (186, 128), (64, 72)), ((20, 180, 185, 298), (178, 205), (32, 278)),
                           ((55, 318, 212, 428), (206, 345), (66, 402)), ((240, 415, 420, 518), (412, 470), (250, 458)),
                           ((258, 538, 424, 648), (418, 570), (268, 602)), ((38, 602, 200, 712), (192, 628), (48, 694)),
                           ((72, 738, 226, 846), (220, 768), (80, 818)), ((282, 895, 445, 1002), (438, 940), (292, 964))]),
    'celandine_01': (13, [((28, 12, 220, 236), (126, 188), (140, 14)), ((442, 45, 612, 236), (520, 190), (530, 46)),
                          ((768, 130, 978, 356), (866, 278), (880, 132)), ((190, 478, 355, 632), (283, 535), (222, 602))]),
    'island_tree_01': (9, [((15, 20, 150, 410), (100, 402), (90, 22)), ((168, 20, 346, 402), (285, 396), (283, 22)),
                           ((530, 50, 665, 372), (612, 366), (612, 52)), ((222, 590, 366, 1006), (322, 1002), (288, 592))]),
    'searsia_lucida': (5, [((55, 78, 196, 216), (182, 210), (62, 82)), ((228, 74, 344, 174), (338, 78), (232, 170)),
                           ((284, 138, 456, 246), (446, 142), (290, 238)), ((514, 28, 602, 207), (577, 30), (530, 203)),
                           ((185, 237, 332, 405), (306, 400), (190, 240)), ((370, 234, 512, 387), (506, 250), (376, 382))]),
    'fern_02': (1, [((82, 110, 242, 975), (172, 972), (183, 112)), ((318, 22, 472, 796), (392, 772), (378, 25)),
                    ((555, 25, 676, 512), (620, 508), (618, 27)), ((520, 520, 646, 994), (590, 990), (585, 522)),
                    ((728, 110, 862, 920), (850, 916), (798, 112))]),
    'pine_tree_01': (0, [((36, 30, 228, 452), (140, 452), (133, 40)), ((665, 345, 962, 532), (668, 485), (957, 430))]),
    'grass_medium_01': (1, [((203, 764, 480, 892), (330, 891), (330, 764)), ((250, 912, 512, 1004), (380, 1003), (380, 912)),
                            ((585, 894, 800, 1016), (690, 1015), (690, 894)), ((25, 885, 206, 1000), (98, 999), (98, 885))]),
    'grass_medium_02': (1, [((372, 235, 426, 746), (381, 742), (400, 238)), ((932, 20, 1006, 1023), (968, 1015), (950, 24)),
                            ((684, 176, 758, 916), (705, 912), (706, 220))]),
}

TWIG = (92, 78, 60)
GREEN = (96, 112, 62)


def round_brush(mask, r, over):
    """A mask worn away (`over` near 1) or grown (near 0) by a round brush; outside the picture is clear."""
    m = np.pad(np.asarray(mask) > 127, int(r) + 2).astype(np.float64)
    y, x = (np.minimum(np.arange(n), n - np.arange(n)) for n in m.shape)
    disc = (np.hypot(x[None, :], y[:, None]) <= r).astype(np.float64)
    share = np.fft.irfft2(np.fft.rfft2(m) * np.fft.rfft2(disc), m.shape) / disc.sum()
    k = int(r) + 2
    return Image.fromarray(((share > over)[k:-k, k:-k] * 255).astype(np.uint8)).copy()  # a copy: the fill needs to write on it


def nearest(mask, p):
    """The marked pixel nearest to p."""
    k = np.argwhere(np.asarray(mask) > 127)
    y, x = k[((k - np.array((p[1], p[0]))) ** 2).sum(1).argmin()]
    return int(x), int(y)


class Leaves:
    def __init__(self, folder):
        self.folder = folder
        self.done = {}

    def leaf(self, src, i):
        """One leaf cut out: colour and alpha as arrays, premultiplied, with its foot and tip in its own box."""
        if (src, i) in self.done:
            return self.done[src, i]
        brush, boxes = SRC[src]
        d = os.path.join(self.folder, src)
        pick = lambda word: os.path.join(d, next(f for f in sorted(os.listdir(d)) if word in f and f.endswith('.jpg')))
        box, foot, tip = boxes[i]
        c = Image.open(pick('diff')).convert('RGB').crop(box)
        a = Image.open(pick('alpha')).convert('L').crop(box)
        if brush == 0:  # a spray of needles: whatever hangs together with its stem
            hard = a.point(lambda v: 255 if v > 90 else 0)
            ImageDraw.floodfill(hard, nearest(hard, (foot[0] - box[0], foot[1] - box[1])), 128)
            a = ImageChops.multiply(a, hard.point(lambda v: 255 if v == 128 else 0).filter(ImageFilter.MaxFilter(3)))
        if brush > 1:  # what the brush cannot get into is a strip of the map's own, not leaf
            hard = a.point(lambda v: 255 if v > 110 else 0)
            kept = round_brush(hard, brush / 2, 0.985)
            seed = kept.getbbox()
            ImageDraw.floodfill(kept, nearest(kept, ((seed[0] + seed[2]) // 2, (seed[1] + seed[3]) // 2)), 128)
            kept = round_brush(kept.point(lambda v: 255 if v == 128 else 0), brush / 2 + 1.5, 0.0005)
            a = ImageChops.multiply(a, kept.filter(ImageFilter.GaussianBlur(0.8)))
        out = (np.asarray(c, dtype=np.float32) / 255, np.asarray(a, dtype=np.float32) / 255,
               (foot[0] - box[0], foot[1] - box[1]), (tip[0] - box[0], tip[1] - box[1]))
        self.done[src, i] = out
        return out


class Cell:
    """One sprig at twice its size: x across from the middle, y up from the foot, both in parts of the cell."""

    def __init__(self, leaves):
        self.leaves = leaves
        self.rgb = np.zeros((W, W, 3), np.float32)
        self.a = np.zeros((W, W), np.float32)
        self.k = 0

    def over(self, c, a):
        self.rgb = c * a[..., None] + self.rgb * (1 - a[..., None])
        self.a = a + self.a * (1 - a)

    def px(self, x, y):
        return (0.5 + x * FIT) * W, (1 - y * FIT) * W

    def twig(self, pts, wide=0.012, colour=TWIG):
        m = Image.new('L', (W, W))
        d = ImageDraw.Draw(m)
        p = [self.px(*q) for q in pts]
        for i in range(len(p) - 1):
            r = max(1.5, wide * W * (1 - 0.6 * i / len(p)))
            d.line([p[i], p[i + 1]], fill=255, width=int(round(r)))
        m = m.filter(ImageFilter.GaussianBlur(0.7))
        self.over(np.ones((W, W, 3), np.float32) * np.array(colour, np.float32) / 255, np.asarray(m, np.float32) / 255)

    def leaf(self, src, i, x, y, turn, long, wide=1.0, light=None):
        """A leaf with its foot at (x, y), `turn` degrees clockwise from upright, `long` from foot to tip."""
        c, a, foot, tip = self.leaves.leaf(src, i)
        self.k += 1
        # No two leaves on a sprig have quite the same light (a fixed run of five, not a draw).
        light = light if light is not None else (1.0, 0.8, 1.12, 0.92, 0.72)[self.k % 5]
        vx, vy = tip[0] - foot[0], tip[1] - foot[1]
        size = math.hypot(vx, vy)
        k = long * FIT * W / size
        ux, uy = vx / size, vy / size  # along the leaf in its map
        t = math.radians(turn)
        dx, dy = math.sin(t), -math.cos(t)  # along it in the cell
        X, Y = self.px(x, y)
        n = max(1, int(1 / k))  # the map is averaged down first, so nothing is stepped over
        if n > 1:
            h, w = (a.shape[0] // n) * n, (a.shape[1] // n) * n
            pa = a[:h, :w]
            pc = c[:h, :w] * pa[..., None]
            pa = pa.reshape(h // n, n, w // n, n).mean((1, 3))
            pc = pc.reshape(h // n, n, w // n, n, 3).mean((1, 3))
        else:
            pa, pc = a, c * a[..., None]
        yy, xx = np.mgrid[0:W, 0:W].astype(np.float32)
        along = ((xx - X) * dx + (yy - Y) * dy) / k
        across = ((xx - X) * -dy + (yy - Y) * dx) / (k * wide)
        sx = (foot[0] + along * ux - across * uy) / n - 0.5
        sy = (foot[1] + along * uy + across * ux) / n - 0.5
        x0, y0 = np.floor(sx).astype(int), np.floor(sy).astype(int)
        fx, fy = sx - x0, sy - y0
        got_a = np.zeros((W, W), np.float32)
        got_c = np.zeros((W, W, 3), np.float32)
        for oy in (0, 1):
            for ox in (0, 1):
                w = (fx if ox else 1 - fx) * (fy if oy else 1 - fy)
                xi, yi = x0 + ox, y0 + oy
                ok = (xi >= 0) & (yi >= 0) & (xi < pa.shape[1]) & (yi < pa.shape[0])
                xi, yi = np.where(ok, xi, 0), np.where(ok, yi, 0)
                got_a += w * pa[yi, xi] * ok
                got_c += (w * ok)[..., None] * pc[yi, xi]
        c1 = got_c / np.maximum(got_a, 1e-4)[..., None]
        shade = 0.82 + 0.18 * np.clip(along / size, 0, 1)  # darker where the leaves crowd the twig
        self.over(np.clip(c1 * light * shade[..., None], 0, 1), np.clip(got_a, 0, 1))


def pairs(c, src, ids, n, long, spread, y0=0.12, y1=0.82, opposite=True, wide=1.0, tip=True, bend=0.0):
    """A straight sprig: leaves in opposite pairs, or turn about, growing smaller to the tip."""
    at = lambda f: (bend * math.sin(f * 2.4), y0 + (y1 - y0) * f)
    c.twig([(0, 0)] + [at(i / 8) for i in range(9)])
    for i in range(n):
        f = i / n
        for s in ((-1, 1) if opposite else ((-1, 1)[i % 2],)):
            x, y = at(f)
            c.leaf(src, ids[(i * 2 + (s > 0)) % len(ids)], x, y, s * (spread - 22 * f) + (5 if i % 3 == 0 else -4),
                   long * (1 - 0.32 * abs(f - 0.35)), wide)
    if tip:
        c.leaf(src, ids[0], *at(1), 4, long * 0.85, wide)


def sycamore(c):
    pairs(c, 'nettle_plant', [0, 1, 3, 2], 3, 0.42, 68, 0.14, 0.60)


def oak(c):
    c.twig([(0, 0), (0.01, 0.25), (-0.02, 0.5), (0.0, 0.62)], 0.016)
    for x, y, t, i, k in ((0, .16, -62, 0, .34), (0, .2, 58, 1, .33), (0, .34, -48, 2, .34), (0, .38, 52, 3, .34),
                          (0, .52, -78, 1, .36), (0, .52, 80, 0, .36), (0, .58, -40, 3, .38), (0, .58, 42, 2, .38), (0, .6, 2, 1, .38)):
        c.leaf('shrub_04', i, x, y, t, k, 1.25)


def ash(c):
    pairs(c, 'island_tree_01', [0, 2, 1, 0], 5, 0.30, 62, 0.16, 0.70, wide=0.86)


def beech(c):
    c.twig([(0, 0), (0.02, 0.3), (-0.02, 0.62), (0.0, 0.8)], 0.012)
    c.twig([(0.01, 0.2), (0.2, 0.42)], 0.008)
    for i, (x, y, t, k) in enumerate(((.01, .1, -68, .30), (.05, .24, 96, .26), (.1, .3, -8, .22), (.15, .37, 84, .26), (.2, .42, 40, .28), (.015, .3, -72, .32),
                                      (.0, .42, 58, .30), (-.01, .52, -64, .31), (-.015, .62, 50, .29), (-.01, .7, -44, .28), (0, .76, 8, .26))):
        c.leaf('tree_small_02', (2, 3, 4, 7, 5)[i % 5], x, y, t, k)


def elm(c):
    pairs(c, 'shrub_01', [1, 0, 2, 3], 7, 0.30, 66, 0.10, 0.74, opposite=False, bend=0.03)
    for i, (x, y, t) in enumerate(((0.01, .16, 72), (.02, .4, 60), (.01, .6, -56))):
        c.leaf('shrub_01', (3, 1, 0)[i], x, y, t, 0.26)


def hawthorn(c):
    c.twig([(0, 0), (-0.03, 0.3), (0.03, 0.6), (0.0, 0.84)], 0.018)
    c.twig([(-0.02, 0.22), (-0.24, 0.46)], 0.01)
    c.twig([(0.01, 0.42), (0.24, 0.64)], 0.01)
    ends = ((-.24, .46), (.24, .64), (0, .84), (-.02, .2), (.02, .52), (-.12, .34), (.13, .54), (.01, .68))
    for i, (x, y) in enumerate(ends):
        for j, t in enumerate((-95, 85, -35, 38, 0)):
            c.leaf('nettle_plant', (i + j) % 6, x, y, t + (i * 23) % 40 - 20, 0.135 + 0.02 * (j % 2))


def blackthorn(c):
    c.twig([(0, 0), (0.02, 0.3), (-0.02, 0.6), (0.02, 0.9)], 0.018, (58, 50, 46))
    c.twig([(0.01, 0.2), (0.25, 0.4)], 0.01, (58, 50, 46))
    c.twig([(-0.0, 0.42), (-0.26, 0.62)], 0.01, (58, 50, 46))
    for i, (x, y) in enumerate(((.25, .4), (-.26, .62), (.02, .88), (.12, .29), (-.13, .52), (.015, .14), (.01, .36), (-.02, .6), (0, .74))):
        for j, t in enumerate((-80, 78, -25, 30)):
            c.leaf('searsia_lucida', (i + j) % 6, x, y, t + (i * 31) % 36 - 18, 0.15, 0.8)


def hazel(c):
    pairs(c, 'shrub_03', [1, 0, 2, 3], 5, 0.38, 70, 0.12, 0.62, opposite=False, bend=0.03)


def bramble(c):
    c.twig([(0, 0), (-0.04, 0.3), (-0.02, 0.6), (0.06, 0.82)], 0.016, (112, 74, 66))
    for i, (x, y, tx, ty) in enumerate(((-.02, .14, .19, .26), (-.04, .34, -.2, .42), (-.02, .56, .2, .62), (.06, .82, .04, .84))):
        c.twig([(x, y), (tx, ty)], 0.007, GREEN)
        s = 1 if tx > x else -1
        for t, k in ((-78, .19), (78, .19), (0, .24)):
            c.leaf('shrub_01', (i + (t > 0) + 1) % 4, tx, ty, t + s * (28 if i < 3 else 0), k * (0.8 if i == 3 else 1), 1.05)


def ivy(c):
    c.twig([(0, 0), (0.05, 0.25), (-0.05, 0.5), (0.03, 0.75), (0, 0.88)], 0.012)
    for i, (x, y, tx, ty) in enumerate(((.02, .08, -.12, .14), (.04, .2, .17, .22), (.0, .34, -.17, .36), (-.05, .48, .1, .46),
                                        (-.03, .58, -.18, .6), (.02, .7, .15, .68), (.0, .84, -.07, .82), (.0, .86, .06, .87))):
        c.twig([(x, y), (tx, ty)], 0.006, GREEN)
        c.leaf('celandine_01', (1, 2, 0, 3)[i % 4], tx, ty, math.copysign(74 - 5 * i, tx), 0.2 - 0.007 * i, 1.0)


def pine(c):
    c.twig([(0, 0), (0, 0.3)], 0.02)
    for x, y, t, i, k in ((0, .2, -58, 0, .5), (0, .2, 58, 1, .5), (0, .28, -26, 1, .6), (0, .28, 30, 0, .6), (0, .3, 0, 0, .68)):
        c.leaf('pine_tree_01', i, x, y, t, k, 1.15)


def yew(c):
    c.twig([(0, 0), (0, 0.4)], 0.014)
    for x, y, t, i, k in ((0, .06, -52, 3, .44), (0, .12, 54, 2, .44), (0, .26, -46, 2, .42), (0, .32, 46, 3, .42), (0, .2, 0, 3, .78)):
        c.leaf('fern_02', i, x, y, t, k, 1.0, light=(0.62, 0.7, 0.66)[c.k % 3])


def cypress(c):
    c.twig([(0, 0), (0, 0.5)], 0.014)
    for i in range(6):
        for s in (-1, 1):
            c.leaf('fern_02', (1, 4)[i % 2], 0, .06 + .1 * i, s * (50 - 4 * i), .42 - .025 * i, 1.0, light=(0.7, 0.78, 0.66)[c.k % 3])
    c.leaf('fern_02', 1, 0, .5, 0, .48, 1.0, light=0.78)


def palm(c):
    for j, t in enumerate((-96, 94, -78, 74, -60, 58, -44, 42, -29, 27, -15, 13, -2)):
        c.leaf('grass_medium_02', (0, 1, 0, 2)[j % 4], 0, 0.42, t, 0.47 + 0.05 * (abs(t) < 50), 1.0)
    c.twig([(0, 0), (0, 0.43)], 0.03, (104, 90, 70))


def grass(c):
    for x, i, k in ((-.22, 0, .42), (.2, 0, .40), (-.02, 2, .62), (-.25, 3, .5), (.26, 1, .36), (.05, 0, .52)):
        c.leaf('grass_medium_01', i, x, 0.0, 0, k)


def bracken(c):
    for x, y, t, i, k in ((0, .0, -48, 0, .62), (0, .0, 50, 4, .62), (0, .0, -24, 1, .84), (0, .0, 26, 0, .82), (0, .0, 1, 4, .94)):
        c.leaf('fern_02', i, x, y, t, k, 1.35)


# Cell by cell from the top left. The gains bring a leaf to the June green of what it stands for (red, green, blue).
SPRIGS = [
    ('sycamore', sycamore, (1.15, 1.12, 1.0)), ('oak', oak, (0.86, 0.98, 0.72)), ('ash', ash, (0.95, 1.12, 1.0)), ('beech', beech, (1.3, 1.12, 0.85)),
    ('elm', elm, (0.95, 0.88, 0.95)), ('hawthorn', hawthorn, (1.15, 1.15, 1.0)), ('blackthorn', blackthorn, (0.78, 0.82, 0.72)), ('hazel', hazel, (0.8, 0.96, 1.15)),
    ('bramble', bramble, (0.8, 0.76, 0.9)), ('ivy', ivy, (0.92, 0.9, 1.1)), ('pine', pine, (0.95, 1.12, 0.92)), ('yew', yew, (0.95, 1.0, 1.0)),
    ('cypress', cypress, (0.95, 1.08, 1.05)), ('palm', palm, (0.85, 0.95, 0.8)), ('grass', grass, (1.1, 1.12, 1.0)), ('bracken', bracken, (1.05, 1.1, 1.0)),
]


def atlas(folder):
    """The sheet: colour (carried past the leaves' edges) and cut-out, 1024 by 1024 each."""
    bag = Leaves(folder)
    rgb = np.zeros((CELL * 4, CELL * 4, 3), np.float32)
    cut = np.zeros((CELL * 4, CELL * 4), np.float32)
    for n, (_, draw, gain) in enumerate(SPRIGS):
        c = Cell(bag)
        draw(c)
        half = lambda m: m.reshape(CELL, S, CELL, S, *m.shape[2:]).mean((1, 3))
        a, p = half(c.a), half(c.rgb)
        # Clear all round but at the foot, or a small copy bleeds into its neighbour.
        edge = np.minimum(np.arange(CELL), np.arange(CELL)[::-1])
        a = a * np.clip((edge - 2) / 3, 0, 1)[None, :] * np.clip((np.arange(CELL) - 2) / 3, 0, 1)[:, None]
        col, w = p.copy(), half(c.a).copy()
        for r in (1, 2, 4, 8, 16, 32, 64):  # carry the colour outwards, ring by ring
            bw = np.clip(blur(w, r), 0, 1)
            bc = np.clip(np.stack([blur(col[..., k], r) for k in range(3)], -1), 0, 1)
            need = np.clip(1 - w, 0, 1)
            col, w = col + bc * need[..., None], w + bw * need
        col = col / np.maximum(w, 1e-5)[..., None]
        mean = (p.reshape(-1, 3).sum(0) / half(c.a).sum())
        col = np.where(w[..., None] > 1e-3, col, mean)
        y, x = n // 4 * CELL, n % 4 * CELL
        rgb[y:y + CELL, x:x + CELL] = np.clip(col * np.array(gain, np.float32), 0, 1)
        cut[y:y + CELL, x:x + CELL] = a
    return rgb, cut


if __name__ == '__main__':
    colour, cutout = atlas(sys.argv[1])
    both = np.vstack([colour, np.repeat(cutout[..., None], 3, -1)])
    im = Image.fromarray((np.clip(both, 0, 1) * 255).round().astype(np.uint8))
    im.save(sys.argv[2], 'WEBP', quality=86, method=6)
    print(os.path.getsize(sys.argv[2]), 'bytes')
    for n, (name, _, _) in enumerate(SPRIGS):
        q = cutout[n // 4 * CELL:(n // 4 + 1) * CELL, n % 4 * CELL:(n % 4 + 1) * CELL] > 0.5
        print(name, 'covers', round(float(q.mean()), 3))
