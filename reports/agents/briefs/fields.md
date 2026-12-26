# Brief: the fields the animals stand in (agent fields)

Read `CLAUDE.md` in full, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand
back: all of it binds; its list of the owner's requests is history), then this brief and what it names.

- Branch: `agent/fields`. Preview port: 4375. Scratch: the path the lead gives you.
- Decisions you take for the owner: D428 to D432. Build what you recommend and record each as open.
- You bake nothing and commit nothing under `public/geo/`. Everything you draw is in the `woodland` group, which
  the bake leaves out (`SKIP`, `src/gull/view/heightCapture.ts`): make nothing solid, move no tree and plan no new
  tree (a tree is solid by its plan), and the lead's trial bake must change no cell and no list.

## Why

The owner, 26 December 2026, in their own words:

> Please maximise the graphic fidelity of all animals and wildlife in the game; please also add other
> geographically appropriate birds and animals (inclusing cats) - I also want spotter badges for rare finds.

The animals are built and live (`reports/agents/fauna.md`, `fauna2.md`): South Devon cattle that graze and look
up, sheep, a fox, a hedgehog, fifty species, and a field book that sends a player up the hill to look at them. What
they stand in has not been looked at since the first green pass. Close to, a Devon hedgebank is a dark green prism
on a pale wedge, the same from end to end and from one field to the next, with square ends where two meet
(`docs/screenshots/fauna2/hedge1-after.jpg`, `hedge3-after.jpg`, `hedge4-after.jpg`); no field has a gate; and a
pasture is one flat colour. From the air the hedges are the pattern of every hill on every horizon of the game, and
the owner has asked for flight up to Old Mill Creek and beyond. This sitting makes the fields worth flying to.
Judge every change as CLAUDE.md says: would a stranger notice it?

## What to do, in this order (a commit for each; push after each)

1. **Look first.** Twelve pictures before you change anything, on Balanced and on Smooth, kept as "before" in
   `docs/screenshots/fields/`: a hedge from a gull's standing height at 3 m and at 15 m, a junction of three
   hedges, a hedge on a steep side slope, a hedge meeting a road and one meeting a wood, a herd in its field, the
   hill above Kingswear and the hill above Old Mill Creek from 60 m up, and the hedges as the horizon of a view
   from the Embankment. Say in your report what a stranger would call wrong in each, most visible first. If the
   list says something else matters more than what is below, do that first and say why.
2. **The hedgebank reads as a Devon hedge.** Today: `hedgeShape` and `hedgeMesh` (`src/render/green/townGreen.ts`),
   one instanced prism a length, in the beds' material (`speckled(false)`), fitted to the ground by `hedgeFit`
   (`src/render/green/placeGreen.ts`); research in `docs/1967/green.md` ("Fields and hedgebanks"). To do, in the
   same mesh and the same material (no new shader program: the title has one to spare of 56, and it is not yours):
   - the hedge on top is grown, not clipped: its height and width vary along a length and from one length to the
     next, by place (a seed from the length's own coordinates, as the people's plans take theirs:
     `placeRng`, `src/render/period/streams.ts`), between a laid hedge of about 1.2 m and one grown out to 3 m,
     with a rounded, broken top and no flat face; June's colours (hawthorn's dark green, hazel lighter, bramble and
     bracken at the foot; foxgloves on the bank are June's and may be a few specks of colour);
   - the bank is earth and grass, faced with stone in places (a stone-faced length shows courses, E);
   - two lengths that meet, meet: no square end standing proud, no gap, at a bend or at a junction of three;
   - where a hedge ends at a road, a wood or the edge of the picture it tapers out or stops at a gatepost, not at a
     cut face.
   The shape near to may cost more than it does (count its triangles and the lengths drawn; a far length may keep
   today's plain prism: the trees have a near and a far form, `src/render/trees.ts`, and that is the pattern).
3. **A field has a way in.** A gateway where a hedge meets a road, a lane or a track that the plan can find
   (`RoadNetwork`; a field with no such place has none): a gap of about 3.3 m in what is drawn, two granite or
   timber posts, a five-bar timber gate shut across it, and the ground trodden to earth before it (the ground's
   paint: `src/render/green/ground.ts`, `greenMask.ts`: read CLAUDE.md on shaders before you touch it, and look at
   a picture after every edit). Count them. **The plan of which hedges exist, and where, does not change**
   (`planHedges`): the game has a frozen copy of the banks for the herds (`BANKS`, `src/gull/game/wildlifeHerds.ts`),
   `tests/gull/wildlifeHerds.test.ts` and its digest must pass unchanged, and a shut gate is as good a bank to a cow
   as the hedge was. A gateway is a change to what is drawn of a length, not to the plan.
4. **A pasture is not one colour.** In the ground's paint, where the picture is field: grazed turf and the longer
   grass along the hedge foot, buttercups in a June meadow (E), a field cut for hay in rows where the picture is
   pale (haymaking is June's work: decide it as D-number and say how the field is chosen), and the mud by a
   gateway. Colour only: no new texture file, nothing fetched, nothing that moves, nothing that costs the frame a
   texture read it does not already make if you can help it (say what it costs).
5. **If there is time: a water trough and a field barn** (drawing only, by place, few), where a herd stands.

## Rules for every commit

- Nothing here is solid and nothing moves a tree, a house, a road or a person. A gull can fly through a hedge today;
  whether a hedgebank should be solid is a decision to record (it would be a bake and every file's flights), not
  to build.
- `HERDS`, `BANKS` and `tests/gull/wildlifeHerds.digest.json` do not change. If a change of yours would change
  them, it is the wrong change.
- The frame has little room. Measure the `budget` and `gate` suites before part 2 and after each of parts 2 to 4,
  and raise no cap: the roofs' view on Smooth, File 6's opening on Balanced and the title's vertices are the tight
  ones. A richer hedge near to and today's far off is how it fits.
- Both presets show the same hedges and gates (Smooth may draw the plain form nearer); Ultra and an evening are
  looked at once each.
- Reduced motion: nothing here moves.
- No real person, firm or brand. You add no words for the player.

## Verify and hand back

As `dec14.md`. For each part: the counts (lengths, gateways, triangles near and far) before and after; the tests
you ran, each alone, with their counts and exit codes (`tests/green/*.test.ts`, `tests/gull/wildlifeHerds.test.ts`,
`wildlife.test.ts`, `faunaView.test.ts`, `grassOver.test.ts`, `finish.test.ts`, and a test of your own that holds
what you built: lengths that meet, gateways only where a way is, the plan unchanged); pictures on Balanced and
Smooth in `docs/screenshots/fields/`, before and after from the same eye, with one on Ultra and one in the
evening. The `budget` and `gate` suites' figures before and after. What your last commit's CI run said. Then
`reports/agents/fields.md`: what changed, the interfaces others need, how it was verified, what is left, D428 to
D432, every `// handoff:`, any command that was refused, and a paragraph for CLAUDE.md at its foot (you do not edit
CLAUDE.md).
