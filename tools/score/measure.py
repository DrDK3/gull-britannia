#!/usr/bin/env python3
"""Measures the masters in the work directory, in place of listening: `python3 -I tools/score/measure.py --work DIR [--py DIR] [names…]`.

For each: integrated loudness, loudness range, true peak, crest, the loudest 400 ms; the spectrum by third of an octave against a
smooth tilt; what lies under 120 Hz and whether it is in the middle; left against right, whole and at its worst; 2 to 5 kHz
against its neighbours; the greatest step between samples against what the sound itself allows; loudness by four bars. `--pictures DIR`
draws a spectrogram of each. `--md` prints the table for docs/sound/music.md.
"""
import argparse
import glob
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser()
ap.add_argument('names', nargs='*')
ap.add_argument('--work', required=True)
ap.add_argument('--py')
ap.add_argument('--pictures')
ap.add_argument('--md', action='store_true')
ap.add_argument('--bars', action='store_true', help='loudness and bands by four bars')
a = ap.parse_args()
if a.py:
    sys.path.insert(0, a.py)
sys.path.insert(0, HERE)
os.environ.setdefault('NUMBA_CACHE_DIR', os.path.join(a.work, 'numba'))
import numpy as np  # noqa: E402
import soundfile as sf  # noqa: E402
from scipy import signal  # noqa: E402
from studio import dsp  # noqa: E402

THIRDS = [25, 31.5, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300, 8000, 10000, 12500, 16000]


def thirds(x):
    f, p = signal.welch(x.sum(axis=1) / 2, dsp.SR, nperseg=16384)
    f2, s = signal.welch((x[:, 0] - x[:, 1]) / 2, dsp.SR, nperseg=16384)
    p = p + s
    return np.array([10 * np.log10(p[(f >= c / 2 ** (1 / 6)) & (f < c * 2 ** (1 / 6))].sum() + 1e-15) for c in THIRDS])


def tilt(t):
    """The smooth curve a balanced record follows: a parabola through the bands from 50 Hz to 10 kHz, by log frequency."""
    x = np.log2(np.array(THIRDS) / 1000)
    ok = (np.array(THIRDS) >= 50) & (np.array(THIRDS) <= 10000)
    return np.polyval(np.polyfit(x[ok], t[ok], 2), x)


def correlation(x):
    n = int(0.4 * dsp.SR)
    worst = 1.0
    top = np.sqrt((x ** 2).mean())
    for i in range(0, len(x) - n, n // 2):
        s = x[i: i + n]
        if np.sqrt((s ** 2).mean()) < top * 0.1:
            continue
        c = float((s[:, 0] * s[:, 1]).sum() / (np.sqrt((s[:, 0] ** 2).sum() * (s[:, 1] ** 2).sum()) + 1e-12))
        worst = min(worst, c)
    return float((x[:, 0] * x[:, 1]).sum() / np.sqrt((x[:, 0] ** 2).sum() * (x[:, 1] ** 2).sum())), worst


def measure(x):
    m = {}
    m['LUFS'] = dsp.lufs(x)
    m['LRA'] = dsp.loudness_range(x)
    m['TP'] = dsp.true_peak_db(x)
    m['loudest'] = dsp.loudest(x)
    m['crest'] = 20 * np.log10(np.abs(x).max() / np.sqrt((x ** 2).mean()))
    t = thirds(x)
    d = t - tilt(t)
    m['proud'] = [f'{THIRDS[i]:g} Hz {d[i]:+.1f}' for i in range(len(THIRDS)) if 50 <= THIRDS[i] <= 10000 and d[i] > 4]
    m['thirds'] = [round(float(v), 1) for v in t]
    f, p = signal.welch(x, dsp.SR, nperseg=16384, axis=0)
    p = p.sum(axis=1)
    band = lambda lo, hi: p[(f >= lo) & (f < hi)].sum()
    m['under120'] = 100 * band(20, 120) / band(20, 20000)
    low = dsp.eq(x, ('lp2', 120))
    mid, side = (low[:, 0] + low[:, 1]) / 2, (low[:, 0] - low[:, 1]) / 2
    m['lowside'] = 10 * np.log10((side ** 2).sum() / ((mid ** 2).sum() + 1e-12) + 1e-12)
    m['corr'], m['worst'] = correlation(x)
    mono = x.mean(axis=1)
    m['mono'] = dsp.lufs(np.stack([mono, mono], 1)) - m['LUFS']
    m['harsh'] = 10 * np.log10(band(2000, 5000) / 3000 / ((band(1000, 2000) / 1000 * band(5000, 10000) / 5000) ** 0.5))
    # a click is a step far over every step in the millisecond before it and after it
    st = np.abs(np.diff(mono, 2))
    from scipy.ndimage import maximum_filter1d
    near = maximum_filter1d(st, 40)
    either = np.maximum(near[: -46], near[46:])  # the 40 samples before and the 40 after, whichever is livelier
    m['click'] = float((st[23:-23] / np.maximum(either, 2e-3)).max())
    return {k: (v if isinstance(v, list) else float(v)) for k, v in m.items()}


def picture(x, path, title, info):
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    f, t, s = signal.spectrogram(x.mean(axis=1), dsp.SR, nperseg=8192, noverlap=8192 - 2048)
    fig, ax = plt.subplots(3, 1, figsize=(13, 7), gridspec_kw=dict(height_ratios=[1, 4, 1]), sharex=True, layout='constrained')
    k = 480
    env = np.abs(x[: len(x) // k * k].reshape(-1, k, 2)).max(axis=1)
    e = np.arange(len(env)) * k / dsp.SR
    ax[0].fill_between(e, env[:, 0], -env[:, 1], color='#456', lw=0)
    ax[0].set_ylim(-1, 1)
    ax[0].set_ylabel('left / right')
    ax[0].set_title(title, loc='left')
    ax[1].pcolormesh(t, f, 10 * np.log10(s + 1e-12), vmin=-105, vmax=-35, cmap='magma', shading='nearest', rasterized=True)
    ax[1].set_yscale('symlog', linthresh=100)
    ax[1].set_ylim(30, 18000)
    ax[1].set_yticks([50, 100, 200, 500, 1000, 2000, 5000, 10000], ['50', '100', '200', '500', '1k', '2k', '5k', '10k'])
    ax[1].set_ylabel('Hz')
    h = 0.4
    z = [dsp.loudest(x[int(i * dsp.SR): int((i + h) * dsp.SR)]) for i in np.arange(0, len(x) / dsp.SR - h, 0.4)]
    ax[2].plot(np.arange(len(z)) * 0.4 + 0.2, z, color='#456', lw=1)
    ax[2].set_ylim(-50, -8)
    ax[2].set_ylabel('LUFS, 0.4 s')
    ax[2].set_xlabel('seconds')
    ax[2].grid(alpha=0.3)
    if info.get('bpm'):
        bar = info['beats'] * 60 / info['bpm']
        for c in info.get('cuts', []):
            for q in ax:
                q.axvline(info['lead'] + c * bar, color='#2a9', lw=0.8, ls=':')
    fig.savefig(path, dpi=64, pil_kwargs=dict(quality=70, optimize=True))
    plt.close(fig)


names = a.names or sorted(os.path.basename(p)[:-4] for p in glob.glob(os.path.join(a.work, 'masters', '*.wav')))
if a.md:
    print('| Master | Length (s) | LUFS | LRA (LU) | True peak (dBTP) | Loudest 0.4 s | Crest (dB) | Under 120 Hz | its sides (dB) | L with R, whole and worst | In one ear (LU) | 2–5 kHz (dB) | Step | Bands over the curve by 4 dB |')
    print('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |')
out = {}
for n in names:
    p = os.path.join(a.work, 'masters', n + '.wav')
    x, _ = sf.read(p, dtype='float32', always_2d=True)
    j = p[:-4] + '.json'
    info = json.load(open(j)) if os.path.exists(j) else {}
    m = out[n] = measure(x)
    if a.md:
        print(f"| {n} | {len(x) / dsp.SR:.1f} | {m['LUFS']:.1f} | {m['LRA']:.1f} | {m['TP']:.1f} | {m['loudest']:.1f} | {m['crest']:.1f} | {m['under120']:.0f} % | {m['lowside']:.0f} | {m['corr']:.2f}, {m['worst']:.2f} | {m['mono']:+.1f} | {m['harsh']:+.1f} | {m['click']:.0f} | {', '.join(m['proud']) or 'none'} |")
    else:
        print(n, {k: (round(v, 2) if isinstance(v, float) else v) for k, v in m.items() if k != 'thirds'})
        t = np.array(m['thirds'])
        print('  thirds', ' '.join(f'{THIRDS[i]:g}:{t[i] - t[16]:+.0f}' for i in range(len(THIRDS))))
        if a.bars and info.get('bpm'):
            bar = info['beats'] * 60 / info['bpm']
            for b in range(0, info['bars'], 4):
                s = x[int((info['lead'] + b * bar) * dsp.SR): int((info['lead'] + (b + 4) * bar) * dsp.SR)]
                q = thirds(s)
                g = lambda lo, hi: 10 * np.log10(sum(10 ** (q[i] / 10) for i in range(len(THIRDS)) if lo <= THIRDS[i] <= hi))
                print(f'  bars {b + 1:2d}-{b + 4:2d} {dsp.lufs(s):6.1f} LUFS  sub {g(25, 80):6.1f} bass {g(100, 250):6.1f} low mid {g(315, 800):6.1f} mid {g(1000, 2000):6.1f} pres {g(2500, 5000):6.1f} air {g(6300, 16000):6.1f}')
    if a.pictures:
        os.makedirs(a.pictures, exist_ok=True)
        picture(x, os.path.join(a.pictures, n + '.jpg'), f"{info.get('title', n)}: {m['LUFS']:.1f} LUFS, {m['TP']:.1f} dBTP", info)
json.dump(out, open(os.path.join(a.work, 'measured.json'), 'w'), indent=1)
