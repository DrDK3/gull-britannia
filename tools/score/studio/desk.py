"""The desk: a channel for every player, the rooms they share, the groups, the master, and the files cut from it.

Nobody hears this being mixed, so a fader is set by measurement: `level` is the loudness (LUFS, gated: while it plays) the channel
is brought to after its own processing, so that a balance written down is the balance made.
"""
import numpy as np
from . import dsp, rooms
from .dsp import SR

# where each player stands: metres right of the middle, metres away; and pan
STAND = {
    'bass': (0.3, 1.2), 'kit': (0.0, 2.6), 'guitar': (-2.2, 1.6), 'guitar2': (2.3, 1.7), 'vibes': (1.8, 2.0), 'piano': (-1.6, 2.2), 'harp': (2.9, 3.0), 'marimba': (-1.9, 2.3),
    'flute': (-0.9, 2.4), 'clarinet': (0.8, 2.5), 'bassoon': (1.4, 2.9), 'oboe': (-0.4, 2.8), 'sax': (0.5, 1.6), 'trumpet': (1.2, 3.6), 'trombone': (-1.7, 3.8), 'horn': (-2.6, 4.3), 'tuba': (2.0, 4.2),
    'violins': (-2.6, 2.6), 'violas': (0.9, 3.1), 'celli': (2.4, 2.7), 'basses': (2.8, 3.6), 'hands': (2.0, 1.9), 'office': (-2.8, 1.5), 'timpani': (-0.8, 5.0), 'solo': (-0.2, 1.4),
}
_early = {}


class Desk:
    def __init__(self, seconds, lead=0.25):
        self.n = int(seconds * SR)
        self.lead = lead
        self.groups = {}
        self.sends = {}
        self.notes = []
        self.every = None   # seconds a meter reading covers: the loudness of every channel, part by part
        self.meter = {}
        self.stems = None   # a directory, to keep every channel by itself

    def add(self, name, x, level, group='bed', pan=0.0, eq=(), comp=None, sat=None, width=None, stand=None, room=-9.0, studio=-20.0, plate=None, hall=None, spring=None, trem=None, echo=None, ride=None):
        """One channel. Sends are in dB against the channel; `room` is its own first reflections; `ride`: [(second, dB)…]."""
        x = x[: self.n]
        if len(x) < self.n:
            x = np.vstack([x, np.zeros((self.n - len(x), 2), np.float32)])
        x = dsp.eq(x, *eq)
        gr = 0.0
        if comp:
            pre = dsp.lufs(x)
            c = dict(comp)
            # thresholds are written against a channel at -20 LUFS
            x = x * np.float32(dsp.db(-20 - pre)) if pre > -90 else x
            x, gr = dsp.compress(x, **c)
        if sat:
            pre = dsp.lufs(x)
            if pre > -90:
                x = dsp.saturate(x * np.float32(dsp.db(-20 - pre)), sat)
        if spring is not None:
            wet = rooms.convolve(x, rooms.ir('spring'))
            x = x + wet * np.float32(dsp.db(spring))
        if trem:
            x = dsp.tremolo(x, *trem)
        if echo:
            # a tape's echo: each time round darker, and over to the other side
            sec, back, d = echo
            k = int(sec * SR)
            e, tot = dsp.eq(x, ('hp', 250), ('lp', 3800)) * np.float32(dsp.db(d)), np.zeros_like(x)
            for i in range(5):
                e = np.vstack([np.zeros((k, 2), np.float32), e[:-k]])[:, ::-1] * np.float32(1 if i == 0 else back)
                e = dsp.eq(e, ('lp', 3600), ('hp', 220))
                tot = tot + e
            x = x + tot
        if width is not None:
            x = dsp.width(x, width)
        if pan:
            x = dsp.pan(x, pan)
        l = dsp.lufs(x)
        if l < -90:
            self.notes.append((name, group, None, 0, gr))
            return x
        g = level - l
        x = x * np.float32(dsp.db(g))
        if ride:
            t = np.arange(self.n) / SR
            x = x * dsp.db(np.interp(t, [a for a, _ in ride], [b for _, b in ride]))[:, None].astype(np.float32)
        self.notes.append((name, group, round(l, 1), round(g, 1), round(gr, 1)))
        s = STAND.get(stand or name.split('.')[0], (0, 2.5))
        if room is not None:
            if s not in _early:
                _early[s] = rooms.early(s)
            x = x + rooms.convolve(np.repeat(x.mean(axis=1, keepdims=True), 2, axis=1), _early[s]) * np.float32(dsp.db(room))
        self.groups.setdefault(group, np.zeros((self.n, 2), np.float32))
        self.groups[group] += x
        self._read(name, x)
        for r, d in (('studio', studio), ('plate', plate), ('hall', hall)):
            if d is not None:
                k = (group, r)
                self.sends.setdefault(k, np.zeros((self.n, 2), np.float32))
                self.sends[k] += x * np.float32(dsp.db(d))
        return x

    def kit(self, mics, level, group='bed', crush=-9.0, room=-7.0, close=0.0, studio=None, plate=-26.0, bright=0.0, ride=None):
        """The kit's microphones to one drum bus: the close ones shaped, the room behind, and a crushed copy underneath."""
        k = dsp.eq(mics['kickmic'].mean(axis=1), ('hp', 32), ('peak', 58, 1.0, 2.5), ('peak', 330, 1.0, -5), ('peak', 3200, 0.9, 6), ('lp', 9000))
        s = dsp.eq(mics['snaremic'].mean(axis=1), ('hp', 95), ('peak', 195, 1.0, 2), ('peak', 520, 1.2, -3), ('peak', 4800, 0.8, 4))
        oh = dsp.eq(mics['oh'], ('hp2', 140), ('hs', 6500, 3 + bright))
        mid = dsp.eq(mics['mid'], ('hp', 45))
        rm = dsp.eq(mics['room'], ('hp', 60), ('lp', 11000))
        k, _ = dsp.compress(k, -34, 4, 12, 90)
        dry = oh * 0.9 + mid * 0.42
        dry += (k * 3.4 * dsp.db(close))[:, None].astype(np.float32)
        dry += np.stack([s * 0.72, s * 0.8], 1).astype(np.float32) * np.float32(dsp.db(close))
        dry += rm * np.float32(dsp.db(room))
        l = dsp.lufs(dry)
        dry = dry * np.float32(dsp.db(-20 - l))
        hard, gr = dsp.compress(dry + rm * np.float32(dsp.db(-20 - l - 2)), -30, 8, 3, 140, knee=4)
        hard = dsp.eq(dsp.saturate(hard, 2.0), ('ls', 90, 3), ('hs', 7000, -2))
        h = dsp.lufs(hard)
        x = dry + hard * np.float32(dsp.db(-20 - h + crush))
        x, g2 = dsp.compress(dsp.eq(x, ('peak', 82, 1.3, -4)), -16, 2.2, 18, 110)
        g = level - dsp.lufs(x)
        x = x * np.float32(dsp.db(g))
        if ride:
            t = np.arange(self.n) / SR
            x = x * dsp.db(np.interp(t, [a for a, _ in ride], [b for _, b in ride]))[:, None].astype(np.float32)
        self.notes.append(('kit', group, round(l, 1), round(g, 1), round(gr, 1)))
        self.groups.setdefault(group, np.zeros((self.n, 2), np.float32))
        self.groups[group] += x[: self.n]
        self._read('kit', x[: self.n])
        for r, d in (('studio', studio), ('plate', plate)):
            if d is not None:
                self.sends.setdefault((group, r), np.zeros((self.n, 2), np.float32))
                self.sends[(group, r)] += dsp.eq(x[: self.n], ('hp', 300)) * np.float32(dsp.db(d))
        return x

    def _read(self, name, x):
        if self.every:
            i0, k = int(self.lead * SR), int(self.every * SR)
            self.meter[name] = [round(max(-70, dsp.lufs(x[i: i + k])), 1) for i in range(i0, self.n - k // 2, k)]
        if self.stems:
            import os
            import soundfile as sf
            os.makedirs(self.stems, exist_ok=True)
            sf.write(os.path.join(self.stems, name.replace(' ', '_') + '.flac'), x, SR, subtype='PCM_16')

    def mix(self, group='bed'):
        x = self.groups[group].copy()
        for r in ('studio', 'plate', 'hall'):
            s = self.sends.get((group, r))
            if s is not None:
                x += rooms.convolve(s, rooms.ir(r))
        return x


def master(x, target, ceiling=-1.5, glue=True, tilt=(), sat=1.12, loud=None, drive=0.0):
    """The bus: a tilt, a slow compressor, a little of a tape's knee, the bass in one piece, a limiter. `target`: LUFS
    integrated (or, with `loud`, of the loudest 400 ms). Returns the sound and what the chain did."""
    said = {}
    x = dsp.eq(x, ('hp', 28), *tilt)
    pre = dsp.lufs(x)
    x = x * np.float32(dsp.db(-18 - pre + drive))
    if glue:
        x, said['bus compressor'] = dsp.compress(x, -19, 1.8, 28, 180, knee=8, hp=110)
    if sat:
        x = dsp.saturate(x, sat)
    x = dsp.bass_to_middle(x)
    level = dsp.loudest if loud else dsp.lufs
    for _ in range(4):
        g = target - level(x)
        x = x * np.float32(dsp.db(g))
        y, gr = dsp.limit(x, ceiling)
        if abs(level(y) - target) < 0.1:
            break
        x = x * np.float32(dsp.db((target - level(y)) * 0.5))
    said['limiter'] = round(gr, 2)
    return y, {k: round(v, 2) for k, v in said.items()}
