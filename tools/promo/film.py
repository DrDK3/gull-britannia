#!/usr/bin/env python3
"""The film's cutting room: the shots' frames, the cards and the sound, cut to one mp4.

  python3 tools/promo/film.py <frames dir> <sound.wav> <out.mp4>          the whole film
  python3 tools/promo/film.py <frames dir> - <out.jpg> --still 12.5       one frame of it, at a time in seconds
  python3 tools/promo/film.py - - <out.jpg> --card end 3.0                one card alone, at a time into it
  python3 tools/promo/film.py - - <cues.json> --cues                      the soundtrack's cue sheet (for sound.cjs)
  python3 tools/promo/film.py - - - --times                               the cut's clips and when each begins

EVERY=2 in the environment reads a trial's frames (taken every second frame). The frames are tools/promo/capture.cjs's (<frames dir>/<shot>/f_00000.jpg ...); the cut is tools/promo/cut.json (the
shots in order with their lengths, the cards and the lines laid over them). Needs Pillow, numpy and ffmpeg; the type is
the game's own (src/gull/ui/fonts/), and so are the colours (src/gull/ui/gull.css). Nothing here is the game's code.
"""
import json
import math
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(HERE, '..', '..', 'src', 'gull', 'ui', 'fonts')
W, H, FPS = 1920, 1080, 30
EVERY = int(os.environ.get('EVERY', '1'))  # frames taken every so many (a trial's: capture.cjs's EVERY)
PAPER = (239, 232, 214)
PAPER_LIGHT = (251, 247, 236)
PAPER_EDGE = (201, 190, 163)
INK = (29, 28, 25)
INK_SOFT = (74, 69, 56)
STAMP = (163, 38, 27)
ACCENT = (236, 199, 95)
BLACK = (9, 8, 7)

_fonts = {}


def font(kind, size):
    key = (kind, size)
    if key not in _fonts:
        name = {'bold': 'courier-prime-latin-700.woff2', 'type': 'courier-prime-latin-400.woff2', 'hand': 'cedarville-cursive-latin-400.woff2'}[kind]
        _fonts[key] = ImageFont.truetype(os.path.join(FONTS, name), size)
    return _fonts[key]


def ease(x):
    u = max(0.0, min(1.0, x))
    return u * u * (3 - 2 * u)


def text_w(s, f, track=0):
    return sum(f.getlength(c) + track for c in s) - (track if s else 0)


def draw_text(d, xy, s, f, fill, track=0, shown=None):
    """Type with letter-spacing; `shown` is how many characters are on the paper yet (None: all)."""
    x, y = xy
    for i, c in enumerate(s):
        if shown is None or i < shown:
            d.text((x, y), c, font=f, fill=fill)
        x += f.getlength(c) + track


def typed(s, t, cps=22.0):
    """How many characters of `s` a typist has got down by `t` seconds (spaces cost nothing)."""
    if t <= 0:
        return 0
    n = int(t * cps)
    k = 0
    for i, c in enumerate(s):
        if c != ' ':
            k += 1
        if k > n:
            return i
    return len(s)


def key_times(s, cps=22.0):
    """When each key lands (s from the line's start): the soundtrack's typewriter."""
    out = []
    k = 0
    for c in s:
        if c != ' ':
            out.append(k / cps)
            k += 1
    return out


# ---------------------------------------------------------------- the cards

_paper = None


def paper():
    """The game's paper: its colour, a little fibre, darker at the edges."""
    global _paper
    if _paper is None:
        rng = np.random.default_rng(1967)
        base = np.empty((H, W, 3), np.float32)
        base[:] = PAPER
        fibre = rng.normal(0, 1, (H // 2, W // 2)).astype(np.float32)
        fibre = np.asarray(Image.fromarray(np.uint8(np.clip(fibre * 40 + 128, 0, 255))).resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(1.2)), np.float32) - 128
        streak = np.asarray(Image.fromarray(np.uint8(np.clip(rng.normal(0, 1, (H // 8, W // 64)) * 50 + 128, 0, 255))).resize((W, H), Image.BICUBIC), np.float32) - 128
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        r = np.hypot((xx - W / 2) / (W / 2), (yy - H / 2) / (H / 2))
        edge = np.clip((r - 0.55) / 0.9, 0, 1) ** 1.6
        base += (fibre * 0.10 + streak * 0.05)[..., None]
        base *= (1 - 0.22 * edge)[..., None]
        _paper = Image.fromarray(np.uint8(np.clip(base, 0, 255)))
    return _paper.copy()


def stamp_image(lines, size=58, pad=26, alpha=235):
    """A rubber stamp: red type in a double rule, a little worn."""
    f = font('bold', size)
    track = 5
    w = int(max(text_w(s, f, track) for s in lines)) + pad * 2
    lh = int(size * 1.18)
    h = lh * len(lines) + pad * 2 - int(size * 0.12)
    im = Image.new('RGBA', (w + 16, h + 16), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle((2, 2, w + 13, h + 13), outline=STAMP + (alpha,), width=7)
    d.rectangle((14, 14, w + 1, h + 1), outline=STAMP + (alpha,), width=2)
    for i, s in enumerate(lines):
        draw_text(d, (8 + (w - text_w(s, f, track)) / 2, 8 + pad + i * lh - size * 0.1), s, f, STAMP + (alpha,), track)
    # Wear: the pad was not quite full.
    rng = np.random.default_rng(7)
    a = np.asarray(im, np.float32)
    n = rng.normal(0, 1, (im.size[1] // 3 + 1, im.size[0] // 3 + 1)).astype(np.float32)
    n = np.asarray(Image.fromarray(np.uint8(np.clip(n * 60 + 128, 0, 255))).resize(im.size, Image.BICUBIC), np.float32) / 255
    a[..., 3] *= np.clip(0.62 + n * 0.75, 0.35, 1)
    return Image.fromarray(np.uint8(a))


def card_place(t, o):
    """Black, and the place and the date typed on it."""
    im = Image.new('RGB', (W, H), BLACK)
    d = ImageDraw.Draw(im)
    f = font('bold', 84)
    track = 10
    y = H / 2 - 110
    at = o.get('at', [0.45, 1.75])
    for s, t0 in zip(o['lines'], at):
        n = typed(s, t - t0, o.get('cps', 15))
        draw_text(d, ((W - text_w(s, f, track)) / 2, y), s, f, PAPER, track, n)
        y += 128
    return im


def card_black(t, o):
    """Black, and one line on it, whole (a beat between two pictures)."""
    im = Image.new('RGB', (W, H), BLACK)
    d = ImageDraw.Draw(im)
    f = font('bold', o.get('size', 96))
    track = 10
    lines = o['lines']
    y = H / 2 - 64 * len(lines)
    for s in lines:
        draw_text(d, ((W - text_w(s, f, track)) / 2, y), s, f, PAPER, track)
        y += 128
    return im


def card_end(t, o):
    """The last card: the game's paper, its stamp, its name, what it is, whose it is and where."""
    im = paper()
    d = ImageDraw.Draw(im)
    # The name.
    f = font('bold', 176)
    name = 'GULL BRITANNIA'
    track = 8
    x = (W - text_w(name, f, track)) / 2
    a = ease((t - 0.15) / 0.5)
    if a > 0:
        layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        dl = ImageDraw.Draw(layer)
        draw_text(dl, (x, 284), name, f, INK + (int(255 * a),), track)
        im.paste(layer, (0, 0), layer)
    d.rectangle((x, 492, W - x, 496), fill=INK if t > 0.5 else PAPER_EDGE)
    f2 = font('type', 50)
    rows = [(1.0, 'A seagull stealth comedy. Dartmouth, June 1967.'), (1.7, 'Free. It plays in your browser. Nothing to install.')]
    y = 536
    for t0, s in rows:
        draw_text(d, ((W - text_w(s, f2, 1)) / 2, y), s, f2, INK, 1, typed(s, t - t0, 60))
        y += 72
    # Whose it is: in Mother's hand.
    fh = font('hand', 88)
    s = o.get('gift', 'A gift to the people of Dartmouth.')
    a = ease((t - 2.9) / 0.9)
    if a > 0:
        layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        dl = ImageDraw.Draw(layer)
        dl.text(((W - fh.getlength(s)) / 2, 716), s, font=fh, fill=(38, 44, 84, int(255 * a)))
        im.paste(layer, (0, 0), layer)
    # Where: an ink plate, as the game's own.
    fu = font('bold', 58)
    url = o.get('url', 'drdk3.github.io/gull-britannia')
    a = ease((t - 3.9) / 0.4)
    if a > 0:
        uw = text_w(url, fu, 2)
        layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        dl = ImageDraw.Draw(layer)
        dl.rectangle(((W - uw) / 2 - 44, 892, (W + uw) / 2 + 44, 892 + 104), fill=INK + (int(255 * a),))
        draw_text(dl, ((W - uw) / 2, 892 + 22), url, fu, PAPER_LIGHT + (int(255 * a),), 2)
        im.paste(layer, (0, 0), layer)
    # The stamp, brought down hard.
    ts = t - 0.75
    if ts > 0:
        st = stamp_image(['SECTION G', 'MOST SECRET'], 50, 22)
        k = 1 + 0.5 * (1 - ease(ts / 0.12))
        st = st.rotate(-7, expand=True, resample=Image.BICUBIC)
        st = st.resize((int(st.size[0] * k), int(st.size[1] * k)), Image.BICUBIC)
        im.paste(st, (int(1500 - st.size[0] / 2), int(170 - st.size[1] / 2)), st)
    return im


CARDS = {'place': card_place, 'black': card_black, 'end': card_end}


def plate(lines, t, o):
    """A line laid over the picture: the game's ink plate, typed on. Returns an RGBA layer."""
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    f = font('bold', o.get('size', 62))
    track = 4
    lh = int(o.get('size', 62) * 1.32)
    padx, pady = 36, 22
    x0 = o.get('x', 132)
    y1 = o.get('y', 936)
    w = max(text_w(s, f, track) for s in lines)
    h = lh * len(lines)
    out = o.get('out')
    a = 1.0 if out is None else 1 - ease((t - out) / 0.25)
    if a <= 0 or t < 0:
        return None
    A = int(240 * a)
    d.rectangle((x0, y1 - h - 2 * pady, x0 + w + 2 * padx, y1), fill=INK + (A,))
    d.rectangle((x0, y1 - h - 2 * pady, x0 + 8, y1), fill=STAMP + (int(255 * a),))
    y = y1 - h - pady + 4
    t0 = 0.0
    cps = o.get('cps', 26)
    for s in lines:
        draw_text(d, (x0 + padx + 4, y), s, f, PAPER_LIGHT + (int(255 * a),), track, typed(s, t - t0, cps))
        t0 += len(s.replace(' ', '')) / cps + 0.15
        y += lh
    return layer


# ---------------------------------------------------------------- the cut

def load_cut():
    with open(os.path.join(HERE, 'cut.json')) as fh:
        cut = json.load(fh)
    t = 0.0
    for c in cut['clips']:
        c['t0'] = t
        c['frames'] = int(round((t + c['seconds']) * FPS)) - int(round(t * FPS))
        t += c['seconds']
    cut['seconds'] = t
    return cut


_vig = None


def grade(a, strength=1.0):
    """The look, on a float picture 0..255: a touch of contrast and warmth, darker corners."""
    global _vig
    if _vig is None:
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        r = np.hypot((xx - W / 2) / (W / 2), (yy - H / 2) / (H / 2)) / math.sqrt(2)
        _vig = (1 - 0.34 * np.clip((r - 0.42) / 0.58, 0, 1) ** 2)[..., None]
    x = a / 255.0
    x = x + strength * 0.22 * (x - 0.5) * (1 - np.abs(2 * x - 1))  # an S, gentle
    lum = x.mean(axis=2, keepdims=True)
    x = lum + (x - lum) * (1 + 0.06 * strength)
    x = x * np.array([1.025, 1.0, 0.965], np.float32)  # warm
    return np.clip(x * _vig, 0, 1) * 255.0


def bars(a, frac):
    """The wide picture's black bars (frac of the height, each)."""
    n = int(round(H * frac))
    if n > 0:
        a[:n] = 0
        a[H - n:] = 0
    return a


def cue_sheet(cut):
    """The soundtrack's cue sheet (tools/promo/sound.cjs) from the cut: each clip's own sounds at the clip's time, and a
    typewriter under every line that is typed."""
    rng = np.random.default_rng(1967)
    out = {'seconds': round(cut['seconds'] + 0.25, 3), 'music': [], 'beds': [], 'shots': []}

    def keys(s, t0, cps, gain=0.42):
        for k in key_times(s, cps):
            out['shots'].append({'name': 'tap', 'at': round(t0 + k, 3), 'gain': round(gain * float(rng.uniform(0.8, 1.1)), 3), 'rate': round(float(rng.uniform(1.5, 1.9)), 3), 'pan': round(float(rng.uniform(-0.15, 0.15)), 2)})

    for c in cut['clips']:
        t0 = c['t0']
        snd = c.get('sound', {})
        for m in snd.get('music', []):
            out['music'].append({**m, 'at': round(t0 + m.get('at', 0), 3)})
        for b in snd.get('beds', []):
            e = {**b, 'from': round(t0 + b.get('from', 0), 3), 'to': round(t0 + b.get('to', c['seconds']), 3)}
            if 'keys' in b:
                e['keys'] = [[round(t0 + k[0], 3)] + list(k[1:]) for k in b['keys']]
            out['beds'].append(e)
        for x in snd.get('shots', []):
            out['shots'].append({**x, 'at': round(t0 + x['at'], 3)})
        if c.get('card') == 'place':
            for line, at in zip(c['lines'], c.get('at', [0.45, 1.75])):
                keys(line, t0 + at, c.get('cps', 15), 0.5)
    for o in cut.get('lines', []):
        t = o['at']
        cps = o.get('cps', 26)
        for line in o['text']:
            keys(line, t, cps)
            t += len(line.replace(' ', '')) / cps + 0.15
    out['beds'] = [b for b in out['beds'] if b['to'] > b['from']]
    out['shots'].sort(key=lambda x: x['at'])
    return out


class Film:
    def __init__(self, frames_dir):
        self.cut = load_cut()
        self.dir = frames_dir
        self.rng = np.random.default_rng(11)
        self.missing = set()

    def clip_at(self, t):
        for c in self.cut['clips']:
            if t < c['t0'] + c['seconds'] - 1e-9:
                return c
        return self.cut['clips'][-1]

    def shot_frame(self, c, i):
        k = (i + int(round(c.get('from', 0) * FPS))) // EVERY
        p = os.path.join(self.dir, c['shot'], 'f_%05d.jpg' % k)
        if not os.path.exists(p):
            self.missing.add(c['shot'])
            im = Image.new('RGB', (W, H), (40, 44, 52))
            ImageDraw.Draw(im).text((80, 80), '%s  frame %d' % (c['shot'], k), font=font('type', 48), fill=PAPER)
            return im
        im = Image.open(p).convert('RGB')
        if k in self.cut.get('repair', {}).get(c['shot'], []):
            im = self.repaired(c['shot'], k, im)
        if im.size != (W, H):
            im = im.resize((W, H), Image.LANCZOS)
        return im

    def repaired(self, shot, k, im):
        """A frame the cut names as flawed (glitch.py finds them: a patch of the water's mirror drawn black for one
        frame): what is black in it and in neither neighbour is taken from the two neighbours."""
        near = [os.path.join(self.dir, shot, 'f_%05d.jpg' % j) for j in (k - 1, k + 1)]
        near = [Image.open(q).convert('RGB') for q in near if os.path.exists(q)]
        if not near:
            return im
        lum = np.asarray(im.convert('L'), np.int16)
        mask = lum < 14
        for q in near:
            mask &= np.asarray(q.convert('L'), np.int16) > 36
        grow = max(5, im.size[0] // 80) | 1
        m = Image.fromarray(np.uint8(mask) * 255).filter(ImageFilter.MaxFilter(grow)).filter(ImageFilter.GaussianBlur(grow / 4))
        fill = near[0] if len(near) == 1 else Image.blend(near[0], near[1], 0.5)
        return Image.composite(fill, im, m)

    def frame(self, t):
        cut = self.cut
        c = self.clip_at(t)
        tc = t - c['t0']
        i = int(round(tc * FPS))
        if 'card' in c:
            a = np.asarray(CARDS[c['card']](tc, c), np.float32)
            if c['card'] != 'end':
                a = a  # black cards take no grade
        else:
            im = self.shot_frame(c, i)
            a = grade(np.asarray(im, np.float32), c.get('grade', 1.0))
            a = bars(a, cut.get('bars', 0))
        # Lines laid over the picture.
        for o in cut.get('lines', []):
            if o['at'] <= t < o['at'] + o['for']:
                L = plate(o['text'], t - o['at'], {**o, 'out': o['for'] - 0.25})
                if L is not None:
                    la = np.asarray(L, np.float32)
                    al = la[..., 3:4] / 255.0
                    a = a * (1 - al) + la[..., :3] * al
        # Fades at a clip's ends (to and from black), and grain over everything.
        fi, fo = c.get('fadeIn', 0), c.get('fadeOut', 0)
        k = 1.0
        if fi:
            k *= ease(tc / fi)
        if fo:
            k *= ease((c['seconds'] - tc) / fo)
        if k < 1:
            a = a * k
        g = cut.get('grain', 0)
        if g:
            n = self.rng.normal(0, g, (H // 2, W // 2, 1)).astype(np.float32)
            a = a + np.repeat(np.repeat(n, 2, axis=0), 2, axis=1)
        return np.uint8(np.clip(a, 0, 255))

    def render(self, wav, out):
        n = int(round(self.cut['seconds'] * FPS))
        cmd = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '%dx%d' % (W, H), '-r', str(FPS), '-i', '-']
        if wav and wav != '-':
            # The sound is brought to the loudness a telephone's feed expects (nobody here can hear it: it is measured).
            cmd += ['-i', wav, '-af', loudness(wav), '-ar', '48000', '-c:a', 'aac', '-b:a', '256k', '-shortest']
        cmd += ['-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-level', '4.2', '-movflags', '+faststart', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', out]
        p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        for i in range(n):
            p.stdin.write(self.frame(i / FPS).tobytes())
            if i % 150 == 0:
                print('frame', i, 'of', n, flush=True)
        p.stdin.close()
        rc = p.wait()
        print('done', n, 'frames,', '%.2f s;' % self.cut['seconds'], 'ffmpeg', rc, '; shots with frames missing:', sorted(self.missing) or 'none')
        return rc


def loudness(wav, target=-16.0):
    """The filter that brings a soundtrack to `target` LUFS: one gain for the whole film, from its measured loudness,
    and a limiter 3 dB under full scale for the few bangs that would pass it (at 2 dB the true peak after the AAC
    coder was half a decibel under full scale). (A levelling filter that rides the gain flattened the quiet before
    the tune and dipped the tune at every bang.)"""
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', wav, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True)
    at = [ln for ln in r.stderr.split('\n') if ln.strip().startswith('I:')]
    lufs = float(at[-1].split()[1]) if at else -33.0
    gain = max(0.0, min(30.0, target - lufs))
    print('sound: %.1f LUFS as rendered, %.1f dB of gain to %.0f LUFS' % (lufs, gain, target), flush=True)
    return 'volume=%.2fdB,alimiter=limit=0.708:attack=5:release=60:level=0' % gain


def main():
    a = sys.argv[1:]
    if '--card' in a:
        k = a.index('--card')
        o = {'lines': ['DARTMOUTH, DEVON.', 'JUNE 1967.']}
        Image.fromarray(np.uint8(np.asarray(CARDS[a[k + 1]](float(a[k + 2]), o)))).save(a[2], quality=92)
        return 0
    if '--sound' in a:
        # film.py <silent.mp4> <wav> <out.mp4> --sound [kbit/s]: the picture as rendered (film.py <frames> - silent.mp4)
        # with a soundtrack laid on it (256 kbit/s unless told). No frame is drawn or encoded again, so a new mix costs
        # seconds, and a smaller film for sharing takes its sound from the mix, not from the master's coded sound.
        k = a.index('--sound')
        rate = (a[k + 1] if len(a) > k + 1 else '256') + 'k'
        cmd = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', a[0], '-i', a[1], '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy']
        cmd += ['-af', loudness(a[1]), '-ar', '48000', '-c:a', 'aac', '-b:a', rate, '-shortest', '-movflags', '+faststart', a[2]]
        return subprocess.run(cmd).returncode
    film = Film(a[0])
    if '--still' in a:
        t = float(a[a.index('--still') + 1])
        Image.fromarray(film.frame(t)).save(a[2], quality=92)
        return 0
    if '--cues' in a:
        with open(a[2], 'w') as fh:
            json.dump(cue_sheet(film.cut), fh, indent=1)
        print('cues:', a[2], '%.2f s' % film.cut['seconds'])
        return 0
    if '--times' in a:
        for c in film.cut['clips']:
            print('%7.3f  %6.3f  %4d  %s' % (c['t0'], c['seconds'], c['frames'], c.get('shot') or 'card:' + c['card']))
        print('%7.3f  in all' % film.cut['seconds'])
        return 0
    return film.render(a[1], a[2])


if __name__ == '__main__':
    sys.exit(main())
