"""The drummers: a kit on sticks heard by its own six microphones, a kit on brushes, hand percussion, and the office.

A bar of drums is written as steps, one row a drum: `9..5` is a firm stroke, two rests and a middling one (1 to 9 is the
touch, `.` a rest). `drummer` plays a pattern of bars the way a person does: the backbone is kept, and ghost notes, an open
hat, a pushed bass drum come and go, so that no two bars of a section are the same; a fill is written where it is wanted.
"""
import glob
import os
import re
import numpy as np
from . import dsp
from .dsp import SR
from .library import DRUMS, SWIRL, VCSL, VSCO
from .player import STRAIGHT, Hand, rng

MICS = ('kickmic', 'snaremic', 'oh', 'mid', 'room')
STICKS = {
    'K': ('kick', 'kick_snoff'), 'S': ('snare', 'snare_center'), 'G': ('snare', 'snare_offcenter'), 'R': ('snare', 'snare_rimshot'), 'X': ('snare', 'snare_crossstick'),
    'Z': ('snare', 'snare_buzz'), 'F': ('snare', 'snare_flam'), 'T': ('htom', 'htom_center'), 'L': ('ltom', 'ltom_center'),
    'H': ('hh', 'hh_closed'), 'h': ('hh', 'hh_half'), 'O': ('hh', 'hh_open'), 'P': ('hh', 'hh_pedal'), 'D': ('ride', 'ride_ride'), 'B': ('ride', 'ride_bell'),
    'V': ('flatride', 'flatride_ride'), 'C': ('crash', 'crash_crash'),
}
HATS = 'HhOP'
BRUSH = {
    'K': 'marching_kick/marching_kick_vl*_beater.wav', 'k': 'marching_kick/marching_kick_vl*_reso.wav', 'S': 'snare_main/snare_hit_vl*_top.wav', 'G': 'snare_edge/snare_edge_vl*_top.wav',
    'T': 'tom_mhi/*.wav', 'L': 'tom_floor/*.wav', 'H': 'hat_closed/*.wav', 'O': 'hat_open/*.wav', 'P': 'hat_foot/*.wav', 'D': 'ride/*.wav', 'C': 'crash/*.wav',
}
# name: (set, files, pan)
HAND = {
    'shakeD': (DRUMS, 'Samples/perc/oh/shaker/LShaker_Shake1D*'), 'shakeU': (DRUMS, 'Samples/perc/oh/shaker/LShaker_Shake1U*'),
    'bongoH': (DRUMS, 'Samples/perc/close/bongoh/*'), 'bongoL': (DRUMS, 'Samples/perc/close/bongol/*'), 'conga': (DRUMS, 'Samples/perc/close/conga/*HitN*'), 'congaM': (DRUMS, 'Samples/perc/close/conga/*HitHM*'),
    'tumba': (DRUMS, 'Samples/perc/close/tumba/*'), 'clave': (DRUMS, 'Samples/perc/oh/claves/*'), 'tamb': (DRUMS, 'Samples/perc/oh/tambourine/*'), 'cowbell': (DRUMS, 'Samples/perc/oh/cowbell/*'),
    'tri': (DRUMS, 'Samples/perc/oh/triangle/Triangle1_Hit_*'), 'triM': (DRUMS, 'Samples/perc/oh/triangle/Triangle1_HitM_*'), 'blockH': (DRUMS, 'Samples/perc/oh/woodblock/woodblock_hi*'), 'blockL': (DRUMS, 'Samples/perc/oh/woodblock/woodblock_lo*'),
    'vibraslap': (DRUMS, 'Samples/perc/oh/vibraslap/*'), 'guiro': (DRUMS, 'Samples/perc/oh/guiro/Guiro_Fast*'), 'cabasa': (DRUMS, 'Samples/perc/close/cabasa/*'),
    'clap': (VCSL, 'Idiophones/Struck Idiophones/Claps/Clap_rr*.wav'), 'flex': (VCSL, 'Idiophones/Struck Idiophones/Flexatone/flexatone_slap*.wav'), 'fingcym': (VCSL, 'Idiophones/Struck Idiophones/Finger Cymbals/*.wav'),
    'cymswell': (VCSL, 'Idiophones/Struck Idiophones/Suspended Cymbal 1/susCymb1_cresc_2s.wav'), 'cymlong': (VCSL, 'Idiophones/Struck Idiophones/Suspended Cymbal 1/susCymb1_cresc_4s.wav'),
    'march': (VSCO, 'VSCO 1 Percussion/drums/snare/drum3_marching/snare3_[pmf]*.wav'), 'bdrum': (VSCO, 'VSCO 1 Percussion/drums/bass/bdrum_[pmf]*.wav'),
    'clash': (VSCO, 'VSCO 1 Percussion/varMetal/Cymbals/clash/*.wav'), 'softmall': (VSCO, 'VSCO 1 Percussion/varMetal/Cymbals/susp/susp_hit_softmall_[pmf]*.wav'),
    'click': (VSCO, 'VSCO 1 Percussion/varWood/wood_click*.wav'), 'brake': (VSCO, 'VSCO 1 Percussion/varMetal/various/brake_m*.wav'), 'log': (VSCO, 'VSCO 1 Percussion/varWood/log_drum/*.wav'),
    'gong': (VSCO, 'VSCO 1 Percussion/varMetal/Gong/gong/*.wav'), 'stampdrum': (VSCO, 'VSCO 1 Percussion/drums/bass/bdrum_muted_m*.wav'), 'slap': (VCSL, 'Idiophones/Struck Idiophones/Slapstick/slapstick_quiet*.wav'),
}


def steps(rows, bars_at=0.0, per=16, bar=4.0):
    """{'K': '9.....7.', …} to [(beat, piece, touch)]. Rows may hold several bars, with spaces and bar lines to read by."""
    out = []
    for piece, row in rows.items():
        s = re.sub(r'[\s|]', '', row)
        if len(s) % per:
            raise ValueError(f'{piece}: {len(s)} steps do not fill bars of {per}')
        for i, c in enumerate(s):
            if c != '.':
                out.append((bars_at + i * bar / per, piece, int(c) / 9))
    return sorted(out)


def drummer(who, pattern, bars, at=0.0, bar=4.0, per=16, ghosts=0.35, open_=0.12, push=0.15, fills=None, lift=None, crash=()):
    """`bars` bars of a pattern (a list of one or more bars as rows), varied by the player's own chance. `fills`: {bar: rows}."""
    r = rng('drummer', who)
    out, seen = [], set()
    step = bar / per
    for b in range(bars):
        rows = (fills or {}).get(b) or pattern[b % len(pattern)]
        fixed = b in (fills or {})
        for _ in range(60):
            hits = []
            for beat, p, v in steps(rows, 0, per, bar):
                if not fixed:
                    if v <= 0.36 and p in 'GS' and r.random() < 0.3:
                        continue
                    if p == 'H' and r.random() < open_ * 0.5 and (beat / step) % 4 == 2:
                        p = 'h'
                    v *= 1 + 0.06 * r.standard_normal()
                hits.append((beat, p, float(np.clip(v, 0.05, 1))))
            if not fixed:
                have = {(round(x[0] / step), x[1]) for x in hits}
                for i in range(per):
                    if r.random() < ghosts / 4 and i % 4 in (1, 3) and not any((i, q) in have for q in 'SGRX') and any(x[1] in 'SGR' for x in hits):
                        hits.append((i * step, 'G', 0.12 + 0.12 * r.random()))
                if r.random() < push and not any((per - 1, q) in have for q in 'K') and any(x[1] == 'K' for x in hits):
                    hits.append(((per - (2 if per % 4 == 0 and r.random() < 0.6 else 1)) * step, 'K', 0.42 + 0.1 * r.random()))
            sig = tuple(sorted((round(x[0] / step), x[1], round(x[2] * 7)) for x in hits))
            if sig not in seen:
                break
        seen.add(sig)
        g = lift(b) if lift else 1.0
        out += [(at + b * bar + x[0], x[1], min(1.0, x[2] * g)) for x in hits]
        if b in crash:
            out.append((at + b * bar, 'C', 0.62))
    return sorted(out)


class Kits:
    def __init__(self, lib):
        self.lib, self.lists = lib, {}

    def strokes(self, set_, pattern):
        k = (set_, pattern)
        if k not in self.lists:
            root = self.lib.root(set_)
            fs = sorted(glob.glob(os.path.join(glob.escape(root), pattern)))
            if not fs:
                raise SystemExit(f'no strokes at {k}')
            zs = []
            for f in fs:
                rel = os.path.relpath(f, root)
                zs.append((rel, self.lib.info(set_, rel)))
            zs.sort(key=lambda z: z[1]['loud'])
            self.lists[k] = zs
            self.lib.save()
        return self.lists[k]

    def _pick(self, zs, v, r, prev):
        n = len(zs)
        c = v * (n - 1)
        w = max(1.2, n * 0.07)
        i = int(np.clip(round(c + r.uniform(-w, w)), 0, n - 1))
        if zs[i][0] == prev and n > 1:
            i = i + 1 if i + 1 < n and (i == 0 or r.random() < 0.5) else i - 1
        return zs[i]

    def sticks(self, hits, bpm, seconds, who, swing=STRAIGHT, hand=Hand(0, 3.5), lead=0.25, report=None):
        """The kit on sticks: {microphone: stereo}."""
        n = int(seconds * SR)
        out = {m: np.zeros((n, 2), np.float32) for m in MICS}
        r = rng('kit', who)
        prev = {}
        drift = 0.0
        hats = sorted(x[0] for x in hits if x[1] in HATS)
        root = self.lib.root(DRUMS)
        for beat, p, v in sorted(hits):
            drum, name = STICKS[p]
            zs = self.strokes(DRUMS, f'Samples/oh/{drum}/oh_{name}*.flac')
            z = self._pick(zs, v, r, prev.get(p))
            prev[p] = z[0]
            drift = 0.8 * drift + 0.5 * hand.loose * r.standard_normal()
            t = swing(beat) * 60 / bpm + (hand.late + drift + 0.8 * r.standard_normal()) / 1000 + lead
            on = max(0, z[1]['on'] - 40)
            i0 = int(round(t * SR))
            # what the stroke's own layer does not give of the touch asked for, up to 3 dB
            g = 10 ** (np.clip(6 * (v - 0.6) + 0.6 * r.standard_normal(), -3, 2.5) / 20)
            cut = None
            if p in HATS:
                later = [h for h in hats if h > beat + 1e-6]
                if later:
                    cut = int((swing(later[0]) - swing(beat)) * 60 / bpm * SR)
            for m in MICS:
                rel = z[0].replace('Samples/oh/', f'Samples/{m}/').replace('/oh_', f'/{m}_')
                x, _ = self.lib.audio(f'{DRUMS}/{rel}')
                y = x[on:]
                if cut and cut < len(y):
                    y = y[: cut + 1200].copy()
                    y[cut:] *= np.linspace(1, 0, len(y) - cut)[:, None]
                k = min(len(y), n - i0)
                if k > 0:
                    out[m][i0: i0 + k] += y[:k] * g
            if report is not None:
                report.off.setdefault(who, []).append(hand.late + drift)
                u = report.used.setdefault(f'{DRUMS}/{z[0]}', [None, 0, 0])
                u[1] += 1
                report.count += 1
        return out

    def flat(self, hits, bpm, seconds, who, table, pans=None, swing=STRAIGHT, hand=Hand(0, 5), lead=0.25, tune=None, depth=14.0, report=None, ring=None):
        """Strokes with one microphone each: the brush kit, hand percussion, the office. `table`: name to (set, files)."""
        n = int(seconds * SR)
        out = np.zeros((n, 2), np.float32)
        r = rng('flat', who)
        prev, drift = {}, 0.0
        for beat, p, v in sorted(hits):
            set_, pat = table[p][:2]
            zs = self.strokes(set_, pat)
            z = self._pick(zs, v, r, prev.get(p))
            prev[p] = z[0]
            drift = 0.8 * drift + 0.5 * hand.loose * r.standard_normal()
            t = swing(beat) * 60 / bpm + (hand.late + drift + r.standard_normal()) / 1000 + lead
            x, sr = self.lib.audio(f'{set_}/{z[0]}')
            ratio = sr / SR * 2 ** (((tune or {}).get(p, 0) + 0.12 * r.standard_normal()) / 12)
            y = dsp.read(x, max(0, z[1]['on'] - 60), ratio, int(min(len(x) / ratio, 9 * SR)))
            # few layers: the touch asked for is made up, against the set's own loudness at that stroke
            g = 10 ** ((-20 + depth * (v - 1) - z[1]['loud']) / 20)
            a = 40
            y[:a] *= np.linspace(0, 1, a)[:, None]
            if ring:   # a hand laid on it: s to fall by two thirds
                y = y * np.exp(-np.arange(len(y)) / (ring * SR))[:, None].astype(np.float32)
            y[-400:] *= np.linspace(1, 0, min(400, len(y)))[:, None]
            y = dsp.pan(y[:, 0] if y.shape[1] == 1 else y, (pans or {}).get(p, 0)) * g
            i0 = int(round(t * SR))
            k = min(len(y), n - i0)
            if k > 0:
                out[i0: i0 + k] += y[:k]
            if report is not None:
                u = report.used.setdefault(f'{set_}/{z[0]}', [None, 0, 0])
                u[1] += 1
                report.count += 1
                report.off.setdefault(who, []).append(hand.late + drift)
        return out

    def typewriter(self, hits, bpm, seconds, who, swing=STRAIGHT, lead=0.25, report=None):
        """A machine nobody has recorded for us: each key a small wooden click, a scrap of iron and the desk under it, no two
        keys at one pitch, the touch of somebody who learned on another machine."""
        r = rng('typist', who)
        keys = [(b, 'click', v) for b, _, v in hits]
        n = int(seconds * SR)
        out = np.zeros((n, 2), np.float32)
        parts = [('click', 9.0, 2.5, 0.0, ('hp', 1500), 0.030), ('brake', 15.0, 3.0, -9.0, ('hp', 3800), 0.022), ('log', -4.0, 1.5, -5.0, ('lp', 420), 0.05)]
        for i, (b, _, v) in enumerate(keys):
            t = swing(b) * 60 / bpm + r.normal(-1, 5) / 1000 + lead
            side = r.uniform(-0.12, 0.12)
            for name, tune, spread, lev, f, long in parts:
                zs = self.strokes(*HAND[name])
                z = zs[int(r.integers(len(zs)))]
                x, sr = self.lib.audio(f'{HAND[name][0]}/{z[0]}')
                y = dsp.read(x, max(0, z[1]['on'] - 20), sr / SR * 2 ** ((tune + r.normal(0, spread)) / 12), int(long * 5 * SR))
                m = np.arange(len(y)) / SR
                y = dsp.eq(y[:, :1].repeat(2, 1), f) * np.exp(-m / long)[:, None].astype(np.float32)
                y *= np.minimum(1, m / 0.0004)[:, None].astype(np.float32)
                e = np.sqrt((y[: int(0.02 * SR)] ** 2).mean()) + 1e-9
                g = 10 ** ((-20 + lev + 12 * (v - 1) + r.normal(0, 1.2)) / 20) / e
                y = dsp.pan(y, side) * np.float32(g)
                i0 = int(t * SR)
                k = min(len(y), n - i0)
                out[i0: i0 + k] += y[:k]
                if report is not None:
                    report.used.setdefault(f'{HAND[name][0]}/{z[0]}', [None, 0, 0])[1] += 1
            if report is not None:
                report.count += 1
        return out

    def brushes(self, hits, bpm, seconds, who, swing=STRAIGHT, hand=Hand(2, 5), lead=0.25, stir=None, report=None):
        table = {k: (SWIRL, 'Samples/' + v) for k, v in BRUSH.items()}
        pans = {'H': 0.35, 'O': 0.35, 'P': 0.35, 'D': -0.4, 'C': -0.3, 'T': 0.2, 'L': -0.25, 'S': 0.05, 'G': 0.08}
        hits = list(hits) + [(b, 'k', v) for b, p, v in hits if p == 'K']
        out = self.flat(hits, bpm, seconds, who, table, pans, swing, hand, lead, depth=20.0, report=report)
        if stir:
            # the brush going round on the skin: a few recordings of it, each beat's sweep swelling to the beat
            r = rng('stir', who)
            a, b, lev = stir
            zs = self.strokes(SWIRL, 'Samples/snare_stir/stir_dl2_rr*.wav')
            spb = 60 / bpm
            t = a
            while t < b - 1e-6:
                z = zs[int(r.integers(len(zs)))]
                x, sr = self.lib.audio(f'{SWIRL}/{z[0]}')
                m = int(2.1 * spb * SR)
                st = int(r.uniform(0.5, 10) * sr) if len(x) > 13 * sr * 0.9 else 0
                y = dsp.read(x, st, sr / SR, m)
                p = np.arange(m) / m
                env = np.sin(np.pi * p) ** 1.4 * (0.65 + 0.35 * np.sin(2 * np.pi * (2 * p - 0.2)))
                g = 10 ** ((lev - z[1]['loud'] + r.uniform(-1.5, 1.5)) / 20)
                q = 0.18 * np.sin(2 * np.pi * p)
                y = y[:, 0] * env * g
                i0 = int((t * spb + lead - 0.05 * spb) * SR)
                k = min(m, len(out) - i0)
                if k > 0:
                    out[i0: i0 + k, 0] += (y * (0.75 - q))[:k]
                    out[i0: i0 + k, 1] += (y * (0.75 + q))[:k]
                t += 1.0
        return out

    def hands(self, hits, bpm, seconds, who, pans=None, swing=STRAIGHT, hand=Hand(1, 5), lead=0.25, tune=None, depth=14.0, report=None, ring=None):
        return self.flat(hits, bpm, seconds, who, HAND, pans, swing, hand, lead, tune, depth, report, ring)
