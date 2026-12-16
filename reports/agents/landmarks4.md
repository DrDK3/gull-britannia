# Agent landmarks4: Dartmouth station's landing of 1967, and Warfleet's lime kiln

Branch `agent/landmarks4`, from main d86c698. Owner's words: "Please ensure the pontoon cafe is historically
accurate - this is a well known building" (O-23, the rest of it) and "Please ensure Warfleet and the area to the
castle is historically accurate" (O-25). Research and sources: `docs/1967/landmarks4.md`. Pictures:
`docs/screenshots/landmarks4/`.

## What changed

**The station's landing (D85).** Today's Town Jetty (an arm and a 108 m head, of 1986) is gone; in its place the
station's own jetty of 1967 runs out from the quay at the building's south end, a girder bridge goes down from it to
the covered timber pontoon (21.3 by 9.1 m) lying north and south, after the 25-inch sheet of about 1904, the six-inch
sheet of about 1960 and Wikipedia's figures.

- `src/gull/game/stationPier.ts` (new, DOM-free): the plan, read by the drawing and by File 6. `STATION_PIER.at`,
  `.jetty`, `.bridge`, `.pontoon`, `.lineN`, `.jettyDeck`; `STATION_DECK_OVER_WATER`.
- `src/gull/view/river1967.ts`: `MODERN_FIXED_NAMED` leaves Town Jetty out; `piers1967` adds the jetty (fixed, baked),
  the pontoon (floating, drawing only, roofed) and its gangway; the Kingswear ferry's route ends at the pontoon's river
  face; the Totnes boat lies at the Embankment's wall south of the station (`TOTNES_LANDING`); the company's two boats
  lie against the wall further down (n 209 to 235: by the station they cost File 1's opening view 26 draw calls).
- File 6 (`m6.ts`, `m6route.ts`): the queue on the jetty (`QUEUE_HEAD`), the gate at its end (`M6.gate`), the rest
  of the queue back along the jetty's root and up the quay beside the station, the ferry along the pontoon's river face
  (`FERRY_TRACK`), Borovsky through the gate, down the bridge and across the boards to board (`stageGround`), Voronova's
  22.38 post on the boards.
- File 3 (`m3.ts`): Grushkov and the photographer on the quay by the jetty.
- Survey: "The station jetty" on the jetty's south rail (between the rails the acceptance flight could not get up).
- Tests: `era1967.test.ts` (Town Jetty out, the jetty in), `m6pilot.ts` (`waitingRoof` at the station roof's north
  end; `landAt` comes in 10 m down the wind, not 22, which was the gate), `survey.test.ts` (the acceptance flight lands
  on the station's roof first, then down onto the jetty's rail).

**Warfleet's west lime kiln (D86).** `src/render/landmarks67/warfleet.ts` (new): the list's kiln (1197542) on the
data's outline, which was a hipped house with windows by rule; rubble mass, platform and parapet solid, the two
draw-holes to the creek, the arch rings, lintels and the pot's mouth drawing only. The outline keeps its number.

**Docs.** CLAUDE.md's station bullet (the landing is 1967's now) and monuments bullet (the kiln); the backlog's O-23,
O-25 and D85 to D87.

No `// handoff:` comments: everything is inside the brief's files or marked `// Gull Britannia: (landmarks4)`.

## Verification

- `npm run typecheck`: exit 0. `npm run lint`: exit 0.
- Targeted tests against the trial bake: m6 (32), m6pilot (6), m6end, m3, m3pilot, survey (41), afloat, era1967,
  ferryQueues, flotilla, landmarks67, monuments, oldtown, planprompt34, strangerFinishes34, solids: all pass. First run
  after the bake: 7 failed of 191 (the queue's last passenger under the covered approach's roof; Borovsky's walk to
  the old arm; the pilot's approach over the gate; the survey's rail); all mended as above.
- `npm test` (all files) against the trial bake: see the hand-back.
- Budget (`tools/budget.cjs`, views m1_opening, m6_opening, x1_garrison_post), main d86c698 built and measured on the
  same machine against this branch:

  | Performance | main | branch |
  | --- | --- | --- |
  | m1_opening | 572 calls / 3.94 M | 567 / 3.92 M (cap 595) |
  | m6_opening | 475 / 3.87 M | 476 / 3.86 M (cap 520) |
  | x1_garrison_post | 449 / 3.41 M | 453 / 3.41 M |

  Balanced on the branch: m1_opening 1636 / 11.41 M (cap 1750), m6_opening 1839 / 13.66 M (cap 1990),
  x1_garrison_post 977 / 7.95 M. With the company's boats by the station, m1_opening on Performance was 598: over.
- Pictures, 960 by 540, both presets: before (main) and after of the station from the air, at gull height, from the
  river and from the road at 1.8 m; the kiln from above and from the creek. The high preset's "before" pictures were
  not taken (main's build was only up for the budget run).

## Trial bake (not committed)

`npm run build`, `npm run bake:collision`, `npm run bake:diff`, `npm run build`, then `git checkout -- public/geo`.

| Grid | Cells changed | Where |
| --- | --- | --- |
| collision-town (0.5 m) | 2,945 in 11 squares | (-260, 280) to (-240, 380): Town Jetty's arm and head gone (down 4.7 to 11.2 m); the jetty, its rails and the bridge's top (up 1.6 to 9.1 m at (-260, 360) and (-280, 340/360)) |
| collision-harbour (2 m) | 235 in 10 squares | the same, and (-20, -640): 10 cells down 3.0 m, the kiln's parapet under the old house's roof |
| all others | 0 | |

Lists: `vessels` changed (2 of 27: the company's two boats). The lead bakes.

## Still wrong, or not done

- D45: the pontoon's roof is pitched; the 1928 photograph shows a barrel roof.
- The pontoon floats and is not in the grids: a gull walks its boards only where a file stands something on it.
- Warfleet: the east kiln (no outline), the bridge of 1863 (wants a road cut under Castle Road's embankment), the
  boat house, and about fifteen later houses west of Castle Road (D87).
- E-28, St Petrox in its hillside: not started.
- The water-mask rule from main (`tideMask.ts`) is not on main yet; nothing changed the ground at the creek or the
  quay (the kiln stands on the bank; the jetty is a pier), so there is nothing to recheck against it.

## For the owner

- **D85** (the landing): *recommended: keep.*
- **D86** (the kiln): *recommended: keep.*
- **D87** (later houses at Warfleet): *recommended: take them out as `LATER_AT` once a second dated source is found,
  or on the 1960 sheet alone if the owner accepts it.*
