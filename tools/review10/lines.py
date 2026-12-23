# Every string a player may read that was added in src/ since a commit: python3 tools/review10/lines.py 98114b9
# (strings of two words or more on added lines that are not on a removed one; comments and test files left out)
import re, subprocess, sys
base = sys.argv[1]
d = subprocess.run(['git', 'diff', '-U0', base, 'HEAD', '--', 'src/'], capture_output=True, text=True).stdout
f = ''
add, rem = [], set()
rx = re.compile(r"'((?:[^'\\]|\\.)*)'|\"((?:[^\"\\]|\\.)*)\"|`((?:[^`\\]|\\.)*)`|>([^<>{}]{8,})<")
for l in d.split('\n'):
    if l.startswith('+++'):
        f = l[6:]
        continue
    if not l or l[0] not in '+-' or l.startswith('---'):
        continue
    t = l[1:].strip()
    if t.startswith(('//', '*', '/*', 'import ')):
        continue
    t = re.sub(r'\s//\s.*$', '', t)
    for m in rx.finditer(t):
        s = next(x for x in m.groups() if x is not None)
        if len(s.split()) < 2 or re.search(r'gl_|vec[234]|#include|=>|\bfloat\b|;$|\bpx\b', s):
            continue
        if l[0] == '-':
            rem.add(s)
        else:
            add.append((f, s))
seen = set()
for f, s in add:
    if s in rem or s in seen:
        continue
    seen.add(s)
    flag = ''
    if len(s) > 140: flag += ' LONG%d' % len(s)
    if '!' in s: flag += ' EXCL'
    if re.search(r'\b(color|gray|center|harbor|organiz|recogniz|honor|favor|traveler|gotten|sidewalk|apologiz)', s, re.I): flag += ' US'
    if re.search(r'\b(press|key|hit) [A-Z]\b', s): flag += ' KEY'
    print(f.replace('src/gull/', ''), '|', s, '|' + flag if flag else '')
