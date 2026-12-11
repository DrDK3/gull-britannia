"""Summarise a first-minutes run's log (tools/review4/run.sh writes <raw>/<piece>.log): python3 tools/review4/summarise.py <log>

For each file: the readings every 5 s (lesson, prompt, objective, radio, alert, gull), then the counts of what was
said and heard (radio lines by speaker, toasts, banners, photographs, the people's, the jets' and the tank's sounds).
"""
import collections
import json
import re
import sys

blocks = []
cur = None
for line in open(sys.argv[1], encoding='utf8'):
    m = re.match(r'([\d.]+)s eval (.*)', line)
    if not m:
        continue
    try:
        d = json.loads(m.group(2))
    except ValueError:
        continue
    if isinstance(d, dict) and 'gate' in d and 'readings' not in d:
        cur = {'start': d, 'readings': [], 'said': []}
        blocks.append(cur)
    elif isinstance(d, dict) and 'readings' in d and cur is not None:
        cur['readings'] += d['readings']
        cur['said'] += d['said']
    elif isinstance(d, dict) and 'objectives' in d and cur is not None:
        cur['end'] = d['objectives']

for b in blocks:
    s = b['start']
    print('=' * 100)
    print('FILE start:', s.get('objective'), '| prompt:', s.get('prompt'), '| radio:', s.get('radio'), '| alert:', s.get('alert'), '| gull', s.get('gull'))
    for r in b['readings']:
        if round(r['t']) % 10 > 1:
            continue
        print(f"{r['t']:6.1f} L={r.get('lesson')} A={r.get('alert')} G={r.get('gull')} P={r.get('prompt')!r:.70} O={r.get('objective')!r:.60} R={(r.get('radio') or '')[:60]!r} F={r.get('feed')} S={r.get('stamp')} people={r.get('people')} jets={r.get('jets')} tank={r.get('tank')}")
    c = collections.Counter()
    for t, kind, who, text in b['said']:
        if kind == 'radio':
            c['radio ' + who] += 1
        elif kind == 'sfx':
            c['sfx ' + who] += 1
        else:
            c[kind + (' ' + who if kind == 'banner' else '')] += 1
    print('COUNTS', dict(sorted(c.items())))
    print('RADIO/BANNER/TOAST lines:')
    for t, kind, who, text in b['said']:
        if kind in ('radio', 'banner', 'toast'):
            print(f'   {t:6.1f} {kind:6} {who:10} {text[:120]}')
    print('END', b.get('end'))
