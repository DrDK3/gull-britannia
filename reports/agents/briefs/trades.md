# Brief: the trades and boards of 1967 (agent trades)

Branch `agent/trades`, preview port 4383, decisions D352 to D356. Read `CLAUDE.md` and
`reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all of it binds) first,
then `docs/1967/buildings-record.md` (the agent `record`'s, 25 December): the rows named below are your work, and
each row's own words (where, what stood, what is drawn, what to do, how sure) are the brief for it. Then
`docs/signs.md` (every lettered thing and the one rule it is held to) and `reports/agents/storeys.md`. The
paragraphs of `CLAUDE.md` that begin "A shop is a shop by rule", "A listed house is one line in a table", "An
ordinary old house takes its walling and its storeys from its street", "A house's storeys are counted from its
street", "Every place of the people's plans has its own random stream" and "The street's solid things must not
depend on the preset" are the rules you work inside.

- Your ground: `src/render/fabric/shops.ts`, `goods.ts`, the `shop` field and new lines in
  `src/render/fabric/listed.ts` (add yours together at the end of a section; touch no other field of a line that
  exists), the boards and bills of the dressing where a row asks for a board (`src/render/dressing/texts.ts`,
  `plan.ts`, `build.ts`: add, do not move what is there), a new file of your own in `src/render/fabric/` for a
  shopfront drawn on a house that is not a shop by rule, tests of your own in `tests/fabric/` and `tests/gull/`,
  `docs/1967/trades.md`.
- Not yours: the wall's and the roof's shader, `wallPlan.ts`, `roofs.ts` and the doors (agent `sides` is at work
  there at the same time as you: if a new trade needs a line in `facade.ts`, make the smallest change and mark it
  `// handoff:`), the landmarks and every building with a file of its own (agent `fronts`:
  `src/render/landmarks67/`, `src/render/landmarks.ts`, `station.ts`, `bayards.ts`, `rdyc.ts`, `royalDart.ts`,
  `noss.ts`, `src/render/sandquay67/`; Nos 1 to 5 South Embankment and every inn's board are its), heights,
  walling, roofs, the ground, the roads, the people.

## Why

The owner, 25 December, in their own words: "Please maxise graphic fidelity and accuracy of all buildings in the
game." (O-104.) The record read what the town's shops and offices were in the 1960s. The game deals a trade to
each shop by its number, so that no two neighbours are alike; where the record names a trade, the house should
have it. Someone from Dartmouth who was there in 1967 looks for the bank, the launderette and the motor engineer
where they stood.

## What to do, in this order (surest first; a commit for each row)

1. **R-58** Duke Street's and Lower Street's trades: a `shop` on each line the storeys' sitting added for those
   streets (two banks, a grocer, a butcher, a newspaper's office in Duke Street; antiques, a grocer with ices, a
   yacht chandler and a china shop in Lower Street; ices at the Good Intent's place). Which house is which is not
   recorded beyond the street: deal them along the street by a rule you write down, bank at a corner.
2. **R-59** two trades the town does not have: a launderette in Oxford Street and a radio and television shop in
   Foss Street. A new trade is given by a line only and never dealt by chance (`NOT_BY_CHANCE` is the pattern for
   one; make it a set), so that **no other shop in the town changes its trade, its look or its goods**: prove it
   with a test that compares every shop's trade before and after. The words' sheet holds 32 trades
   (`tests/fabric/shops.test.ts`) and the goods' sheet has its own limit: stay inside both, and give each new
   trade goods of its own in `goods.ts` (washing machines in a row; wireless sets and one television).
3. **R-57** Victoria Road: MOTOR ENGINEERS at No. 53 and a red-fasciaed VARIETY STORE at No. 13. The pump the
   row asks for would be solid: leave it out and say so.
4. **R-25** the South Embankment's trades at Nos 6, 8 and 24: a private hotel, a café with STEAMER TICKETS over
   it, a travel agent. No. 5 is agent `fronts`'s: leave it.
5. **R-35** No. 28 Fairfax Place and Cranfords: the carved frieze with its two words, and slate on the oriel's
   roof (the second floor's slate is done). Drawing only, a hand proud of the wall at most.
6. **R-56** No. 39 Victoria Road's and No. 37's garage front. Drawing only.
7. **R-22, R-23** Kingswear, which has no shop by rule. The owner has not yet said which houses were the post
   office and the shops (D339: they are being asked; build the record's fallback and record it as open): POST
   OFFICE and a tobacconist on the Square side of the long range (k 3515), and Ashleigh Flat's two old
   shopfronts in Fore Street (k 3637, houses 3 and 4 of the row), one a grocer, one with its blind down. Draw
   these as shopfronts **on the wall, in drawing only** (a file of your own, the old houses' `kit` is the
   pattern), and do not make them shops by rule: the dressing's and the people's plans have their own copies of
   the shop rule, and a shop made by rule moves awnings, boards, people and, through the people, benches, which
   are solid. Say in `docs/1967/trades.md` that the places are a guess until the owner answers.

## Rules for every row

- **No real firm, brand, make or person is named.** A board says what the shop is: BANK, LAUNDERETTE, MOTOR
  ENGINEERS, RADIO & TELEVISION, TRAVEL, PRIVATE HOTEL. The frieze's own two words in R-35 are carved on the
  building and are not a firm's name.
- **Every lettered thing is held to the signs' rule** (`docs/signs.md`): fitted, clear of its edge, on its
  carrier, the right way round from both sides, large enough where it is met. `tests/gull/signsFit.test.ts` and
  `tests/fabric/shops.test.ts` must pass, and a word in the trades' sheet is fitted to its cell as painted.
  Look at each new board from the front and from behind.
- **No shop is made or unmade by rule, no building is renumbered, no door moves** except on the houses a row
  names. `tests/fabric/facadeAudit.test.ts` holds doors and neighbours (no two neighbours alike: a named trade
  beside the same trade by chance must be answered by moving the chance one, and you say which).
- **Nothing solid.** Every commit's message ends "bake: none", and you prove it before handing back:
  `tests/fabric/housesSame.test.ts` unchanged, `tests/gull/solids.test.ts`, `tests/gull/townsfolk.test.ts`,
  `tests/gull/streams.test.ts`, `tests/gull/peopleTown.test.ts` (the people and the benches where they were).
  If a row cannot be done without something solid, leave it and write the row for a later bake.
- **The budget is nearly spent on the low preset** (Smooth: 3.57 M triangles of a 3.65 M cap over the town's
  roofs). A trade is words and goods in the sheets that exist: it costs no triangle. A drawn shopfront of your
  own is a few dozen. Run `npm run e2e -- --only budget` before you hand back; raise no cap.
- The record's sources are named in each row. You may read a page a row names (one request at a time, two
  seconds apart, a generic client name, nothing of the project or the owner in any request, nothing copied; a
  host that refuses is left alone). What a shop's front looked like is **not known**: draw the ordinary front of
  its trade, and say what is read, what is inferred and what is your guess.
- No download, no install, no new dependency. If a command is refused, stop that line of work and say so in the
  hand-back; do not work round it.

## Verify and hand back

Type check (it reads the tests), lint, your tests and the ones above; a build; pictures before and after of each
row from the street and from a gull's height, on Balanced and Smooth, and one of each new board on Ultra (one
browser at a time, taking your turn: `dec14.md`), kept small in `docs/screenshots/trades/`. Commit and push after
every checked step: the machine has been restarted three times today. Report in `reports/agents/trades.md`: each
row as done, changed or left and why; which house has which trade and by what rule; the proof that no other shop
changed; the tests run with their counts; what is guessed; rows D352 to D356 for anything the owner must decide;
and a paragraph for `CLAUDE.md` at the foot of the report (the lead adds it).
