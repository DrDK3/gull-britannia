"""The sheets for the owner (agent skies, O-131 part 5c): one a version with today's beside it, and the three at the start.
   python3 tools/night6/sheets.py <dir of shoot.cjs's pictures> <outdir>"""
import sys
from PIL import Image, ImageDraw, ImageFont
src, out = sys.argv[1:3]
NAME = {'today': 'Today', 'dusk': 'Late dusk', 'moon': 'Moonlight', 'dark': 'Dark under cloud'}
ROWS = [('01_nest', '22.05, the start'), ('03_climb', '22.12, the first climb'), ('06_to_office', '22.20, along the Embankment'), ('08_down_river', '22.31, down river'), ('10_chain', '22.44, the castle and the searchlight'), ('12_end', '22.46, the end')]
try: font = ImageFont.load_default(20)
except TypeError: font = ImageFont.load_default()
def sheet(cells, cols, path):
    H = 540 + 32
    o = Image.new('RGB', (960 * cols, H * -(-len(cells) // cols)), (18, 20, 24))
    d = ImageDraw.Draw(o)
    for i, (f, text) in enumerate(cells):
        x, y = i % cols * 960, i // cols * H
        d.text((x + 10, y + 4), text, fill=(235, 235, 235), font=font)
        o.paste(Image.open(f'{src}/{f}.png').convert('RGB'), (x, y + 32))
    o.save(path, quality=84, optimize=True)
for n in ('dusk', 'moon', 'dark'):
    sheet([(f'{s}_{k}', f'{NAME[k]}: {t}') for s, t in ROWS for k in ('today', n)], 2, f'{out}/{n}.jpg')
sheet([(f'01_nest_{k}', f'{NAME[k]}: {ROWS[0][1]}') for k in ('today', 'dusk', 'moon', 'dark')], 2, f'{out}/start.jpg')
