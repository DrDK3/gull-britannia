# Brief: glass you can see through (agent windscreen)

Read `CLAUDE.md` in full ("A car is known by its shape, and the garrison's motor transport stands by a fixed plan",
"A car's body is lofted from its side profile, and its dirt is a vertex's colour", "A model's detail is drawing;
what is solid is the model as it was measured", "A moored boat, a carriage and the four plain vehicles each have a
near model that nothing measures", "A rear lamp is on something, as drawn", "A wall's age, a roof's and a pane's
image come from one tile and one file", "A matt surface takes no mirror of the sky", "A ferry's deck draws only who
is aboard", "A person is a skin, and what they wear is in it" and "A shader that does not compile fails silently"
bind every line you write), then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand
back: all of it binds; its list of the owner's requests is history), then `reports/agents/coachwork.md`,
`motors.md` and `wheels.md` (how the fleet came to be drawn as it is), `reports/agents/patina.md` (a house's pane
that mirrors by angle: the same law is yours), `reports/agents/trifles.md` (its "left" list) and
`reports/agents/portrait.md` (how people are drawn close to, and what Ultra's occlusion pass asks of a material),
`docs/1967/wheels.md`, and the code: `src/render/period/vehicles.ts`, `geom.ts` (`PALETTE`, `ROLE_FINISH`,
`mergeParts`, the fleet's material), `loft.ts`, `street.ts`, `src/render/population.ts` (where the fleet is drawn
and its near and far models are chosen), `src/render/patina.ts` (`paneLight`, `paneFresnel`),
`src/gull/view/solidShapes.ts`, `tools/movers-shapes.ts`, `src/render/bodyShape.ts`, `src/render/deckLoad.ts`,
`wheels.html`, and the tests `tests/gull/motors.test.ts`, `moverShapes.test.ts`, `solids.test.ts`,
`finish.test.ts`. Then this brief.

- Branch: `agent/windscreen`. Preview port: the one the lead gives you. Scratch: the path the lead gives you.
- Decisions you take for the owner: D548 to D552. Build what you recommend and record each as open.
- The owner's words, 28 December: **"Please improve graphics for car windows."** And, standing since 26 December:
  "Achieve the highest possible graphical fidelity within the capabilities of available free development
  technologies and practical target hardware. The graphical ambition should be comparable to a modern, premium
  independent game. Prioritise photorealistic and cinematic presentation." Earlier, of the fleet (15 December):
  "Please improve cars and lorries (colours and models) so players can recognise models from the era".

## Why you are here

Every pane of every road vehicle is one flat colour: `glass: 0x2b3944` in the fleet's palette, a dark blue-grey
with a shine on it (`ROLE_FINISH.glass`). There is nothing behind it and nobody in it. A car of 1967 is mostly
glasshouse, and the game is seen from a gull: over the Embankment's aprons and the New Ground that is rows of
black-topped boxes, and a car that drives past has no driver. The last sitting on small things wrote it down and
left it: "A car is a block of dark glass: nobody sits in one that is parked or driven."

What glass on a car looks like from outside, by day, and what you are to get:

1. **Steeply, you see in.** Seats, the wheel, a parcel shelf, somebody's head and shoulders, the far side's
   windows and the street beyond them.
2. **At a glancing angle it mirrors the sky**, pale, and the sun finds it as a glint that travels along the screen
   as the car turns. A house's pane in this game has done so since `patina` (`paneFresnel`): a car's pane obeys
   the same law from the same table of light, or the two will not sit in one picture.
3. **It is thin and it is framed.** Rubbers, a bright surround where the model had one, quarter-lights, pillars
   with a thickness, a screen with a rake and a curve. It is not the top half of a box.
4. **It is clear.** Glass of 1967 was not tinted: seen through, it darkens what is behind it a little and no more.
5. **By night it is black with the lamps in it**, and nobody is seen inside.

## Order of work

1. **Look first.** Pictures of the fleet as it is, before a line is changed, at eyes you keep for the "after": a
   car park from a gull's height (the North Embankment's apron, the New Ground), a kerb at 3 m and at a walking
   gull's eye level, a car driving past and one driving at the eye, the Higher Ferry's queue, a lorry and a van, the
   three buses (their rows of windows are most of what they are), the garrison's lorries at Dartmouth station, a ferry's deck with cars on it; at noon,
   in the evening with the sun low on the screens, at night, wet; on Balanced, Smooth and Ultra. Write down, in
   order, what gives the glass away.
2. **Decide how a pane is drawn, by measurement, and record it (a decision).** The choices: real transparency over
   a modelled inside; an opaque pane whose shader shows an inside worked from the car's own frame; or the near
   model cut out with a real inside behind a pane drawn last, and the far model painted to the same mean tone so
   that nothing changes as a car crosses from one to the other. What binds the choice:
   - **A new shader program at the title on Smooth is not to be had** (the `gate` suite: 53 of 56 used), and the
     fleet is drawn instanced in very few draws: keep it so, and say what each draw and each triangle more buys.
   - Transparent things are sorted and overdrawn, and this machine and a telephone both pay for every pixel
     twice: if you take transparency, say where and why, and keep it to the near model.
   - Ultra's occlusion pass draws with its own material: what you cut away or see through there must not shade
     the ground for what is not there (`drawNormalsWith`, `src/render/occlusion.ts`, or `userData.noAO`).
   - The water's mirror and the shadow maps draw the fleet too: an inside need cast no shadow and need not be in
     the mirror.
3. **The inside, on the near model only.** Seats by the car (a bench or two front seats, the back seat), the wheel
   on its column on the right for a British car and on the left for the garrison's, the top of the dash, the
   parcel shelf, the door tops; trim in a colour of the period by the car's own number (red, tan, grey, blue,
   green), never the paint's. A lorry's and a van's cab the same; a bus's rows of seats. All of it inside the
   measured shape and marked as drawing (`Part.use`), so that **no measured shape changes** and nothing is baked.
4. **Somebody in it.** A car that drives has a driver, hands on the wheel, and now and then a passenger or a
   child in the back, by the vehicle's own number, the same on both presets. A parked car is empty, mostly; a car
   in a ferry's queue has somebody waiting in it; one of the garrison's lorries has its driver asleep under his
   cap. Build a seated figure from the people's own kit (`src/render/bodyShape.ts`, read and not changed: another
   agent, `manner`, is at work on how people move, and owns `gait.ts`, `idle.ts` and `people.ts`) as still
   geometry in the car's own draw: at a car window's distance it needs a head, a hat or hair, shoulders, arms and
   a coat's colour, and no more. Nobody is a real person; a driver is not solid and answers no gull.
5. **The frame of the glass.** Rubbers and surrounds, quarter-lights, the mirror, wipers at rest and the two arcs
   they have wiped in the dust (the fleet has dirt already: read how), a sun visor's edge. No badge, no maker's
   name, no real plate, no sticker with words.
6. **The glass's own light.** The sky's mirror by angle from the one table of light (`skylight.ts`), the sun's
   glint, the lamps by night (`src/gull/view/lamplight.ts`), rain if the weather has it. Nothing may flash under reduced
   motion; a glint that moves because the car moves is not a flash.
7. **Every road vehicle, both forms.** Cars, vans, lorries, the bus, the garrison's four types, the fixed plans
   (the New Ground, the ferries' queues, the garrison's motors), the ferries' decks (`DeckLoad`), and File 5's
   staff car, which is drawn in the fleet's material (`src/gull/view/m5props.ts`). The far model keeps its
   triangles: what changes there is tone.
8. **If the same work serves, and only then:** the open wheelhouses of the river's boats have no glass at all
   (decision D484 said so and left it), and a carriage's saloon window is an opening near to and paint far off.
   Say in your report what your pane would do for each; build neither unless the cars are finished, pictured and
   pushed.

## What you must not change

- **No measured shape** (`tools/movers-shapes.ts` leaves `src/gull/game/moverShapes.json` as it is;
  `tests/gull/moverShapes.test.ts` and `solids.test.ts` pass), **no car's place, model or paint** (`motors.test.ts`
  holds the catalogue and the draws as they were), nothing under `src/gull/game/`. You bake nothing; the lead's
  trial bake after you must change no cell and no list. If a shape must change, stop and say so.
- **The frame's caps.** The `budget` suite caps draw calls and triangles at fixed views and the `gate` suite the
  title: measure both before your first change and after your last, add a view over a car park if none holds one,
  and raise no cap without the figures and the reason in your report. Give the count of triangles a near car has
  before and after, and how many near cars a frame can hold.
- **Other agents' ground:** `manner` (people's movement: `src/render/gait.ts`, `idle.ts`, `people.ts`,
  `population.ts`'s stepping of people) and `goods` (Kingswear's yard and its trains: `src/gull/game/trains.ts`,
  `src/render/landmarks67/kingswearYard.ts`, the trains' models). Where you must touch `population.ts` for the
  fleet's drawing, keep to the fleet's lines and say so.

## What to hand back

`reports/agents/windscreen.md`: what gave the glass away, ranked; how a pane is drawn now and why, with what each
choice cost; before-and-after pairs at the same eyes on Balanced, Smooth and Ultra, at noon, evening, night and
wet, with one set from a gull's height over a car park and one at a kerb (in `docs/screenshots/windscreen/`,
JPEG, small); what a frame costs, taken as `reports/backlog.md` row C-23 says (the build before and yours turn
about in one sitting, four readings a frame); the `budget` and `gate` suites before and after; a test of your own
(`tests/gull/carGlass.test.ts`: every road vehicle's near model has an inside within its measured shape, a wheel
on the right side for its country, a driver in every vehicle that drives, triangles under a cap you name, and the
far model's glass within a tone of the near one's mean); what is left, in the order a player would notice it;
your decisions D548 to D552 as open rows for the lead; every `// handoff:`; and at the foot a paragraph for
`CLAUDE.md`.

If time runs short: the saloon cars' glass and a driver in every moving car, pictured and pushed, are worth more
than every type half done.
