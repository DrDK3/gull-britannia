"""What is heard as one section gives way to the next (agent overture): a recording of the game's own player with eleven sections end to
end (WALK=changes npx tsx tools/score/seam.ts), measured at every bar line, those where the section changes against those inside one.

  python3 -I tools/score/changes.py <walk.wav> --py <packages> [--bars 16]
"""
import argparse
import sys
ap = argparse.ArgumentParser()
ap.add_argument('wav')
ap.add_argument('--py')
ap.add_argument('--bars', type=int, default=16)
a = ap.parse_args()
if a.py:
    sys.path.insert(0, a.py)
import numpy as np  # noqa: E402
import soundfile as sf  # noqa: E402

x, sr = sf.read(a.wav, dtype='float64')
bar = 2.4
# the first bar line: the player begins at 0.25 s and a quarter of a clock's turn; found as the first sound's own
lead = float(np.nonzero(np.abs(x).max(axis=1) > 1e-3)[0][0] / sr)
t0 = min((abs(lead - q), q) for q in np.arange(0.2, 0.6, 0.01))[1]
W = int(0.2 * sr)
EDGES = [40, 80, 160, 315, 630, 1250, 2500, 5000, 10000, 20000]


def bands(y):
    s = (np.abs(np.fft.rfft(y * np.hanning(len(y))[:, None], axis=0)) ** 2).sum(axis=1)
    f = np.fft.rfftfreq(len(y), 1 / sr)
    return np.array([10 * np.log10(s[(f >= lo) & (f < hi)].sum() + 1e-7) for lo, hi in zip(EDGES, EDGES[1:])])


rows = []
d = np.abs(np.diff(x, 2, axis=0)).max(axis=1)
n = int((len(x) / sr - t0 - 1) / bar)
for b in range(1, n):
    i = int(round((t0 + b * bar) * sr))
    before, after = x[i - W:i], x[i:i + W]
    lv = lambda y: 10 * np.log10((y ** 2).mean() + 1e-9)
    # a click: the sharpest bend of the wave within 10 ms of the line, against the sharpest in the quarter second round it
    c = d[i - 480:i + 480].max() / max(1e-9, np.concatenate([d[i - 12000:i - 480], d[i + 480:i + 12000]]).max())
    # the longest hole: the quietest 20 ms within 100 ms of the line
    hole = min(lv(x[k:k + 960]) for k in range(i - 4800, i + 3840, 240)) - lv(x[i - 24000:i + 24000])
    rows.append((b % a.bars == 0, abs(lv(after) - lv(before)), np.abs(bands(after) - bands(before)).max(), c, hole))
for what, k in (('a change of section', True), ('inside a section', False)):
    r = np.array([q[1:] for q in rows if q[0] == k])
    print(f'{what}: {len(r)} bar lines; level across the line, median {np.median(r[:, 0]):.1f} dB, most {r[:, 0].max():.1f}; the band that moves most, median {np.median(r[:, 1]):.1f} dB, most {r[:, 1].max():.1f}; '
          f'sharpest bend at the line against round it, most {r[:, 2].max():.2f}; quietest 20 ms against the second round it, median {np.median(r[:, 3]):.1f} dB, least {r[:, 3].min():.1f}')
