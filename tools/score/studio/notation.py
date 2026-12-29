"""How the score is written down: notes, chords and dynamics as text, in bars that are counted.

  Bb4:e  F4:e  G4:e  C5:q.-  Bb4:h      a note and its length: w h q e s t (a thirty-second), a dot, `3` for a triplet's
                                        note (e3), `+` to add lengths (h+e)
  [Bb3 D4 F4]:q                         notes together
  r:q                                   a rest
  after the length: ' short, > leaned on, - joined to the next, ~ with a fall at the end, _ with a scoop into it, * a ghost
  @.6  /@.8                             a dynamic (0 to 1), and one arrived at evenly from the last
  |                                     a bar line: the bars are counted, and one of the wrong length is an error
"""
import re
from dataclasses import dataclass, field, replace

STEP = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
LEN = {'w': 4.0, 'h': 2.0, 'q': 1.0, 'e': 0.5, 's': 0.25, 't': 0.125}


@dataclass
class Note:
    beat: float
    dur: float
    midi: int
    vel: float = 0.6
    art: str = ''
    marks: str = ''


def midi(name):
    m = re.fullmatch(r'([A-G])(##|#|bb|b)?(-?\d)', name)
    if not m:
        raise ValueError(f'not a note: {name}')
    return 12 * (int(m[3]) + 1) + STEP[m[1]] + {None: 0, '#': 1, 'b': -1, '##': 2, 'bb': -2}[m[2]]


def length(s):
    t = 0.0
    for p in s.split('+'):
        m = re.fullmatch(r'([whqest])(3)?(\.*)', p)
        if not m:
            raise ValueError(f'not a length: {s}')
        v = LEN[m[1]] * (2 / 3 if m[2] else 1)
        t += v * (2 - 0.5 ** len(m[3]))
    return t


_TOK = re.compile(r'\[[^\]]+\]:\S+|\S+')


def notes(text, vel=0.6, at=0.0, bar=4.0, up=0, art=''):
    """The notes of a line, from beat `at`. `up`: semitones."""
    out, t, marks = [], at, [(at, vel)]
    count = 0
    start = at
    for tok in _TOK.findall(text):
        if tok == '|':
            count += 1
            if abs((t - start) - bar) > 1e-3 and not (abs(t - start) < 1e-6):
                raise ValueError(f'bar {count} has {t - start:g} beats, not {bar:g}: … {text[:60]}')
            start = t
        elif tok[0] == '@':
            marks.append((t, float(tok[1:]), 'set'))
        elif tok[:2] == '/@':
            marks.append((t, float(tok[2:]), 'ramp'))
        else:
            body, _, rest = tok.rpartition(':')
            m = re.match(r"[whqest3.+]+", rest)
            if not body or not m:
                raise ValueError(f'cannot read {tok}')
            d = length(m[0])
            flags = rest[m.end():]
            if body != 'r':
                for n in body.strip('[]').split():
                    out.append(Note(t, d, midi(n) + up, 0, art, flags))
            t += d
    # the dynamics
    def level(b):
        v = marks[0][1]
        prev = marks[0]
        for k in marks[1:]:
            if k[2] == 'ramp' and prev[0] <= b < k[0]:
                return prev[1] + (k[1] - prev[1]) * (b - prev[0]) / max(1e-9, k[0] - prev[0])
            if k[0] <= b + 1e-9:
                v, prev = k[1], k
        return v
    for n in out:
        n.vel = level(n.beat) * (1.12 if '>' in n.marks else 0.5 if '*' in n.marks else 1.0)
    return out


def shift(ns, beats=0.0, up=0, vel=1.0):
    return [replace(n, beat=n.beat + beats, midi=n.midi + up, vel=n.vel * vel) for n in ns]


# ------------------------------------------------------------------ chords

QUAL = {
    '': (0, 4, 7), '6': (0, 4, 7, 9), '69': (0, 4, 7, 9, 14), 'maj7': (0, 4, 7, 11), 'maj9': (0, 4, 7, 11, 14), 'add9': (0, 4, 7, 14),
    'maj7#11': (0, 4, 7, 11, 18), '7': (0, 4, 7, 10), '9': (0, 4, 7, 10, 14), '13': (0, 4, 7, 10, 14, 21), '7b9': (0, 4, 7, 10, 13), '7#9': (0, 4, 7, 10, 15),
    '7b13': (0, 4, 7, 10, 20), '7alt': (0, 4, 8, 10, 15), '9sus': (0, 5, 7, 10, 14), '7sus': (0, 5, 7, 10), 'sus': (0, 5, 7), '7#11': (0, 4, 7, 10, 18),
    'm': (0, 3, 7), 'm6': (0, 3, 7, 9), 'm69': (0, 3, 7, 9, 14), 'm7': (0, 3, 7, 10), 'm9': (0, 3, 7, 10, 14), 'm11': (0, 3, 7, 10, 17), 'mM7': (0, 3, 7, 11),
    'madd9': (0, 3, 7, 14), 'm7b5': (0, 3, 6, 10), 'dim7': (0, 3, 6, 9), 'dim': (0, 3, 6), 'aug': (0, 4, 8), '5': (0, 7),
}


@dataclass
class Chord:
    beat: float
    dur: float
    name: str
    root: int
    tones: tuple
    bass: int

    def pcs(self):
        return [(self.root + i) % 12 for i in self.tones]


def chord(name):
    m = re.fullmatch(r'([A-G](?:#|b)?)([^/]*)(?:/([A-G](?:#|b)?))?', name)
    if not m or m[2] not in QUAL:
        raise ValueError(f'not a chord: {name}')
    pc = lambda s: (STEP[s[0]] + {'#': 1, 'b': -1}.get(s[1:], 0)) % 12
    return pc(m[1]), QUAL[m[2]], pc(m[3] or m[1])


def changes(text, at=0.0, bar=4.0, up=0):
    """`Gm7 | C9 | Am7b5 D7b9 |`: the chords of each bar share it evenly; `Gm7*3 D7` gives the first three parts in four."""
    out, t = [], at
    for b in [x for x in text.split('|') if x.strip()]:
        toks = b.split()
        w = [float(x.split('*')[1]) if '*' in x else 1.0 for x in toks]
        for x, k in zip(toks, w):
            d = bar * k / sum(w)
            n = x.split('*')[0]
            if n == '%':
                p = out[-1]
                out.append(Chord(t, d, p.name, p.root, p.tones, p.bass))
            else:
                r, q, bs = chord(n)
                out.append(Chord(t, d, n, (r + up) % 12, q, (bs + up) % 12))
            t += d
    return out


def voicing(ch, lo, hi, n, last=None, root=False):
    """`n` notes of a chord between two notes, close to where the last ones were: thirds and sevenths first, no root unless asked."""
    import itertools
    iv = list(ch.tones)
    keep = [i for i in iv if i in (3, 4, 5, 10, 11, 9)] + [i for i in iv if i > 12] + [i for i in iv if i in (6, 7, 8)] + ([0] if root or len(iv) < 4 else [])
    want = keep[: max(n, 3)]
    if root and 0 not in want:
        want = [0] + want[: n - 1]
    pcs = [(ch.root + i) % 12 for i in want][:n]
    pool = [m for m in range(lo, hi + 1) if m % 12 in pcs]
    best = None
    for c in itertools.combinations(pool, min(n, len(pool))):
        if len({x % 12 for x in c}) < min(len(pcs), n):
            continue
        gaps = [b - a for a, b in zip(c, c[1:])]
        if any(g < 2 for g in gaps[:1]) or any(g > 9 for g in gaps):
            continue
        s = sum(abs(a - b) for a, b in zip(c, last)) * 1.0 if last else abs(sum(c) / len(c) - (lo + hi) / 2) * 1.5
        s += 2 * sum(g == 1 for g in gaps) + (3 if c[0] < 52 and gaps and gaps[0] < 5 else 0)
        if best is None or s < best[0]:
            best = (s, c)
    if best is None:
        return tuple(pool[:n])
    return best[1]
