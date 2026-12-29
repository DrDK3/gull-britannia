"""The studio's signal processing: a resampler, filters, compressors, a limiter, saturation, a stretcher.

Everything is 48 kHz, float32, arrays of shape (samples, 2) for stereo and (samples,) for mono. Nothing here is random
but where it is given a generator, so the same call gives the same sound.
"""
import numpy as np
from numba import njit
from scipy import signal

SR = 48000

# ------------------------------------------------------------------ reading a recording at another speed

_TAPS = 24
_PHASES = 1024


def _sinc_table():
    half = _TAPS // 2
    k = np.arange(_TAPS) - half + 1
    tab = np.zeros((_PHASES + 1, _TAPS), np.float32)
    for p in range(_PHASES + 1):
        x = k - p / _PHASES
        w = np.kaiser(2 * 512 + 1, 8.0)
        win = np.interp(x, np.linspace(-half, half, len(w)), w, left=0, right=0)
        h = np.sinc(x * 0.96) * 0.96 * win
        tab[p] = h / h.sum()
    return tab


_TABLE = _sinc_table()


@njit(cache=True, fastmath=True)
def _read(src, start, ratio, n, tab, taps, phases):
    chans = src.shape[1]
    length = src.shape[0]
    out = np.zeros((n, chans), np.float32)
    half = taps // 2
    pos = start
    for i in range(n):
        j = int(np.floor(pos))
        if j >= length + half:
            break
        fr = (pos - j) * phases
        p = int(fr)
        a = fr - p
        for c in range(chans):
            s = 0.0
            for t in range(taps):
                q = j + t - half + 1
                if 0 <= q < length:
                    s += src[q, c] * (tab[p, t] * (1 - a) + tab[p + 1, t] * a)
            out[i, c] = s
        pos += ratio
    return out


def read(src, start, ratio, n):
    """`n` samples of `src` (samples, channels) from `start`, read at `ratio` source samples to one of ours."""
    return _read(src, float(start), float(ratio), int(n), _TABLE, _TAPS, _PHASES)


# ------------------------------------------------------------------ filters

def _biquad(kind, f, q=0.707, db=0.0):
    w = 2 * np.pi * min(f, SR * 0.49) / SR
    c, s = np.cos(w), np.sin(w)
    a_ = 10 ** (db / 40)
    al = s / (2 * q)
    if kind == 'hp':
        b = [(1 + c) / 2, -(1 + c), (1 + c) / 2]
        a = [1 + al, -2 * c, 1 - al]
    elif kind == 'lp':
        b = [(1 - c) / 2, 1 - c, (1 - c) / 2]
        a = [1 + al, -2 * c, 1 - al]
    elif kind == 'bp':
        b = [al, 0, -al]
        a = [1 + al, -2 * c, 1 - al]
    elif kind == 'peak':
        b = [1 + al * a_, -2 * c, 1 - al * a_]
        a = [1 + al / a_, -2 * c, 1 - al / a_]
    elif kind in ('ls', 'hs'):
        g = 2 * np.sqrt(a_) * al
        m = 1 if kind == 'ls' else -1
        b = [a_ * ((a_ + 1) - m * (a_ - 1) * c + g), m * 2 * a_ * ((a_ - 1) - m * (a_ + 1) * c), a_ * ((a_ + 1) - m * (a_ - 1) * c - g)]
        a = [(a_ + 1) + m * (a_ - 1) * c + g, -m * 2 * ((a_ - 1) + m * (a_ + 1) * c), (a_ + 1) + m * (a_ - 1) * c - g]
    else:
        raise ValueError(kind)
    b, a = np.array(b) / a[0], np.array(a) / a[0]
    return np.concatenate([b, a])


@njit(cache=True, fastmath=True)
def _cascade(x, sos):
    out = np.empty_like(x)
    n, chans = x.shape
    for c in range(chans):
        for k in range(sos.shape[0]):
            b0, b1, b2, _, a1, a2 = sos[k]
            z1 = z2 = 0.0
            for i in range(n):
                v = float(x[i, c] if k == 0 else out[i, c])
                y = b0 * v + z1
                z1 = b1 * v - a1 * y + z2 + 1e-25
                z2 = b2 * v - a2 * y
                out[i, c] = y
    return out


def filt(x, sos):
    y = x if x.ndim == 2 else x[:, None]
    out = _cascade(np.ascontiguousarray(y), np.asarray(sos, np.float64))
    return out if x.ndim == 2 else out[:, 0]


def eq(x, *bands):
    """Bands: ('hp', 80), ('lp', 9000), ('hp2', 80) for a steeper one, ('peak', f, q, db), ('ls', f, db), ('hs', f, db)."""
    sos = []
    for b in bands:
        k = b[0]
        if k in ('hp', 'lp'):
            sos.append(_biquad(k, b[1], b[2] if len(b) > 2 else 0.707))
        elif k in ('hp2', 'lp2'):
            sos += [_biquad(k[:2], b[1], 0.541), _biquad(k[:2], b[1], 1.307)]
        elif k == 'peak':
            sos.append(_biquad('peak', b[1], b[2], b[3]))
        elif k == 'bp':
            sos.append(_biquad('bp', b[1], b[2]))
        else:
            sos.append(_biquad(k, b[1], 0.707, b[2]))
    if not sos:
        return x
    return filt(x.astype(np.float32), np.array(sos))


# ------------------------------------------------------------------ dynamics

@njit(cache=True, fastmath=True)
def _follow(d, atk, rel):
    out = np.empty_like(d)
    e = 0.0
    for i in range(len(d)):
        v = d[i]
        e = v + (e - v) * (atk if v > e else rel)
        out[i] = e
    return out


def _co(ms):
    return float(np.exp(-1.0 / (max(ms, 0.01) * 0.001 * SR)))


def compress(x, thresh=-20.0, ratio=3.0, attack=10.0, release=120.0, knee=6.0, makeup=0.0, mix=1.0, key=None, hp=0.0):
    """A feed-forward compressor, stereo linked. Returns the sound and the most it took (dB)."""
    k = x if key is None else key
    if hp:
        k = eq(k, ('hp', hp))
    d = np.abs(k) if k.ndim == 1 else np.max(np.abs(k), axis=1)
    level = 20 * np.log10(np.maximum(d, 1e-6))
    over = level - thresh
    gr = np.where(over <= -knee / 2, 0.0, np.where(over >= knee / 2, over * (1 - 1 / ratio), (1 - 1 / ratio) * (over + knee / 2) ** 2 / (2 * knee)))
    gr = _follow(gr.astype(np.float64), _co(attack), _co(release))
    g = 10 ** ((makeup - gr) / 20)
    wet = x * (g if x.ndim == 1 else g[:, None])
    return (x * (1 - mix) + wet * mix).astype(np.float32), float(gr.max())


def saturate(x, drive=1.5, mix=1.0, bias=0.0):
    """A tape's or a valve's knee: a hyperbolic tangent at twice the rate, its level kept."""
    up = signal.resample_poly(x, 2, 1, axis=0)
    y = np.tanh(up * drive + bias) - np.tanh(bias)
    y = signal.resample_poly(y, 1, 2, axis=0)[: len(x)] / drive
    return (x * (1 - mix) + y * mix).astype(np.float32)


def true_peak_db(x):
    m = 1e-9
    step = SR * 20
    for i in range(0, len(x), step):
        up = signal.resample_poly(x[max(0, i - 64): i + step + 64], 4, 1, axis=0)
        m = max(m, float(np.abs(up).max()))
    return 20 * np.log10(m)


@njit(cache=True, fastmath=True)
def _hold_min(g, w):
    # The least of the next w samples, for each sample (a sliding minimum by a ring of candidates).
    n = len(g)
    out = np.empty_like(g)
    q = np.empty(n, np.int64)
    h = t = 0
    for i in range(n - 1, -1, -1):
        while t > h and g[q[t - 1]] >= g[i]:
            t -= 1
        q[t] = i
        t += 1
        while q[h] >= i + w:
            h += 1
        out[i] = g[q[h]]
    return out


def limit(x, ceiling=-1.5, look=4.0, release=90.0):
    """A limiter that looks ahead, reading the peaks between the samples. Returns the sound and the most it took (dB)."""
    up = np.abs(signal.resample_poly(x, 4, 1, axis=0))
    pk = up.max(axis=1) if up.ndim == 2 else up
    pk = pk[: len(x) * 4].reshape(-1, 4).max(axis=1)
    c = 10 ** ((ceiling - 0.15) / 20)
    need = np.minimum(1.0, c / np.maximum(pk, 1e-9))
    w = int(look * 0.001 * SR)
    held = _hold_min(need.astype(np.float64), w)
    # the gain comes down over the look-ahead and goes back slowly, smoothed so that neither has a corner
    gr = -20 * np.log10(held)
    gr = _follow(gr, 0.0, _co(release))
    g = 10 ** (-gr / 20)
    win = np.hanning(w + 2)[1:-1]
    g = np.convolve(np.concatenate([np.ones(w), g]), win / win.sum(), 'full')[w: w + len(x)]
    g = np.minimum(g, 1.0)
    y = x * (g[:, None] if x.ndim == 2 else g)
    # what is left over (a peak between samples after the smoothing) is taken off whole
    left = true_peak_db(y)
    if left > ceiling:
        y = y * 10 ** ((ceiling - left - 0.02) / 20)
    return y.astype(np.float32), float(-20 * np.log10(g.min()))


# ------------------------------------------------------------------ place and width

def pan(x, p):
    """A mono or stereo sound to -1 (left) … 1 (right), equal power. A stereo one is turned, not collapsed."""
    a = (p + 1) * np.pi / 4
    l, r = np.cos(a) * np.sqrt(2), np.sin(a) * np.sqrt(2)
    if x.ndim == 1:
        return np.stack([x * l, x * r], 1).astype(np.float32) * np.float32(np.sqrt(0.5))
    # what is left over on the far side goes over to the near one, so a wide recording keeps its width
    if p >= 0:
        return np.stack([x[:, 0] * (1 - p), x[:, 1] + x[:, 0] * p * 0.7], 1).astype(np.float32)
    return np.stack([x[:, 0] + x[:, 1] * -p * 0.7, x[:, 1] * (1 + p)], 1).astype(np.float32)


def width(x, w):
    m, s = (x[:, 0] + x[:, 1]) / 2, (x[:, 0] - x[:, 1]) / 2 * w
    return np.stack([m + s, m - s], 1).astype(np.float32)


def bass_to_middle(x, f=120.0):
    """What is under `f` in the sides is taken out: the bass is one thing, in the middle."""
    m, s = (x[:, 0] + x[:, 1]) / 2, (x[:, 0] - x[:, 1]) / 2
    s = eq(s, ('hp2', f))
    return np.stack([m + s, m - s], 1).astype(np.float32)


# ------------------------------------------------------------------ movement

def tremolo(x, rate, depth, phase=0.0):
    t = np.arange(len(x)) / SR
    g = 1 - depth * (0.5 - 0.5 * np.cos(2 * np.pi * rate * t + phase))
    return (x * (g[:, None] if x.ndim == 2 else g)).astype(np.float32)


@njit(cache=True, fastmath=True)
def _moving_lp(x, f, q, sr):
    out = np.empty_like(x)
    for c in range(x.shape[1]):
        a = b = 0.0
        for i in range(x.shape[0]):
            g = np.tan(np.pi * f[i] / sr)
            k = 1 / q
            a1 = 1 / (1 + g * (g + k))
            v3 = x[i, c] - b
            v1 = a1 * a + g * a1 * v3
            v2 = b + g * a1 * a + g * g * a1 * v3
            a, b = 2 * v1 - a, 2 * v2 - b
            out[i, c] = v2
    return out


def moving_lowpass(x, f, q=0.8):
    """A low-pass whose corner moves: `f` is an array of Hz, one a sample."""
    y = x if x.ndim == 2 else x[:, None]
    out = _moving_lp(y.astype(np.float32), np.clip(f, 40, SR * 0.45).astype(np.float64), q, SR)
    return out if x.ndim == 2 else out[:, 0]


def stretch(x, times, rng, window=0.25):
    """A recording made long and still: its spectrum kept, its phases dealt again at every step (a bed)."""
    n = int(window * SR) // 2 * 2
    w = (1 - np.linspace(-1, 1, n) ** 2) ** 1.25
    hop = n // 2
    steps = int(len(x) * times / hop)
    out = np.zeros((steps * hop + n, x.shape[1]), np.float32)
    pad = np.vstack([x, np.zeros((n, x.shape[1]), np.float32)])
    for i in range(steps):
        a = int(i * hop / times)
        spec = np.abs(np.fft.rfft(pad[a: a + n] * w[:, None], axis=0))
        y = np.fft.irfft(spec * np.exp(2j * np.pi * rng.random(spec.shape)), axis=0)
        out[i * hop: i * hop + n] += (y * w[:, None]).astype(np.float32)
    return out


# ------------------------------------------------------------------ loudness (ITU-R BS.1770)

_KW = np.array([[1.53512485958697, -2.69169618940638, 1.19839281085285, 1.0, -1.69065929318241, 0.73248077421585],
                [1.0, -2.0, 1.0, 1.0, -1.99004745483398, 0.99007225036621]])


def _k(x):
    return filt(x.astype(np.float64), _KW)


def _blocks(x, block, hop):
    y = _k(x if x.ndim == 2 else np.stack([x, x], 1)).astype(np.float64)
    c = np.vstack([np.zeros((1, 2)), np.cumsum(y * y, axis=0)])
    b, h = int(block * SR), int(hop * SR)
    if len(y) < b:
        return np.array([(c[-1] / b).sum()])
    i = np.arange(0, len(y) - b + 1, h)
    return ((c[i + b] - c[i]) / b).sum(axis=1)


def lufs(x):
    """Integrated loudness, gated."""
    z = _blocks(x, 0.4, 0.1)
    l = -0.691 + 10 * np.log10(np.maximum(z, 1e-12))
    z1 = z[l > -70]
    if not len(z1):
        return -120.0
    gate = -0.691 + 10 * np.log10(z1.mean()) - 10
    z2 = z[(l > -70) & (l > gate)]
    return float(-0.691 + 10 * np.log10(z2.mean()))


def loudest(x, block=0.4):
    """The loudest 400 ms (momentary loudness's greatest)."""
    return float(-0.691 + 10 * np.log10(max(_blocks(x, block, 0.02).max(), 1e-12)))


def loudness_range(x):
    z = _blocks(x, 3.0, 0.5)
    l = -0.691 + 10 * np.log10(np.maximum(z, 1e-12))
    l = l[l > -70]
    if len(l) < 2:
        return 0.0
    gate = -0.691 + 10 * np.log10(np.mean(10 ** ((l + 0.691) / 10))) - 20
    l = l[l > gate]
    return float(np.percentile(l, 95) - np.percentile(l, 10))


def db(x):
    return 10 ** (x / 20)
