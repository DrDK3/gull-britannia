# Agent archive: File 8, "Casemate Closed"

Branch `agent/archive`. Brief: `reports/agents/briefs/archive.md`. Decisions D137 to D139.

**Built: items 1 and 2. Not built: item 3** (the rooms' dressing: brick vaults, the 64-pounder on its racer, the
magazine's door, the garrison's filing, the light through the embrasures, the signs). The rooms are as agent
`passages` left them, with File 8's people and the file drawn in them. Nothing solid changed, so **no bake is
needed** (see "The bake").

## What the player gets

- **The find (item 1).** In free flight, the first time the gull goes in at a mouth of the Old Battery, Mother says
  the passages' line as before, and then the find line (`m8.found`). The prompt offers the file for 20 s:
  "File 8 found: {signal} to open it now. Or fly on: it keeps in the cabinet." `{signal}` opens its briefing then and
  there. Flying on loses nothing. Either way the find is saved with the player's progress (`Progress.found`).
  The medal `g.battery` is unchanged.
- **The cabinet.** Before the find, File 8 is not listed (D121, as recommended), and "Unlock all operations" does not
  list it either (D138). After the find it has a row of its own under the seven, headed "Found, not issued", as
  "File 8: Casemate Closed". The campaign's order, its "complete" line, the review's "Proceed to" button, the
  campaign card and the campaign medal take no notice of it. A file found is open with nothing else done.
- **File 8 (item 2).** Wednesday 14 June 1967, 15.20, between Files 5 and 6. Junior Sergeant Pichugin, the
  garrison's archivist (not relieved since March, glad of any visitor), reads the garrison's own file on the
  operative aloud at his table in the middle casemate: "File No. 1 (Gulls)". At 15.28 the van takes it to
  Plymouth. The gull starts where it was found, in the south-west casemate, beside the Ministry's gun of 1861, of
  which he is, by his own standing order, the custodian.
  - **Scout:** him, from the doorway (`{scout}`).
  - **The window the player opens:** put the gun out of true (`{interact}` beside it). He hears it, is outraged,
    goes round by the passage, squares it and enters it in his book: about forty seconds with his back turned.
  - **Carried:** the file off his table.
  - **The way out:** the passage, the stair of twelve steps to the roof, and down to Mr Tozer's pot on the Dorothy
    May, lying off the castle steps (where File 6 puts her). Kulik and Osipov loaf on the battery's top.
  - **The ending:** at the pot, the turn (`m8.read`, through `Mission.sayTurn`): Mother reads what the file says.
  - **How it can be lost:** only to the van, with the file still in the battery at 15.28. The briefing says so, the
    plate's clock counts it, and Mother warns at two minutes and at one. Seen with the file, he asks for it back
    and is given it, with thanks: no incident, no loss, the gun again. He cannot be alarmed (`Archivist`): a man
    who is glad of a visitor raises no alert. Nothing in it is precise flying: every way is a walk or a hop, the
    marker leads door by door, and the prompt names one action at a time.
  - Medal `file.m8`, "The Casemate Medal" (its hint does not name the file). Committee remarks, personnel
    citations and reprimands, an intercept with two copies, end-sheet prints (Kulik, Osipov, the skipper; the
    battery from seaward), a score track.

## Interfaces

- `src/gull/game/m8.ts`: `Mission8`, `M8_CONDITIONS`, `M8_WATER` (1.51 m), `VAN_S` (480), `NEAR_M`, `SCRUB_S`,
  `ENTRY_S`, `M8` (places in the passages' frame), `m8At`, `m8Place`, `onStair`. The watch is inside `m8.ts`, not a
  file of its own: one man, one errand.
- `src/gull/game/story/m8.ts`: `M8_STORY`. `story/types.ts`: `FileId` and `FILE_IDS` gain `'m8'`, `CastId` gains
  `'pichugin'`, and there is a new `FOUND_FILES` (`['m8']`). `story/cast.ts`: Pichugin (game id `archivist`).
- `src/gull/game/free.ts`: `FOUND_FILE`, `FOUND_OFFER_S` (20), `FOUND_PROMPT`, `takeFound()` (the id to save,
  once), `takeOpen()` (the id to open, once), `offering`, and `{signal}` takes the offer while it is up.
- `src/gull/app/progress.ts`: `Progress.found?: string[]`, `withFound(p, id)`. An empty list is not written.
- `src/gull/app/game.ts`: `stepSurvey` saves the find and opens the file (`openFound`, which releases capture and
  shows the briefing). The end of a file keeps `found` when it saves.
- `src/gull/app/briefings.ts`: `OperationInfo.found`, File 8's entry and briefing.
- `src/gull/game/items.ts`: item kind `dossier`. `src/gull/view/missionView.ts` draws it; `figures.ts` has the
  `archivist` look.
- `src/gull/game/jets.ts`: `NO_JETS_WHY.m8 = 'vault'` (a remark in `story/common.ts`).

## Hazards (JET, HELI, GUN, SAM)

File 8 is in **none** of the four policies, and the four lists are untouched (a file not named is left out).

- Jets (`JET_POLICY`): no. The play is indoors and on a battery at the harbour's mouth, under the river's line.
  A warning that cannot be answered from a casemate is noise. `NO_JETS_WHY.m8` gives the reason in the sheet's words.
- Helicopters (`HELI_POLICY`): no. A station is "between the castles", 100 m off; nothing of theirs is solid, and a
  rotor's wash over the battery's top as the gull carries the file out is a loss of the file by a rule nobody
  was told of.
- The tank's gun (`GUN_POLICY`): no. The tank's round does not come to the castle, and the brief says to think
  before adding a gun to a file whose thing is carried past it.
- The batteries' practice rounds (`SAM_POLICY`): no, for the same reason as the jets.

## How it was verified

All on this machine, unit tests only unless said otherwise.

| What | Result |
| --- | --- |
| `npm run typecheck`, ESLint on `src/gull` and the changed tests | clean |
| `m8pilot.test.ts`: the competent pilot on 20 seeds | 20 of 20 (seeds 1 and 2 probed: 68.2 s, A+ 2400) |
| `strangerFinishes8.test.ts`: the literal stranger on 20 seeds (`REVIEW_SEEDS`, two halves of ten) | 20 of 20; at most 30 s with no prompt held (a probe of six seeds: file delivered at about 55.6 s, ended at 72 s, never caught, the gun used once, the longest stretch with no prompt 16 s, after the delivery) |
| `openings.test.ts`, File 8 | reading waiting under 12 s |
| The three heavy files above, together | 5 min 20 s |
| `archiveFind.test.ts`: free flight on 20 seeds finds the file, and it is then in the cabinet's list and in the progress; opened, and declined; progress saved and read back | 3 of 3, 5.5 s |
| `m8.test.ts`: registration, the opening, the policies, cannot be alarmed, the gun's errand and his return, caught with the file, a loose file refiled, lost to the van, not lost with the file out, the turn at the end | 10 of 10 |
| `passages.test.ts` | 16 of 16 |
| File 6: `m6`, `m6pilot`, `m6end`, `camera` | pass |
| `campaign`, `filesFeet`, `photographs`, `turns`, `coachvoice`, `medals` (`CASES`), `awards`, `story`, `text`, `card`, `voices`, `figuresView`, `jets`, `m3`, `m4`, `m5`, `m7` | pass |
| `npm test` (the whole suite) | Not finished here: on this shared machine it passed 50 minutes and was stopped by its own timeout. On CI (the merge commit a6acd84) four of the five unit parts passed; the fifth failed one test, `m7walkin`'s list of things that "go" or "goes", which did not know the new item. Fixed (`dossier: 'goes'`) and rerun: 12 of 12. Every browser suite on that run passed |
| After merging `origin/main` (6965d88): typecheck, and the 15 files File 8 touches | 183 of 183, 5 min 34 s |
| After the plate fixes below: the pilot, the stranger and the find again | 20, 20 and 3 of 3; 4 min 57 s |
| `npm run build` | clean |

## The budget

Not measured. Both tries waited for a quiet machine (no browser for 20 s) and the second spent its time on the
pictures. Nothing File 6 draws has changed: File 8's people, its file and its props are drawn only while File 8
is played, and no landmark, scenery or shader was touched. So `m6_opening` should read as it did on main (13.69 M
of 13.90 M balanced, 3.965 M of 4.05 M performance), and the landmarks' count (47,650 of 48,500) is unchanged. The
lead should confirm this with `tools/budget.cjs` if a machine is free. Item 3 is where the castle's figures will
move.

## Pictures

`docs/screenshots/archive/`, at 960×540, on the high preset: the cabinet with the found row (`high-cabinet`), the
start beside the gun from the chase camera (`high-start-chase`), the archivist at his table (`high-inside-desk`),
the gun's casemate (`high-inside-gun`), and the battery from the sea (`high-outside-sea`). Not taken on the low preset: the low preset waited more than 40 minutes for a quiet machine (other agents' browsers
followed one another with less than 20 s between them), and I stopped it. The pictures were taken before the two
fixes below, so the plate in them still shows the faults.

What they showed, and what was fixed:

- The deadline plate read "Van for Plymouth at 15.28 15.28". It now reads "Van for Plymouth 15.28" (the story's
  `plate` toast). The delivery's toast was the same text marked "good"; it is now "The van will leave without it".
- At the start the status said "CONSPICUOUS: under the nose of the archivist", through a casemate's wall 2.7 m from
  his table. In File 8 a man in another room, with no doorway between them, is not near
  (`Mission8.conspicuousnessFor`, `walledOff`).
- The rooms are bare painted boxes, and the gun is a few dark blocks. That is item 3, not built.
- At 960×540 the found row sits at the foot of the title card. With File 7 listed as well it would fall below the
  fold. The `layout` and `fold` suites should be run with a found file listed (not done).

## The bake

Nothing solid changed: no box in `passages.ts`, no landmark, no scenery list. File 8's people, the file and the
Dorothy May are the file's own props, drawn by the mission's view as in every other file. **No bake is needed**,
so I made no trial bake (the brief asks for one only for a solid change). `origin/main` at 6965d88 is merged in,
and `public/geo/collision-*` and `collision.json` are main's, untouched by this branch: **nothing here needs baking.**

## Handoffs (edits outside the file's own ground)

- `src/gull/ui/App.tsx`: the cabinet's found row; `openAt` (found files are open by the find alone).
- `src/gull/ui/EndOfFile.tsx`: the review's next file is never a found one.
- `src/gull/app/share.ts`: the campaign card leaves out `FOUND_FILES`.
- `src/gull/app/sound/score.ts` (a track) and `board.tsx` (a label).
- `src/gull/game/photographs.ts`: File 8's prints. `src/gull/game/awards.ts`: `RULES.m8`.
- `src/gull/game/story/common.ts`: the `jets_vault` remark.
- `SOURCES.md`: File 8's tide is an estimate; the archive is invented.
- Tests made aware of a found file: `campaign`, `card`, `medals`, `photographs`, `openings`, `m6` (File 6's own
  test reads the issued files: `OPERATIONS.filter((o) => !o.found)`, marked `// handoff:`), `stranger.ts`
  (`FILE_WATER`).
- `tools/unit-parts.cjs`: `strangerFinishes8` (160 s) and `m8pilot` (90 s) are estimated from this machine, not CI
  figures; `openings` raised from 151 to 175 for File 8's opening.

## What is left

- Item 3, the dressing, in full.
- The browser suites passed on CI (a6acd84), but none of them lists a found file. A11y, `layout` and `fold` with
  `found: ['m8']` in the progress are worth one run (see Pictures).
- Mother's find line comes after the passages' own line; on a busy radio the offer's 20 s may run out before the
  line is read. The offer is on the prompt plate, so it is seen at once.

## Decisions for the owner

- **D137: the title and the man.** "Casemate Closed", and Junior Sergeant Pichugin, the garrison's archivist, who
  reads the garrison's file on the operative aloud. The lead's "Passage of Arms" fits a fight, and nobody fights in
  this one. Recommended: keep "Casemate Closed".
- **D138: how a found file sits in the cabinet.** A row of its own under the seven, headed "Found, not issued";
  numbered File 8; outside the campaign's order, its "complete" line, the review's next file, the campaign card
  and the campaign medal. "Unlock all operations" does not list it: the setting opens what is issued and finds
  nothing, or a player who ticks it is told there is something to find (D121's reason). Recommended: as built.
- **D139: what loses it, and what does not.** Only the van, with the file still in the battery at 15.28, which the
  player is told of three times. Being seen with the file costs the file (it is handed back) and the time, never
  the operation, and the archivist cannot be alarmed. That makes File 8 the gentlest of the eight, which suits a
  file found by accident. Recommended: as built; if the owner wants teeth, the next step is a second man on the
  stair after the first refusal, not an alert.

## Note on the commit trailer

The launch file gives `Co-Authored-By: Claude Fable 5.2`; the session's reminder says Opus 5.5. The commits follow
the launch file.
