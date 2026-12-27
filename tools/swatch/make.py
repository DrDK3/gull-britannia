"""The photographed surfaces from their maps to the files that ship, and their record.

    python3 -I tools/swatch/make.py fetch <folder>   the maps the ledger names, into <folder>/<asset>/, hashes checked
    python3 -I tools/swatch/make.py make <folder>    public/photo/ from them, and the ledger's rows of files
    python3 -I tools/swatch/make.py page             docs/assets/photographed.md from the ledger

The ledger is src/render/photo/ledger.json: `assets` is written by hand before anything is made from an asset;
`files` is written here. The maps are kept outside the repository and deleted when done with.
"""
import hashlib
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
ROOT = os.path.dirname(os.path.dirname(HERE))
LEDGER = os.path.join(ROOT, 'src/render/photo/ledger.json')
SHIP = os.path.join(ROOT, 'public/photo')

# asset, crop (row, column) at the photograph's own scale or None for the whole halved, metres across, the mean
# slope and the tone's spread of the made layer it stands beside (the rise follows from the slope), what it is for.
GROUNDS = {
    'tar': ('worn_asphalt', (100, 450), 1.0, 0.26, 0.150),
    'stone': ('rock_08', None, 1.5, 0.056, 0.150),
    'loose': ('gravel', (0, 0), 1.0, 0.36, 0.126),
    'earth': ('forest_ground_05', None, 2.0, 0.12, 0.109),
    'turf': ('leafy_grass', (0, 0), 1.0, 0.34, 0.136),
    'shingle': ('clean_pebbles', (450, 450), 1.0, 0.33, 0.139),
    'litter': ('leaves_forest_ground', None, 1.26, 0.34, 0.130),
    'setts': ('cobblestone_square', None, 1.0, 0.25, 0.120),
    'mud': ('brown_mud_03', None, 1.3, 0.14, 0.110),
}
QUALITY = 62
# Texels: what is broader than this is taken out. The stone's is short, for one dark hollow showed the tile.
FLAT = {'stone': 16}


def sha(path):
    with open(path, 'rb') as f:
        return hashlib.sha256(f.read()).hexdigest()


def read():
    with open(LEDGER, encoding='utf8') as f:
        return json.load(f)


def write(d):
    with open(LEDGER, 'w', encoding='utf8') as f:
        json.dump(d, f, indent=2, ensure_ascii=False)
        f.write('\n')


def raw(folder, m, asset):
    path = os.path.join(folder, asset, m['url'].rsplit('/', 1)[1])
    if sha(path) != m['sha256']:
        sys.exit(f'{path} is not the file the ledger names')
    return path


def fetch_all(folder):
    from fetch import fetch
    for a in read()['assets']:
        os.makedirs(os.path.join(folder, a['id']), exist_ok=True)
        for m in a['maps']:
            path = os.path.join(folder, a['id'], m['url'].rsplit('/', 1)[1])
            size, got = fetch(m['url'], path)
            print(a['id'], m['map'], size, 'as recorded' if got == m['sha256'] else 'CHANGED SINCE IT WAS RECORDED')


def make(folder):
    import numpy as np
    from PIL import Image
    import leaves
    import relief
    d = read()
    assets = {a['id']: a for a in d['assets']}
    os.makedirs(SHIP, exist_ok=True)
    files = []
    for name, (aid, at, tile, slope, spread) in GROUNDS.items():
        maps = {m['map']: raw(folder, m, aid) for m in assets[aid]['maps']}
        h, t = relief.relief(maps['colour'], maps['displacement'], at, FLAT.get(name, 40), FLAT.get(name, 40), spread)
        e, n = relief.slopes(h, tile, 1.0)
        rise = round(slope / float(np.hypot(e, n).mean()), 4)
        out = os.path.join(SHIP, f'ground-{name}.webp')
        Image.fromarray((np.vstack([h, t]) * 255).round().astype(np.uint8)).save(out, 'WEBP', quality=QUALITY, method=6)
        back = np.asarray(Image.open(out).convert('L'), dtype=np.float64) / 255
        hb, tb = back[:512], back[512:]
        e, n = relief.slopes(hb, tile, rise)
        s = np.hypot(e, n)
        print(f'{name:8} {os.path.getsize(out):7} bytes  rise {rise:.4f}  slope {s.mean():.3f}, over 1.2 {100 * (s > 1.2).mean():.1f}%'
              f'  tone {tb.mean():.3f} spread {tb.std():.3f}  seam {relief.seam(hb):.2f} {relief.seam(tb):.2f}')
        done = ('the whole map, halved' if at is None else f'512 by 512 at the photograph\'s own scale from row {at[0]}, column {at[1]}, joined to repeat along the way of least difference')
        files.append({'file': f'ground-{name}.webp', 'kind': 'ground', 'from': [aid], 'stands': name, 'tile': tile, 'rise': rise,
                      'done': f'{done}; height from the displacement and tone from the colour\'s lightness, each with everything broader than {FLAT.get(name, 40)} texels taken out; tone brought to a mean of a half and a spread of {spread}',
                      'encoding': f'WebP, grey, quality {QUALITY}: 512 by 1024, the height above and the tone below, rows from the north', 'by': 'tools/swatch/make.py (relief.py)',
                      'used': 'the ground\'s detail set, once it is laid'})
    for a in assets.values():
        if a['for'] == 'leaves':
            for m in a['maps']:
                raw(folder, m, a['id'])
    colour, cut = leaves.atlas(folder)
    both = np.vstack([colour, np.repeat(cut[..., None], 3, -1)])
    out = os.path.join(SHIP, 'leaves.webp')
    Image.fromarray((np.clip(both, 0, 1) * 255).round().astype(np.uint8)).save(out, 'WEBP', quality=86, method=6)
    print('leaves  ', os.path.getsize(out), 'bytes')
    files.append({'file': 'leaves.webp', 'kind': 'leaves', 'from': sorted(leaves.SRC), 'stands': ', '.join(n for n, _, _ in leaves.SPRIGS),
                  'done': 'single leaves cut out of the colour and alpha maps, set on drawn twigs as sixteen sprigs of 256 by 256, their greens brought to June\'s by the gains in SPRIGS',
                  'encoding': 'WebP, colour, quality 86: 1024 by 2048, the colour above and the cut-out below as a grey', 'by': 'tools/swatch/make.py (leaves.py)',
                  'used': 'the leaf cards, once they are hung'})
    for f in files:
        p = os.path.join(SHIP, f['file'])
        f['bytes'], f['sha256'] = os.path.getsize(p), sha(p)
    d['files'] = files
    write(d)
    print('in all', sum(f['bytes'] for f in files), 'bytes')


def page():
    d = read()
    o = ['# Photographed surfaces', '', '<!-- Written by `python3 -I tools/swatch/make.py page` from src/render/photo/ledger.json: change that, not this. -->', '',
         f'{len(d["assets"])} photographed materials, every one from {d["library"]["name"]} (<{d["library"]["address"]}>) and every one {d["licence"]["name"]}, by its own page and by the library\'s licence page',
         f'(<{d["licence"]["library"]}>), read on {d["licence"]["read"]}. The licence\'s text: <{d["licence"]["text"]}>. CC0 asks for no credit; the game gives one.', '',
         'The library sends single maps, not an archive, so each map as fetched has its own SHA-256. The maps are not kept in the repository: `make.py fetch` brings them again and checks them.', '',
         '## The assets', '']
    for a in d['assets']:
        o += [f'### {a["title"]} (`{a["id"]}`)', '', f'- By {", ".join(a["authors"])}. Licence: {a["licence"]}. Page: <{a["page"]}>. Fetched {a["fetched"]}. Used for: {a["for"]}. {a["across"]}'.rstrip()]
        o += [f'- {m["map"]}: <{m["url"]}>, {m["bytes"]:,} bytes, SHA-256 `{m["sha256"]}`' for m in a['maps']] + ['']
    o += ['## The files that ship (`public/photo/`)', '']
    for f in d['files']:
        o += [f'### `{f["file"]}`', '', f'- {f["bytes"]:,} bytes, SHA-256 `{f["sha256"]}`', f'- From: {", ".join("`" + x + "`" for x in f["from"])}. Stands for: {f["stands"]}. Used by: {f["used"]}.',
              f'- What was done: {f["done"]}. By `{f["by"]}`.', f'- {f["encoding"]}.' + (f' {f["tile"]} m across, {f["rise"] * 1000:.1f} mm from its lowest to its highest.' if 'tile' in f else ''), '']
    o += [f'In all {sum(f["bytes"] for f in d["files"]):,} bytes, of a budget of {d["budget"]:,}.', '']
    os.makedirs(os.path.join(ROOT, 'docs/assets'), exist_ok=True)
    with open(os.path.join(ROOT, 'docs/assets/photographed.md'), 'w', encoding='utf8') as f:
        f.write('\n'.join(o))


if __name__ == '__main__':
    {'fetch': lambda: fetch_all(sys.argv[2]), 'make': lambda: make(sys.argv[2]), 'page': page}[sys.argv[1]]()
