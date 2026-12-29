"""The recorded sets: which files are which note of which instrument, and what was measured of each.

A file's name says which note it is meant to be; its pitch, its start, its loudness and its attack are measured, once, and kept
in `index.json` in the work directory. The sampler (player.py) tunes, trims and levels each note by those figures.
"""
import glob
import json
import os
import re
import numpy as np
import soundfile as sf
from numba import njit
from . import dsp

NAMES = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
VSCO, VCSL, DRUMS, SWIRL = 'vsco-2-ce', 'VCSL', 'virtuosity_drums', 'karoryfer.swirly-drums'
GTR, PASTA, MEAT, SAX = 'karoryfer.black-and-green-guitars', 'karoryfer.pastabass', 'karoryfer.meatbass', 'karoryfer.weresax'

# set, files, compass (sounding MIDI notes it may play), level (dB of its own at full touch), range (dB, soft to loud)
# kind: 'sus' held by the player, 'dec' rings and dies
INST = {
    'violins':    dict(set=VSCO, sus='Strings/Violin Section/susVib/*.wav', spic='Strings/Violin Section/Spic/*.wav', pizz='Strings/Violin Section/Pizz/*.wav', trem='Strings/Violin Section/Trem/*.wav', compass=(55, 98)),
    'violas':     dict(set=VSCO, sus='Strings/Viola Section/susvib/*.wav', spic='Strings/Viola Section/spic/*.wav', pizz='Strings/Viola Section/pizz/*.wav', trem='Strings/Viola Section/trem/*.wav', compass=(48, 84)),
    'celli':      dict(set=VSCO, sus='Strings/Cello Section/susvib/*.wav', spic='Strings/Cello Section/spic/*.wav', pizz='Strings/Cello Section/pizzT/*.wav', trem='Strings/Cello Section/trem/*.wav', compass=(36, 76)),
    'basses':     dict(set=VSCO, sus='Strings/Solo Contrabass/SusVib/*.wav', spic='Strings/Solo Contrabass/Spic/*.wav', pizz='Strings/Solo Contrabass/Pizz/*.wav', trem='Strings/Solo Contrabass/Trem/*.wav', compass=(28, 60)),
    'solovln':    dict(set=VSCO, sus='Strings/Solo Violin/Arco Vib/*.wav', spic='Strings/Solo Violin/spic/*.wav', pizz='Strings/Solo Violin/Pizz/*.wav', compass=(55, 98)),
    'flute':      dict(set=VSCO, sus='Woodwinds/Flute/susvib/*.wav', nv='Woodwinds/Flute/susNV/*.wav', stac='Woodwinds/Flute/stac/*.wav', compass=(60, 96)),
    'piccolo':    dict(set=VSCO, sus='Woodwinds/Piccolo/Sus/*.wav', stac='Woodwinds/Piccolo/Stac/*.wav', compass=(74, 106)),
    'oboe':       dict(set=VSCO, sus='Woodwinds/Oboe/Vib/*.wav', nv='Woodwinds/Oboe/Sus/*.wav', stac='Woodwinds/Oboe/Stacc/*.wav', compass=(58, 88)),
    'clarinet':   dict(set=VSCO, sus='Woodwinds/Clarinet/susLong/*.wav', stac='Woodwinds/Clarinet/stac/*.wav', compass=(50, 91)),
    'bassoon':    dict(set=VSCO, sus='Woodwinds/Bassoon/vib/*.wav', nv='Woodwinds/Bassoon/sus/*.wav', stac='Woodwinds/Bassoon/stac/*.wav', compass=(34, 74)),
    'trumpet':    dict(set=VSCO, sus='Brass/Trumpet/susvib/*.wav', nv='Brass/Trumpet/sus/*.wav', stac='Brass/Trumpet/stac/*.wav', harmon='Brass/Trumpet/harmonM-sus/*.wav', straight='Brass/Trumpet/straightM-sus/*.wav', compass=(54, 86)),
    'horn':       dict(set=VSCO, sus='Brass/F Horn/sus/*.wav', stac='Brass/F Horn/stac/*.wav', mute='Brass/F Horn/mute/*.wav', compass=(38, 79)),
    'trombone':   dict(set=VSCO, sus='Brass/Tenor Trombone/sus/*.wav', stac='Brass/Tenor Trombone/stac/*.wav', vib='Brass/Tenor Trombone/vib/*.wav', compass=(38, 74)),
    'tuba':       dict(set=VSCO, sus='Brass/Tuba/sus/*.wav', stac='Brass/Tuba/stac/*.wav', compass=(28, 62)),
    'tenorsax':   dict(set=VCSL, sus='Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato/*.wav', nv='Aerophones/Reed Aerophones/Tenor Saxophone/Non-Vibrato/*.wav', stac='Aerophones/Reed Aerophones/Tenor Saxophone/Staccato/*.wav', compass=(44, 77)),
    'altosax':    dict(set=SAX, sus='Samples/alto/*_dnm.wav', compass=(49, 82)),
    'grand':      dict(set=VCSL, hit='Chordophones/Zithers/Grand Piano, Steinway B/Sus/*.wav', short='Chordophones/Zithers/Grand Piano, Steinway B/NoSus/*.wav', compass=(21, 108), dec=True),
    'upright':    dict(set=VSCO, hit='Keys/Upright Nr1/*.wav', compass=(24, 100), dec=True),
    'harp':       dict(set=VCSL, hit='Chordophones/Composite Chordophones/Concert Harp/*.wav', compass=(28, 103), dec=True),
    'harpsi':     dict(set=VCSL, hit='Chordophones/Zithers/Harpsichord, English/Sustains/Normal/*.wav', lute='Chordophones/Zithers/Harpsichord, English/Sustains/Lute/*.wav', compass=(34, 86), dec=True),
    'vibes':      dict(set=VCSL, hit='Idiophones/Struck Idiophones/Vibraphone/Hard Mallets/*.wav', soft='Idiophones/Struck Idiophones/Vibraphone/Soft Mallets/*.wav', bow='Idiophones/Struck Idiophones/Vibraphone/Bowed/*.wav', compass=(53, 89), dec=True),
    'marimba':    dict(set=VCSL, hit='Idiophones/Struck Idiophones/Marimba/*.wav', compass=(41, 96), dec=True),
    'glock':      dict(set=VCSL, hit='Idiophones/Struck Idiophones/Glockenspiel/*.wav', compass=(79, 108), dec=True),
    'chimes':     dict(set=VCSL, hit='Idiophones/Struck Idiophones/Hand Chimes/sus*.wav', compass=(48, 96), dec=True),
    'glass':      dict(set=VCSL, sus='Idiophones/Friction Idiophones/Wine Glasses/Sustains/Slow/*.wav', compass=(58, 82)),
    'timpani':    dict(set=VCSL, hit='Membranophones/Struck Membranophones/Timpani 1/Hit/*.wav', compass=(38, 60), dec=True),
    'green':      dict(set=GTR, hit='Samples/green/ord/*.wav', stac='Samples/green/stac/*.wav', compass=(38, 84), dec=True),
    'black':      dict(set=GTR, hit='Samples/black/ord/*.wav', stac='Samples/black/stac/*.wav', compass=(38, 84), dec=True),
    'upbass':     dict(set=MEAT, hit='Samples/pizz/[a-g]*.wav', arco='Samples/arco/*.wav', compass=(24, 67), dec=True),
    'ebass':      dict(set=PASTA, hit='samples/fetuccine/*.wav', pick='samples/linguine/*.wav', mute='samples/tagliatelle/*.wav', compass=(28, 67), dec=True),
}

_NOTE = re.compile(r'(?:^|[_ ])([A-Ga-g])(#|b)?(-?\d)(?=[_.\- ]|$)')
_VEL = re.compile(r'(?:^|_)(?:vl?|dyn)(\d+)(?=[_.])|(?:^|_)(ppp|pp|p|mp|mf|ff|fff|f|soft|med|medium|loud)(?=\d?[_.])', re.I)
_ORDER = {'ppp': 0, 'pp': 1, 'p': 2, 'soft': 2, 'mp': 3, 'med': 4, 'medium': 4, 'mf': 4, 'f': 5, 'loud': 5, 'ff': 6, 'fff': 7}


def name_midi(name):
    m = _NOTE.search(name)
    if not m:
        return None
    return 12 * (int(m[3]) + 1) + NAMES[m[1].upper()] + {'#': 1, 'b': -1, None: 0}[m[2]]


def _vel(name):
    m = _VEL.search(name)
    if not m:
        return 4
    return int(m[1]) if m[1] else _ORDER[m[2].lower()]


@njit(cache=True, fastmath=True)
def _yin(x, lo, hi, w):
    d = np.zeros(hi + 1)
    for t in range(lo - 2 if lo > 2 else 1, hi + 1):
        s = 0.0
        for i in range(w):
            v = x[i] - x[i + t]
            s += v * v
        d[t] = s
    return d


def pitch(x, sr, near):
    """The pitch in MIDI notes, looked for within a semitone and a half of `near`, by the best-matching period (median of frames)."""
    f = 440 * 2 ** ((near - 69) / 12)
    lo, hi = int(sr / (f * 2 ** (1.5 / 12))), int(np.ceil(sr / (f / 2 ** (1.5 / 12)))) + 1
    mult = max(1, int(round(sr / 200 / (sr / f))))  # high notes: several periods at once, for a finer reading
    lo, hi = lo * mult, hi * mult
    if mult > 1:
        c = sr / f * mult
        lo, hi = int(c * 2 ** (-0.6 / 12)) - 1, int(c * 2 ** (0.6 / 12)) + 2
    w = max(int(0.05 * sr), hi)
    got = []
    for a in np.linspace(0, max(0, len(x) - w - hi - 4), 9).astype(int):
        s = x[a: a + w + hi + 2]
        if len(s) < w + hi + 2:
            continue
        d = _yin(s.astype(np.float64), lo, hi, w)
        i = lo + int(np.argmin(d[lo: hi + 1]))
        e = 2 * w * float(np.mean(s ** 2)) + 1e-12
        if i <= lo or i >= hi or d[i] / e > 0.35:
            continue
        den = d[i - 1] - 2 * d[i] + d[i + 1]
        t = i + (0.5 * (d[i - 1] - d[i + 1]) / den if den > 0 else 0)
        got.append(69 + 12 * np.log2(sr / t * mult / 440))
    if len(got) < 3:
        return None, 0
    return float(np.median(got)), len(got)


def clarity(x, sr, midi):
    """How nearly the sound repeats at this note's period (0 none, 1 whole)."""
    t = sr / (440 * 2 ** ((midi - 69) / 12))
    n = min(len(x) - int(t) - 2, int(0.25 * sr))
    if n < 200:
        return 0
    i = int(round(t))
    a, b = x[:n], x[i: i + n]
    return float(np.dot(a, b) / (np.sqrt(np.dot(a, a) * np.dot(b, b)) + 1e-12))


def load(path):
    x, sr = sf.read(path, dtype='float32', always_2d=True)
    return x[:, :2], sr


def study(path, nominal):
    x, sr = load(path)
    m = x.mean(axis=1)
    pk = float(np.abs(x).max()) + 1e-9
    h = max(1, int(0.002 * sr))
    e = np.sqrt(np.convolve(m ** 2, np.ones(h) / h, 'same'))
    top = e.max() + 1e-9
    on = int(np.argmax(e > top * 0.05))
    on = max(0, on - int(0.002 * sr))
    w = int(0.05 * sr)
    c = np.concatenate([[0], np.cumsum((x ** 2).mean(axis=1, dtype=np.float64))])
    body = min(len(x), on + int(1.2 * sr))
    i = np.arange(on, max(on + 1, body - w), max(1, w // 4))
    r = np.sqrt((c[np.minimum(i + w, len(x))] - c[i]) / w)
    loud = 20 * np.log10(np.sqrt(np.mean(np.sort(r ** 2)[-max(1, len(r) // 3):])) + 1e-9)
    reach = np.argmax(r > 0.6 * r[: max(1, len(r) // 2 + 1)].max())
    atk = float(i[reach] - on + w / 2) / sr if len(i) else 0
    # where it is over: the last moment within 30 dB of its body
    full = np.arange(0, max(1, len(x) - w), w)
    rf = np.sqrt((c[full + w] - c[full]) / w) if len(x) > w else np.array([1.0])
    lev = 10 ** (loud / 20)
    good = np.nonzero(rf > lev * 0.35)[0]
    end = float(full[good[-1]] + w) / sr if len(good) and len(x) > w else len(x) / sr
    out = dict(sr=sr, on=on, loud=round(float(loud), 2), peak=round(20 * np.log10(pk), 2), atk=round(atk, 4), end=round(end, 3), dur=round(len(x) / sr, 3), ch=x.shape[1])
    if nominal is not None:
        a = on + int(min(0.12, 0.25 * (len(x) - on) / sr) * sr)
        s = m[a: a + int(1.6 * sr)]
        # the set's octave names are not all the same: find which octave it is by which period repeats soonest and best
        best = None
        for o in (-12, 0, 12, 24):
            p, n = pitch(s, sr, nominal + o)
            if p is None:
                continue
            q = clarity(s, sr, p)
            if best is None or q > best[1] + 0.06 or (q > best[1] - 0.03 and o > best[2]):
                best = (p, q, o)
        out['midi'] = round(best[0], 3) if best else None
    return out


class Library:
    def __init__(self, roots, work):
        self.roots, self.work = roots, work
        self.path = os.path.join(work, 'index.json')
        self.index = json.load(open(self.path)) if os.path.exists(self.path) else {}
        self.zones, self.cache, self.held = {}, {}, 0
        self.dirty = False
        self.used = {}

    def root(self, s):
        for r in self.roots:
            p = os.path.join(r, s)
            if os.path.isdir(p):
                return p
        raise SystemExit(f'the set {s} is not in {self.roots}')

    def info(self, set_, rel, nominal=None):
        key = f'{set_}/{rel}'
        if key not in self.index:
            self.index[key] = study(os.path.join(self.root(set_), rel), nominal)
            self.dirty = True
        return self.index[key]

    def save(self):
        if self.dirty:
            json.dump(self.index, open(self.path, 'w'), indent=0, sort_keys=True)
            self.dirty = False

    def timpani(self):
        out = []
        from .player import TIMPANI
        d = INST['timpani']
        for f in sorted(glob.glob(os.path.join(glob.escape(self.root(d['set'])), d['hit']))):
            rel = os.path.relpath(f, self.root(d['set']))
            i = dict(self.info(d['set'], rel, None))
            b = os.path.basename(f)
            t = TIMPANI[int(b[7])]
            i.update(set=d['set'], rel=rel, vel=_vel(b), key=f"{d['set']}/{rel}", want=round(t), tune=t, ok=True, cents=round(100 * (t - round(t)), 1))
            out.append(i)
        return out

    def of(self, inst, art):
        """The zones of an instrument's articulation: a list of dicts, each a recording with what was measured of it."""
        k = (inst, art)
        if k in self.zones:
            return self.zones[k]
        if inst == 'timpani':
            self.zones[k] = self.timpani()
            self.save()
            return self.zones[k]
        d = INST[inst]
        root = self.root(d['set'])
        out = []
        for f in sorted(glob.glob(os.path.join(glob.escape(root), d[art]))):
            rel = os.path.relpath(f, root)
            base = os.path.basename(f)
            nom = name_midi(base)
            if nom is None:
                continue
            i = dict(self.info(d['set'], rel, nom))
            i.update(set=d['set'], rel=rel, nom=nom, vel=_vel(base), key=f"{d['set']}/{rel}")
            out.append(i)
        # one octave for the whole folder: the shift most of its recordings agree on
        sh = [round((z['midi'] - z['nom']) / 12) for z in out if z['midi'] is not None]
        shift = 12 * int(np.bincount(np.array(sh) + 3).argmax() - 3) if sh else 0
        for z in out:
            want = z['nom'] + shift
            off = None if z['midi'] is None else (z['midi'] - want + 6) % 12 - 6
            z['want'] = want
            # a reading more than 60 cents out is a misreading or a mislabelled file: such a recording is not used
            z['ok'] = off is not None and abs(off) < 0.6 and z['loud'] > -75
            z['cents'] = None if off is None else round(100 * off, 1)
            z['tune'] = want + (off if z['ok'] else 0)
        good = [z for z in out if z['ok']]
        self.zones[k] = good
        self.save()
        if not good:
            raise SystemExit(f'nothing usable for {inst} {art}')
        return good

    def audio(self, key):
        if key in self.cache:
            return self.cache[key]
        s, rel = key.split('/', 1)
        x, sr = load(os.path.join(self.root(s), rel))
        if self.held > 900e6:
            self.cache.clear()
            self.held = 0
        self.cache[key] = (x, sr)
        self.held += x.nbytes
        return x, sr
