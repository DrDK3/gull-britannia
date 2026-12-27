# Orders of the day (O-117)

Branch `agent/orders`, from `lead/b10`. The question put to every part: does a player with ten minutes know what today's ten minutes are for, enjoy them, and have a reason to open the game tomorrow that is not a nag?

## The design, and why

**Three orders a day, of three weights.** One a five-minute visit will do, one that wants a flight's skill, one that sends the operative back into a file. The same three for everybody who has the same files open on the same date, dealt from the day's number and nothing else.

| Weight | Kinds |
| --- | --- |
| 1, a short visit | `round` (stand on four near stations in one flight), `delivery` (the day's folded paper from the Dolphin's back roof to a dead drop), `sighting` (confirm one creature) |
| 2, a flight | `low` (the Higher Ferry to the castle under the radar), `towers` (the College cupola to the Royal Dart's clock tower against the clock), `tank` (ride Tank 217), `jets` (be on a roof for a low pass), `helis` (watch a helicopter), `chalk` (be missed by a practice round) |
| 3, a file | `next` (close the next file), `grade` (close one at B or better), `quiet` (close one without a fuss), `again` (a second sitting) |

A kind is only dealt if the player can do it: no second sittings where they are not offered (a glass with nothing but thumbs), no file not yet open. While a file is unclosed, the next file is the heavy order on the player's first day and every other day after.

**A standing order of the week** (twelve stations, fifteen creatures, seven orders, ten lunches or three files), counted over any days of the week.

**One service record.** Everything the game already keeps (files, grades, second sittings, stations, creatures, badges, medals) and the orders are reckoned as days of seniority: a file 30, a grade 5 to 20, a second sitting 20, a station 3, a creature 2, a badge or a class of a medal 5, an order 4 times its weight, a week 20. Eleven grades, Casual Gull (0) to Controller of Lunch (1,000), then bars. No new points: a player who has played for months opens the page and already has a grade.

**Rewards that can be seen.** Each order pays lunch in the pantry ledger, priced to the halfpenny. A grade, and every tenth order up to thirty, leaves something on a fish-box lid beside the nest: thirteen things from a ferry ticket to a stopped watch, each with its own place.

**What it never does.** Nothing is lost for a day missed. The attendance line is the Section's joke and forgives. Nothing counts down at the player but the one order that is a race. Free flight is not timed, failed or told off; the orders' marker is a setting (Settings, "Orders of the day in free flight"), as the survey's pin is. Nothing leaves the machine.

### Day one, two and seven

- **Before File 1 is closed:** one quiet line on the title, "Orders of the day follow File 1."
- **Day one** (File 1 closed): the paper on the title with three orders, the third always "Close File 2"; the grade (Casual Gull, or Gull, Temporary after an A) and how many days to the next.
- **Day two:** three others. The first keepsake is on the lid if File 2 was closed.
- **Day seven**, for somebody who did two orders a day and closed four files: Acting Senior Gull, a lid with things on it, a page of the ledger, and "No absences. The Committee suspects an error."

Flown by the pilot from a fresh machine, the three days from day 20813 are: the round from the Memorial Engine, the practice round, File 2; a paper to the Old Custom House, the two towers, any file without a fuss; the round from the Old Custom House, a low pass, File 3. This found the one order that could not be done (below).

## What a player meets

- **The title** (`OrdersPaper`): the day's paper, without a click: three orders, the week, the grade and next rung, "Fly them now" and "Service record".
- **Free flight:** the two orders that can be done there are on the bill, with the marker on the nearer; the survey keeps its count and gives up its pin while they are open. A round's line names the station the marker is on. On a telephone's glass the survey's bare count is left off the screen while an order is up (it is on the pause card).
- **The stamp** (`OrderPlate`): a paper slip in the middle column for 5 s, stamped CARRIED OUT, with what it paid; one line of Mother's, a sound with a caption, a line for a screen reader. It never stops flight, and waits for a lesson, the jets', a helicopter's or a missile's warning, a story's turn, a print and the alert's own stamp.
- **The pause card's Orders page**, the end sheet's line for any order the file carried out, and **Form 7G**, which now opens on the service record: the grade, the next, the three nearest things that would earn it, how it is reckoned, the ledger, and a line to copy (text only; it goes to the clipboard and nowhere else).

## Interfaces

- **A new kind of order:** one entry in `KINDS` (`src/gull/game/orders.ts`), whatever it needs in `OrderTally` read by `OrdersWatch.read`, a line of `aim` in `src/gull/game/ordersWatch.ts` if it has a place, a case in `tests/gull/orders.test.ts` and one in `tests/gull/ordersPilot.ts`.
- **A new reward:** one entry in `KEEPSAKES` (`src/gull/game/service.ts`), its drawing in `DRAW` and its place in `PLACE` (`src/gull/view/keepsakes.ts`). `tests/gull/keepsakes.test.ts` fails if two lie on each other or one hangs over the edge.
- **The day:** `dayNumber(new Date())` once, at the title (`src/gull/app/ordersDesk.ts`). For tests and pictures `window.__gull.game.setDay(20813)`; `setDay(undefined)` gives the calendar back.
- **Kept** in `gull-britannia.orders.v1`: read leniently, only added to.
- `src/gull/game/items.ts` has a new kind, `minute` (the folded paper).

## Verification

### Can each be done? The pilot, with the player's inputs only, on the real town

Seconds from the start of free flight to the stamp. A person takes longer: the pilot knows the way.

| Kind | Calm, steady | Calm, natural | Breeze, steady |
| --- | --- | --- | --- |
| round | 37 (bandstand) | 115 (Custom House) | 46 (bandstand) |
| delivery | 63 (bandstand) | 98 (Royal Dart) | 72 (bandstand) |
| sighting | 14 (mute swan) | 22 (cormorant) | 13 to 483, below |
| low | 225 | 240 | 267 |
| towers | 173 | 173 | 276 |
| tank | 32 | 117 | 69 |
| jets | 80 | 80 | 80 |
| helis | 310 | 310 | 310 |
| chalk | 89 | 89 | 36 |

Every round, every drop and every creature an order may name was then flown in a breeze: the ten rounds 45 to 143 s; the drops flown 68 to 113 s; the creatures 13 to 240 s but for the horse (483 s). Six creatures the pilot did not confirm in about five minutes (black-headed gull, house sparrow, robin, rabbit, the black and the ginger cat) are **off the list** (`TOO_SHY`). The heavy orders are the files themselves, which the files' own pilots close.

Two faults were found by flying and mended. The paper lay at street level behind the Dolphin and is now on its back roof's ridge. The clock between the towers reckoned only the wind along the way, and in a breeze on the beam it could not be beaten (the pilot took 136 s; 121 were allowed): it now reckons the wind across it too and gives 160 s.

In a **gale** the pilot did not finish a round, nor reach the College cupola, however long it tried (the other kinds were not flown in one). So "Fly them now" goes to free flight in a calm or a breeze whatever the last flight's weather was, and the pause card's Orders page says so to a player who chose the gale for themselves.

### 400 days dealt, by kind

| What is open | round / delivery / sighting | chalk / towers / jets / low / tank / helis | next / again / quiet / grade |
| --- | --- | --- | --- |
| File 1 closed only | 134 / 133 / 133 | 68 / 67 / 67 / 66 / 66 / 66 | 200 / 66 / 67 / 67 |
| Every file closed | the same | the same | 0 / 133 / 134 / 133 |
| Thumbs only | the same | the same | 0 / 0 / 200 / 200 |
| A file closed every nine days | the same | the same | 32 / 123 / 123 / 122 |

Every day has one of each weight, and no kind comes two days running but the heavy one where only one is open.

### Suites, before and after

From CI, so that the machine is alike: before is run 52005477180 (`lead/b10` at 3f1d6d1), after is run 52026684092 (this branch at dcf1d6f, with `agent/fields` and `agent/edge` merged in). Both runs passed whole. Checks passed, and the job's minutes:

| Suite | Before | After |
| --- | --- | --- |
| gate | 31, 7.6 min | 31, 7.2 min |
| budget | 35, 10.9 | 35, 9.7 |
| a11y | 15, 17.5 | 15, 11.2 |
| a11yends | 29, 9.9 | 29, 15.5 |
| a11yfiles | 18, 14.7 | 18, 8.1 |
| a11ylast | 21, 9.3 | 21, 8.4 |
| layout | 40, 7.1 | 40, 7.1 |
| fold | 49, 7.8 | 49, 11.6 |
| touch | 29, 10.4 | 29, 10.4 |
| keyboard, padmenus, medals, book, launch, settings | 13, 104, 15, 39, 34, 28 | the same |
| orders (new) | | 27, 5.1 |

| | Before | After | Cap |
| --- | --- | --- | --- |
| Shader programs at the title, Smooth | 55 | 55 | 56 |
| Vertices at the title | 7,255,333 | 7,340,219 | 7,730,000 |
| Things made at the title | 1,281 | 1,327 | 1,726 |
| Draw calls, File 1, Smooth | 565 | 582 | 595 |
| Triangles, File 6, Balanced | 13.76 M | 13.67 M | 13.90 M |
| To the title in `gate`, on CI | 19.1 s | 16.7 s | |
| Download, link to title | 7.02 MB | 7.05 MB | page says 7 |

The rise in vertices and draws is the merged sittings': `reports/agents/fields.md` has 580 draws for File 1 by itself. The orders draw nothing at the title and nothing in those views. **A player with keepsakes has 3 draws more in File 1's first view, and its lid's shadow, which the suite does not see** (its machine is fresh): count that against the 13 left. No cap was raised.

`tools/measure-load.cjs`, median of three to the title: 96.6 s before and 22.0 s after. The first was taken with several agents at work and the second with the machine nearly idle, so the two say nothing about this work; CI's figures above are the fair pair. Run here, `gate` missed one check under load (the `?debug` readout inside its 20 s), and `budget` and one load run ended in "Target crashed" (memory). All passed on CI or when run again.

The download grew by 0.03 MB.

### Tests

Each file alone, exit code 0: `orders` 16, `keepsakes` 3, `items` 65, `medals` 17, `fieldbook` 18, `survey` 44, `story` 16, `text` 6, `playbill` 5, `foley` 14, `m7walkin` 12. `openings`: 9 of 10 here, the tenth (`free`) past its 300 s limit with the machine at a load of 16; all 10 passed on CI in 260 s. `ordersPilot`: 18 of 18 flown here once, and 13 of 13 on CI in 725 s; it now flies ten, to keep its part of the unit tests short. On CI all six unit parts passed, 2,828 tests.

### The stamp's sound

Measured by `tools/measure-sound.cjs`: peak −3.0 dBFS, −19.5 LUFS, 0.57 s of a stated 0.70 (the medal's is −19.0 LUFS; Delivered's RMS is −20.9 dBFS and this one's −20.0). As first made it was at −23.9 LUFS, its crack at the peak's limit and the weight behind it lost; the crack is now rounded off. 227 sounds measured, none failed. Nobody has listened to it: that wants a person.

### Pictures

`docs/screenshots/orders/`: `title_day_zero`, `_one`, `_two` and `_seven` at 1280×720 and 960×540 (Ultra) and 667×375 (Smooth); `form7g_day_seven_1` and `_3`; `free_start`, `free_stamp`, `free_pause` (Ultra; the stamp on Balanced and Smooth too); `nest_near` and `nest_chase` (Balanced and Smooth). Everything drawn was looked at on all three presets.

## Left out, and what is left

- **The harbour's day by grade** (a dawn, a lamp-lit dusk) was not built. Free flight's three weathers are open to everyone now, and to make a ladder of them would mean taking them away or adding new hours whose light, lamps and people would have to be proved on all three presets. It is a sitting of its own.
- **The short orders are short.** A round is under a minute for the pilot. That is the weight's purpose, but a player who knows the town may do two orders in five minutes. The figures are in the table to be judged by.
- **The keepsakes** are modelled and lit but small: they are for looking at from the nest, and the chase camera sees them as a tidy row. The nest itself, which is older work, is now the plainer thing beside them.
- `ordersPilot.test.ts` is in `HEAVY` (`tools/unit-parts.cjs`) at 490 s, reckoned from CI's 725 s for thirteen flights.
- **The gale**: whether a better pilot can walk a round in one is not known.

## Handoffs

`tests/gull/m7walkin.test.ts` (the paper's verb in its list) and `tests/e2e/touch.e2e.cjs` (the full stack is measured without a jets' warning that happened to be up when the picture was held: that suite's stack was never meant to have it, and on the smallest glass the warning, a stamp and four lines of Mother's do not fit over a four-line prompt). The second is a fault that a real player on the smallest telephone could still meet, and is not mended here.

No file under `public/geo/` was touched, nothing was baked, and nothing here is solid or fixed scenery. No command was refused.

## For the owner (open; built as recommended)

- **D441** The orders wait for File 1. Before it there is one quiet line.
- **D442** Every player with the same files open has the same three orders on the same date, from their own calendar. Nothing is checked, so changing the clock changes the day.
- **D443** Nothing is taken away for a missed day, and there is no streak, only a count of days present.
- **D444** The ladder is one figure, days of seniority, reckoned from everything already kept, with old records counted in full.
- **D445** While orders are open in free flight the marker is on them and not on the survey. A setting turns it round.
- **D446** Rewards are lunch and things by the nest. Nothing that plays differently is given or held back.
- **D447** The weathers stay open to all, and the harbour's day by grade is not built.
- **D448** The line to copy is plain text, with no picture, link or score table.

## For CLAUDE.md

- **The orders of the day are a table, and the day is a number the app hands in.** `src/gull/game/orders.ts` has the kinds (`KINDS`), the deal, the week's orders and the book as kept; `OrdersWatch` (`ordersWatch.ts`) reads a run and says what is done; `service.ts` reckons every record as days of seniority (`DAYS`, `GRADES`) and gives the keepsakes at the nest (`KEEPSAKES`; drawn in `src/gull/view/keepsakes.ts`, drawing only). Nothing in `src/gull/game/` reads the date: `dayNumber` (`src/gull/app/ordersDesk.ts`) does, once, at the title, and `game.setDay(n)` sets it for a test. A new kind of order is one entry in `KINDS`, a line of `aim`, and a flight in `tests/gull/ordersPilot.ts`: **an order is not dealt until the pilot has done it in a breeze** (one could not be beaten there, and six creatures were never found: `TOO_SHY`). The orders are dealt from `OPERATION_IDS`, so a new file joins them by itself. With orders open in free flight the marker is theirs and the survey keeps only its count (`FreeFlight.onOrder`). The stamp (`stepOrders`, `src/gull/app/game.ts`) waits for anything that matters more, and in the HUD gives way as the toast does. Nothing is ever taken from the book. `tests/gull/orders.test.ts`, `ordersPilot.test.ts`, `keepsakes.test.ts`; the `orders` suite.
