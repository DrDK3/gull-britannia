# The lead, 12 December 2026: parse the pages fetch.py saved into <base>/listed.json (number, name, grade, grid reference,
# latitude and longitude, and the entry's text for reading: a working copy outside the repository).
# Usage: python3 -I tools/listed/parse.py <base>
import re, sys, os, json, html
base = sys.argv[1]
src = os.path.join(base, 'blb')
out = []
for name in sorted(os.listdir(src)):
    t = open(os.path.join(src, name), encoding='utf-8', errors='replace').read()
    m = re.match(r'(1\d{8})-(.*)\.html', name)
    lid = m.group(1)[2:] if m else name
    title = re.search(r'<title>(.*?)</title>', t, re.S)
    title = html.unescape(title.group(1)).strip() if title else ''
    body = re.sub(r'<script.*?</script>', '', t, flags=re.S)
    body = re.sub(r'<style.*?</style>', '', body, flags=re.S)
    body = re.sub(r'<br\s*/?>', '\n', body)
    body = re.sub(r'</p>|</div>|</li>|</h\d>|</tr>', '\n', body)
    body = html.unescape(re.sub(r'<[^>]+>', ' ', body))
    body = re.sub(r'[ \t\r]+', ' ', body)
    body = re.sub(r'\n\s*\n+', '\n', body)
    g = re.search(r'Grade:\s*(II\*|II|I)(?![\w*])', body)
    ngr = re.search(r'Listing NGR:\s*([A-Z]{2}\s?\d+\s?\d+)', body)
    e1 = re.search(r'OS Eastings:\s*(\d+)', body)
    n1 = re.search(r'OS Northings:\s*(\d+)', body)
    en = (e1, n1) if e1 and n1 else None
    la = re.search(r'Latitude:\s*(-?[\d.]+)', body)
    lo = re.search(r'Longitude:\s*(-?[\d.]+)', body)
    ll = (la, lo) if la and lo else None
    i = body.find('\n Description\n')
    j = body.find('Listing NGR', i)
    if j < 0: j = body.find('External Links', i)
    text = body[i + len('\n Description\n'):j].strip() if i >= 0 else ''
    ld = re.search(r'Listing Date:\s*([^\n]+)', body)
    en_name = re.search(r'Entry Name:\s*([^\n]+)', body)
    out.append({'id': lid, 'slug': name[:-5], 'title': title.replace(' - British Listed Buildings', ''), 'grade': g.group(1) if g else '', 'ngr': ngr.group(1) if ngr else '',
                'E': int(en[0].group(1)) if en else None, 'N': int(en[1].group(1)) if en else None,
                'lat': float(ll[0].group(1)) if ll else None, 'lon': float(ll[1].group(1)) if ll else None,
                'name': en_name.group(1).strip() if en_name else '', 'listed': ld.group(1).strip() if ld else '', 'text': text})
json.dump(out, open(os.path.join(base, 'listed.json'), 'w'), indent=1)
print(len(out), sum(1 for o in out if o['grade']), sum(1 for o in out if o['E']), sum(1 for o in out if o['text']))
from collections import Counter
print(Counter(o['grade'] for o in out))
for o in out[:3]: print(o['title'], '|', o['grade'], o['ngr'], o['E'], o['N'], '|', o['text'][:200].replace('\n', ' '))
