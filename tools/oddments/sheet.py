"""One sheet of frames: a row a thing, a column a folder.  python3 sheet.py <out.jpg> <width of one> <folder,folder,…> <name,name,…>"""
import sys
from PIL import Image

out, w, folders, names = sys.argv[1], int(sys.argv[2]), sys.argv[3].split(','), sys.argv[4].split(',')
h = w * 9 // 16
sheet = Image.new('RGB', (w * len(folders), h * len(names)))
for y, n in enumerate(names):
    for x, f in enumerate(folders):
        sheet.paste(Image.open(f'{f}/{n}.jpg').convert('RGB').resize((w, h), Image.LANCZOS), (x * w, y * h))
sheet.save(out, quality=82, optimize=True)
