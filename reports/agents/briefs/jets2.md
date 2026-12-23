# Brief: the Air Regiment's jets at the helicopters' fidelity (agent jets2)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all
of it binds), then `reports/agents/jets.md` (how the jets were made and the worked figures) and
`reports/agents/airnavy.md` (how the helicopters were redrawn last round: the kit you are to use), then the research:
`docs/1967/jets.md`.

- Branch: `agent/jets2`. Preview port: 4345. Scratch: the path the lead gives you.
- Your ground: the jets as drawn (`src/gull/view/jetModels.ts`, `jetsView.ts`), the studio's subjects for them
  (`src/studio/subjects.ts`) and their tests (`tests/gull/jetsSkin.test.ts`, `jetsLights.test.ts`, and new ones).
  You may add to `src/gull/view/heliKit.ts` and `skin.ts`, never change what the helicopters get from them
  (`tests/gull/helicopters.test.ts` passes before and after, and the helicopters' pictures do not change). The
  game's side of the jets (`src/gull/game/jets.ts`, `jetsPlay.ts`) is not yours: see "Nothing of the game moves".
  The ground under the roads is agent `hollows`'s; Files 5 and 6 are agent `sitting5`'s.
- Decision numbers: yours are D222 to D225.

## Why

The owner, 23 December (O-85, O-86), word for word:

> Please improve the fidelity of the helicopter (note that the star beneath it appears to be floating) and of the
> Russian military ships on the river.

The helicopters and the vessels were redrawn for that and are live. The jets were not asked for by name, but they
fly past the same helicopters and are now the plainest military thing in the sky: "a handful of shapes (a body of
revolution, flat panels), flat-shaded" (the file's own header), about 1,100 triangles each, a ten-sided tube for a
fuselage and a flat plate for a wing. The lead found two faults in them on 23 December and cured both in a small
way (`docs/screenshots/jets-paint/`, `tests/gull/jetsSkin.test.ts`):

- the stars and numbers were flat shapes held off the skin (a number 12 to 15 cm out from a round nose); they are
  now cut into the skin with `paint` (`skin.ts`);
- every body of revolution in `jetModels.ts` is wound with its faces to its axis, so with one face drawn the
  fuselage's near wall was missing and the far side's number was read backwards through the aircraft. The jets'
  material now draws both faces (`jetMaterial`, `jetsView.ts`), which is a patch, not a cure.

Your job is the cure and the fidelity: the three aircraft drawn as themselves, as the helicopters now are.

## What to build, in this order

Stop after a whole numbered item, verified and pushed, and say which are not built. Before and after pictures of
every item from the same eyes, on both presets.

1. **A skin that is whole and faces out.** Build the aircraft on the helicopters' kit (`Airframe`,
   `src/gull/view/heliKit.ts`: stations along the length, smooth normals where the skin curves and hard edges where
   it does not, gloss by vertex) or on your own addition to it, wound to face outward everywhere, so that one face
   drawn is enough. Then the material goes back to one face and `tests/gull/jetsSkin.test.ts` says so (its last
   test but one tells you where). Hold it with a test that casts from outside at every part: no ray from outside
   meets a back face first.
2. **The three aircraft as themselves.** Research first (allowed hosts only, `en.wikipedia.org` in the main; read
   for what each thing is, copy no text, plan or picture; say what is from memory). The types are the three of
   `docs/1967/jets.md` (`JET_TYPES`, `src/gull/game/jets.ts`: the delta fighter with the nose cone, the big swept
   fighter-bomber, the old swept fighter). For each: the fuselage's real sections along its length (the intake's
   lip and the shock cone or the splitter in it, the area rule where there is one, the spine, the jet pipe with its
   petals and a dark throat one can see into from astern); wings with an aerofoil's thickness, a leading and a
   trailing edge, fences, flaps and ailerons as drawn lines, the tip's shape; the tailplane and the fin with the
   rudder's line and the fin's cap; the canopy with its frames and a pilot as a plain dark figure in a white
   helmet behind it (no face, nobody real); the undercarriage's doors as lines on the belly (the wheels are up:
   these aircraft are passing at 110 m/s); drop tanks on pylons where the type carried them; the pitot boom; gun
   ports and their soot, the jet pipe's soot; aerials. Keep the paint: natural metal (it may gain panels of
   slightly different metal and the dark anti-glare panel before the windscreen), the red stars outlined in white
   on the wings above and below and on the fin, a two-digit red number on each side of the nose. No unit's badge,
   no slogan, nothing of a real unit, no real person's name.
   - **Every marking is paint** (`paint`, `starPatches`, `numberPatches`, `skin.ts`), cut into the skin, as the
     lead's patch has it and as `tests/gull/jetsSkin.test.ts` holds it. Panel lines and soot are laid over or mixed
     as the helicopters' are (`LAID`, a patch's `mix`).
   - **Natural metal shines.** The rule is in CLAUDE.md ("A matt surface takes no mirror of the sky",
     `src/gull/view/finish.ts`, `tests/gull/finish.test.ts`): polished aluminium is under 0.55 in roughness, soot
     and the anti-glare panel are matt, glass shines. A tone darker than paint, so that they read against a pale
     sky from across the harbour (review 4, U-10, kept in `jetMaterial`'s comment): look at one against the sky at
     300 m and at 600 m before you call a metal right.
3. **The view** (`jetsView.ts`). The exhaust's trail, the feathers, the landing lamp and the navigation lights stay
   as they are and stay where the new models put the jet pipe, the nose leg's lamp and the wingtips: `navLights`
   and the lamp's and the trail's places are read from the model's own figures, not written twice
   (`tests/gull/jetsLights.test.ts` in hand). A plain shape beyond a distance you measure (a `THREE.LOD` or the
   helicopters' `HELI_FAR_M` way), whose silhouette is the near one's: these aircraft are seen for most of a pass
   from 200 to 800 m. If time is left: heat shimmer is NOT wanted (reduced motion, and a software renderer); a
   faint glow in the jet pipe after dark is, if it costs one small draw and nothing flashes.
4. **The studio's sheets.** Each type on the studio's turntable (`src/studio/subjects.ts`), as the helicopters are,
   so that the next review can look at them.

## Nothing of the game moves

- `JET_TYPES` (`src/gull/game/jets.ts`: each type's length and span) is what a strike is measured by (the driver's
  own swept test, `tests/gull/jets.test.ts`, which flies every slot against the real town with 10 m clear) and
  what `JetsPlay` reads. Change no figure there. The drawn aircraft stays inside its type's length and span, and a
  new test holds the drawn nose, tail and tips to them within a few centimetres.
- The jets are in the bake's `SKIP` (`src/gull/view/heightCapture.ts`): nothing of them is solid, and no bake is
  wanted. Do not run one.
- `tests/gull/jets.test.ts`, `jetsFiles.test.ts`, `jetsLights.test.ts`, `helicopters.test.ts`, `finish.test.ts`
  pass before and after.

## The cost

At most three aircraft are about at once, for some twenty seconds, in free flight and Files 1, 3 and 4. A near
model of up to 7,000 triangles an aircraft and a plain one of about today's 1,100 beyond the distance you choose;
one draw for the body and one for the glass, or say why more. The `budget` suite's views have no jets in them, so
its tables will not show your cost: give the triangles and the draws an aircraft in your report, held by a test's
cap, and run the `budget` suite once at the end on both presets to show that nothing else moved (no cap of that
suite is raised).

## How to see one

The jets come by the file's timetable, so force a pass. In the page (`g = window.__gull.game`, frozen, in free
flight): `d = g.mission.world.movers.driver('jets'); d.nextAt = Infinity; f = d.begin({ t: 0, emit() {} })` begins a
pass; step the game (`g.step(1 / 60)`) until `d.movers[0].pose.n` is under 520 (the lead is then off the
Embankment); `f.aircraft[i].type.id` says which type each is (call `begin` again, after `d.flight = undefined;
d.flights.length = 0`, until the types you want come up); then put the free camera a few metres off the pose
(`g.view.freeCamera(eye, target)`; the model's frame is nose towards −z, right +x, up +y, turned by the pose's
heading). The lead's pictures of 23 December were taken this way and are in `docs/screenshots/jets-paint/`. Pictures
near to (each type from the front quarter at 15 m, from each side at 8 m, from above and from below), and far (at
300 m and 600 m against the sky and against the hill), on both presets.

## What must not be broken

- The shader rule (look at a picture after any shader edit; the browser suites fail on "program not valid").
- Reduced motion: nothing new flashes or flickers.
- No real unit's badge, no real person, no brand, no slogan. The satire is of bureaucracy, never of Russians as
  people.
- No new dependency. Free tools and assets only.

## Hand back

As `dec14.md` says: `reports/agents/jets2.md` (what changed, interfaces, how verified with numbers, the triangle
and draw counts before and after for each type near and far, the budget's two tables, what is left, what of the
research is from memory, and "For the owner" with one plain question each), a row for this round in
`reports/backlog.md` (the lead will number it; four columns), your decisions D222 to D225, before-and-after
pictures in `docs/screenshots/jets2/` on both presets, and CLAUDE.md notes for any rule the next agent must know
(the jets' paragraph there says today that the material draws both faces: bring it up to date). Merge `origin/main`
before handing back, push, and hand back without waiting for CI.
