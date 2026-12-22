# Agent finder: File 8 found, and worth finding

Branch `agent/finder`, from `lead/coach17` (5fa26f5), with `origin/main` (ff86827) merged. Brief:
`reports/agents/briefs/finder.md` (Y-1, Y-17, Y-6, Y-4, Y-9, Y-13), and the lead's addition, Y-3 (the title).

All four items of the brief are built; item 2's camera at the table only in part (below). Y-3 is built.

## 1. It is found (Y-1, Y-17)

The survey leads in. Before, the castle's station was the last the stranger fixed before it flew on to Kingswear,
57 m over the gunports. Now:

- **The survey has a station inside** (`survey.ts`: `old-battery`, `indoor: true`, at the middle casemate's floor
  behind its gunport; 23 stations). A station may name the station its pin goes to next while that is open
  (`Station.next`, `Survey.nextFrom`; D142): Bayard's Cove Fort → Dartmouth Castle → the Old Battery. The castle's
  line has a second sentence, "The Old Battery under it has three gunports and no glass in them. A gull would fit."
  An indoor station is fixed by standing in any casemate (the nearest casemate perch is its spot).
- **Free flight shows the way in** (`free.ts`). With the battery's station next, the marker is off the gunports at
  sea (`GUNPORT_WAY`), the prompt says "Fly out to the marker, off the Old Battery's gunports." (on the ground: "The
  next station is inside the Old Battery. {flap} to take off, and go in at a gunport from the sea."), and once the
  gull is in the cone before the middle gunport, "In at the gunport: hold {land} at the marker." (`watchCone`, set in
  `tick` only).
- **Seen, not only said.** A gull of the town flies in at the north-east gunport, stands 8 s, calls and flies out
  again on a 25.6 s round (`gunportGull.ts`, the first of `Mission.ambient` while the gull is within 450 m), and the
  archivist sits reading at his table in the middle casemate (a figure, `npcs`, clear of the gull's ways). The
  rooms' lamps were already there.
- **Said once:** Mother, the first time within 40 m of an embrasure in free flight: "Those gunports in the Old
  Battery have no glass in them, Scrumpy. Somebody is in there with a lamp." The place line "The Old Battery"
  (`places.ts`) and a hint for the `g.battery` medal, "The Old Battery, under Dartmouth Castle, has three gunports
  facing the sea. A gull fits."
- **Y-17:** the find says one line, `m8.found`, which says what it is first: "The Old Battery: the garrison's
  archive. There is a file in it with your name on. It is in the cabinet. Open it now, or fly on." The passages'
  own line is gone (`PASSAGES_LINE`); the station's lines wait 30 s after the find (`FIND_FRESH_S`).
- Nothing lists File 8 before it is found (D121 stands).

**The stranger's figures** (`tests/gull/stranger.ts` in free flight, the review's twenty seeds, ten minutes each):

| | found | when |
| --- | --- | --- |
| before (the review, and seed 1000 here: 21 stations fixed, nearest gunport 919 m) | 0 of 20 | — |
| after | 19 of 20 | 317 to 382 s, 333 s on twelve of them |

The one not found (seed 151461) came within 6 m of a gunport at 312 s and was still at it at 600 s. Kept test:
`tests/gull/strangerFinds8.test.ts` flies the first five and wants four (in `HEAVY`, 300 s estimated);
`FINDER_SEEDS=all` flies all twenty. It also holds that the survey's pin was on the battery as the gull went in, so
the survey is still what the stranger was doing. `tests/gull/finder.test.ts` (6) holds the links, the station in
casemate 2, the castle's line, the place and the hint, the marker and the prompts of the way in, Mother's line once
and the find's line first, the archivist clear of the ways and the town gull through the north-east opening.

## 2. A middle, and no two starts alike (Y-6, Y-4)

- **The archivist's round is drawn from the mission's stream** (`m8.ts`: reading `READ_S` 12 to 26 s and tea
  `TEA_S` 5 to 10 s, twice; his scrub at the gun `SCRUB_S` 20 s plus 0 to 12 s).
- **The beat: Pichugin goes back for his pen.** The first time he goes to the gun he scrubs for 2 to 5 s, says "My
  pen. Who has moved my pen?", walks back past the gull, reads it out from under File Number One, and goes to the
  gun again. Mother: "He has gone back for his pen. Stay by the gun and let him by. He will not enter a thing without
  it." The prompt meanwhile is "Wait. Let him by." / "Wait. He has gone back for his pen."; "Go" comes only when he
  is back at the gun with the pen. The gun stays out of true through it (`shoveUntil`).
- **The van:** the file starts at 15.24 (it was earlier), the van for Plymouth is at 15.28 (`VAN_S` 240 s), and its
  plate counts it down. The `early` citation is now "with the van not yet on the castle road" at two minutes.
- **The plate says where he is:** while he is away at the gun he cannot see the gull (`conspicuousnessFor`
  Infinity), so the plate no longer says "under the nose of the archivist" when he is two rooms off.
- **The camera at the table: not done well.** The file now lies on top of a pile of three box files on his table
  (`ARCHIVE_PILE`, `passages.ts`; drawn in the inside's mesh), 1.08 m over the floor, where the gull's grab reaches
  it. In my picture from the file's spot (`docs/screenshots/finder/b_09_table.jpg`) the chase camera sits at the
  table's edge and the pile is out of frame. A camera hint for the table (above and behind) is still wanted.
- Pilot (`m8pilot.test.ts`) and literal stranger (`strangerFinishes8.test.ts`) pass. The literal stranger on the
  review's twenty seeds: twenty of twenty complete, in 88.1 to 90.6 s (before: 70 s, the same to a tenth on every
  start); the pen beat at 32.9 to 35.4 s, the file taken at 47.0 to 49.6 s; the longest stretch without a prompt
  0.0 s. The spread is small for this stranger because it puts the gun out of true at once, which sends him to it
  whatever his round: a player who watches first meets a round of 34 to 72 s at the table before that.

## 3. The rooms (Y-9)

All drawing only, in `passages-inside` (drawn within 70 m, no shadow, no new draw call): the vaults in brick, two
reds in courses; each casemate's flags fading from a patch of daylight before its gunport to shade at the back, the
doorways and the passage darker; the archivist's in-tray with the file's pile, a typewriter with a sheet in it, a
stamp and its pad; a calendar on the back wall, still at March; the archive's rack carried up to the vault; a second
rack of box files in the north-east casemate; the magazine's door standing open on iron straps, and the samovar on a
crate in it (Pichugin's own line: "The tea is in the magazine. Nothing else is in the magazine": so nothing else is);
a second rack of shells by the north-east casemate's wall; boards in two languages over the archive's doorway and the
magazine's (lines of paint, red over black). Placed against `M8` (desk, file, gun, doorways, the errand's line at
u 6.45), each casemate's perch and the embrasures. The inside's triangles went from 3,308 to 5,768 (cap 6,000 in
`passages.test.ts`); I cut a first version of 7,828 to fit, and took the magazine's ledgers out.

`m6_opening` (the inside is not drawn there): performance 432 calls, 3.80 M triangles (cap 520, 4.05 M); balanced
1,658 calls, 13.31 M (cap 1,990, 13.9 M). Nothing is added beyond 70 m of the battery on either preset.

## 4. The cabinet (Y-13)

The found file's column is headed "Found in the field" (`App.tsx`), and File 7 keeps its row, locked, when a found
file is shown before File 7 is open (`anyFound`). File 8's blurb: "Found in the field. The garrison's archive is in
the castle's casemates, and so is a file with your name on it." `campaign.e2e.cjs` checks eight file buttons in order.

## Y-3. The title

Two columns up to 800 lines tall on a screen 900 wide or more (`gull.css`; `TITLE_TWO_COLUMNS` in `game.ts`'s
`titleCamera`, the same test: `// handoff:` there). Between 601 and 800 lines the folder is wider (72vw, to 940 px),
so each open file keeps its second line, a locked file is its title only (its hook kept for a screen reader, clipped
not removed), and the licence lines are smaller. Keyboard order and the text read out are unchanged. The `fold` suite
now opens the title at 1280×720 and 960×540, fresh, with a file found, and with the campaign complete and a file
found, and fails if any file or button is outside the card or the screen: 6 of 6 pass (the licence lines may scroll
a few pixels). Pictures: `docs/screenshots/finder/t1280_*.jpg`, `t960_*.jpg`.

## Verification

- `npx tsc --noEmit -p tsconfig.json`, eslint on every file touched: clean.
- `npx vitest run` story, text, finder, survey, passages, medals, m8, archiveFind: 120 passed after the medal fix;
  then m8pilot, strangerFinishes8, m8, medals, passages, finder, survey, places, campaign, photographs: 151 of 151.
- `npm run e2e -- http://127.0.0.1:4299/ --only fold` on the built branch: 1 of 1 suites passed (the six title cases
  and every briefing and end sheet case).
- File 6 and the camera: `m6.test.ts`, `m6pilot.test.ts`, `m6end.test.ts`, `camera.test.ts`: 69 of 69.
  `openings.test.ts`, `archiveFind.test.ts`, `text.test.ts`, `story.test.ts`: 34 of 34. `npm run lint` and
  `npm run typecheck`: clean.
- Pictures on both presets (`tools/finder/`, `docs/screenshots/finder/`, b = balanced, p = performance): the
  battery from the sea with the marker on its gunports, the find, the dressed casemates, the pen, the table.

## Bake

Nothing solid changed. The station, the gull, the archivist and the dressing are drawing or game logic only. No bake.

## Decisions

- **D142: the survey leads into the battery.** A station may name the next one (`next`), and the battery has an
  indoor station, counted out of the survey's medal classes so that an old save keeps its class (the thresholds stay
  8, 15, 22 of 22 outdoor stations; 23 for Form 27G). Recommend: keep. The alternative, a lone hint, was 0 of 20.
- **D143: the pen.** The one wait in File 8 is Pichugin coming back for his pen, once, before the file can be
  taken. Recommend: keep; the roof's two men turning is the other candidate and would want File 6's ground.
- **D144: File 8 at 15.24, the van at 15.28.** Four minutes for a file that plays in two to three. Recommend: keep;
  say if it should be tighter.

## Still wrong or open

- The chase camera at the archivist's table does not show the file's pile (item 2).
- Seed 151461 of the review's twenty does not find the battery in ten minutes.
- Mother's gunport line speaks of a lamp; the lamps are small from the sea.
