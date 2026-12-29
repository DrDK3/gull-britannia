# Crops of the far woods from picture folders side by side: python3 tools/farwood/crops.py <out.jpg> <dir>[,<dir>...] [names]
import os, sys
from PIL import Image, ImageDraw
BOX = {'f5_edge_80': (300, 130, 780, 310), 'f1_west_noon': (300, 150, 780, 330), 'f2_east_evening': (300, 180, 780, 360), '09_castle_mouth': (480, 90, 960, 270),
       'f1_west_evening': (300, 150, 780, 330), 'c2_edge_sunlit': (300, 20, 780, 200), 'f5_edge_into_sun': (300, 130, 780, 310), 'f2_east_noon': (300, 180, 780, 360),
       '18_m4_dusk': (0, 90, 480, 270), 'f6_mist': (300, 150, 780, 330), 'f1_west_cloud': (300, 150, 780, 330)}
out, dirs = sys.argv[1], sys.argv[2].split(',')
names = sys.argv[3].split(',') if len(sys.argv) > 3 else list(BOX)[:6]
tiles = []
for n in names:
    for d in dirs:
        i = Image.open(os.path.join(d, n + '.jpg')).convert('RGB').crop(BOX[n]).resize((720, 270), Image.LANCZOS)
        g = ImageDraw.Draw(i)
        g.rectangle((0, 0, 250, 13), fill=(0, 0, 0))
        g.text((3, 1), f'{n}  {os.path.basename(d)}', fill=(255, 255, 255))
        tiles.append(i)
sheet = Image.new('RGB', (1440, 270 * ((len(tiles) + 1) // 2)))
for k, i in enumerate(tiles):
    sheet.paste(i, ((k % 2) * 720, (k // 2) * 270))
sheet.save(out, quality=82)
