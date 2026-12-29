#!/usr/bin/env python3
"""Makes the score's files from the recorded sets and the pieces: `python3 -I tools/score/make.py <piece…|all> [options]`.

  --sets DIR     where the sets are (may be given more than once; setup.md says how they are fetched)
  --py DIR       where the Python packages are, if not on the machine's own path
  --work DIR     where the index, the caches and the masters are written (never in the repository)
  --out DIR      where the coded files and score.json go (default public/music/score); without --ship nothing is written there
  --ship         code the files and write the manifest
  --only a,b     only these sections or cues of a suite
"""
import argparse
import importlib
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser()
ap.add_argument('pieces', nargs='*')
ap.add_argument('--sets', action='append', default=[])
ap.add_argument('--py')
ap.add_argument('--work', required=True)
ap.add_argument('--out', default=os.path.join(HERE, '..', '..', 'public', 'music', 'score'))
ap.add_argument('--ship', action='store_true')
ap.add_argument('--coded', action='store_true', help='code the masters that are there; play nothing')
ap.add_argument('--only')
ap.add_argument('--stems', help='keep every channel by itself in this directory')
ap.add_argument('--dry', action='store_true', help='read and check the parts, play nothing')
a = ap.parse_args()
if a.py:
    sys.path.insert(0, a.py)
sys.path.insert(0, HERE)
os.makedirs(a.work, exist_ok=True)
os.environ.setdefault('NUMBA_CACHE_DIR', os.path.join(a.work, 'numba'))

from studio.library import Library  # noqa: E402
from studio import works  # noqa: E402

from studio import band  # noqa: E402

band.DRY = a.dry
band.STEMS = a.stems
lib = Library(a.sets, a.work)
for p in [] if a.coded else (works.ALL if a.pieces == ['all'] else a.pieces):
    works.make(lib, p, a.work, only=a.only.split(',') if a.only else None)
if a.ship:
    from studio import ship
    ship.ship(a.work, a.out, a.pieces if a.pieces and a.pieces != ['all'] else None)
