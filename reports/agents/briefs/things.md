# Brief: the small things in the middle of the screen (agent things)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all
of it binds), then the tenth review, `reports/reviews/fresh-eyes-2026-12-23-tenth.md` (§2, the fidelity audit: the
table's rows for the things in the beak, the street's dog, hand things, market stalls, street furniture and File
7's craft; its "worst twelve", numbers 4, 5, 8, 9 and 12), with its sheets in `docs/screenshots/review-10/`
(`s_08_items`, `s_09_items_top`, `s_18_props_m7`, `s_19_dog`, `s_35_furniture`, `s_36_things`, `m05_whaler_file7` to `m09_band`).
`src/gull/view/dachshund.ts` is the worked example of the standard: how Comrade Coco was redrawn last round, with
lofted skins and colour by vertex.

- **The tenth review is a draft on another agent's branch, not on yours.** Read it with
  `git fetch origin agent/critic10`, then `git show FETCH_HEAD:reports/reviews/fresh-eyes-2026-12-23-tenth.md`, and a
  sheet with `git show FETCH_HEAD:docs/screenshots/review-10/<name>.jpg > <your scratch>/<name>.jpg`
  (`git ls-tree --name-only FETCH_HEAD docs/screenshots/review-10/` lists them). Never merge that branch; what this
  brief quotes from it is what binds.
- The branch you start from has agent `shine`'s work, which is not on `main` yet: on Balanced and Ultra a standard
  material now mirrors the sky and glints by its roughness, as on Smooth (CLAUDE.md, the paragraph on the shine).
  Look at your work on all of Smooth, Balanced and, once, Ultra.
- Branch: `agent/things`. Preview port: 4355. Scratch: the path the lead gives you.
- Your ground: what the gull carries, as drawn (`buildItem`, `src/gull/view/missionView.ts`; give the items a file
  of their own, `src/gull/view/items.ts` or the like, and leave `missionView.ts` calling it); the street's dog and
  what a person holds (`src/render/period/crowdProps.ts`, `heldProps.ts`, `bandProps.ts`); the market's stalls and
  their goods (`src/render/landmarks67/market.ts`: the trestle stalls only, not the building); the street's
  furniture (`src/render/period/furniture.ts`: the kiosk, the pillar box, the bench, the bin, the placard); File
  7's lighter, whaler and painting stage (`src/gull/view/m7props.ts`); their studio subjects and tests. The people
  themselves are agent `faces`'s; the cars, the moored boats and the carriages are not in this round.
- Decision numbers: yours are D234 to D237.

## Why

The owner asked three times in two days for more fidelity, each time of one thing (the helicopters and the Russian
ships, O-85 and O-86; "Please impropve the graphic fidelity of the Daschund", O-87), and each was redrawn. The tenth
review then looked at every model a player comes within 15 m of, against those:

> the machines are at the standard, the people are not, and the small things in the middle of the screen are the
> worst.

A thing in the beak is a metre from the camera for half of every file, and it is a cone of 12 triangles.

## What to build, in this order

Stop after a whole numbered item, verified and pushed, and say which are not built. Before and after pictures of
every item from the same eyes, on both presets.

1. **What is in the beak** (`ItemKind`, `src/gull/game/items.ts`; every kind `buildItem` draws). The review's
   count: a fish head is a cone (12 triangles), a tin 24, a sandwich 36, a film 40, a chip 44, a dossier 48; the
   mackerel, the pasty, the sugar and the bun are the standard to reach. Each thing drawn as itself at 100 to 600
   triangles, with the detail that tells what it is at a metre: a fish head with an eye, a gill plate and a cut
   neck; a chip with a fried edge; a crust that is torn; a tin with a rolled rim and a printed band (no brand, no
   real maker's name: nothing on it but a band and a number); a dispatch with a flap, a seal and a ribbon that
   lies on it; a dossier whose pages show at its edge and whose string is tied; a flimsy that droops; a sheet
   that curls; the wheel with teeth one can count; the crab with legs that reach the ground; chips in a page that
   is folded, not boxed. Everything keeps its size and its grip: `GRIP_AHEAD` and the pose in the beak
   (`missionView.ts`) are measured from these shapes, and a thing must sit in the beak as it does today, lie on a
   table and on the ground without sinking or floating (look at each: in the beak in flight and on foot, on File
   1's table, on a roof).
2. **The street's dog** (`crowdProps.ts`, 144 triangles of boxes, beside the new Coco): a small terrier or a
   mongrel of 600 to 1,000 triangles, standing on a lead, by the same means as Coco but not her (she is a
   character; this is somebody's dog). It is drawn many times: a plain shape for distance if the count wants it.
3. **What a hand holds** (the basket that is one box sunk in the skirt, the case, the cup, the cone, the rod and
   bucket, the band's instruments: the bayan is "a black brick"): each as itself, held clear of the body. The
   holder's hand is where `heldProps.ts` puts it: do not move the hands.
4. **The market's stalls** ("the goods are three coloured boxes on a board"): produce one can name on a June
   market day in Devon (crates of new potatoes, cabbages, strawberries in punnets, flowers in buckets, crabs on a
   slab, eggs, bread), scales, a cash tin, awnings that sag. Nothing solid changes: the stalls' solids are as they
   are, and no bake is wanted (if you find a stall's goods are baked, say so and leave their outline alone).
5. **The street's furniture**: the kiosk's and the placards' lettering is black blocks (letters a player can read,
   in the game's voice; ask nothing of the owner: take the words from what is already painted elsewhere in the
   town, `src/render/dressing/texts.ts`); the pillar box with its cap, aperture and plate (no royal cipher: the
   occupation has painted it out, or leave the plate blank); the bench with slats that have ends; the bin with a
   rim. **These are solid by plan and by bake**: keep every outline and height exactly (the bench is solid and
   placed by the people's plan; a post is a post), change the drawing only, and show with `npm run bake:diff`
   that a trial bake changes nothing; do not commit a bake.
6. **File 7's craft** (the lighter is two boxes of 428 triangles with one green block for cargo; the whaler 676,
   two thwarts touching nothing; the stage 172): the whole file is flown between them. A lighter with a sheer,
   coamings, bollards, fenders and stores one can tell apart under a lashed tarpaulin; a whaler with her thwarts
   on risings, stretchers, a rudder and a painter to the boom. **Their solids are the mission's**
   (`src/gull/game/m7.ts`): the drawn craft stay inside them and every deck a gull stands on is where the solid
   has it (`tests/gull/m7*.test.ts` in hand; `tests/gull/photographs.test.ts` too).
6. **What still hangs in the air, by measure.** `reports/agents/briefs/loose.md` is the review's own measure run
   on this branch (pieces more than 5 cm from the rest of a model): yours in it are File 2's lectern (its emblem
   stands off its face), File 3's ledge, the Wendy's two fenders, the halt's open treads, the pavilion's two small
   pieces, the paddle steamer's three and the whaler's thwarts. Look at each before mending (a flag on a halyard is
   in such a list too) and hold what you mend with `looseClusters` (`tests/gull/looseParts.ts`; the vehicles' test
   in `tests/gull/craft.test.ts` is the worked example). The paddle steamer is one ship in two files and a lying
   vessel in the others: a change to what is solid of her is a bake, so mend her as drawn only.

## What binds you

- Nothing of the game moves: no solid, no item's size, no perch. `src/gull/game/` is not yours.
- No brand, no trade name, no real person's name, on anything.
- "A matt surface takes no mirror of the sky" (`src/gull/view/finish.ts`): a tin, brass and glass shine; paper,
  bread, fish skin a little; wood, cloth and fur not at all.
- A mesh a thing: one draw for a thing in the beak, as today. The street's dog and the hand things are instanced
  with the people's props: keep their draw counts.
- The shader rule (look at a picture after any shader edit).

## The cost

The review's table: every budget view is under its cap and the room is small (40,000 triangles at the Lower Ferry
on Performance; 150,000 at File 6's opening on Balanced). The things in the beak are one or two at a time and cost
nothing that matters. The dog, the hand things, the stalls and the furniture are many: give a count of each in the
worst view and its cost before you draw, keep a plain shape for distance where there is one today, and run the
`budget` suite on both presets at the start and the end (both tables in your report). No cap is raised without the
lead (read `docs/perf/budget-after.md` first).

## Hand back

As `dec14.md` says: `reports/agents/things.md` (what changed, interfaces, how verified with numbers, the triangle
counts before and after for each thing, the budget's two tables, what is left, and "For the owner" with one plain
question each), a row for this round in `reports/backlog.md` (the lead will number it; four columns), your
decisions D234 to D237, before-and-after pictures in `docs/screenshots/things/` on both presets, and CLAUDE.md
notes for any rule the next agent must know. Merge `origin/main` before handing back, push, and hand back without
waiting for CI.
