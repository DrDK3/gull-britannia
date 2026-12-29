"""Puts the SHA-256 of the shipped files (public/music/score/score.json) into the ledger's rows: python3 -I tools/score/ledger.py, after --ship."""
import json
import os
import re
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
man = json.load(open(os.path.join(R, 'public/music/score/score.json')))
p = os.path.join(R, 'src/gull/app/sound/ledger.ts')
s = open(p).read()
for piece, x in man['pieces'].items():
    sha = {k: man['files'][f]['sha256'] for k, f in x['files'].items()}
    s, n = re.subn(rf"(\{{ file: '{piece}', .*? opus: ')[0-9a-f]*(', mp3: ')[0-9a-f]*(')", rf"\g<1>{sha['opus']}\g<2>{sha['mp3']}\g<3>", s)
    assert n == 1, piece
open(p, 'w').write(s)
