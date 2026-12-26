# The trades of June 1967, house by house

Which houses have a trade because the record names one, what of each is read, inferred or guessed, and what was left to
chance. The table is `TRADES_1967` in `src/render/fabric/trades67.ts`; the rest of the town's shops are still dealt by
number (`src/render/fabric/shops.ts`). It is drawing and words only.

No firm, brand, make or person is named, here or on any board. The town's history group's directory gives them; it was read
for the trade, the street, the number and the years.

**Read**: a source gives the trade and the number of the house. **Inferred**: a source gives the street, or a date near.
**Guessed**: nobody has said which house, or whether it still traded.

Sources: `buildings-record.md` (rows R-22, R-23, R-25, R-35, R-56 to R-59); the directory as read in
`reports/Dartmouth and the Dart in 1967.md` and `research_notes/Dartmouth and the Dart in 1967/`; the list entries
[1208895](https://britishlistedbuildings.co.uk/101208895), [1197591](https://britishlistedbuildings.co.uk/101197591),
[1146653](https://britishlistedbuildings.co.uk/101146653) and [1297106](https://britishlistedbuildings.co.uk/101297106).

## How a number was put to a house

No source gives a map point for a street number. Each was counted along its street from a house whose number is known: the
Quay's, the Butterwalk's, the listed houses' (`src/render/fabric/listed.ts`). So a trade is as sure as its source, and its
place is sure to about one house either way.

| House | Building | Trade | Before, by chance | The trade | The house |
| --- | --- | --- | --- | --- | --- |
| No. 5 Duke Street | 2930 | BUTCHER | newsagent | read, 1961 to 1964 | counted |
| No. 9 Duke Street, the corner | 2898 | BANK | grocer | read, 1840 to 1980 | counted; a corner |
| No. 13 Duke Street | 2903 | NEWSPAPER OFFICE | tobacconist | read, 1969 | guessed: the directory puts it at No. 15 with the grocer |
| No. 15 Duke Street | 2859 | GROCER | draper | read, 1960s | counted |
| No. 14 Duke Street | 2897 | RADIO AND TELEVISION | bank | inferred: electrical goods from 1964, its dates uncertain | counted |
| No. 18 Duke Street | 2902 | BANK | confectioner | read, rebuilt 1953 | counted |
| No. 22 Lower Street | 3302 | ANTIQUES | bank | read, 1967 | listed |
| No. 24 Lower Street | 3301 | CHANDLER | chemist | read, 1949 and 1969 | listed |
| No. 30 Lower Street | 3343 | GROCER, and a board ICES | bookseller | read, 1965 | the record's own point |
| Lower Street, no number | 3344 | CHINA SHOP | bootmaker | read, 1969 | guessed: the next shop up the street |
| No. 4 Oxford Street | 3080 | LAUNDERETTE | bootmaker | read, 1960s | counted from Lower Street |
| No. 24 Foss Street | 2727 | RADIO AND TELEVISION | chandler | read, 1960s | listed |
| No. 53 Victoria Road | 2483 | MOTOR ENGINEERS | a house | read, 1960s | counted; the record's own point |
| No. 13 Victoria Road | 2702 | VARIETY STORE, its board red | bootmaker | read, from 1956 | counted from No. 15 |
| No. 39 Victoria Road | 2517 | a garage's doors, no word | a house | read; its date guessed | listed |
| No. 6 South Embankment | 3118 | PRIVATE HOTEL | radio and television | read, 1950s and 1960s | counted from No. 9 |
| No. 8 South Embankment | 3109 | CAFE, and a board STEAMER TICKETS | a house | read, 1960s | counted from No. 9 |
| No. 24 South Embankment | 3124 | TRAVEL AGENT | a house | read, 1965 | guessed, near the row's south end |
| The long range on the Square, Kingswear | 3515 | POST OFFICE, TOBACCONIST | a house | inferred: lettered in 1904; remembered after the war | guessed |
| Ashleigh Flat, Fore Street, Kingswear | 3637 | GROCER, and one with its blind down | two houses of a row | read as former shops; the trade and the date guessed | listed |

**Two rules.** A named house keeps its place in the deal: its neighbours are dealt as if it had the trade chance gave it,
so no other shop in the town changed (`tests/fabric/trades67.test.ts` holds every one to the list of what it had). And the
one chance trade moved on account of a named one is No. 14 Duke Street's: a third bank in one short street, now the
electrical shop the directory puts there.

## The words

New on the shops' sheet: LAUNDERETTE, NEWSPAPER OFFICE, CHINA SHOP, VARIETY STORE, MOTOR ENGINEERS, PRIVATE HOTEL, TRAVEL
AGENT. The sheet holds 32 words and is full. On boards of their own: STEAMER TICKETS, ICES. Carved: STAMP OFFICE.

## What stands behind the glass

Nobody has said what was in any of these windows. Each new trade has the ordinary things of its kind: a row of white
machines, a page pinned open, plates and teapots, pans and tumblers, tyres and oil cans, a dining room behind nets, bills of
places with no names. The sheet of goods was full at 32, so it is two rows longer; the tiles it had are where they were.

## The Stamp Office

The record's row sets the frieze against Nos 28 and 29 Fairfax Place together. The entry gives both the frieze and the
oriel under its slates to No. 29 (building 3059), and gives No. 28 plain stucco and a plat band. So both are on No. 29. The
pattern of the strapwork is a guess: crossed bands between two fillets.

## Victoria Road's pair

The entry has the right-hand shop as the garage. Seen from the road, which is north of it, that is No. 39. The fascia of the
late nineteenth century runs on across it in its neighbour's colour, with a bracket at the end. The boarded doors are a guess.

## Not built

- **The petrol pump at No. 53** (R-57): a pump on the pavement is solid, and so a bake. One pump, 0.5 by 0.4 by 1.6 m, at
  the kerb before building 2483, off the tank's round and clear of the walkers.
- **Other trades the directory gives by number**, in no row of this sitting: Foss Street, Fairfax Place, Victoria Road,
  Market Street, Smith Street and Higher Street have them. They are the same work, a line each (decision D353).
