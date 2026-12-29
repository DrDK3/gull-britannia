"""An ear of sorts for the page: every note held against the chord it is held over, and every pair of notes sounding together."""

NAMES = 'C Db D Eb E F F# G Ab A Bb B'.split()


def name(m):
    return f'{NAMES[m % 12]}{m // 12 - 1}'


def check(parts, chs, bar=4.0, long=0.9, skip=()):
    """`parts`: {name: notes}. Says which long notes rub a semitone against a tone of their chord (a dominant's own flat nine and sharp
    nine excepted), and which are outside the chord altogether on a strong beat."""
    out = []
    at = lambda b: next((c for c in chs if c.beat - 1e-6 <= b < c.beat + c.dur - 1e-6), None)
    for who, ns in parts.items():
        if who in skip or not ns or not hasattr(ns[0], 'midi'):
            continue
        for n in ns:
            # a note is judged where it leans: on the first beat it holds through
            b = n.beat if abs(n.beat - round(n.beat)) < 1e-6 else (int(n.beat) + 1.0 if n.dur > 1.0 - (n.beat % 1) + 0.4 else n.beat)
            c = at(b)
            if c is None or n.beat + n.dur - b < long:
                continue
            pcs = c.pcs()
            p = n.midi % 12
            if p in pcs:
                continue
            rub = [q for q in pcs if (p - q) % 12 == 1]
            under = [q for q in pcs if (q - p) % 12 == 1]
            if rub or under:
                out.append(f'{who}: {name(n.midi)} at bar {n.beat // bar + 1:g} beat {n.beat % bar + 1:g} for {n.dur:g} over {c.name}: a semitone {"over" if rub else "under"} {NAMES[(rub or under)[0]]}')
    return out
