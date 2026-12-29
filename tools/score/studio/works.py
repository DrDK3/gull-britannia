"""Each piece from its score to its master: recorded, mixed, mastered, written to the work directory with what was measured."""
import importlib
import json
import os
import time
import numpy as np
import soundfile as sf
from . import band, dsp
from .desk import master

ALL = ['theme', 'day', 'night', 'action', 'stings', 'ends']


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


def make(lib, piece, work, only=None):
    t = time.time()
    mod = importlib.import_module(f'pieces.{piece}')
    if hasattr(mod, 'make'):
        mod.make(lib, work, only, save, report)
    else:
        s = mod.record(lib)
        if band.DRY:
            print(piece, 'reads')
            return
        x = s.desk.mix('bed')
        y, said = master(x, **mod.MASTER)
        save(work, piece, y, dict(name=piece, bpm=s.bpm, beats=s.bar, bars=s.bars, lead=s.lead, cuts=mod.CUTS, master=said, channels=s.desk.notes, **report(s)))
        print(piece, 'LUFS', round(dsp.lufs(y), 2), 'TP', round(dsp.true_peak_db(y), 2), said)
        for n in s.desk.notes:
            print('  %-24s %s %s' % (n[0], n[1], n[2:]))
    print(f'{piece}: {time.time() - t:.0f} s')
