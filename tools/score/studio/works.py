"""Each piece from its score to its master: recorded, mixed, mastered, written to the work directory with what was measured."""
import importlib
import json
import os
import time
import numpy as np
import soundfile as sf
from . import band, dsp, harmony
from .desk import master

# the order a piece's clips lie in, in its file: what is wanted first comes first
ORDER = {'day': ['amble', 'sidle', 'errand', 'gossip', 'x1', 'y1', 'washing', 'lookout', 'x2', 'y2', 'x3', 'y3'], 'night': ['lamps', 'watch', 'cat', 'tide', 'n1', 'm1', 'moon', 'ledger', 'n2', 'm2', 'n3', 'm3'], 'places': ['town', 'kingswear', 'castle', 'yard', 'college', 'creek', 'range', 'evening'], 'free': ['open'], **{f'm{n}': ['open', 'own'] for n in range(1, 10)}}
ALL = ['theme', 'day', 'night', 'action', 'stings', 'ends', 'briefing', 'files', 'free', 'places', 'epilogue', 'credits']


def save(work, name, x, info):
    os.makedirs(os.path.join(work, 'masters'), exist_ok=True)
    sf.write(os.path.join(work, 'masters', f'{name}.wav'), x, dsp.SR, subtype='PCM_24')
    json.dump(info, open(os.path.join(work, 'masters', f'{name}.json'), 'w'), indent=1)


def report(s):
    r = s.report
    off = np.concatenate([np.abs(np.array(v)) for v in r.off.values()]) if r.off else np.zeros(1)
    cents = [abs(u[0]) for u in r.used.values() if u[0] is not None]
    return dict(strokes=r.count, recordings=len(r.used), cents_median=round(float(np.median(cents)), 1) if cents else 0, cents_most=round(max(cents), 1) if cents else 0,
                shift_most=round(max((u[2] for u in r.used.values()), default=0), 2), onset_ms_median=round(float(np.median(off)), 1), onset_ms_most=round(float(off.max()), 1),
                used=sorted(r.used))


def readings(desk, part):
    """The balance, a column to every part: each channel against the whole."""
    whole = desk.meter.get('all')
    for n, v in desk.meter.items():
        print('  %-24s' % n, ' '.join('%5s' % ('.' if q <= -60 else f'{q - w:.0f}' if n != 'all' else f'{q:.0f}') for q, w in zip(v, whole)))


def page(s):
    """What the page says of itself: how many notes, and which held ones rub against their chord."""
    parts = {n: v for g in s.score.values() for n, v in g.items()}
    print(f'{s.name}: {len(parts)} parts, {sum(len(v) for v in parts.values())} notes and strokes')
    for line in harmony.check(parts, s.chart, s.bar):
        print('  ' + line)


def make(lib, piece, work, only=None):
    t = time.time()
    mod = importlib.import_module(f'pieces.{piece}')
    if hasattr(mod, 'make'):
        mod.make(lib, work, only, save, report)
    else:
        s = mod.record(lib)
        if band.DRY:
            page(s)
            return
        x = s.desk.mix('bed')
        s.desk.stems = None
        s.desk._read('all', x)
        y, said = master(x, **mod.MASTER)
        save(work, piece, y, dict(name=piece, bpm=s.bpm, beats=s.bar, bars=s.bars, lead=s.lead, cuts=mod.CUTS, key=mod.KEY, master=said, channels=s.desk.notes, **report(s)))
        print(piece, 'LUFS', round(dsp.lufs(y), 2), 'TP', round(dsp.true_peak_db(y), 2), said)
        readings(s.desk, 4)
    print(f'{piece}: {time.time() - t:.0f} s')
