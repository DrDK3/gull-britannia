# Brief: Dartmouth's buildings, second sitting (agent houses2)

Branch `agent/houses2`, preview port 4369, decisions D317 to D321. Read `CLAUDE.md` and
`reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all of it binds) first,
then the first sitting's brief and report, `reports/agents/briefs/houses.md` and `reports/agents/houses.md`, and
`docs/1967/fabric.md`. The paragraph of `CLAUDE.md` that begins "A wall's openings have depth, and a roof its
courses" is the state you start from.

- Your ground: `src/render/fabric/` (the wall's and the roof's shader and its plans: `facade.ts`, `depth.ts`,
  `roofs.ts`, `wallPlan.ts`, `goods.ts` for how goods are drawn behind the glass, and new files of your own), the
  town builder in `src/render/dart.ts` only where it hands the shader its attributes or tells your near things
  where the walls are (mark every change there `// Gull Britannia: (houses2)`), `src/render/royalCastle.ts`, the
  Butterwalk's and the market's drawing in `src/render/landmarks67/` (`market.ts` and wherever the Butterwalk's
  shop floor is drawn: find it), tests in `tests/fabric/` and `tests/gull/` of your own, `tools/houses/`.
- Not yours: which house is which (`src/render/fabric/listed.ts`: no line added, taken out or changed), the shops'
  trades and lettering (`shops.ts`; `docs/signs.md` is the register and `tests/gull/signsFit.test.ts` holds it),
  the ground and the roads, the people, the additions (agent `enrich3` is in `src/render/additions/` and the
  dressing), the pages before the game and the HUD (agent `thumbs`).

## Why

The owner, 25 December, in their own words:

> please improve graphic fidelity of SAM sights and Dartmouth buildings

The first sitting gave every wall depth in its openings, every roof its covering, and the backs and sides their
windows, doors and pipes, all in the shader and for no triangles. It did not build the fourth item of its brief,
the small real things that stand on a house, and the eleventh review (`reports/agents/critic11.md`, rows C-5, C-10
and C-13 of `reports/backlog.md`) found three of the town's best-known fronts wrong. Those are this sitting.

## What to do, in this order

Stop after a whole numbered item, verified and pushed, and say which are not built. Item 1 is the request.

1. **The small real things, near only** (the first brief's item 4; D308). Within about 45 m of the camera, from a
   pool of instances that follows the gull (the fleet's deck gear does this: grep `nearDetail`), drawing only:
   cast-iron gutters with their brackets, hoppers and downpipes with their shoes; a stone or slate doorstep; a
   hood or a flat canopy over a door where the wall's plan has one; a boot scraper; an area's railings where a
   house stands back from its pavement; a pair of milk bottles on one step in five; a dustbin and a coal bunker
   at a back door; a line of washing across a back yard, which moves with the wind as the flags do (`CLAUDE.md`,
   "A flag is flown") and hangs still under reduced motion.
   - **They stand where the painting is.** The first sitting paints rain pipes, soil stacks, sills and steps in
     the shader from `wallPlan.ts` (16,442 rain pipes on the real town). A real pipe goes exactly where the
     painted one is, from the same plan and the same seed, and the painted one fades out as the real one fades in
     (or lies under it unseen): never two pipes side by side, never a real step before a painted one.
   - Seeded by the building's number (`k`) and the wall, never by a place in a list. On a house the terrace rule
     cuts into several, follow the houses (`CLAUDE.md`, "A long outline on a hill is drawn as several houses").
   - Nothing of it is solid. Nothing of it stands in a road, on a path people walk, across a doorway, over a
     window or over a shop's lettering, and nothing hangs in the air or sinks in the ground: test each kind on the
     real town (`tests/fabric/realData.ts`) as `tests/gull/additions.test.ts` and `monuments.test.ts` do. A
     gutter follows the eaves the wall is drawn with, stepped houses included.
   - Not on the landmarks whose fronts are geometry already (the Custom Houses, the churches, the College, the
     station, the castle), and not where File 1 plays before Nos 5 and 6 Bayard's Cove if it would stand between
     the player's camera and the sentry's table: look from the chase camera there.
2. **Three fronts the town knows.** Look at the review's pictures first (`docs/screenshots/review-11/`:
   `walk_quay_2.jpg`, `walk_butterwalk_1.jpg`, `walk_market_2.jpg`), read each building's list entry
   (`britishlistedbuildings.co.uk` can be fetched: entries 1218065, 1197516, 1297094) for what it is, and say in
   your report what you read and what you guessed.
   - **The Royal Castle Hotel (C-5)** has a glazed shop floor and no door. Give it the hotel's entrance: the
     doorway with its columns or pilasters and what stands over it, sashes to left and right in place of the shop
     glass, the steps. Drawing only, in `landmark-fine`, a hand proud of the wall at most; its lettering stays
     (`docs/signs.md`), and its roof, where four files perch and roost, is not touched.
   - **The Butterwalk (C-10)** has dark boards behind its granite piers where its shops were. Draw the shops' own
     fronts behind the piers: a stall board, glass with goods, a door to each, a fascia under the jetty. Drawing
     only. No lettering of yours (a shop's words are the signs' register's: leave the fascias blank or use what
     the builder already gives a landmark's shop floor, and say which).
   - **The Pannier Market (C-13)** is bare brown board outside. Its outer walls take the stone its list entry
     gives (the rubble the churches have, D169's pattern), with the openings it had; and its roofs, which are a
     landmark's and missed the first sitting, take the slate in courses. The kerbs lying loose in the road at its
     corner are the ground's: report where they are, do not move them.
3. **Goods behind the glass.** A shop's goods are bright flat tiles on the pane. Set them back: a window floor
   and a back board in the shader's depth, the goods on shelves standing behind the glass by the view, the glass
   over them taking the sky on Balanced and Ultra as the houses' panes now do, dimmer inside than the street.
   `tests/gull/signsFit.test.ts` and the facade audit hold the shop's floor: run both.
4. **What the first sitting left.** Look close (6 m, raking sun) at what it built and did not see near to: larder
   lights, landing windows, soil stacks, a gable's peak light, a blocked window; mend what is wrong. The dotted
   seam across a rubble wall and its window in Clarence Street (`docs/screenshots/houses/`: in the before and the
   after): find its cause and cure it. A big plain gable (Southtown) is still one colour with two faint stripes
   for its breast: make the breast and its stack's soot read. Other landmarks' plain roofs (find them from 25 m
   over the town): give them the coverings where their kit lets the roof's attribute through.

## What is solid: nothing of yours

- **You do not bake**, you commit no file under `public/geo/`, and nothing of yours needs a bake: no wall, roof,
  stack, bay, dormer, step or porch that is solid today moves, and nothing new is solid. `tests/fabric/
  housesSame.test.ts` holds the hashes of the town's three solid meshes: it must pass unchanged, and you do not
  change its figures. If something you want would have to be solid (a real porch at the Royal Castle, steps a
  gull would stand on), do not build it: describe it with a picture and put it as a decision.
- A shader that does not compile draws no houses at all and only warns: after every shader edit look at a picture
  and read the log for "Shader Error" and "not valid". A number written into GLSL from a TypeScript constant is a
  float literal (`toFixed`). GLSL ES 3's reserved words are in `CLAUDE.md`.
- A program has sixteen attribute slots. Count before you add one.

## What it may cost

- **Triangles:** item 1's pool: 60,000 on Balanced and Ultra, 20,000 on Smooth, at the densest street. Items 2 to
  4: 6,000 between them. The `budget` suite's caps are close in the town, and the lower ferry on Smooth is 0.7 per
  cent under its cap (C-22): your pool is on at that view, so win back what you add there first (the pool may be
  smaller near the water, or skip what is behind the camera) and give the suite's table before and after on both
  presets. You raise no cap.
- **The frame:** the first sitting left Smooth a mean of 0.5 per cent dearer and Balanced 1.8. You may cost
  Smooth 3 per cent more and Balanced 5, at the first sitting's seven eyes (`tools/houses/shots.cjs` times old
  against new, turn about: `OLD=` and `TIME=`), alone on the machine as far as you can tell.
- **The load:** the first sitting did not measure it. Measure `node tools/measure-load.cjs <url> 3` at your
  starting commit and at your last, and say both. No new texture file.
- **Shimmer:** as the first sitting measured it (`SHIMMER=1`): thin pipes and railings are what crawls. Fade a
  thing out before it is a pixel wide.

## History

June 1967: cast-iron rainwater goods, painted (black, or the house's joinery colour); galvanised dustbins;
concrete or timber coal bunkers; milk in glass bottles; no uPVC, no wheelie bin, no satellite dish, no meter box
on a front. `en.wikipedia.org` and `britishlistedbuildings.co.uk` can be fetched from this machine (no project or
personal detail in a request; a generic client name; read for what each thing is: no text, plan or picture
copied). Add what you learn and how sure it is to `docs/1967/fabric.md`.

## Pictures and the hand-back

Before and after, JPEG, 960×540, in `docs/screenshots/houses2/`, on Balanced and Smooth, and the three fronts on
Ultra too: each kind of small thing from 6 m and the same spot from the player's own chase camera on the pavement
and from 25 m in the air (a thing that is right at 6 m and a speck of noise at 25 m is not done); a back yard
from above with its washing, twice, a second apart (the line moved) and once under reduced motion; the three
fronts from where the review stood and square on; a shop window from 4 m at an angle, so the depth is seen; the
first sitting's `foss`, `roofs_low` and `river` eyes again (`tools/houses/views.cjs`), so that nothing it gained
is lost. A contact sheet of the befores and one of the afters.

Run type check, lint, the files of `tests/fabric/` (each alone; `facadeAudit` and `hillCut` are long), your own
tests, `tests/gull/finish.test.ts`, `signsFit.test.ts`, `listed.test.ts`, `shadowCull.test.ts`,
`landmarks67.test.ts`, `oldtown.test.ts` (the landmarks' triangles are capped there), and the `budget` suite, and
say what each said.

`reports/agents/houses2.md` as `dec14.md` sets out, with: each numbered item built or not; how each is worked and
what it costs (frame times, triangles, the load, shimmer); before and after pictures; what was read and what is
guessed; every `// handoff:`; what still reads as a model and why; D317 to D321 as rows for `reports/backlog.md`
(what you built, what you recommend, "Open: built as recommended"); the rows C-5, C-10, C-13 and C-22 brought up
to date, and O-103's row; and a paragraph for the foot of your report that the lead can paste into `CLAUDE.md`
(you do not edit `CLAUDE.md` yourself).
