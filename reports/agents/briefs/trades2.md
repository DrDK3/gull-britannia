# Brief: the directory's other trades (agent trades2)

Branch `agent/trades2`, preview port 4383, decisions D367 to D370. Read `CLAUDE.md` and
`reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all of it binds) first,
then `reports/agents/trades.md` and `docs/1967/trades.md` (the first sitting: what was built, by what rule, what
is read, inferred and guessed), `reports/agents/briefs/trades.md` (its brief: every rule under "Rules for every
row" binds you too), `docs/signs.md`, and the paragraphs of `CLAUDE.md` that begin "A shop is a shop by rule",
"A house whose trade the record names has it from a table", "A listed house is one line in a table", "Every
place of the people's plans has its own random stream" and "The street's solid things must not depend on the
preset".

- Your ground: `src/render/fabric/trades67.ts`, `tradeFronts.ts`, `shops.ts`, `goods.ts`,
  `tests/fabric/trades67.test.ts`, `tests/fabric/shopsDealt.json`, `tests/fabric/shops.test.ts`,
  `docs/1967/trades.md`, pictures in `docs/screenshots/trades2/`.
- Not yours: the wall's and the roof's shader and plans (`src/render/fabric/facade.ts`, `wallPlan.ts`,
  `roofs.ts`, `depth.ts`, `nearPlan.ts`, `nearThings.ts`, `streets67.ts`: agent `sides` is at work there now; if
  the words' sheet needs a line in `facade.ts`, make the smallest change and mark it `// handoff: (trades2)`),
  `listed.ts` and the landmarks (agent `bays` is at work in `listed.ts`, `src/render/landmarks67/` and the
  landmarks' own files), heights, walling, roofs, the ground, the roads, the people, the dressing's plan.

## Why

The owner, 25 December, in their own words: "Please maxise graphic fidelity and accuracy of all buildings in the
game." (O-104.) The first sitting gave twenty-one buildings the trade the record names (decision D353 left the
rest). The town's directory, as the research read it
(`reports/Dartmouth and the Dart in 1967.md`, the table under "The shop-name gap is largely closed"), gives
about twenty-five more trades by street and number. Someone who was in Dartmouth in 1967 looks for the chemist
in Duke Street and the fried fish shop in Market Street where they stood.

## What to do, in this order (surest first; a commit for each street)

For every line of that table not yet in `TRADES_1967`, give the house its trade. **A trade, never a name**: the
table's firms and people are how the research knows the trade and are drawn nowhere, in no board, no bill, no
comment that reaches the page. The trades, by street and number as the table gives them:

1. **Foss Street**: 6 a licensed restaurant; 11 a grocer; 12 a hairdresser (and tobacconist); 15 an outfitter
   (casual clothes); 17 children's wear; 19b radio and television; 22 a butcher. (24 is done.)
2. **Duke Street**: 1 a tobacconist and confectioner; 2 an estate agent; 8 a wool shop; 12 a chemist. Check
   first what the first sitting did at 5, 9, 15 and 18 and that the Butterwalk's own houses are not given a
   front they never had. (20 to 24 are undated: a draper, a butcher, a greengrocer; build them last, as
   inferred.)
3. **Fairfax Place**: 10 a restaurant; 11 and 12 a bookseller; 17 dry cleaners; 23 a café; 25 the electricity
   board's showroom; 26 auction rooms.
4. **Smith Street, Higher Street, Anzac Street**: Smith Street 1 and 2 an ironmonger; 4 a grocer; 6 antiques;
   7 a grocer. Higher Street 12 carpets. Anzac Street 5 ladies' wear (corsetry).
5. **Victoria Road, Market Street, Hauley Road**: Victoria Road 3 a baker with a restaurant; 4 a butcher; 15 a
   café. Market Street 2 a launderette; 4 a baker; 9 fish and chips. Hauley Road: antiques with a café.
6. **No. 9 South Embankment**, the post office: see what is drawn there now (agent `fronts` drew Nos 1 to 5;
   `POST OFFICE` is never dealt by chance) and give it the board if it has none and no landmark's file owns it.

**Which building is which number.** Start from the houses whose number is known: a line of
`src/render/fabric/listed.ts` names its house (`where`), and the first sitting's lines name theirs. Count along
the row from the nearest known house, odd and even sides apart, and say for each line whether it is `read`,
`inferred` or `guessed` (the field is `sure`). A number you cannot place within one house is left out and
listed in your notes: a wrong house is worse than none. A house that is not a shop by rule gets a front only
through `faces` or `on` (the first sitting's mechanism), never by making it a shop.

**New words.** The words' sheet holds 32 and is full. Make it hold more (a third column, or more rows: your
choice, the smallest change that keeps every word that is there where it is and as large as it is), and add
only the words these lines need: ESTATE AGENT, RESTAURANT, DRY CLEANERS, ELECTRICITY SHOWROOM, AUCTION ROOMS,
CHILDREN'S WEAR, CARPETS, LADIES' WEAR. Each is weight 0 (never dealt by chance). A trade that has a word
already uses it (FISH AND CHIPS, BOOKSELLER, CAFE, HAIRDRESSER, OUTFITTER and the rest). Each new trade has
goods of its own in `goods.ts`, drawn as carefully as the first sitting's (rolls of carpet on end; a row of
frocks on stands; a gown on a rail and a ticket; cookers and an electric fire; chairs and a clock with lot
numbers; plates laid at a window table behind a net; particulars in rows on a board): the goods' sheet is full
too, so it grows the same way.

**Two things the lead saw in the first sitting's pictures, to mend while you are there:**
- Ashleigh Flat's two fronts in Kingswear's Fore Street (3637, houses 3 and 4): where the street falls along
  the front, a strip of bare white wall shows under the stall riser. Carry the riser down to the ground as
  drawn along the whole front.
- The TOBACCONIST's board on Kingswear's Square (3515) is lettered much smaller than the POST OFFICE beside it.
  Bring it up to the size its board will hold by the signs' rule.

## Rules (with the first brief's)

- **No other shop in the town changes its trade, its look or its goods.** `tests/fabric/trades67.test.ts`
  proves it against `shopsDealt.json`; a house you name leaves the file's list of untouched shops by your line
  and for no other reason. Where a named trade stands beside the same trade dealt by chance, move the chance
  one and say which.
- **No shop is made or unmade by rule, no building is renumbered, no door moves** except on the houses you
  name. The dressing's and the people's plans must not hear of a `faces` front.
- **Nothing solid; every commit's message ends "bake: none".** Prove it before you hand back:
  `tests/fabric/housesSame.test.ts`, `tests/gull/solids.test.ts`, `tests/gull/townsfolk.test.ts`,
  `tests/gull/streams.test.ts`, `tests/gull/peopleTown.test.ts`.
- **No new material and no new shader program** (the title on Smooth stands at 55 of 56 programs), and no cap
  raised: run `npm run e2e -- --only budget` and `-- --only gate` before you hand back. A larger sheet is more
  texture, not more programs: say how much larger each is, and measure the load before and after
  (`node tools/measure-load.cjs <url> 3`).
- **Every lettered thing is held to the signs' rule** (`docs/signs.md`): `tests/gull/signsFit.test.ts`,
  `tests/fabric/shops.test.ts`, `tests/gull/text.test.ts`. Look at each new word on its board from the front,
  on Balanced, Smooth and Ultra.
- What a front looked like is not known: draw the ordinary front of its trade for the 1960s and say so.
- No download, no install, no new dependency. If a command is refused, stop that line of work and say so in
  the hand-back; do not work round it.

## Verify and hand back

Type check (it reads the tests), lint, your tests and the ones above, each file alone; a build; pictures before
and after of each street from the street and of each new word near to, on Balanced and Smooth, and one of each
new word on Ultra (one browser at a time, taking your turn: `dec14.md`), kept small in
`docs/screenshots/trades2/`. Commit and push after every checked step: the machine has been restarted three
times. Merge `lead/b10` before your last run (agent `sides` will have changed `facade.ts`). Report in
`reports/agents/trades2.md`: each line as done or left and why; which house has which trade, how sure, and by
what count from which known house; the proof that no other shop changed; the sheets' sizes before and after;
the tests run with their counts; the budget's, the gate's and the load's figures; what is guessed; rows D367
to D370 for anything the owner must decide; and what to change in the `CLAUDE.md` paragraph "A house whose
trade the record names" (at the foot of the report: the lead edits it).
