# The lead, 12 December 2026: fetch every list entry of the two parishes from britishlistedbuildings.co.uk, slowly (one
# every 1.5 s), into <base>/blb/. First save the two parish pages into <base>/ as england_dartmouth-south-hams-devon.html and
# england_kingswear-south-hams-devon.html. Usage: python3 -I tools/listed/fetch.py <base>. The pages are read for what each
# building is; no text, plan or picture is copied into the repository (SOURCES.md).
import re, sys, time, os, subprocess
base = sys.argv[1]
out = os.path.join(base, 'blb')
links = []
for f in ['england_dartmouth-south-hams-devon.html', 'england_kingswear-south-hams-devon.html']:
    t = open(os.path.join(base, f), encoding='utf-8', errors='replace').read()
    for h in re.findall(r'href="([^"]+)"', t):
        if re.match(r'/1\d{8}-', h) and h not in links:
            links.append(h)
print(len(links), flush=True)
n = 0
for h in links:
    name = h.strip('/') + '.html'
    p = os.path.join(out, name)
    if os.path.exists(p) and os.path.getsize(p) > 5000:
        continue
    r = subprocess.run(['curl', '-s', '-L', '--max-time', '40', '-A', 'Mozilla/5.0 (X11; Linux x86_64) research-client/1.0',
                        'https://britishlistedbuildings.co.uk' + h, '-o', p, '-w', '%{http_code}'], capture_output=True, text=True)
    n += 1
    if r.stdout.strip() != '200':
        print('fail', h, r.stdout, flush=True)
    time.sleep(1.5)
print('done', n, flush=True)
