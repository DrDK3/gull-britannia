# python3 tools/water/shimmer.py <dir> [<dir> ...]: how much the water's picture changes in a thirtieth of a second.
# For each of the three eyes of tools/water/steps.cjs that take three frames: the mean absolute change of luminance
# (0 to 255) between consecutive frames over the frame's water (boxes at 960 by 540, clear of the HUD's plates), the
# water's contrast (the standard deviation of its luminance) and its mean. Needs Pillow.
import os
import sys
from PIL import Image, ImageChops, ImageStat

BOX = {'w2_low_to_kingswear': (0, 290, 960, 470), 'w3_embankment_rail': (0, 290, 480, 470), 'w9_south_low': (0, 300, 960, 470)}
for d in sys.argv[1:]:
    out = []
    for v, box in BOX.items():
        frames = [os.path.join(d, v + s + '.png') for s in ('', '_t1', '_t2')]
        if not all(os.path.exists(f) for f in frames):
            out.append('%s: missing' % v)
            continue
        im = [Image.open(f).convert('L').crop(box) for f in frames]
        ch = [ImageStat.Stat(ImageChops.difference(im[i], im[i + 1])).mean[0] for i in range(2)]
        out.append('%s: change %.2f, %.2f; contrast %.1f; mean %.0f' % (v.split('_')[0], ch[0], ch[1], ImageStat.Stat(im[0]).stddev[0], ImageStat.Stat(im[0]).mean[0]))
    print(os.path.basename(d.rstrip('/')), '|', ' | '.join(out))
