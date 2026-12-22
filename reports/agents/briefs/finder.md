# Brief: File 8 for a stranger (agent finder)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all
of it binds), then the eighth review, `reports/reviews/fresh-eyes-2026-12-17-eighth.md` (sections on File 8, on
finding it and on the title), its rows Y-1, Y-4, Y-6, Y-9, Y-13 and Y-17 in `reports/backlog.md`, then
`reports/agents/archive.md` and `reports/agents/passages.md` (the file and the place as built), and
`docs/1967/castle-passages.md`.

- Branch: `agent/finder`. Preview port: 4299. Scratch: the path the lead gives you.
- Your ground: File 8 and the place it is in. `src/gull/game/m8.ts` and its watch and story files, `passages.ts`,
  `free.ts`'s part in the find, `medals.ts`' hint for the find, `survey.ts` and `places.ts` for the castle's lines,
  the drawing of the rooms (`src/render/landmarks67/passages.ts`, `src/gull/view/` for File 8's props), the
  cabinet's row for a found file (`src/gull/ui/App.tsx` and its css: that row only), and the tests of all of them.
  The castle's outside walls, St Petrox and the paths are not yours; nor are Files 1 to 7 (agent `beats` is in
  them).
- Decision numbers: yours are D142 to D144.

## Why

The owner asked for "a discoverable mission" in the castle's passages. It is built and it plays to an end on twenty
starts of twenty. But the review's stranger never found it: none of twenty in ten minutes, nor two in twenty-five;
one stood on the castle's survey station 57 m above the gunports, was told the survey was complete, and flew on.
A file nobody finds is not there. And once inside, the review found a file that is over in seventy seconds of four
hundred and eighty, the same to a tenth of a second on every start, in rooms that are bare painted boxes.

## What to build, in this order

Stop after a whole numbered item, verified and pushed, and say which are not built.

1. **It is found** (Y-1, Y-17). A stranger in free flight who goes anywhere near the castle should end up inside the
   Old Battery within a few minutes without being told to. The review lists the means; use more than one, and
   prefer what is seen to what is said: light in an embrasure and a figure at it, a gull of the town flying in at a
   mouth and out again, the castle's survey line saying a sentence about the gunports, a medal hint that names the
   place (`g.battery` has none), a place line, and one line from Mother the first time the gull is within 40 m of
   an embrasure in free flight. Nothing lists the file in the cabinet before it is found (D121 stands). When it is
   found, Mother's line that says what it is comes before the passages' line, or the two are one (Y-17).
   **The test that closes it:** the review's own stranger (`tools/review8/`, `tests/gull/stranger.ts`) in free
   flight finds File 8 on at least fifteen of twenty starts inside ten minutes, with the survey still the thing it
   is doing. Say what the figure was before (0 of 20) and after.
2. **It has a middle, and no two starts are alike** (Y-6, Y-4). The archivist's round takes its start and its
   length from the mission's own stream (`Rng`), and there is one beat that makes the player wait, watch or choose
   before the file can be taken: the review suggests the two men on the roof turning, or Pichugin coming back for
   his pen; yours to better, in the file's voice. The van is under some pressure, or the clock is cut to fit the
   file. At the table the camera shows the file the prompt asks for (above and behind, or the file lifted onto a
   pile the camera sees), and the status plate says where the archivist is, not where he was. The pilot and the
   literal stranger still finish twenty of twenty; `openings.test.ts`' reading under 12 s holds; no stretch over
   30 s without a prompt while there is something to do.
3. **The rooms are worth the visit** (Y-9; the archive brief's item 3, not built). Brick vaults, the magazine's
   door, shelves of box files to the vault, a typewriter, a samovar, a calendar months behind, shot racks, light
   through the embrasures that fades down the passage, signs in two languages. Drawing only wherever the gull does
   not need to stand on it, in the detail that is drawn only near, casting no shadow. The 64-pounder is already
   drawn with care (`GUN_64`): match it. Check everything you draw against where the file's gull, its people and
   its camera stand (the lead once drew a vault through the table).
4. **The cabinet says it plainly** (Y-13). The found file's column is headed in words that do not use "issued"
   (the medal's toast says ISSUED a minute before), and File 7's row has its place, locked, when File 8 is shown
   before File 7 is open.

## The rules of this ground

- The lead bakes. Anything solid you add (furniture the gull stands on, a door that shuts) is a plan in
  `passages.ts` and a bake of the `passages` list: say exactly what needs one. Drawing-only dressing needs none.
- The budget: nothing of the inside is drawn from far off. File 6's opening view is tight on both presets (the
  caps are in `tests/e2e/budget.e2e.cjs`; `docs/perf/budget-after.md`): measure `m6_opening` on both presets before
  you hand back (`tools/budget.cjs`), and say the triangles and draw calls you added at the castle.
- Every line said goes through `Mission.say`, `sayLine` or `sayTurn`. No key letters in text: tokens. British
  English, dry; Section G never explains a joke; the garrison is human, a bit bored, fond of tea; no real person,
  no third party's character, nothing aimed at Russians as people. After any change to player-facing text run
  `npx vitest run tests/gull/story.test.ts tests/gull/text.test.ts`.
- File 6 plays outside the same walls: `m6.test.ts`, `m6pilot.test.ts`, `m6end.test.ts` and `camera.test.ts` stay
  whole, and so do `passages.test.ts`, `m8.test.ts`, `m8pilot.test.ts`, `strangerFinishes8.test.ts`,
  `archiveFind.test.ts` and `medals.test.ts` (a `CASES` row a medal).
- Take your own pictures on both presets, inside and out, from where a player's camera is, and look at them before
  you say a thing is done.

## Hand back

`reports/agents/finder.md`: what was built and what was not, the stranger's figures before and after (found in how
many of twenty and after how long; finished in how many and how long; the longest wait without a prompt), the
triangles and draw calls added on both presets, what needs a bake, and decisions D142 to D144 with your
recommendation for each.
