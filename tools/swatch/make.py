"""The photographed surfaces from their maps to the files that ship, and their record.

    python3 -I -B tools/swatch/make.py fetch <folder>   the maps the ledger names, into <folder>/<asset>/, hashes checked
    python3 -I -B tools/swatch/make.py make <folder> [setts leaves ...]    public/photo/ from them (or only those named), and the ledger's rows of files
    python3 -I -B tools/swatch/make.py page             docs/assets/photographed.md from the ledger

The ledger is src/render/photo/ledger.json: `assets` is written by hand before anything is made from an asset;
`files` is written here. The maps are kept outside the repository and deleted when done with.
"""
import hashlib
import json
import os
import sys
import zipfile

sys.dont_write_bytecode = True  # no byte-code beside the scripts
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
    'setts': ('PavingStones070', None, 1.15, 0.25, 0.120),
    'mud': ('brown_mud_03', None, 1.3, 0.14, 0.110),
}
QUALITY = 62
LAID = ('tar', 'loose', 'earth', 'turf', 'shingle')  # what src/render/photo/lay.ts lays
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


def called(m):
    return m.get('name') or m['url'].rsplit('/', 1)[1]


def raw(folder, m, asset):
    path = os.path.join(folder, asset, called(m))
    if sha(path) != m['sha256']:
        sys.exit(f'{path} is not the file the ledger names')
    return path


def fetch_all(folder):
    from fetch import fetch
    for a in read()['assets']:
        d = os.path.join(folder, a['id'])
        os.makedirs(d)  # a new directory for each, or not at all
        same = lambda got, want: 'as recorded' if got == want else 'CHANGED SINCE IT WAS RECORDED'
        if 'archive' in a:
            z = os.path.join(d, 'archive.zip')
            size, got = fetch(a['archive']['url'], z)
            print(a['id'], 'archive', size, same(got, a['archive']['sha256']))
            with zipfile.ZipFile(z) as f:
                print('   holds', ', '.join(f.namelist()))
                for m in a['maps']:  # only the pictures the ledger names, by a plain name, and nothing else in it
                    if os.path.basename(m['name']) != m['name'] or f.getinfo(m['name']).file_size != m['bytes']:
                        sys.exit(f'{m["name"]} is not what the ledger says')
                    with open(os.path.join(d, m['name']), 'wb') as o:
                        o.write(f.read(m['name']))
            os.remove(z)
        else:
            for m in a['maps']:
                size, got = fetch(m['url'], os.path.join(d, called(m)))
                print(a['id'], m['map'], size, same(got, m['sha256']))


def make(folder, only=()):
    """Every file, or only those named (`setts leaves`): the others and their rows are left as they are."""
    import numpy as np
    from PIL import Image
    import leaves
    import relief
    d = read()
    assets = {a['id']: a for a in d['assets']}
    os.makedirs(SHIP, exist_ok=True)
    old = {f['file']: f for f in d['files']}
    files = []
    for name, (aid, at, tile, slope, spread) in GROUNDS.items():
        if only and name not in only:
            files.append(old[f'ground-{name}.webp'])
            continue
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
                      'used': 'the ground\'s detail set (src/render/photo/lay.ts), on Balanced and Ultra' if name in LAID else 'nothing yet: not fetched by the game'})
    if only and 'leaves' not in only:
        files.append(old['leaves.webp'])
    else:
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
    o = ['# Photographed surfaces', '', '<!-- Written by `python3 -I -B tools/swatch/make.py page` from src/render/photo/ledger.json: change that, not this. -->', '',
         f'{len(d["assets"])} photographed materials, every one {d["licence"]["name"]} by its library\'s licence page, with its own page read too. The licence\'s text: <{d["licence"]["text"]}>. CC0 asks for no credit; the game gives one.', '']
    for lib in d['libraries']:
        o += [f'- **{lib["name"]}** (<{lib["address"]}>): {sum(a["library"] == lib["name"] for a in d["assets"])} of them. Licence page: <{lib["licence"]}>, read on {lib["read"]}.']
    o += ['', 'Poly Haven sends single maps, so each map as fetched has its own SHA-256. ambientCG sends an archive (from `acg-download.struffelproductions.com`, by its own redirect), so there is one for the archive and one for each map used from it, and it names no person as the author. The maps are not kept in the repository: `make.py fetch` brings them again and checks them.', '',
         '## The assets', '']
    for a in d['assets']:
        o += [f'### {a["title"]} (`{a["id"]}`)', '', f'- {a["library"]}, by {", ".join(a["authors"]) or "the library (no person named)"}. Licence: {a["licence"]}. Page: <{a["page"]}>. Fetched {a["fetched"]}. Used for: {a["for"]}. {a["across"]}'.rstrip()]
        if 'archive' in a:
            z = a['archive']
            o += [f'- archive: <{z["url"]}>, {z["bytes"]:,} bytes, SHA-256 `{z["sha256"]}`']
        o += [f'- {m["map"]}: {"<" + m["url"] + ">" if "url" in m else "`" + m["name"] + "`"}, {m["bytes"]:,} bytes, SHA-256 `{m["sha256"]}`' for m in a['maps']] + ['']
    o += ['## The files that ship (`public/photo/`)', '']
    for f in d['files']:
        o += [f'### `{f["file"]}`', '', f'- {f["bytes"]:,} bytes, SHA-256 `{f["sha256"]}`', f'- From: {", ".join("`" + x + "`" for x in f["from"])}. Stands for: {f["stands"]}. Used by: {f["used"]}.',
              f'- What was done: {f["done"]}. By `{f["by"]}`.', f'- {f["encoding"]}.' + (f' {f["tile"]} m across, {f["rise"] * 1000:.1f} mm from its lowest to its highest.' if 'tile' in f else ''), '']
    o += [f'In all {sum(f["bytes"] for f in d["files"]):,} bytes, of a budget of {d["budget"]:,}.', '']
    os.makedirs(os.path.join(ROOT, 'docs/assets'), exist_ok=True)
    with open(os.path.join(ROOT, 'docs/assets/photographed.md'), 'w', encoding='utf8') as f:
        f.write('\n'.join(o))


if __name__ == '__main__':
    {'fetch': lambda: fetch_all(sys.argv[2]), 'make': lambda: make(sys.argv[2], sys.argv[3:]), 'page': page}[sys.argv[1]]()
