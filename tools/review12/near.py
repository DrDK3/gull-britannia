#!/usr/bin/env python3
"""The review's near eyes (agent critic12), one before the best open wall of each building named: near.py <census.json> > near.json
c_<class>_<good|bad or a word>: 'cam' 9 m before the wall's middle, 2.2 m over its street (or 14 m back and higher where asked)."""
import json, math, sys
R = json.load(open(sys.argv[1]))['rows']
by = {}
for r in R: by.setdefault(r['k'], r)
# name: (number, distance, height over the wall's ground, [bearing wanted])
W = {
 'listed_a': (3283, 9, 2.2), 'listed_b': (2482, 12, 3), 'street_a': (2569, 11, 2.5), 'street_b': (2446, 10, 2.5),
 'number_a': (2415, 13, 4), 'number_b': (2360, 13, 4), 'shoprule': (3064, 10, 2.2), 'trade': (2930, 9, 2.2), 'trade_b': (2702, 9, 2.2),
 'inn_a': (2719, 10, 2.2), 'inn_b': (3139, 11, 2.5), 'chapel': (2749, 11, 3), 'church': (2932, 14, 4), 'warehouse': (3122, 13, 3), 'shed': (2882, 14, 4),
 'garage': (2819, 13, 4), 'villa': (2327, 15, 5), 'terrace': (2541, 10, 2.5), 'tide': (3237, 15, 5), 'shelf': (3412, 12, 4), 'school': (2447, 16, 5),
 'hall': (2857, 14, 4), 'council': (1479, 13, 4), 'council_b': (1300, 13, 4), 'shoponeup': (2721, 10, 2.2), 'reef': (3063, 9, 2.2), 'dentist': (2410, 9, 2.2), 'coop': (3082, 14, 3), 'dental_row': (2393, 9, 2.2),
}
rings = [r['ring'] for r in R if r['play']]
def inside(r, x, y):
    c = False; j = len(r) - 1
    for i in range(len(r)):
        if (r[i][1] > y) != (r[j][1] > y) and x < (r[j][0]-r[i][0])*(y-r[i][1])/(r[j][1]-r[i][1])+r[i][0]: c = not c
        j = i
    return c
out = {}
for name, w in W.items():
    r = by.get(w[0])
    if not r: print('no', name, file=sys.stderr); continue
    ring = r['ring']; near = [q for q in rings if q is not ring and abs(q[0][0]-r['e']) < 90 and abs(q[0][1]-r['n']) < 90]
    best = None
    for i in range(len(ring)):
        a, b = ring[i], ring[(i+1) % len(ring)]; L = math.dist(a, b)
        if L < 2.5: continue
        o = ((b[1]-a[1])/L, -(b[0]-a[0])/L); m = ((a[0]+b[0])/2, (a[1]+b[1])/2)
        free = 0
        while free < w[1]+1 and not any(inside(q, m[0]+o[0]*(free+.6), m[1]+o[1]*(free+.6)) for q in near): free += .6
        s = min(L, 14)*min(free, w[1])
        if best is None or s > best[0]: best = (s, m, o, free)
    s, m, o, free = best; d = min(w[1], free-.4) if free > 3 else 6
    g = r.get('level', r['datum'])
    if g is None: g = r['datum']
    side = (o[1], -o[0]); k = d*.35
    out['c_'+name] = {'cam': [[round(m[0]+o[0]*d+side[0]*k, 1), round(m[1]+o[1]*d+side[1]*k, 1), round(g+w[2], 1)], [round(m[0], 1), round(m[1], 1), round(g+2.8, 1)]]}
    print(name, r['k'], r['e'], r['n'], r['by'], 'st', r['storeys'], 'free', round(free, 1), file=sys.stderr)
json.dump(out, sys.stdout)
