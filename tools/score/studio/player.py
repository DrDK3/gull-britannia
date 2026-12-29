"""The players: from written notes to a played line. Each has a seeded hand: where it sits against the beat, how steady
it is, how it varies its touch; and no player plays the same recording twice running.
"""
import zlib
from dataclasses import dataclass
import numpy as np
from numba import njit
from . import dsp
from .dsp import SR
from .library import INST

TIMPANI = {1: 41.46, 2: 46.81, 3: 49.48, 4: 52.41, 5: 54.6}


def rng(*names):
    return np.random.Generator(np.random.PCG64(zlib.crc32('/'.join(map(str, names)).encode())))


@dataclass
class Hand:
    """A player's character: ms behind the beat (+) or before it, ms of unsteadiness, share of touch it varies by, cents."""
    late: float = 0.0
    loose: float = 5.0
    touch: float = 0.07
    cents: float = 3.0


@dataclass
class Patch:
    inst: str
    long: str = 'sus'
    short: str = ''
    level: float = -20.0       # dB of its body at full touch
    range: float = 22.0        # dB from the softest touch to the firmest
    release: float = 0.12      # s
    attack: float = 0.0        # s, over the recording's own
    ring: bool = False         # a note rings on past its length
    shorten: float = 0.96      # how much of its length a note is held
    under: float = 0.26        # s: a note shorter than this is played with the short stroke
    vib: tuple = ()            # (rate Hz, cents, delay s) over the recording's own
    bright: float = 0.0        # how far a soft touch darkens it (octaves off a 12 kHz corner at the softest)
    hand: Hand = None


@njit(cache=True, fastmath=True)
def _read_path(src, start, ratio, tab, taps, phases):
    chans, length, n = src.shape[1], src.shape[0], len(ratio)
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
        pos += ratio[i]
    return out


class Swing:
    """Where a written beat is played: the second half of each `unit` comes at `ratio` of the way through it."""
    def __init__(self, ratio=0.5, unit=1.0):
        self.ratio, self.unit = ratio, unit

    def __call__(self, b):
        k = np.floor(b / self.unit + 1e-9)
        f = b / self.unit - k
        f = f * 2 * self.ratio if f < 0.5 else self.ratio + (f - 0.5) * 2 * (1 - self.ratio)
        return (k + f) * self.unit


STRAIGHT = Swing()


class Report:
    """What was played, for the measurements: each recording used, and how far each onset is from the grid."""
    def __init__(self):
        self.used, self.off, self.repeats, self.count = {}, {}, 0, 0


def perform(lib, patch, ns, bpm, seconds, who, swing=STRAIGHT, report=None, lead=0.25, shape=None):
    """The part played: a stereo array of `seconds`, its beat 0 at `lead` s. `shape`: a level (dB) by beat."""
    r = rng('hand', who)
    hand = patch.hand or Hand()
    out = np.zeros((int(seconds * SR), 2), np.float32)
    spb = 60.0 / bpm
    drift, last_zone, last = 0.0, {}, None
    ns = sorted(ns, key=lambda n: (n.beat, n.midi))
    lo, hi = INST[patch.inst]['compass']
    dec = INST[patch.inst].get('dec', False)
    lean_at, lean = None, 0.0
    for i, n in enumerate(ns):
        if not lo <= n.midi <= hi:
            raise ValueError(f'{who}: {n.midi} is outside the compass of {patch.inst} ({lo} to {hi}) at beat {n.beat:g}')
        v = float(np.clip(n.vel * (1 + hand.touch * r.standard_normal()), 0.04, 1.0))
        # one hand: the notes of a chord come together, near enough
        if lean_at is None or abs(n.beat - lean_at) > 1e-6:
            drift = 0.86 * drift + 0.5 * hand.loose * r.standard_normal()
            lean = hand.late + float(np.clip(drift, -2.2 * hand.loose, 2.2 * hand.loose))
            lean_at = n.beat
            roll = 0.0
        else:
            roll += 0.8 + 2.2 * abs(r.standard_normal())
        at = swing(n.beat) * spb + (lean + roll) / 1000
        held = (swing(n.beat + n.dur) - swing(n.beat)) * spb
        joined = '-' in n.marks
        after = last is not None and '-' in last.marks and abs(last.beat + last.dur - n.beat) < 0.02 and not dec
        short = "'" in n.marks
        art = n.art or (patch.short if patch.short and (short or held < patch.under) and not joined and not after else patch.long)
        dur = held * (1.0 if joined else 0.45 if short and art == patch.long else patch.shorten)
        z, ratio_tune = choose(lib, patch, art, n.midi, v, r, last_zone, who)
        x, sr = lib.audio(z['key'])
        cents = hand.cents * r.standard_normal()
        ratio = sr / SR * 2 ** ((n.midi + cents / 100 - z['tune']) / 12)
        gain = patch.level + patch.range * (v - 1) - z['loud']
        gain = 10 ** (min(gain, 30) / 20)
        start = z['on']
        atk = patch.attack
        early = 0.0
        if not dec:
            if after:
                # joined to the note before: its own beginning is passed over
                start = z['on'] + int(min(z['atk'] * 0.9 + 0.03, 0.22) * sr)
                atk = max(atk, 0.028)
            elif art in ('sus', 'nv', 'trem', 'harmon', 'straight', 'mute', 'vib', 'arco', 'bow'):
                # a slow bow begins before the beat, so that it is heard on it
                early = min(z['atk'] * 0.55, 0.11, max(0.0, held * 0.35))
        rel = patch.release * (0.6 if art in ('stac', 'spic', 'pizz') else 1)
        body = (z['dur'] - z['on'] / sr - 0.02) / ratio * sr / SR if dec or patch.ring else dur + early
        if patch.ring or art in ('pizz', 'spic', 'stac') and not short:
            body = z['dur'] * sr / SR / ratio
        if n.marks and '~' in n.marks:
            body += 0.05
        total = min(body, 30.0) + (0 if patch.ring else rel * 3)
        if dec and not patch.ring:
            total = min(total, dur + rel * 4)
        m = int(total * SR)
        src = x
        usable = (min(z['end'], z['dur']) * sr - start) / ratio / SR
        if not dec and art not in ('stac', 'spic', 'pizz') and usable < total + 0.02 and usable > 1.2:
            src = longer(x, start, int((total + 0.2) * SR * ratio) + start + 64, int(min(z['end'], z['dur'] - 0.05) * sr), sr)
        t = np.arange(m) / SR
        if patch.vib or '~' in n.marks or '_' in n.marks:
            c = np.zeros(m)
            if patch.vib and dur > 0.35:
                f, dep, de = patch.vib
                f *= 1 + 0.05 * r.standard_normal()
                c += dep * np.clip((t - de) / 0.35, 0, 1) * np.sin(2 * np.pi * f * np.maximum(t - de, 0))
            if '_' in n.marks:
                c -= 130 * np.exp(-t / 0.045)
            if '~' in n.marks:
                c -= 520 * np.clip((t - dur * 0.72) / 0.22, 0, 1) ** 1.6
            y = _read_path(src, float(start), ratio * 2 ** (c / 1200), dsp._TABLE, dsp._TAPS, dsp._PHASES)
        else:
            y = dsp.read(src, start, ratio, m)
        env = np.ones(m, np.float32)
        a = max(int(atk * SR), 48)
        env[:a] *= np.sin(np.linspace(0, np.pi / 2, a)) ** 2
        off = int((dur + early) * SR)
        if '~' in n.marks:
            off = int((dur * 0.9 + early) * SR)
        if not patch.ring and off < m:
            env[off:] *= np.exp(-(np.arange(m - off)) / (rel * SR * 0.45))
        f = min(m, int(0.012 * SR))
        env[-f:] *= np.linspace(1, 0, f)
        y = y * (env * gain)[:, None]
        if patch.bright and v < 0.8:
            y = dsp.eq(y, ('lp', 12000 * 2 ** (-patch.bright * (0.8 - v) / 0.8), 0.6))
        i0 = int(round((at - early + lead) * SR))
        s0 = max(0, -i0)
        m2 = min(m, len(out) - i0)
        if y.shape[1] == 1:
            y = np.repeat(y, 2, axis=1)
        if m2 > s0:
            out[i0 + s0: i0 + m2] += y[s0: m2]
        if report is not None:
            u = report.used.setdefault(z['key'], [z['cents'], 0, 0.0])
            u[1] += 1
            u[2] = max(u[2], abs(n.midi - z['tune']))
            report.off.setdefault(who, []).append((lean + roll))
            report.count += 1
        last = n
    if shape is not None:
        g = np.interp(np.arange(len(out)) / SR - lead, [b * spb for b, _ in shape], [d for _, d in shape])
        out *= (10 ** (g / 20))[:, None].astype(np.float32)
    return out


def choose(lib, patch, art, midi, v, r, last_zone, who):
    zs = lib.of(patch.inst, art)
    pitches = sorted({z['want'] for z in zs}, key=lambda p: (abs(p - midi), p < midi))
    near = [z for z in zs if z['want'] == pitches[0]]
    vels = sorted({z['vel'] for z in near})
    want = vels[min(len(vels) - 1, int(v * len(vels)))]
    pool = [z for z in near if z['vel'] == want]
    prev = last_zone.get(patch.inst)
    fresh = [z for z in pool if z['key'] != prev]
    if not fresh:
        # one recording only at this note and touch: take the next touch, or the next note along, rather than repeat it
        other = [z for z in near if z['key'] != prev and abs(vels.index(z['vel']) - vels.index(want)) <= 1]
        if not other and len(pitches) > 1 and abs(pitches[1] - midi) <= 5:
            alt = [z for z in zs if z['want'] == pitches[1]]
            av = min({z['vel'] for z in alt}, key=lambda q: abs(q - want))
            other = [z for z in alt if z['vel'] == av]
        fresh = other or pool
    z = fresh[int(r.integers(len(fresh)))]
    last_zone[patch.inst] = z['key']
    return z, 0


_long = {}


def longer(x, start, need, end, sr):
    """A held recording made longer: its middle gone round again under a slow cross-fade."""
    if len(x) >= need and end >= need:
        return x
    a = start + int(0.9 * sr)
    b = end
    f = min(int(0.5 * sr), (b - a) // 3)
    if b - a < int(0.8 * sr):
        return x
    parts = [x[:b].copy()]
    n = b
    fin, fout = np.sqrt(np.linspace(0, 1, f))[:, None], np.sqrt(np.linspace(1, 0, f))[:, None]
    while n < need:
        seg = x[a:b].copy()
        seg[:f] *= fin
        parts[-1][-f:] *= fout
        parts[-1][-f:] += seg[:f]
        parts.append(seg[f:])
        n += len(seg) - f
    return np.concatenate(parts).astype(np.float32)
