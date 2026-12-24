# The register's tables (docs/signs.md) from the test's own reading of the drawn things:
#   SIGNS_OUT=<dir> npx vitest run tests/gull/signsFit.test.ts && python3 tools/signs/register.py <dir>/boards.json
import collections, json, math, re, sys
rows = json.load(open(sys.argv[1]))
faces = {}
for m in re.finditer(r"id: '([\w-]+)'(.*?)(?=\bid: '|\Z)", open('src/render/dressing/texts.ts').read(), re.S):
    faces[m[1]] = ' / '.join(x.replace("\\'", "'").strip() for x in re.findall(r"text: ['`](.*?)['`],", m[2]) if x.strip())
def face(w):
    k = [i for i, t in faces.items() if t and (t.startswith(w[:40]) or w.startswith(t[:40]))]
    return k[0] if k else ''
def table(rs):
    g = collections.OrderedDict()
    for r in rs: g.setdefault(r['words'], []).append(r)
    for w, v in sorted(g.items(), key=lambda x: -max(x[1][0]['caps'])):
        r = v[0]; c = max(r['caps']); d = 14 if r['field'][0] > 6 else 2.5
        t = w if len(w) < 90 else w[:86] + ' …'
        print(f"| {t.replace('|', '/')} | {len(v)} | {r['field'][0]:.2f} × {r['field'][1]:.2f} | {c * 100:.1f} | {min(r['caps']) * 100:.1f} | {c * 720 / (2 * d * math.tan(math.radians(35))):.0f} at {d:g} m | {min(x['stretch'] for x in v):.2f} |" + (f" `{face(w)}` |" if r['mesh'] == 'dressing-faces' else ''))
    return len(rs), len(g)
town = [r for r in rows if r['where'] == 'town']
head = '| Words | Boards | Field (m) | Largest capitals (cm) | Smallest (cm) | Largest, on the screen (px) | Narrowest letters |'
for name, pick in (('dressing', lambda m: m == 'dressing-faces'), ('landmarks', lambda m: m != 'dressing-faces')):
    print(f'\n### {name}\n\n{head}' + (' Face |' if name == 'dressing' else '') + '\n|' + ' --- |' * (8 if name == 'dressing' else 7))
    print(*table([r for r in town if pick(r['mesh'])]), file=sys.stderr)
print(f'\n### things\n\n| Thing | Words | Places | Field (m) | Largest capitals (cm) | Narrowest letters | Off its carrier (cm) |\n|' + ' --- |' * 7)
g = collections.OrderedDict()
for r in rows:
    if r['where'] == 'town': continue
    g.setdefault(('boat (File 3, twelve)' if r['where'].startswith('boat') else r['where'], 'her name, DARTMOUTH, DH and a number' if r['where'].startswith('boat') else r['words']), []).append(r)
for (where, w), v in g.items():
    r = v[0]
    print(f"| {where} | {w[:90]} | {len(v)} | {r['field'][0]:.2f} × {r['field'][1]:.2f} | {max(r['caps']) * 100:.1f} | {min(x['stretch'] for x in v):.2f} | {max(0, r['proud'] or 0) * 100:.1f} |")
