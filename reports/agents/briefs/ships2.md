# Brief: the rest of the larger ships (agent ships, second sitting)

Read `CLAUDE.md` again (it has changed: the jets, Kingswear Hall, "A measured shape is the model as it is drawn close
to"), then `reports/agents/briefs/dec14.md` (all of it binds), then your own `reports/agents/ships.md`, sections 5
and 6: this brief is what you left there, in the order the lead wants it.

- Branch: `agent/ships` if you are the agent that did the first sitting (merge `origin/lead/b10` into it first; no
  force-push), otherwise `agent/ships2`. Preview port: 4381. Scratch: the path the lead gives you.
- Your ground: `src/render/afloat/` (`ferries1967.ts`, `coasters1967.ts`, `paddlers1967.ts`, `shipwright.ts`,
  `nearDetail.ts`, `lying1967.ts`), `src/render/vessels.ts`, `src/gull/view/m5props.ts` and `steamerView.ts`, the
  vessels' side of `src/render/boatWater.ts`, their studio subjects, `tools/ships/` and their tests.
- Decision numbers: yours are D286 to D289.

## Why

The owner, 24 December, in their own words:

> Please improve graphic fidelity of larger ships on the river.

Your first sitting redrew five of them and the lead has seen it on three presets: the coaster, the tanker, the two
laid-up paddlers and the Duke are at the standard. The ships a player meets most are not: the two river boats that
run all day, the Higher Ferry and the Lower Ferry's float and tug cross in front of File 1 and free flight's first
minute, and they still have the old kit's hulls and houses. Beside the Duke they now look like the models they are.
That is the owner's request half done.

## What to do, in this order

Stop after a whole numbered item, verified and pushed, and say which are not built.

1. **The river boats** (`rds1967`: MV Dartmouth Castle and MV Berry Castle at the quay, the Cardiff Castle and the
   Greenway boat under way), redrawn whole with `shipwright.ts` inside the outlines they are measured by, as you did
   the five. The Cardiff Castle spends 37,657 triangles at any distance, most of it on seated people: give her a far
   shape first, and let what that saves pay for the new near one. Seated people are agent `faces`'s shapes: place
   them, do not redraw them, and keep them out of the far shape.
2. **The ferries**: the Higher Ferry (No. 7: her hull, prows, towers, the engine house and paddle boxes, her wires
   rising wet from the water ahead and falling astern), the Lower Ferry's float and her tug, and the passenger
   ferry. The cars on a ferry's deck are the fleet's (agent `craft3`): theirs to draw, yours to keep standing on a
   deck that has not moved.
3. **Under way.** A bow wave and a wake that fit each hull, for the river boats, the Duke, the tug and No. 7 (read
   `src/render/boatWater.ts` first; the river's water was redone on 24 December and is live, so nobody else is in
   it now: keep to the vessels' side and say what you changed). Honour reduced motion.
4. **Solid to what is drawn (D258).** The five ships of your first sitting are solid to their old outlines: the
   coaster's forecastle stands up to 1.5 m outside her new bow, there are gaps at her stern and house corners, the
   Kingswear Castle's funnel is 0.3 m off at its top, and none of the new boats, winches, ventilators or rails is
   solid. A gull that lands on the coaster's bow stands on air. Give each of the five a new `Kit.solid` outline that
   is what is drawn (and each ship of items 1 and 2, where you can do it without moving a deck), under these rules:
   - no deck, roof, hatch or box top a gull stands on changes its height, and nothing File 5 or the survey uses
     moves: the Duke's box tops and her saloon roof at 3.9 m (`steamerSolids`, `src/gull/game/m5.ts`: the lead's;
     say exactly what you want changed there and the lead does it), `tests/gull/vessels.test.ts`'s rays;
   - thin things stay drawing or become posts, as the guide says: rails and stays are not solid;
   - a mover's shape is in `src/gull/game/moverShapes.json`: run `tools/movers-shapes.ts` and commit what it
     writes; a lying vessel's is in the bake's `vessels` list: **you do not bake**. Say in your report exactly which
     vessels' shapes a bake will change (`tools/ships/measure.ts` before and after), and the lead bakes with the
     scripted flights in hand. Do this item last and in its own commits, so that it can be left out if it will not
     go.
5. **Names (D260).** The coaster and the tanker lie unnamed. Give each an invented name in the game's manner
   (British English for the coaster; the tanker is the garrison's bunkering and may be Russian with the English
   under it or not at all), painted with `nameOnHull` so that it fits its field, and say in "For the owner" what
   they are and that the owner may choose others. Not a real ship's name as far as you can tell, no real company,
   no real person.

## What binds you

- **The cost.** The `budget` suite passes on the merged tree with nothing to spare where you work: Smooth's Lower
  Ferry view is 4.10 M of 4.15 M and its roofs 3.53 M of 3.65 M (Balanced 8.55 M of 8.75 M and 8.58 M of 8.80 M).
  No cap is raised. The Cardiff Castle's far shape and the ferries' far shapes must pay for everything near. Run
  the suite on both presets at the start and at the end and give both tables.
- A measured shape is the near level of a model alone (`shapeOf`, `tests/gull/shapeLevels.test.ts`), and honours
  `userData.solidCount`: your kit's rule. Items 1 to 3 change no measured shape: `tools/ships/measure.ts` says so,
  and `tests/gull/moverShapes.test.ts`.
- Two other agents are in files near yours. Agent `signs` (O-97) is auditing every lettered thing, hull names
  among them: do not change `nameOnHull`'s signature, and merge `origin/lead/b10` before your last pictures. The
  lead has told it that on Ultra thin dark lettering on white reads pale (the Kingswear Castle's paddle-box name):
  that is its to mend, not yours. Agent `enrich` (O-98) is adding new craft with your kit: `shipwright.ts`'s
  existing calls keep their meaning (add, do not change).
- Nothing hangs in the air (`looseClusters`); a flag is flown, not built in; a matt surface takes no mirror of the
  sky. Look on Smooth, on Balanced and, once, on Ultra.
- **Write nowhere but your worktree and your scratch directory.** Two of your preview sheets are in the machine's
  root from the first sitting. Leave them: the owner has been told, and nobody removes them for you.
- One browser at a time, the fair wait as `dec14.md` gives it. `tools/ships/preview.sh` needs none: use it.
- No real person, no brand, nothing aimed at Russians as people.

## Hand back

As `dec14.md` says: add a second part to `reports/agents/ships.md` (what was redrawn, triangles before and after
near and far, the budget's tables, how each measured shape was shown not to have moved for items 1 to 3, exactly
what a bake will change for item 4, what is left, and "For the owner" with one plain question each), your row in
`reports/backlog.md` (O-93 is yours to extend; four columns), decisions D286 to D289, before-and-after pictures in
`docs/screenshots/ships/` from the same eyes on both presets, and a CLAUDE.md note for any rule the next agent must
know. Merge `origin/lead/b10` before handing back, push, and hand back without waiting for CI.
