"""Contact sheets for the landmarks survey (agent landmarks2).

  python3 tools/landmarks2/sheet.py survey <shots dir> <out.jpg>
      every station's approach and standing pictures, two to a row, labelled
  python3 tools/landmarks2/sheet.py pair <before dir> <after dir> <out.jpg> <name> [name...]
      before (left) and after (right), a row for each picture name (without .png)
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

STATIONS = ['pontoon', 'station', 'lower-ferry', 'custom-house', 'bayards-fort', 'boat-float', 'royal-castle', 'butterwalk', 'st-saviours', 'market', 'guildhall',
            'bandstand', 'newcomen', 'north-embankment', 'higher-ferry', 'sandquay', 'college', 'kingswear-station', 'royal-dart', 'goods-yard', 'duke', 'dartmouth-castle']
TW, TH = 480, 270


def font(size):
    for f in ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf']:
        if os.path.exists(f):
            return ImageFont.truetype(f, size)
    return ImageFont.load_default()


def tile(path, label):
    im = Image.open(path).convert('RGB').resize((TW, TH), Image.LANCZOS) if os.path.exists(path) else Image.new('RGB', (TW, TH), (40, 40, 40))
    d = ImageDraw.Draw(im)
    f = font(16)
    w = d.textlength(label, font=f)
    d.rectangle([0, 0, w + 12, 24], fill=(16, 18, 20))
    d.text((6, 3), label, fill=(240, 240, 235), font=f)
    return im


def sheet(rows, out):
    im = Image.new('RGB', (TW * 2, TH * len(rows)), (0, 0, 0))
    for r, (a, b) in enumerate(rows):
        im.paste(tile(*a), (0, r * TH))
        im.paste(tile(*b), (TW, r * TH))
    im.save(out, quality=86)
    print('wrote', out, len(rows), 'rows')


if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'survey':
        d, out = sys.argv[2], sys.argv[3]
        rows = [((f'{d}/{s}_a.png', f'{i + 1}. {s}: approach'), (f'{d}/{s}_s.png', f'{i + 1}. {s}: standing')) for i, s in enumerate(STATIONS)]
        half = (len(rows) + 1) // 2
        sheet(rows[:half], out.replace('.jpg', '-1.jpg'))
        sheet(rows[half:], out.replace('.jpg', '-2.jpg'))
    else:
        b, a, out = sys.argv[2], sys.argv[3], sys.argv[4]
        sheet([((f'{b}/{n}.png', f'before: {n}'), (f'{a}/{n}.png', f'after: {n}')) for n in sys.argv[5:]], out)
