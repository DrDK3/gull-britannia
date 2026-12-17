#!/usr/bin/env python3
"""The film stood on end for a telephone: the wide picture between two panels of the game's paper.

  python3 tools/promo/vertical.py <film.mp4> <out.mp4>            the whole film, 1080 x 1920
  python3 tools/promo/vertical.py - <out.jpg> --panel             the panels alone, to look at

The name is above the picture and where to find it below; the lowest sixth is left bare, since the applications that
show such films lay their own buttons there. The sound is the film's own, copied. Needs Pillow, numpy and ffmpeg.
"""
import os
import subprocess
import sys
import tempfile

from PIL import Image, ImageDraw

import film

VW, VH = 1080, 1920
PIC_H = VW * 9 // 16  # 607.5: 608 keeps it even
PIC_H += PIC_H % 2
PIC_Y = (VH - PIC_H) // 2


def centred(d, y, s, f, fill, track=0):
    film.draw_text(d, ((VW - film.text_w(s, f, track)) / 2, y), s, f, fill, track)


def fit(kind, s, size, width, track=0):
    """The largest size up to `size` at which `s` is no wider than `width`."""
    while size > 20:
        f = film.font(kind, size)
        w = film.text_w(s, f, track) if track else f.getlength(s)
        if w <= width:
            return f
        size -= 2
    return film.font(kind, size)


def panel():
    im = film.paper().rotate(90, expand=True)
    d = ImageDraw.Draw(im)
    # Above: the name.
    f = fit('bold', 'BRITANNIA', 172, VW - 150, 6)
    size = f.size
    y = 150
    centred(d, y, 'GULL', f, film.INK, 6)
    centred(d, y + int(size * 0.98), 'BRITANNIA', f, film.INK, 6)
    yr = y + int(size * 2.12)
    x = (VW - film.text_w('BRITANNIA', f, 6)) / 2
    d.rectangle((x, yr, VW - x, yr + 4), fill=film.INK)
    f2 = film.font('type', 42)
    centred(d, yr + 28, 'A seagull stealth comedy.', f2, film.INK, 1)
    centred(d, yr + 84, 'Dartmouth, June 1967.', f2, film.INK, 1)
    st = film.stamp_image(['SECTION G', 'MOST SECRET'], 30, 14).rotate(-7, expand=True, resample=Image.BICUBIC)
    im.paste(st, (VW - st.size[0] - 44, 60), st)
    # The picture's place, in an ink frame.
    d.rectangle((0, PIC_Y - 6, VW, PIC_Y + PIC_H + 6), fill=film.INK)
    # Below: what it costs, whose it is, where it is.
    yb = PIC_Y + PIC_H + 48
    centred(d, yb, 'Free. It plays in your browser.', f2, film.INK, 1)
    centred(d, yb + 54, 'Nothing to install.', f2, film.INK, 1)
    s = 'A gift to the people of Dartmouth.'
    fh = fit('hand', s, 76, VW - 120)
    d.text(((VW - fh.getlength(s)) / 2, yb + 130), s, font=fh, fill=(38, 44, 84))
    url = 'drdk3.github.io/gull-britannia'
    fu = fit('bold', url, 54, VW - 200, 2)
    uw = film.text_w(url, fu, 2)
    yu = yb + 262
    d.rectangle(((VW - uw) / 2 - 40, yu, (VW + uw) / 2 + 40, yu + 96), fill=film.INK)
    film.draw_text(d, ((VW - uw) / 2, yu + 20), url, fu, film.PAPER_LIGHT, 2)
    return im


def main():
    a = sys.argv[1:]
    if '--panel' in a:
        im = panel()
        ImageDraw.Draw(im).rectangle((0, PIC_Y, VW, PIC_Y + PIC_H), fill=(60, 66, 74))
        im.save(a[1], quality=92)
        return 0
    with tempfile.TemporaryDirectory() as tmp:
        p = os.path.join(tmp, 'panel.png')
        panel().save(p)
        cmd = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-loop', '1', '-framerate', str(film.FPS), '-i', p, '-i', a[0],
               '-filter_complex', '[1:v]scale=%d:%d:flags=lanczos[v];[0:v][v]overlay=0:%d:shortest=1,format=yuv420p[o]' % (VW, PIC_H, PIC_Y),
               '-map', '[o]', '-map', '1:a?', '-c:a', 'copy', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-profile:v', 'high', '-level', '4.2',
               '-movflags', '+faststart', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', a[1]]
        return subprocess.call(cmd)


if __name__ == '__main__':
    sys.exit(main())
