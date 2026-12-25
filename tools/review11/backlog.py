"""The backlog's rows from the eleventh review's table: python3 tools/review11/backlog.py <review.md> prints the section."""
import re
import sys

print('''## The eleventh fresh-eyes review, 24 December 2026

`reports/reviews/fresh-eyes-2026-12-24-eleventh.md` (agent critic11; pictures in `docs/screenshots/review-11/`, tools in
`tools/review11/`). C-n is its rank, by how much each matters to a townsperson reaching the game, finishing it and enjoying
it. Its verdicts on B-1 to B-25 are in the review's section 6; none is changed here. Played on `lead/b10` at 5d8c580.

| # | What | Size | State |
| --- | --- | --- | --- |''')
for line in open(sys.argv[1], encoding='utf-8'):
    if not re.match(r'\| \*\*C-\d', line):
        continue
    n, what, where, how, size, do = [x.strip() for x in line.strip().strip('|').split(' | ')]
    what = what if what.startswith('**') else f'**{what}**'
    print(f"| {n.strip('*')} | {what} ({where}). How known: {how}. To do: {do} | {size} | Open |")
