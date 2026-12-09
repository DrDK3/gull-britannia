"""Side-by-side sheet of before and after pictures (agent water2).

    python3 tools/water2/sheet.py <before_dir> <after_dir> <out.jpg> name1 name2 ...

Each row: before on the left, after on the right, at half size, with the name above.
"""
import sys
from PIL import Image, ImageDraw

before, after, out, *names = sys.argv[1:]
W, H, PAD, LABEL = 480, 270, 8, 22
sheet = Image.new('RGB', (2 * W + 3 * PAD, len(names) * (H + LABEL + PAD) + PAD), (24, 24, 24))
d = ImageDraw.Draw(sheet)
for i, n in enumerate(names):
    y = PAD + i * (H + LABEL + PAD)
    for j, (folder, tag) in enumerate(((before, 'before'), (after, 'after'))):
        x = PAD + j * (W + PAD)
        im = Image.open(f'{folder}/{n}.png').convert('RGB').resize((W, H), Image.LANCZOS)
        sheet.paste(im, (x, y + LABEL))
        d.text((x + 2, y + 4), f'{n}  ({tag})', fill=(235, 235, 235))
sheet.save(out, quality=88)
print(out, sheet.size)
