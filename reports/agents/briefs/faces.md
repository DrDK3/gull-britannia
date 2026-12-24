# Brief: the people at the standard of the machines (agent faces)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all
of it binds), then the tenth review, `reports/reviews/fresh-eyes-2026-12-23-tenth.md` (§2, the fidelity audit: its
table's rows for the street's people, the named cast, the lookouts and crews; its "worst twelve", numbers 2 and 3),
with its sheets in `docs/screenshots/review-10/` (`s_01_faces_named` to `s_07_folk_doing`, `s_38_hands_and_heads`, `m07_street_dog`, `c04`, `c09`, `c10`, `c12_lookout`, `c14_ferry_queue`).

- **The tenth review is a draft on another agent's branch, not on yours.** Read it with
  `git fetch origin agent/critic10`, then `git show FETCH_HEAD:reports/reviews/fresh-eyes-2026-12-23-tenth.md`, and a
  sheet with `git show FETCH_HEAD:docs/screenshots/review-10/<name>.jpg > <your scratch>/<name>.jpg`
  (`git ls-tree --name-only FETCH_HEAD docs/screenshots/review-10/` lists them). Never merge that branch; what this
  brief quotes from it is what binds.
- The branch you start from has agent `shine`'s work, which is not on `main` yet: on Balanced and Ultra a standard
  material now mirrors the sky and glints by its roughness, as on Smooth (CLAUDE.md, the paragraph on the shine).
  Look at your work on all of Smooth, Balanced and, once, Ultra.
- Branch: `agent/faces`. Preview port: 4353. Scratch: the path the lead gives you.
- Your ground: the street's people as drawn (`src/render/people.ts`; the looks, the options and the three shapes a
  person has by distance), the named cast as drawn (`src/gull/view/figures.ts`), their studio pages
  (`src/render/period/studio.ts` on `wheels.html`, `src/studio/castSheet.ts` on `cast.html`, `src/studio/subjects.ts`)
  and their tests. What people do, where they stand and how they walk is NOT yours: `src/render/population.ts`,
  `src/render/period/crowd.ts`, `src/render/gait.ts`, `src/render/sitting.ts`, everything under `src/gull/game/`.
  Things held in a hand (`src/render/period/crowdProps.ts`) and the street's dog are agent `things`'s.
- Decision numbers: yours are D230 to D233.

## Why

The owner asked three times in two days for more fidelity, each time of one thing (the helicopters and the Russian
ships, 23 December, O-85 and O-86; "Please impropve the graphic fidelity of the Daschund", O-87), and each was
redrawn. The tenth review then looked at every model a player comes within 15 m of, against those. Its line:

> the machines are at the standard, the people are not, and the small things in the middle of the screen are the
> worst. The eye goes from an Mi-4 with two men behind glass to a soldier whose tie is a card hung in front of his
> chest.

There are some 1,290 people in the street and a player meets one every minute; File 1's sentry and clerk are looked
at through a scope. This round is the people.

## What to build, in this order

Stop after a whole numbered item, verified and pushed, and say which are not built. Before and after pictures of
every item from the same eyes (the review's own eyes where it has them), on both presets.

1. **The street's people, near to** (`personPartsGeometry` with `fine`, the near shape of 2,700 to 3,200
   triangles). What the review saw, each to be cured in the shape itself and not by hanging more on it:
   - the shirt front and tie are a card proud of the chest (`src/render/people.ts`, about line 186), and the breast
     pockets the same: paint them into the trunk's skin (colour by vertex on a trunk with enough rings to carry a
     collar's V and a tie's blade), or model them as part of the surface; nothing stands off the body;
   - the garrison's side cap is a box with the hair through it; a pushed-back cap hangs behind the head; hair is a
     hemisphere that cuts the ears: a head with a skull's shape, hair as the skull's own surface with a hairline,
     ears clear of it, and each hat fitted to that skull (the flat cap, the headscarf, the beret, the side cap, the
     peaked cap, whatever the looks' options are today: keep every option);
   - ball shoulders: a shoulder that is the trunk's own corner, the arm leaving it without a ball or a gap, in
     every act (`ACT`: walk the list, the answers to a gull included: wave, throw, kick, point, salute, shield, the
     lookout's glasses);
   - hands with a thumb's side, shoes with a heel, a skirt's or a coat's hem that is a closed edge.
   The middle shape (about 500 to 700 triangles) and the far one (108) keep their silhouettes in step with the near
   one: a person must not change shape as the gull comes in. Change them only where the near one's outline moved.
2. **The named cast** (`figures.ts`, 32 looks of 1,780 to 2,980 triangles). What the review saw: block noses and
   disc eyes; puffed shoulders that stand off the trunk; a band of bare skin between sleeve and cuff; zigzag hems
   and hair; rifle slings as straight bars off the chest; medals as tiles. Cure each. A face a scope can rest on:
   a nose with a bridge, brows, eyes set in sockets (no whites showing as discs), a mouth as a line; ears. Nobody
   is a caricature and nobody is a real person; a guard is human, a bit bored, fond of tea. Ribbons lie on the
   tunic; a sling follows the body from shoulder to hip; a cuff meets its sleeve.
3. **The lookouts, patrols and battery crews** wear the street's bodies: check each on its own ground after item 1
   (St Saviour's tower, a patrol in Duke Street, a battery's crew at its klaxon) and mend what item 1 did not.
4. **The studio's sheets** kept current, so that the next review can look: every look and option, standing,
   walking, sitting in both seats, and each answer to a gull.

## What binds you (read these paragraphs of CLAUDE.md twice)

- "A person walks by the ground covered, and the walk is worked once a person a frame, not in the shader." The
  people's program has sixteen attribute slots and uses fifteen; a vertex's part, role and option are one attribute
  (`aKind`). You may not add an attribute, and you may not add work per vertex to the shader (a software renderer
  pays for it: the walk was moved out of the shader for that). New detail is geometry and colour by vertex.
- The joints are where the shader turns them: the elbow at 1.1 m and the ankle at 0.07 m of the standing figure
  (`LEG`, `PERSON`), the hips, knees and shoulders as `people.ts` has them. A new shape is cut at the same joints,
  or sleeves tear at the elbow. `tests/gull/gait.test.ts` holds the walk; look at a walker, a runner and each
  answer in the studio at several phases.
- "A deckchair and the person in it are drawn from one side view" (`src/render/sitting.ts`,
  `tests/gull/sitting.test.ts`): the sitter's bottom, back, head, knees, feet and hands are held to the chair. A
  new trunk or thigh keeps them.
- People dissolve beside the camera (`dissolveBesideCamera`, `PEOPLE_WHOLE_M`): keep it.
- The same people on both presets: nothing you do may depend on the preset, and nothing changes who stands where
  (`tests/gull/peopleTown.test.ts`, `townsfolk.test.ts`, `people.test.ts` pass untouched).
- People are movers, never baked. No bake is wanted. Do not run one.
- "A shader that does not compile fails silently": look at a picture after any shader edit.
- "A matt surface takes no mirror of the sky" (`src/gull/view/finish.ts`): cloth, skin and hair are matt; a cap's
  peak, a boot and a button may shine a little.

## The cost

The review's table: every budget view is under its cap and the room is small (40,000 triangles at the Lower Ferry
on Performance; 150,000 at File 6's opening on Balanced). The near shape is drawn for the few people close to the
camera; say how many at once in the worst view you can find (the Embankment at midday in File 1, the market, the
bandstand), and pay for the cure there. Targets: a near person of at most 4,500 triangles (3,200 today), the middle
and far shapes no heavier than today, a cast figure of at most 4,500 (2,980 today). No new draw call a look. Run the
`budget` suite on both presets at the start and at the end and give both tables; no cap of that suite is raised
without the lead (read `docs/perf/budget-after.md` first).

## Hand back

As `dec14.md` says: `reports/agents/faces.md` (what changed, interfaces, how verified with numbers, the triangle
counts before and after for each shape and each cast look, the budget's two tables, what is left, and "For the
owner" with one plain question each), a row for this round in `reports/backlog.md` (the lead will number it; four
columns), your decisions D230 to D233, before-and-after pictures in `docs/screenshots/faces/` on both presets, and
CLAUDE.md notes for any rule the next agent must know. Merge `origin/main` before handing back, push, and hand back
without waiting for CI.
