"""From masters to what is shipped: each piece cut on bar lines into clips of a few bars, coded twice (Opus, and MP3 for a
browser that cannot read it), the clips of a piece laid end to end in one file, and the manifest that says where each is.

A clip begins with a mark (a short burst of 3 kHz) that is never played: a coder adds a few hundredths of a second of its own
at the front, and decoders differ in how much of it they take off, so the player finds the mark and counts from it. Where a
clip is cut from the middle of the music its first and last twelve thousandths of a second are the fade out of one and the
fade in of the next, which add up to the music as it was.
"""
import hashlib
import json
import os
import subprocess
import tempfile
import numpy as np
import soundfile as sf
from . import dsp
from .dsp import SR

MARK = 0.02          # s: the middle of the mark
HEAD = 0.10          # s before the music begins in the file
JOIN = 0.012         # s of each join
PRE = 0.12           # s of a piece's own beginning before its first beat
FLOOR = -72          # dB: a tail ends when it has fallen this far under full scale

#          Opus and MP3, bit/s
RATES = {'theme': (66e3, 112e3), 'section': (43e3, 80e3), 'layer1': (24e3, 40e3), 'layer': (32e3, 56e3), 'action': (40e3, 80e3), 'sting': (52e3, 96e3), 'end': (64e3, 96e3), 'sheet': (52e3, 88e3), 'open': (56e3, 88e3), 'credits': (58e3, 104e3)}
ROLES = {'theme': 'theme', 'credits': 'credits', 'epilogue': 'open', 'briefing': 'sheet', 'action': 'action', 'ends': 'end', 'stings': 'sting'}


def mark():
    n = int(0.004 * SR)
    t = np.arange(n) / SR
    return (0.5 * np.hanning(n) * np.sin(2 * np.pi * 3000 * t)).astype(np.float32)


def clip(x, t0, t1, first, last):
    """The music from second t0 to t1 of a master as it goes to the coder; and how far before t0 it begins."""
    h = JOIN / 2
    pre = min(PRE, t0) if first else h
    a = int(round((t0 - pre) * SR))
    b = len(x) if last else int(round((t1 + h) * SR))
    y = x[a:b].copy()
    j = int(JOIN * SR)
    if first:
        k = int(0.004 * SR)
        y[:k] *= np.linspace(0, 1, k)[:, None].astype(np.float32)
    else:
        y[:j] *= ((np.arange(j) + 0.5) / j)[:, None].astype(np.float32)
    if last:
        q = np.abs(y).max(axis=1)
        far = np.nonzero(q > dsp.db(FLOOR))[0]
        end = min(len(y), (far[-1] if len(far) else 0) + int(0.05 * SR))
        y = y[:end]
        k = min(len(y), int(0.25 * SR))
        y[-k:] *= np.linspace(1, 0, k)[:, None].astype(np.float32)
    else:
        y[-j:] *= (1 - (np.arange(j) + 0.5) / j)[:, None].astype(np.float32)
    m = mark()
    out = np.zeros((int(HEAD * SR) + len(y), y.shape[1]), np.float32)
    i = int(MARK * SR) - len(m) // 2
    out[i: i + len(m)] = m[:, None]
    out[int(HEAD * SR):] = y
    # from the mark's middle to the beat, exactly (the cut is on a whole sample, the bar line need not be)
    return out, HEAD - MARK + (t0 - a / SR), t0 - a / SR


def code(x, rate, kind, mono):
    with tempfile.TemporaryDirectory() as d:
        w = os.path.join(d, 'a.wav')
        sf.write(w, x.mean(axis=1) if mono else x, SR, subtype='PCM_24')
        o = os.path.join(d, 'a.' + ('ogg' if kind == 'opus' else 'mp3'))
        args = ['-c:a', 'libopus', '-b:a', str(int(rate)), '-vbr', 'on', '-compression_level', '10', '-application', 'audio', '-frame_duration', '20'] if kind == 'opus' else ['-c:a', 'libmp3lame', '-abr', '1', '-b:a', str(int(rate)), '-ar', '44100', '-id3v2_version', '0', '-write_xing', '0']
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-map_metadata', '-1', *args, '-fflags', '+bitexact', '-flags:a', '+bitexact', o], check=True)
        return open(o, 'rb').read()


def ship(work, out, only=None):
    from . import works
    os.makedirs(out, exist_ok=True)
    mdir = os.path.join(work, 'masters')
    infos = {}
    for f in sorted(os.listdir(mdir)):
        if f.endswith('.json'):
            i = json.load(open(os.path.join(mdir, f)))
            infos[i['name']] = i
    path = os.path.join(out, 'score.json')
    man = json.load(open(path)) if only and os.path.exists(path) else dict(mark=dict(at=MARK, hz=3000, ms=4), join=JOIN, pieces={}, files={})
    packs = {}
    for name, i in infos.items():
        packs.setdefault(i.get('suite', name), []).append(i)
    for pack, clips in packs.items():
        if only and pack not in only:
            continue
        clips.sort(key=lambda i: (works.ORDER.get(pack, []).index(i['clip']) if i.get('clip') in works.ORDER.get(pack, []) else 99, i['name']))
        blob = {'opus': b'', 'mp3': b''}
        piece = dict(bpm=clips[0]['bpm'], beats=clips[0]['beats'], key=clips[0]['key'], clips={})
        for i in clips:
            x, _ = sf.read(os.path.join(mdir, i['name'] + '.wav'), dtype='float32', always_2d=True)
            role = i.get('role') or ROLES.get(pack) or ('layer1' if i.get('rung') == 1 else 'layer' if i.get('rung') else 'section')
            mono = role == 'layer1'
            spb = 60 / i['bpm']
            cuts = i['cuts']
            parts = []
            for k, (b0, b1) in enumerate(zip(cuts, cuts[1:])):
                t0, t1 = (i['lead'] + b * i['beats'] * spb for b in (b0, b1))
                y, at, pre = clip(x, t0, t1, k == 0, k == len(cuts) - 2)
                p = dict(bar=b0, bars=b1 - b0, at=round(at, 6), pre=round(pre, 6), long=round(len(y) / SR, 3))
                for q, kind in enumerate(('opus', 'mp3')):
                    c = code(y, RATES[role][q], kind, mono)
                    p[kind] = [len(blob[kind]), len(c)]
                    blob[kind] += c
                parts.append(p)
            m = dict(bars=i['bars'], parts=parts, tail=round(parts[-1]['long'] - parts[-1]['at'] - MARK - parts[-1]['bars'] * i['beats'] * spb, 3), lufs=round(dsp.lufs(x), 2), peak=round(dsp.true_peak_db(x), 2))
            for k in ('plan', 'tune', 'rung', 'bpm', 'beats', 'key'):
                if k in i and i[k] is not None and (k not in piece or piece[k] != i[k]):
                    m[k] = i[k]
            if mono:
                m['mono'] = True
            piece['clips'][i.get('clip', name if len(clips) == 1 else i['name'])] = m
        piece['files'] = {}
        for kind, b in blob.items():
            f = f'{pack}.{kind}'
            open(os.path.join(out, f), 'wb').write(b)
            piece['files'][kind] = f
            man['files'][f] = dict(bytes=len(b), sha256=hashlib.sha256(b).hexdigest())
            print(f, f'{len(b) / 1e6:.2f} MB')
        man['pieces'][pack] = piece
    json.dump(man, open(path, 'w'), indent=1, ensure_ascii=False)
    print('on the wire:', {k: round(sum(v['bytes'] for f, v in man['files'].items() if f.endswith(k)) / 1e6, 2) for k in ('opus', 'mp3')}, 'MB')
