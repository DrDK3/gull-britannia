# Brief: the file in the Old Battery (agent archive)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all
of it binds), then `reports/agents/briefs/passages.md` (the brief this one finishes: its items 2 and 3 and its
tests are yours now, word for word, except where this brief says otherwise), then `reports/agents/passages.md` and
`docs/1967/castle-passages.md` (the place as agent `passages` built it, and what it left), then
`reports/agents/homeward.md`, `reports/agents/middles.md` and `reports/agents/seventh.md` (how a file's beats,
prompts, gates and tests are made here: copy the shape), and File 4 and File 7 as the two files that already play
inside something (`src/gull/game/m4.ts`, `m7.ts`, `carriage.ts`).

- Branch: `agent/archive`. Preview port: 4295. Scratch: the path the lead gives you.
- Your ground: a new file of the game (`src/gull/game/m8.ts`, with a watch and a story file of its own after File
  7's pattern), its props and their drawing in `src/gull/view/`; the furniture and the light of the passages
  (`src/gull/game/passages.ts`, `src/render/landmarks67/passages.ts`); free flight's part in finding the file
  (`src/gull/game/free.ts`); the operations' list, the briefing, the cabinet's row, the player's progress and the
  medals for it; the tests of all of them. The castle's outside, St Petrox and the paths are not yours.
- Decision numbers: yours are D137 to D139. D121 to D124 are agent `passages`'s and are recorded as built.

## The owner's words that govern

> "Please create a discoverable mission related to Dartmouth Castle passages: Built for coastal defense on the River
> Dart, the fortress incorporates underground passages and gun towers designed to support artillery defense.."

The place exists and is on `main`: three casemates behind their embrasures, the passage, the magazine, the stair to
the roof, found in free flight with one line from Mother and a medal. **There is no mission yet.** That is the whole
of your work: a stranger who flies into a gunport must find that something is going on in there, and be able to
play it to an end.

## What to build, in this order

Stop after a whole numbered item, verified and pushed, and say which are not built.

1. **The file is found and kept** (the passages brief's item 2, the half not built). The first time the gull goes in
   at a mouth in free flight, the file is found: it is kept with the player's progress, it is in the cabinet from
   then on, and it can be opened there and then with one action named by its token (and declined: a player who
   wants to go on flying loses nothing). Before it is found the cabinet does not list it (D121, as recommended).
   The medal for the find stays as it is. The campaign's own order and its "complete" line are not changed by a
   file that is found: say how the cabinet shows it (a row of its own under the seven, the lead suggests).
2. **The file** (the passages brief's item 3, as written there): File 8, in the passages and on the battery over
   them. One thing to scout, one window the player opens by doing something with what the place is, one thing
   carried or done, a way out, and an ending with a turn said through `Mission.sayTurn`. The premise agent
   `passages` set up is yours to use or better (D123: the garrison keeps its archive in the casemates and the gun of
   1861 is an exhibit): paperwork and artillery, a character worth meeting (an archivist who has not been relieved
   since March and is glad of any visitor is the lead's suggestion, yours to better), a title that is a play on
   words ("Passage of Arms" is the lead's suggestion, yours to better). It starts where it was found: the gull in
   or at a casemate, not across the harbour. It can be lost only in ways the player was told of. Keyboard alone and
   trackpad alone finish it; no precise flying indoors (the rooms are 3.2 m square: walking, hops and the landing
   assist, as in the carriage); reduced motion honoured; every prompt on its plate at 4.5:1 however dark the room.
3. **The place made worth the visit.** As built the rooms are bare painted boxes: a table, shelves of box files, a
   gun drawn in a few blocks. Dress them for 1861 and for 1967 at once, as drawing only wherever the gull does not
   need to stand on it: the vaults as brick vaults, the gun as a 64-pounder on its traversing carriage and racer
   with its tackle, the magazine's lamp recess and its copper-shod door, shot racks, the garrison's filing (shelves
   to the vault, a typewriter, a samovar, a rubber stamp tree, a calendar months behind, a kettle on a ring), light
   that falls in through the embrasures and fades down the passage, and signs in two languages. Everything inside
   stays in the level of detail that is drawn only near, and casts no shadow.

## Tests that close it

- As the passages brief's "The find" and "The file" say: free flight on twenty seeds finds it and the file is in
  the cabinet and in the saved progress after; the competent pilot on twenty seeds and the literal stranger
  (`tests/gull/stranger.ts`) on twenty finish 20 of 20; the reading waiting under 12 s
  (`tests/gull/openings.test.ts`); no stretch over 30 s without a prompt while there is something to do;
  `story.test.ts`, `text.test.ts`, `turns.test.ts`, `medals.test.ts` (a `CASES` row a medal), `sound.test.ts` if
  you add a sound, `photographs.test.ts` for the end sheet's prints, and the a11y suites' pattern for a new sheet.
- `tests/gull/passages.test.ts` stays whole (16 tests), and File 6 untouched: `m6.test.ts`, `m6pilot.test.ts`,
  `m6end.test.ts`, `camera.test.ts`.
- Which hazards come to the file: say for each of the jets, the helicopters, the tank's gun and the batteries'
  practice rounds whether File 8 is in its policy, and why (`JET_POLICY`, `HELI_POLICY`, `GUN_POLICY`,
  `SAM_POLICY`): a file played inside a casemate should think before joining any.

## The rules of this ground

- The lead bakes. If you change anything solid (a new piece of furniture the gull stands on, a wall), make a trial
  bake and say in your report exactly what needs one; drawing-only dressing needs none.
- The budget: nothing of the inside is drawn from far off. File 6's opening is at 13.69 M of 13.90 M triangles on
  the balanced preset and 3.965 M of 4.05 M on the lower; measure `m6_opening` on both before you hand back
  (`tools/budget.cjs`). The landmarks are capped in `tests/gull/landmarks67.test.ts`.
- Every line said goes through `Mission.say`, `sayLine` or `sayTurn`. No key letters in text: tokens. British
  English, dry; Section G never explains a joke; the garrison is human, a bit bored, fond of tea; no real person,
  no third party's character, nothing aimed at Russians as people.
- Take your own pictures on both presets, inside and out, and look at them before you say a thing is done.

## Hand back

`reports/agents/archive.md`: what was built and what was not, the interfaces, the figures (the stranger's and the
pilot's times and how many of twenty, the triangles and draw calls added at the castle on both presets, the frame's
cost inside), what needs a bake, and the decisions (D137 to D139) with your recommendation for each.
