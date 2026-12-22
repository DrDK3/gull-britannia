# Brief: the ground at a gull's eye (agent groundeye)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, the sources you may fetch, how to
verify and hand back: all of it binds), then in `reports/backlog.md` the rows W-15, X-15, Y-10, X-8, E-19 and E-20
and decision D97, then `reports/agents/ground7.md`, `reports/agents/surfaces.md`, `reports/agents/ground.md` and
`reports/agents/streets.md` (how the ground, the roads and the quays are painted here, and what each pass left),
and the eighth review's section 1.2, "Going home: five addresses"
(`reports/reviews/fresh-eyes-2026-12-17-eighth.md`; its pictures are in `docs/screenshots/review-8/`, its cameras
in `tools/review8/`). The sixth review's pictures for W-15 are `c_people_embankment_5m`, `u05_sandquay_yard_eye`
and `k04_along_platform` (`tools/review6/`): retake each picture you mean to mend before you touch anything.

- Branch: `agent/groundeye`. Preview port: 4313. Scratch: the path the lead gives you.
- Your ground: what is drawn underfoot and how it is painted (`src/render/ground67/`, `src/render/green/ground.ts`,
  `src/render/roads.ts`, `src/render/layout67/ground.ts`, the quays' and pavements' materials) and the tests of
  those. No rule of play, no radio line, no HUD, no sound: agent `pushback` has the people's answers and Files 1
  and 4.
- Decision numbers: yours are D167 to D170.

## The owner's words that govern

> "Graphics are poor at the moment ... this game really needs to be a best-in-class experience"
>
> "it is critical that this is identified as 1967 Dartmouth"
>
> "Please check every road in the game for graphic fidelity"

## Why

The gull walks. In every file the player stands on a quay, a pavement, a platform or a yard with the camera a
metre off the ground, and there the town still reads as today: plain grey paving with no courses, flags and setts
that all run north whatever the quay does, clean kerbs, puddles the blue of the sky on a dry day, and two pubs that
stand in sheets of bare tarmac. The roads' tar and lines were mended on 16 December (X-15); the rest of the ground
was not.

## What to mend, loudest first

For each: your own pictures from the gull's eye on its feet (0.35 m) and from 1.8 m, on both presets, before and
after, at the same camera; the record where the mend is a question of what was there in June 1967 (the sheets
through `tools/kingswear/sheet.py`, the list entries, `docs/1967/`).

1. **Paving, quays and yards at eye level** (W-15's rest, E-20). Stone flags, granite setts and kerbs laid in
   courses that follow each quay, slip and pavement (not the compass), with joints, wear in the walked line, a
   gutter's darker run, iron covers and gratings as paint, oil under where cars stand, rope and tar stains on the
   working quays, weed at a wall's foot; a puddle only where the ground's own rule puts water, dull and grey under
   a dry sky (roughness says whether it shines: `installFinish`, `src/gull/view/finish.ts`). Take Dartmouth's
   Embankments and the Quay, Bayard's Cove, the Boat Float's quays, Kingswear's platform and Square, Sandquay's
   yard and the Lower Ferry's slips. All of it is paint in the ground's and the roads' shaders: nothing stands,
   nothing is solid, no height moves, so there is no bake. It must hold up from 0.35 m and must not shimmer or
   crawl from the air (fade detail to its mean with distance, as the slates do), and it must not cost the frame:
   say a fixed view's frame time before and after on both presets (`?debug`, the same camera, a mean of several
   frames), and keep the `budget` suite as it is.
2. **The Floating Bridge Inn's apron and the New Ground by the George & Dragon** (Y-10, X-8). First the record:
   what the sheets of about 1904 and 1960 show round the inn at (−269, 957) and north of the market at about
   (−400, 530). Then paint the open ground as that (a setted slip, a gravelled or cindered yard, a grass verge),
   with none of today's painted islands or bays, so that neither house stands in a lorry park. Decision D97
   stands: the second carriageway of Mayor's Avenue stays a driven road (taking it out re-deals the traffic, the
   parked cars and the tank's round), so mend what lies between and beside the roads. A repaint for looks alone
   goes in the picture as drawn (`drapeDrawn`), so that no tree moves; `drape1967`'s `AREAS` moves trees and is a
   bake: do not use it. Nothing new is parked or stood there.
3. **St Saviour's from the lane** (the eighth review, section 1.2). At 1.8 m in the churchyard its walls are grey
   render and it "reads as a church, not as St Saviour's". Find what its walls are in the record
   (`docs/1967/churches.md`, its list entry) and paint them so. Its roofs carry Files 1 and 2's perches and its
   tower File 3's sergeant: change no height and nothing solid.
4. **The Lower Ferry's slip from the road** (the same section: the reviewer's camera missed it twice). Take the
   picture a townsperson would take, from the road at 1.8 m looking down the slip, on both presets, and mend what
   it shows of the ground.
5. **Small lettering** (E-19), if there is time: bus blinds and number plates that can be read at the distance a
   gull passes them, as lettering of the period (no trade names, no real operators' names).

## The rules of this ground

- Drawing only. If a mend needs a height, a solid or a tree to move, stop, say so in your report and leave it:
  agent `pushback` and the lead are working on this tree at the same time and nobody is baking this round.
- A shader that does not compile draws nothing and only warns: look at a picture after every shader edit. GLSL
  ES 3 reserves ordinary words (`patch`, `sample`, `filter`, `input`, `output`, `common`, `active`).
- A matt surface takes no mirror of the sky: stone, tar, cinders and earth at roughness 0.85 or more.
- No brand or trade names, no real people's names, no modern road markings (no yellow lines, no box junctions).
- One browser on the machine at a time, waited for by process name as `dec14.md` says; iterate at `W=640 H=360`;
  the report's pictures at 1280×720 go in `docs/screenshots/groundeye/` as JPEGs of 200 KB or less.
- Run `npm run typecheck`, `npm run lint`, the tests of what you touched after each item
  (`tests/fabric/`, `tests/gull/finish.test.ts`, `grassOver.test.ts`), and before you hand back `npm run build`
  and the `budget` and `layout` browser suites (`npm run e2e -- --only budget`).

## Hand back

`reports/agents/groundeye.md`: item by item what was found in the record and what was painted, the before and
after pictures by name, the frame times, what was left and why, and decisions D167 to D170 with your
recommendation for each.
