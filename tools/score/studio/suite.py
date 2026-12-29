"""A suite's recording: every section and every layer of trouble a session of its own, and then all of them checked together."""
import json
import os
import numpy as np
import soundfile as sf
from . import band, dsp
from .band import Session
from .desk import master


def suite(lib, work, only, save, report, name, bpm, bar, swing, sections, rungs, chords, mod, rung, bed, layer, key, bars=16):
    from .works import page, readings
    got = {}
    for n, (plan, tune) in list(sections.items()) + [(k, (v[0], None)) for k, v in rungs.items()]:
        full = f'{name}-{n}'
        path = os.path.join(work, 'masters', full + '.wav')
        if only and n not in only:
            if os.path.exists(path):
                got[n] = sf.read(path, dtype='float32')[0]
            continue
        s = Session(lib, full, bpm, bars, bar=bar, swing=swing, tail=3.6)
        s.chart = chords[plan]
        if n in rungs:
            rung(s, rungs[n][1], plan)
        else:
            mod[n](s)
        if band.DRY:
            page(s)
            continue
        x = s.desk.mix('bed')
        s.desk._read('all', x)
        if n in rungs:
            lv = layer[rungs[n][1]]
            y, said = master(x, lv, -4.0, glue=False, sat=1.05, tilt=(('hs', 4500, 2.0),))
        else:
            y, said = master(x, **bed)
        info = dict(name=full, suite=name, clip=n, bpm=bpm, beats=bar, bars=bars, lead=s.lead, cuts=list(range(0, bars + 1, 4)), key=key, plan=plan, tune=tune, rung=rungs[n][1] if n in rungs else 0, master=said, **report(s))
        save(work, full, y, info)
        got[n] = y
        print(full, 'LUFS', round(dsp.lufs(y), 2), 'TP', round(dsp.true_peak_db(y), 2), said)
        readings(s.desk, 4)
    if band.DRY:
        return
    # the ladder over each section, as the player adds them
    for n, (plan, _) in sections.items():
        x = got.get(n)
        if x is None:
            continue
        x = x.copy()
        said = [f'{dsp.lufs(x):.1f}']
        for k in (1, 2, 3):
            r = next((q for q, v in rungs.items() if v == (plan, k)), None)
            if r not in got:
                break
            m = min(len(x), len(got[r]))
            x[:m] += got[r][:m]
            said.append(f'{dsp.lufs(x):.1f} ({dsp.true_peak_db(x):.1f})')
        print(f'  {name}-{n} with the ladder: ' + ', '.join(said))
