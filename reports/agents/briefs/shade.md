# Brief: shade, cliffs and one blank house (agent shade)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all
of it binds), then the ninth review, `reports/reviews/fresh-eyes-2026-12-23-ninth.md` (its section on the look), its
rows Z-16 and Z-20 in `reports/backlog.md`, then `reports/agents/groundeye.md`, `reports/agents/green3.md` and
`reports/agents/waterside.md` (how the ground's paint, the woods and the shore are made here: copy the shape).

- Branch: `agent/shade`. Preview port: 4337. Scratch: the path the lead gives you.
- Your ground: the ground's and the woods' shaders and paint (`src/render/green/`, `src/render/ground67/`,
  `src/render/trees.ts`), the coast's rocks and cliffs (`src/render/coast*.ts` and what draws the cliff under
  Dartmouth Castle), the lighting's shade terms (`src/gull/view/finish.ts`), Royal Avenue Gardens' paving mask and
  the Newcomen engine house (`src/render/landmarks.ts`, `src/render/landmarks67/`), and the tests of all of them.
  Kingswear and Warfleet are other agents' (`kingswear7`, `warfleet`); the play, the prompts and the cameras are
  agent `ninth`'s.
- Decision numbers: yours are D199 to D203.

## Why

The ninth review flew every hillside and found the look holds up at a gull's eye in the streets and fails in three
places a stranger sees in the first minutes of free flight: the wooded ground in shade is nearly black, the cliff
under the castle is a chequer of yellow, green and pink facets, and beside the bandstand a landmark is a blank
grey block with slivers of paving loose in the grass round it.

## Already done by the lead: do not redo

On `lead/small22`: Z-4 (the tar's crown term), Z-5 (the far sea is a ring: `FAR_SEA_FROM_M`), Z-6 (the sight cone),
Z-15 (the castle's lead). Pictures in `docs/screenshots/review-9/lead_*.jpg`.

## What to build, in this order

Stop after a whole numbered item, verified and pushed, and say which are not built.

1. **Wooded ground in shade is not black (Z-16).** The review's eyes: `h8_00_battery_from_sea` ((620, −760, 14)
   looking to (540, −690, 18)) and `g3_petrox_perch`; the lead's own picture from (545, −628, 34) looking to
   (527, −650, 22) (`lead_z15_castle_leads_*.jpg`) shows it under the castle on both presets. Find which term makes
   it (the canopy's shade on the ground, the shadow map, the hemisphere's ground colour, the picture's own dark
   pixels) by taking each away in turn, and lift only that: leaf litter under trees in shade is a dark brown-green
   one can still read a path across, not black. No tree may come or go and no colour of the sunlit ground may move
   (`tests/green/`), and Kingswear's grassed-over roofs keep their match (`tests/gull/grassOver.test.ts`).
2. **The castle's cliff is rock, not a chequer (Z-16).** The same eyes. Neighbouring facets take colours too far
   apart (yellow, green and pink side by side). Bring the facets of one cliff to one family of colour, with weed
   and wet low down as the quay walls have it; the rocks' shader gives a facet seen edge on a normal that looks at
   the eye (E-29's cure, `CLAUDE.md` history in the backlog): keep it. If the cliff's shape must change it is a
   bake with File 6's and File 8's flights in hand: prefer colour.
3. **The Newcomen engine house and its paving (Z-20).** At (−361, 471) in Royal Avenue Gardens: landmark
   `newcomen-engine` is drawn as a blank grey block under slate (its `win: WIN.tall` shows no window: it faces no
   street), and pale slivers of paving lie loose in the grass beside it (`y9_memorial_engine`,
   `z_newcomen_shards`). Research first what the house of 1963 looked like (allowed hosts only; read for what each
   thing is, copy nothing; say what is an estimate), then draw its windows and door on the walls that had them
   (drawing only where you can: a change to its walls or roof is a bake), and take the slivers out of the paving
   mask (`RAG_PAVING` and the Gardens' plan: a new pavement goes into it, a stray one comes out; no bed may move:
   `tests/green/placeGreen.test.ts`).
4. **If time is left.** The quay stone's pattern is loud close to (the Embankment's wall from 3 m:
   `m1b_embankment_wall`), and the water over the dredged berth at Dartmouth station is browner than the river
   beside it (`reports/agents/waterside.md`, "what is left"). One at a time, each with a before and an after.

## What must not be broken

- The budget suite's caps (File 6's opening on Balanced is at 98.4 per cent of its triangles), the shader rule (look
  at a picture after any shader edit; the browser suites fail on "program not valid"), matt surfaces
  (`tests/gull/finish.test.ts`), the trees' and the ground's tests (`tests/green/`), the facade and landmark tests.
- Anything solid changed is a trial bake by you (`npm run bake:diff`, not committed) and a bake by the lead.

## Hand back

As `dec14.md` says: `reports/agents/shade.md` (what changed, interfaces, how verified with numbers, what is left, and
"For the owner" with one plain question each), the Z rows in `reports/backlog.md` brought up to date (four columns),
your decisions D199 to D203, before-and-after pictures in `docs/screenshots/shade/` on both presets from the eyes
above, and CLAUDE.md notes for any rule the next agent must know. Merge `origin/main` before handing back, and push.
