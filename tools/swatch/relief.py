"""What tools/swatch/ground.py does to one photographed ground: a colour map and a displacement map in,
a height (0 to 1) and a tone (mean a half) out, both seamless, 512 by 512, rows from the north.

Every step reads round the edges, because the maps repeat. Run with `python3 -I`: the maps are material
from outside, read as pictures and nothing else.
"""
import numpy as np
from PIL import Image

N = 512
OVERLAP = 96


def grey(path):
    """A colour map's lightness, 0 to 1 (Rec. 709 weights on the values as stored)."""
    a = np.asarray(Image.open(path).convert('RGB'), dtype=np.float64) / 255
    return a @ np.array([0.2126, 0.7152, 0.0722])


def height(path):
    """A displacement map as numbers: 16 bits where the file has them, the first channel of a colour one."""
    im = Image.open(path)
    a = np.asarray(im if im.mode.startswith('I') or im.mode == 'L' else im.convert('RGB').getchannel(0), dtype=np.float64)
    return (a - a.min()) / (a.max() - a.min())


def blur(a, sigma):
    """A Gaussian blur of `sigma` texels that wraps round the edges."""
    fy = np.fft.fftfreq(a.shape[0])[:, None]
    fx = np.fft.rfftfreq(a.shape[1])[None, :]
    return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * (np.pi * sigma) ** 2 * (fx * fx + fy * fy)), a.shape)


def halve(a):
    """1024 to 512: each texel the mean of four (no filter reaches over an edge)."""
    return (a[0::2, 0::2] + a[1::2, 0::2] + a[0::2, 1::2] + a[1::2, 1::2]) / 4


def _cut(err, soft):
    """The cheapest way down an overlap (rows, OVERLAP), as a weight from 0 to 1 across it."""
    cost = err.copy()
    for y in range(1, len(cost)):
        p = np.pad(cost[y - 1], 1, constant_values=np.inf)
        cost[y] += np.minimum(np.minimum(p[:-2], p[1:-1]), p[2:])
    x = int(np.argmin(cost[-1]))
    way = [x]
    for y in range(len(cost) - 2, -1, -1):
        lo = max(0, x - 1)
        x = lo + int(np.argmin(cost[y, lo:x + 2]))
        way.append(x)
    way = np.array(way[::-1])[:, None]
    return np.clip((np.arange(err.shape[1])[None, :] - way) / soft + 0.5, 0, 1)


def _join(maps):
    """Maps of width N + OVERLAP made to repeat across: the far end is laid over the near one along the
    way where the two differ least (so a stone is taken whole from one side or the other, not ghosted)."""
    err = sum(((m[:, N:] - m[:, :OVERLAP]) / m.std()) ** 2 for m in maps)
    w = _cut(err, 3.0)
    out = []
    for m in maps:
        o = m[:, :N].copy()
        o[:, :OVERLAP] = m[:, N:] * (1 - w) + m[:, :OVERLAP] * w
        out.append(o)
    return out


def crop(maps, at):
    """A piece N by N of 1024 maps at their own scale, from (row, column) `at`, made to repeat again."""
    r, c = at
    rows = (np.arange(N + OVERLAP) + r) % maps[0].shape[0]
    cols = (np.arange(N + OVERLAP) + c) % maps[0].shape[1]
    maps = _join([m[np.ix_(rows, cols)] for m in maps])
    return [m.T for m in _join([m.T for m in maps])]


def relief(colour, disp, at=None, flat_h=40, flat_t=40, spread=0.13):
    """(height 0..1, tone 0..1). `at` crops at the photograph's own scale; without it the whole is halved.
    `flat_h`, `flat_t`: anything broader than this many texels is taken out, or the eye finds the tile."""
    maps = [height(disp), grey(colour)]
    maps = crop(maps, at) if at is not None else [halve(m) for m in maps]
    h, t = maps
    h = h - blur(h, flat_h)
    lo, hi = np.percentile(h, (0.3, 99.7))
    h = np.clip((h - lo) / (hi - lo), 0, 1)
    t = t - blur(t, flat_t)
    t = t / t.std()
    t = np.tanh(t / 3) * 3  # a white chip or a black hole stays under three spreads
    t = t / t.std() * spread
    t = np.clip(t - t.mean() + 0.5, 0, 1)
    return h, t


def slopes(h, tile, rise):
    """The slopes east and north, as `packLayer` takes them (rows from the north)."""
    k = rise * len(h) / (2 * tile)
    return (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k, (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * k


def seam(a):
    """The greatest step over the two edges, over the greatest step inside: about 1 or less is no seam."""
    e = max(np.abs(a[:, 0] - a[:, -1]).max(), np.abs(a[0] - a[-1]).max())
    return e / max(np.abs(np.diff(a, axis=0)).max(), np.abs(np.diff(a, axis=1)).max())


def lit(h, t, tile, rise, paint, sun=(-0.75, 0.35, 0.55)):
    """The ground as a low sun would show it: for the comparison sheets only."""
    e, n = slopes(h, tile, rise)
    s = np.array(sun) / np.linalg.norm(sun)
    d = np.clip((-e * s[0] - n * s[1] + s[2]) / np.sqrt(1 + e * e + n * n), 0, 1) * 1.1 + 0.25
    c = np.array(paint)[None, None, :] * (1 + 0.72 * (t - 0.5))[..., None] * d[..., None]
    return Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8))
