"""The rooms, made in code: a studio every player stands somewhere in, a plate, a hall, and an amplifier's spring.

The studio's first reflections are worked out for each player's own place by the images of the walls, heard by two
cardioid microphones a hand apart, so that a player's place is heard and not only panned.
"""
import numpy as np
from scipy import signal
from .dsp import SR, eq


def _rng(name):
    import zlib
    return np.random.Generator(np.random.PCG64(zlib.crc32(name.encode())))


def tail(name, rt, low=1.15, high=0.45, pre=0.0, build=0.004, hp=90.0, lp=9000.0):
    """Two unlike channels of noise dying away in `rt` s, the low end slower and the top faster, by bands."""
    r = _rng(name)
    n = int((rt * low * 1.15 + 0.1) * SR)
    t = np.arange(n) / SR
    out = np.zeros((n, 2), np.float32)
    edges = [40, 160, 400, 900, 2000, 4200, 8000, 16000]
    for i, (a, b) in enumerate(zip(edges[:-1], edges[1:])):
        z = r.standard_normal((n, 2))
        z = signal.sosfilt(signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band', output='sos'), z, axis=0)
        k = i / (len(edges) - 2)
        life = rt * (low + (high - low) * k ** 1.2)
        out += (z * (10 ** (-3 * t / life) * (1 - np.exp(-t / build)))[:, None]).astype(np.float32)
    out = eq(out, ('hp', hp), ('lp', lp))
    if pre:
        out = np.vstack([np.zeros((int(pre * SR), 2), np.float32), out])
    return out / np.sqrt((out ** 2).sum() / 2)


def early(place, size=(9.2, 7.4, 3.6), order=3, absorb=0.32, direct=False):
    """The first reflections heard from a player at `place` = (metres right of the middle, metres away)."""
    w, d, h = size
    x0, y0 = place
    src = np.array([w / 2 + x0, min(1.2 + y0, d - 0.4), 1.25])
    mic = np.array([w / 2, 1.2, 1.65])
    n = int(0.11 * SR)
    out = np.zeros((n, 2))
    base = np.linalg.norm(src - mic)
    for ix in range(-order, order + 1):
        for iy in range(-order, order + 1):
            for iz in range(-1, 2):
                k = abs(ix) + abs(iy) + abs(iz)
                if k > order or (k == 0 and not direct):
                    continue
                p = np.array([(ix + (ix % 2)) * w + (-1 if ix % 2 else 1) * src[0],
                              (iy + (iy % 2)) * d + (-1 if iy % 2 else 1) * src[1],
                              (iz + (iz % 2)) * h + (-1 if iz % 2 else 1) * src[2]])
                v = p - mic
                r = np.linalg.norm(v)
                for c, side in enumerate((-1, 1)):
                    m = mic + np.array([side * 0.12, 0, 0])
                    rr = np.linalg.norm(p - m)
                    axis = np.array([np.sin(np.radians(55)) * side, np.cos(np.radians(55)), 0])
                    card = 0.5 + 0.5 * float(np.dot(p - m, axis)) / rr
                    g = base / rr * (1 - absorb) ** k * card
                    at = (rr - base) / 343.0 * SR + 12
                    i = int(at)
                    if i + 40 >= n:
                        continue
                    # a wall takes the top off: a short decaying smear, longer with each bounce
                    a = 0.25 + 0.12 * k
                    ker = (1 - a) * a ** np.arange(24)
                    fr = at - i
                    out[i: i + 24, c] += g * ker * (1 - fr) * (-1) ** (ix % 2)
                    out[i + 1: i + 25, c] += g * ker * fr * (-1) ** (ix % 2)
    return out.astype(np.float32)


def spring(name='spring', length=1.9):
    """An amplifier's spring: three springs, each a chirp going to and fro and losing its top."""
    r = _rng(name)
    n = int(length * SR)
    out = np.zeros((n, 2))
    for s, (delay, ch) in enumerate(((0.0331, 0), (0.0412, 1), (0.0373, None))):
        imp = np.zeros(n)
        for k in range(1, 26):
            i = int((k * 2 - 1) * delay * SR * (1 + 0.004 * r.standard_normal()))
            if i >= n:
                break
            one = np.zeros(4096)
            one[0] = (-0.86) ** k
            a = 0.62
            stages = min(30 + 34 * k, 340)
            f = np.fft.rfftfreq(4096 * 4)
            z = np.exp(-2j * np.pi * f)
            H = ((a + z ** 2) / (1 + a * z ** 2)) ** stages
            y = np.fft.irfft(np.fft.rfft(one, 4096 * 4) * H)
            m = min(len(y), n - i)
            imp[i: i + m] += y[:m]
        if ch is None:
            out[:, 0] += imp * 0.7
            out[:, 1] -= imp * 0.7
        else:
            out[:, ch] += imp
    out = eq(out.astype(np.float32), ('hp2', 180), ('lp2', 4300), ('peak', 1800, 0.8, 3))
    return out / np.sqrt((out ** 2).sum() / 2)


ROOMS = {
    # the studio's own air behind the first reflections; a plate; a hall for the strings and the wide places
    'studio': lambda: tail('studio', 0.55, low=1.0, high=0.6, pre=0.012, hp=140, lp=8500),
    'plate': lambda: tail('plate', 1.9, low=0.85, high=0.62, pre=0.018, build=0.002, hp=220, lp=10500),
    'hall': lambda: tail('hall', 2.7, low=1.2, high=0.4, pre=0.028, build=0.03, hp=130, lp=7200),
    'spring': spring,
}
_made = {}


def ir(name):
    if name not in _made:
        _made[name] = ROOMS[name]()
    return _made[name]


def convolve(x, h):
    """A stereo sound through a stereo room: what is on the left answers mostly on the left."""
    y = x if x.ndim == 2 else np.stack([x, x], 1)
    n = len(y)
    out = signal.oaconvolve(y, h, axes=0)[:n] if len(y) > len(h) else signal.fftconvolve(y, h, axes=0)[:n]
    return out.astype(np.float32)
