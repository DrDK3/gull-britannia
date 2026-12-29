"""Who is in the band: each player's instrument, hand and place on the desk. A piece may change any of it."""
import numpy as np
from . import dsp
from .desk import Desk
from .kit import Kits
from .notation import changes, notes, shift, voicing, Note  # noqa: F401
from .player import STRAIGHT, Hand, Patch, Report, Swing, perform, rng  # noqa: F401

P = {
    'upbass':   Patch('upbass', 'hit', release=0.09, range=13, hand=Hand(7, 5, 0.06, 4), shorten=0.95),
    'arcobass': Patch('basses', 'sus', 'spic', release=0.2, range=18, hand=Hand(4, 7)),
    'ebass':    Patch('ebass', 'hit', release=0.06, range=12, hand=Hand(5, 4, 0.05, 2), shorten=0.93),
    'pickbass': Patch('ebass', 'mute', release=0.05, range=12, hand=Hand(2, 4, 0.05, 2), shorten=0.9),
    'twang':    Patch('green', 'hit', 'stac', release=0.1, range=14, vib=(4.6, 7, 0.25), hand=Hand(3, 5, 0.07, 3), under=0.12),
    'chop':     Patch('black', 'stac', release=0.05, range=14, hand=Hand(1, 4, 0.08, 3)),
    'jazzgtr':  Patch('black', 'hit', 'stac', release=0.09, range=16, hand=Hand(6, 6, 0.07, 3), under=0.12),
    'vibes':    Patch('vibes', 'hit', release=0.35, range=16, hand=Hand(2, 5, 0.07, 0)),
    'softvibes': Patch('vibes', 'soft', release=0.7, range=16, hand=Hand(4, 7, 0.07, 0)),
    'marimba':  Patch('marimba', 'hit', release=0.6, range=16, hand=Hand(0, 5, 0.09, 0), ring=True),
    'glock':    Patch('glock', 'hit', range=14, ring=True, hand=Hand(0, 5, 0.06, 0)),
    'piano':    Patch('grand', 'hit', release=0.13, range=20, hand=Hand(2, 5, 0.07, 1)),
    'upright':  Patch('upright', 'hit', release=0.13, range=18, hand=Hand(3, 6, 0.08, 1)),
    'harp':     Patch('harp', 'hit', range=18, ring=True, hand=Hand(-4, 6, 0.08, 2)),
    'harpsi':   Patch('harpsi', 'hit', release=0.1, range=8, hand=Hand(0, 5, 0.05, 2)),
    'flute':    Patch('flute', 'sus', 'stac', release=0.09, range=17, hand=Hand(3, 6, 0.07, 4)),
    'piccolo':  Patch('piccolo', 'sus', 'stac', release=0.07, range=12, hand=Hand(0, 6, 0.07, 4)),
    'clarinet': Patch('clarinet', 'sus', 'stac', release=0.08, range=18, hand=Hand(5, 7, 0.07, 4)),
    'bassoon':  Patch('bassoon', 'sus', 'stac', release=0.08, range=15, hand=Hand(6, 7, 0.07, 4)),
    'oboe':     Patch('oboe', 'sus', 'stac', release=0.08, range=15, hand=Hand(4, 6, 0.06, 4)),
    'tenor':    Patch('tenorsax', 'nv', 'stac', release=0.09, range=14, vib=(5.2, 14, 0.3), hand=Hand(9, 7, 0.07, 5)),
    'alto':     Patch('altosax', 'sus', release=0.08, range=14, vib=(5.3, 16, 0.28), hand=Hand(7, 7, 0.07, 5)),
    'trumpet':  Patch('trumpet', 'nv', 'stac', release=0.08, range=17, vib=(5.4, 9, 0.35), hand=Hand(1, 4, 0.05, 4)),
    'harmon':   Patch('trumpet', 'harmon', release=0.08, range=14, vib=(5.2, 8, 0.4), hand=Hand(8, 7, 0.07, 4)),
    'straight': Patch('trumpet', 'straight', 'stac', release=0.07, range=14, hand=Hand(1, 4, 0.05, 4)),
    'trombone': Patch('trombone', 'sus', 'stac', release=0.09, range=17, hand=Hand(1, 4, 0.05, 4)),
    'horn':     Patch('horn', 'sus', 'stac', release=0.14, range=17, hand=Hand(4, 6, 0.05, 4)),
    'tuba':     Patch('tuba', 'sus', 'stac', release=0.1, range=14, hand=Hand(5, 6, 0.06, 4)),
    'violins':  Patch('violins', 'sus', 'spic', release=0.24, range=20, hand=Hand(2, 6, 0.05, 3)),
    'violas':   Patch('violas', 'sus', 'spic', release=0.24, range=20, hand=Hand(3, 6, 0.05, 3)),
    'celli':    Patch('celli', 'sus', 'spic', release=0.24, range=20, hand=Hand(3, 6, 0.05, 3)),
    'glass':    Patch('glass', 'sus', release=0.8, range=10, hand=Hand(0, 10)),
    'chimes':   Patch('chimes', 'hit', range=12, ring=True, hand=Hand(0, 6)),
    'timpani':  Patch('timpani', 'hit', range=20, ring=True, hand=Hand(2, 4)),
}

# the desk for each: what is always done to that instrument
D = {
    'upbass':   dict(stand='bass', eq=(('hp', 36), ('peak', 80, 1.2, -5.5), ('peak', 250, 1.0, -2.5), ('peak', 800, 0.8, 3), ('peak', 2400, 0.9, 4), ('lp', 8500)), comp=dict(thresh=-19, ratio=3.5, attack=22, release=130), sat=1.6, width=0.3, room=-16, studio=-24),
    'arcobass': dict(stand='basses', eq=(('hp', 32), ('peak', 300, 1, -3)), room=-10, studio=-18, hall=-17, width=0.6),
    'ebass':    dict(stand='bass', eq=(('hp', 34), ('peak', 80, 0.8, 1.5), ('peak', 250, 1.0, -3), ('peak', 1100, 0.8, 3), ('lp', 6000)), comp=dict(thresh=-20, ratio=4, attack=18, release=110), sat=1.8, room=-22, studio=-30),
    'pickbass': dict(stand='bass', eq=(('hp', 36), ('peak', 90, 0.8, 1), ('peak', 250, 1.0, -3), ('peak', 1600, 0.8, 3), ('lp', 7000)), comp=dict(thresh=-20, ratio=4, attack=18, release=110), sat=2.0, room=-20, studio=-28),
    'twang':    dict(stand='guitar', pan=-0.22, eq=(('hp', 95), ('peak', 240, 1, -2), ('peak', 1500, 0.8, 2), ('peak', 3400, 0.9, 2), ('lp2', 6800)), comp=dict(thresh=-21, ratio=3, attack=14, release=160), sat=1.7, spring=-9, trem=(5.4, 0.22), room=-12, studio=-20, plate=-22),
    'chop':     dict(stand='guitar2', width=0.7, pan=0.55, eq=(('hp', 260), ('peak', 900, 0.8, -2), ('peak', 2800, 0.8, 3), ('lp', 7000)), comp=dict(thresh=-20, ratio=3, attack=6, release=80), room=-10, studio=-18),
    'jazzgtr':  dict(stand='guitar2', pan=0.45, eq=(('hp', 110), ('peak', 300, 1, -2), ('peak', 2200, 0.8, 1.5), ('lp', 5500)), comp=dict(thresh=-20, ratio=2.5, attack=15, release=140), sat=1.3, room=-10, studio=-18, plate=-24),
    'vibes':    dict(stand='vibes', width=0.6, pan=0.3, eq=(('hp', 150), ('peak', 420, 0.9, -2), ('hs', 5000, 1)), trem=(5.1, 0.16), room=-10, studio=-18, plate=-17),
    'softvibes': dict(stand='vibes', pan=0.25, eq=(('hp', 140), ('peak', 420, 0.9, -2)), trem=(3.4, 0.25), room=-10, studio=-16, plate=-13),
    'marimba':  dict(stand='marimba', width=0.6, pan=-0.35, eq=(('hp', 90), ('peak', 3000, 0.9, 3)), room=-7, studio=-15, plate=-22),
    'glock':    dict(stand='vibes', pan=0.35, eq=(('hp', 600), ('hs', 9000, -3)), room=-8, studio=-14, plate=-13),
    'piano':    dict(stand='piano', pan=-0.2, eq=(('hp', 60), ('peak', 300, 0.9, -3), ('peak', 3500, 0.9, 1.5)), comp=dict(thresh=-17, ratio=2.2, attack=15, release=150), room=-11, studio=-18, plate=-22),
    'upright':  dict(stand='piano', pan=-0.3, eq=(('hp', 80), ('peak', 350, 0.9, -3)), comp=dict(thresh=-17, ratio=2.5, attack=12, release=150), room=-10, studio=-16),
    'harp':     dict(stand='harp', pan=0.45, eq=(('hp', 70), ('peak', 350, 0.9, -2), ('hs', 6000, 1.5)), room=-9, studio=-16, hall=-13),
    'harpsi':   dict(stand='piano', pan=-0.35, eq=(('hp', 160), ('hs', 6500, -4)), room=-9, studio=-15, plate=-20),
    'flute':    dict(stand='flute', pan=-0.25, eq=(('hp', 230), ('peak', 2700, 1, -1.5), ('hs', 8000, -1)), room=-8, studio=-16, plate=-18),
    'piccolo':  dict(stand='flute', pan=-0.35, eq=(('hp', 420), ('hs', 5500, -4)), room=-7, studio=-14, plate=-17),
    'clarinet': dict(stand='clarinet', pan=0.22, eq=(('hp', 130), ('peak', 1600, 1, -1)), room=-8, studio=-16, plate=-19),
    'bassoon':  dict(stand='bassoon', pan=0.35, eq=(('hp', 60), ('peak', 500, 1, -1.5)), room=-8, studio=-16, plate=-22),
    'oboe':     dict(stand='oboe', pan=-0.1, eq=(('hp', 200), ('peak', 1300, 1, -2), ('peak', 3000, 1, -1.5)), room=-8, studio=-15, plate=-17),
    'tenor':    dict(stand='sax', pan=0.12, eq=(('hp', 100), ('peak', 380, 1, -1.5), ('peak', 2600, 0.9, 1)), comp=dict(thresh=-19, ratio=2.5, attack=12, release=130), sat=1.3, room=-9, studio=-17, plate=-17),
    'alto':     dict(stand='sax', pan=-0.1, eq=(('hp', 150), ('peak', 2900, 1, -1.5)), comp=dict(thresh=-19, ratio=2.5, attack=12, release=130), sat=1.3, room=-9, studio=-17, plate=-17),
    'trumpet':  dict(stand='trumpet', pan=0.25, eq=(('hp', 190), ('peak', 3200, 0.9, -2.5), ('hs', 8000, -2)), comp=dict(thresh=-18, ratio=2.5, attack=8, release=110), sat=1.25, room=-7, studio=-15, plate=-18),
    'harmon':   dict(stand='trumpet', pan=0.15, eq=(('hp', 260), ('peak', 2600, 1, -2), ('hs', 7000, -3)), room=-10, studio=-17, plate=-15),
    'straight': dict(stand='trumpet', pan=0.3, eq=(('hp', 240), ('peak', 3000, 1, -3), ('hs', 7000, -3)), room=-7, studio=-15, plate=-18),
    'trombone': dict(stand='trombone', pan=-0.35, eq=(('hp', 75), ('peak', 420, 1, -1.5), ('peak', 2400, 0.9, 1.5)), comp=dict(thresh=-18, ratio=2.5, attack=10, release=110), sat=1.3, room=-7, studio=-15, plate=-20),
    'horn':     dict(stand='horn', pan=-0.45, eq=(('hp', 80), ('peak', 480, 1, -1.5), ('peak', 1800, 0.9, 1.5)), room=-6, studio=-15, hall=-13),
    'tuba':     dict(stand='tuba', pan=0.12, eq=(('hp', 36), ('peak', 240, 1, -2)), comp=dict(thresh=-18, ratio=2.5, attack=15, release=130), width=0.5, room=-9, studio=-17),
    'violins':  dict(stand='violins', pan=-0.35, eq=(('hp', 180), ('peak', 2800, 0.9, -1.5), ('hs', 9000, 1)), room=-8, studio=-16, hall=-10),
    'violas':   dict(stand='violas', pan=0.12, eq=(('hp', 130), ('peak', 420, 1, -1)), room=-8, studio=-16, hall=-10),
    'celli':    dict(stand='celli', pan=0.4, eq=(('hp', 62), ('peak', 320, 1, -2)), room=-8, studio=-16, hall=-12),
    'glass':    dict(stand='harp', eq=(('hp', 300),), room=-8, hall=-6),
    'chimes':   dict(stand='vibes', pan=0.2, eq=(('hp', 200),), room=-8, plate=-12),
    'timpani':  dict(stand='timpani', eq=(('hp', 45), ('peak', 260, 1, -2)), width=0.7, room=-6, studio=-14, hall=-13),
}


STEMS = None
DRY = False  # the parts read and checked, and nothing played (make.py --dry)


class Session:
    """A piece being recorded: its tempo and swing, the players called for, the desk they come up on."""
    def __init__(self, lib, name, bpm, bars, bar=4.0, swing=None, tail=4.0, lead=0.25):
        self.lib, self.name, self.bpm, self.bar, self.bars = lib, name, bpm, bar, bars
        self.swing = swing or STRAIGHT
        self.lead = lead
        self.length = bars * bar * 60 / bpm
        self.seconds = self.length + lead + tail
        self.desk = Desk(self.seconds, lead)
        self.desk.every = 4 * bar * 60 / bpm
        self.desk.stems = STEMS and f'{STEMS}/{name}'
        self.report = Report()
        self.kits = Kits(lib)
        self.score = {}
        self.chart = []   # the chords, for the page's own check

    def sec(self, bar, beat=0.0):
        return self.lead + (bar * self.bar + beat) * 60 / self.bpm

    def play(self, player, ns, level, group='bed', name=None, patch=None, shape=None, **desk):
        """A line played by a player and put up on the desk at `level` LUFS."""
        import dataclasses
        name = name or player
        if not ns:
            return None
        pt = P[player]
        if patch:
            pt = dataclasses.replace(pt, **patch)
        if DRY:
            from .library import INST
            lo, hi = INST[pt.inst]['compass']
            bad = [n for n in ns if not lo <= n.midi <= hi]
            if bad:
                print(f'{self.name}/{name}: outside {lo} to {hi}: ' + ', '.join(f'{n.midi} at bar {n.beat // self.bar + 1:g}' for n in bad[:8]))
            self.score.setdefault(group, {})[name] = ns
            return None
        x = perform(self.lib, pt, ns, self.bpm, self.seconds, f'{self.name}/{name}', self.swing, self.report, self.lead, shape)
        self.score.setdefault(group, {})[name] = ns
        d = {**D[player], **desk}
        return self.desk.add(name, x, level, group, **d)

    def sticks(self, hits, level, group='bed', name='kit', hand=None, **desk):
        if DRY:
            self.score.setdefault(group, {})[name] = hits
            return None
        m = self.kits.sticks(hits, self.bpm, self.seconds, f'{self.name}/{name}', self.swing, hand or Hand(0, 3.5), self.lead, self.report)
        self.score.setdefault(group, {})[name] = hits
        return self.desk.kit(m, level, group, **desk)

    def brushes(self, hits, level, group='bed', name='brushes', stir=None, **desk):
        if DRY:
            self.score.setdefault(group, {})[name] = hits
            return None
        x = self.kits.brushes(hits, self.bpm, self.seconds, f'{self.name}/{name}', self.swing, Hand(2, 5), self.lead, stir, self.report)
        self.score.setdefault(group, {})[name] = hits
        d = dict(stand='kit', eq=(('hp', 35), ('peak', 70, 0.9, 3), ('peak', 380, 1, -3), ('hs', 9000, 1.5)), comp=dict(thresh=-19, ratio=2.5, attack=12, release=110, mix=0.7), room=-8, studio=-16, plate=-26)
        return self.desk.add(name, x, level, group, **{**d, **desk})

    def hands(self, hits, level, group='bed', name='hands', pans=None, tune=None, depth=14.0, late=1, loose=5, ring=None, **desk):
        if DRY:
            self.score.setdefault(group, {})[name] = hits
            return None
        x = self.kits.hands(hits, self.bpm, self.seconds, f'{self.name}/{name}', pans, self.swing, Hand(late, loose), self.lead, tune, depth, self.report, ring)
        self.score.setdefault(group, {})[name] = hits
        d = dict(stand='hands', eq=(('hp', 120),), room=-9, studio=-16)
        return self.desk.add(name, x, level, group, **{**d, **desk})

    def typewriter(self, hits, level, group='bed', name='typewriter', **desk):
        self.score.setdefault(group, {})[name] = hits
        if DRY:
            return None
        x = self.kits.typewriter(hits, self.bpm, self.seconds, f'{self.name}/{name}', self.swing, self.lead, self.report)
        return self.desk.add(name, x, level, group, **{**dict(stand='office', pan=-0.45, eq=(('hp', 90), ('peak', 3000, 0.8, 3), ('lp', 11000)), room=-6, studio=-15), **desk})

    def bed(self, inst, art, pitches, a, b, level, group='bed', name='bed', times=6.0, lp=2600, hp=160, fade=3.0, move=0.5, **desk):
        """A still, wide thing made from recordings of notes drawn out many times their length, from bar `a` to bar `b`."""
        if DRY:
            return None
        r = rng('bed', self.name, name)
        n = int((b - a) * self.bar * 60 / self.bpm * dsp.SR + fade * dsp.SR)
        x = np.zeros((n, 2), np.float32)
        for m in pitches:
            zs = sorted(self.lib.of(inst, art), key=lambda z: (abs(z['want'] - m), z['key']))
            z = zs[0]
            y, sr = self.lib.audio(z['key'])
            y = y[z['on'] + int(0.15 * sr): int(z['end'] * sr)]
            ratio = sr / dsp.SR * 2 ** ((m - z['tune']) / 12)
            y = dsp.read(y, 0, ratio, int(len(y) / ratio))
            if y.shape[1] == 1:
                y = np.repeat(y, 2, 1)
            y = dsp.stretch(y, max(times, 1.05 * n / len(y)), r)[:n]
            y /= np.sqrt((y ** 2).mean()) + 1e-9
            x[: len(y)] += y * 0.1
            self.report.used.setdefault(z['key'], [z['cents'], 0, 0.0])[1] += 1
        t = np.arange(n) / dsp.SR
        w = np.minimum(1, np.minimum(t / fade, (n / dsp.SR - t) / fade))
        x *= (np.sin(np.pi / 2 * np.clip(w, 0, 1)) ** 2)[:, None].astype(np.float32)
        ph = r.uniform(0, 6.28)
        x = dsp.moving_lowpass(x, lp * 2 ** (move * np.sin(2 * np.pi * t / 17.3 + ph)), 0.7)
        full = np.zeros((self.desk.n, 2), np.float32)
        i0 = int(self.sec(a) * dsp.SR)
        k = min(n, self.desk.n - i0)
        full[i0: i0 + k] = x[:k]
        return self.desk.add(name, full, level, group, **{**dict(eq=(('hp', hp),), room=None, studio=None, hall=-14, width=1.25), **desk})

    def swell(self, set_, pattern, bar, level, group='bed', name='swell', length=1.8, beat=0.0, tune=0, **desk):
        """A recording played backwards so that it arrives on a beat."""
        if DRY:
            return None
        zs = self.kits.strokes(set_, pattern)
        z = zs[len(zs) * 2 // 3]
        x, sr = self.lib.audio(f'{set_}/{z[0]}')
        y = dsp.read(x[z[1]['on']:], 0, sr / dsp.SR * 2 ** (tune / 12), int(length * dsp.SR))
        if y.shape[1] == 1:
            y = np.repeat(y, 2, 1)
        y = y[::-1].copy()
        y *= np.linspace(0, 1, len(y))[:, None].astype(np.float32) ** 1.5
        y[-240:] *= np.linspace(1, 0, 240)[:, None].astype(np.float32)
        full = np.zeros((self.desk.n, 2), np.float32)
        i1 = int(self.sec(bar, beat) * dsp.SR)
        i0 = max(0, i1 - len(y))
        full[i0:i1] = y[len(y) - (i1 - i0):]
        self.report.used.setdefault(f'{set_}/{z[0]}', [None, 0, 0.0])[1] += 1
        return self.desk.add(name, full, level, group, **{**dict(eq=(('hp', 180),), room=None, studio=-18, plate=-14), **desk})


def comp(chs, pattern, lo, hi, n, vel=0.5, dur=0.4, root=False, seed='comp', art=''):
    """Chords struck where a pattern of (beat in the bar, touch, length) says, led smoothly from one to the next."""
    out, last = [], None
    r = rng(seed)
    end = chs[-1].beat + chs[-1].dur
    bar = 4.0
    b = chs[0].beat
    k = 0
    while b < end - 1e-6:
        for beat, v, d in pattern[k % len(pattern)]:
            t = b + beat
            if t >= end:
                continue
            c = next(x for x in chs if x.beat - 1e-6 <= t < x.beat + x.dur - 1e-6)
            # a push onto the next chord plays the next chord
            nx = next((x for x in chs if 0 < x.beat - t <= 0.5 + 1e-6), None)
            c = nx if nx and d > 0.45 else c
            last = voicing(c, lo, hi, n, last, root)
            for m in last:
                out.append(Note(t, d, m, v * vel * (1 + 0.04 * r.standard_normal()), art))
        b += bar
        k += 1
    return out


def pads(chs, lo, hi, n, vel=0.4, root=False, over=0.0):
    """Held chords, each voice joined to its next."""
    out, last = [], None
    for c in chs:
        last = voicing(c, lo, hi, n, last, root)
        for m in last:
            out.append(Note(c.beat, c.dur + over, m, vel, '', '-'))
    return out


def walk(chs, lo=28, hi=50, seed='walk', vel=0.62, last=None):
    """A bass that walks: the chord's root on its first beat, chord tones and steps between, a step into the next root."""
    r = rng(seed)
    out = []
    pos = last or (lo + hi) // 2 - 4
    for i, c in enumerate(chs):
        nb = int(round(c.dur))
        nxt = chs[(i + 1) % len(chs)].bass
        cands = [m for m in range(lo, hi + 1) if m % 12 == c.bass]
        root = min(cands, key=lambda m: abs(m - pos) + (4 if m == pos else 0))
        line = [root]
        goal = min([m for m in range(lo, hi + 1) if m % 12 == nxt], key=lambda m: abs(m - root - r.choice([-5, 5])))
        scale = [(c.root + t) % 12 for t in ((0, 2, 3, 5, 7, 9, 10) if 3 in c.tones and 6 not in c.tones else (0, 1, 3, 5, 6, 8, 10) if 6 in c.tones else (0, 2, 4, 5, 7, 9, 10) if 10 in c.tones else (0, 2, 4, 6, 7, 9, 11))]
        for k in range(1, nb):
            left = nb - k
            cur = line[-1]
            if left == 1:
                opts = [goal + d for d in (-1, 1, -2, 2) if lo <= goal + d <= hi and goal + d != cur]
                w = [3, 2, 1, 1.4][: len(opts)]
            else:
                want = cur + (goal - cur) / (left + 0.5)
                opts = [m for m in range(max(lo, cur - 7), min(hi, cur + 7) + 1) if m != cur and (m % 12 in c.pcs() if k % 2 == 0 else m % 12 in scale)]
                w = [1 / (1 + abs(m - want)) ** 1.5 for m in opts]
            w = np.array(w) / sum(w)
            line.append(int(opts[int(r.choice(len(opts), p=w))]))
        for k, m in enumerate(line):
            out.append(Note(c.beat + k, 1.0, m, vel * (1.06 if k % 2 == 0 else 0.97), ''))
            if r.random() < 0.09 and k < nb - 1:
                out.append(Note(c.beat + k + 0.5, 0.42, m, vel * 0.5, ''))
        pos = line[-1]
    return out
