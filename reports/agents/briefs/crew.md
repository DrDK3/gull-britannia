# Brief: the steam ferries need crew (agent crew)

Read `CLAUDE.md` in full, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand
back: all of it binds; its list of the owner's requests is history), then this brief and what it names.

- Branch: `agent/crew`. Preview port: 4345. Scratch: the path the lead gives you.
- Decisions you take for the owner: D403 to D407. Build what you recommend and record each as open.
- You bake nothing and commit nothing under `public/geo/`. See "The bake": it decides how you build.

## Why

The owner, 26 December 2026, in their own words:

> The steam ferries need crew

PS Duke of Devonshire makes her round of the harbour with her paddles turning and her funnel smoking and not a soul
aboard: nobody on the bridge, nobody at a rope, no passengers on a "cultural excursion" (`src/gull/game/steamer.ts`,
`src/gull/view/steamerView.ts`, `buildSteamer` in `src/gull/view/m5props.ts`, `steamer1967` in
`src/render/afloat/paddlers1967.ts`: read all four, and CLAUDE.md's "PS Duke of Devonshire is one ship in two
files"). The other working vessels of the river have a figure or two each, put in long ago and standing like posts
(`addPerson`, `src/render/traffic.ts`, from `bakedPerson`, `src/render/crew.ts`): one on the Higher Ferry
(`floatingBridge1967.ts`), two on the Lower Ferry's float and tug (`lowerFerry1967.ts`), four on the passenger ferry
(`gilbert1967.ts`), two on the river boats (`riverboats1967.ts`). Which vessel the owner means by "steam ferries" is
not said; the lead reads it as the paddle steamer first and every ferry after her, and you do them in that order.

## What to do, in this order (a commit for each; push after each)

1. **The census.** Every vessel that moves or works on the river, who is aboard today and where, with a picture of
   each from 15 m and from 80 m on Balanced, before. A table in your report.
2. **PS Duke of Devonshire under way.** Research first, briefly (`docs/1967/`, `research_notes/`,
   `www.kingswearcastle.org`, `paddlesteamers.org` and `en.wikipedia.org` are allowed from this machine: one request
   at a time, a generic client name, nothing copied): who worked a Dart paddler and where each stood. Then, as the
   research has it; the lead's guess is:
   - the master on the bridge between the paddle boxes, a hand on the telegraph or the wheel, who looks where she is
     going and turns to look astern when she backs out past the ferry;
   - the mate or a deckhand forward with a heaving line when she leaves and comes back to her buoy, coiling down under
     way;
   - the engineer at the engine-room skylight or in its door, wiping his hands; a stoker up for air now and then;
   - the purser at the gangway with a ticket rack;
   - passengers for a "cultural excursion": a dozen to twenty on the fore and after decks and the saloon roof's seats,
     townspeople in summer clothes of 1967 and a few of the garrison off duty, sitting, leaning on the rail, pointing
     at the cruiser, one holding a hat on; fewer on the last round of the day;
   - and under the garrison a ship has a political officer: one man in a greatcoat on the after deck with a clipboard,
     counting the passengers, who is never right. No line of text is needed for him.
   Dress: a master's reefer jacket and cap, a deckhand's jersey, boiler suits below; nothing with a real company's
   badge or name.
   **They are alive**: weight shifts, heads turn to the gull when it comes within 15 m, a passenger points, the
   deckhand walks his length of deck and back. Under reduced motion they stand.
   **In File 5 and at her buoy she is as the file has her**: read `src/gull/game/m5.ts` and File 5's own people
   aboard before you add anyone there, and add nobody that a File 5 flight, perch, sight line or the congregation on
   her box tops would meet. Where she lies laid up in other files (the scenery's lying vessel), a watchman at most.
3. **The Higher Ferry** (the floating bridge): a ferryman at each prow's chain to drop and lift the ramp and wave the
   cars on and off, the man in her control cabin, a collector walking the lanes with a ticket machine and a satchel.
   She is File 5's ground (`src/gull/game/m5ferry.ts`, Kulik's ladder): the same rule as the steamer's.
4. **The Lower Ferry**: the tug's skipper at his wheel in the wheelhouse door, a deckhand on the float who handles
   the ramp and the tow rope when the tug changes ends, the collector.
5. **The passenger ferry and the river boats** (the Dittisham launch, the Totnes boat): a skipper at the wheel, a
   boy with the bow rope, passengers who sit; the ones there today brought up to the rest.
6. **If time is left**: a watch on deck for the garrison's patrol vessels and picket boat (a sentry, a signalman), a
   man in a dinghy sculling out to a mooring.

## How they are built

- **Figures of the street's quality, not posts.** Look at how the street's people are drawn
  (`src/render/population.ts`, the people's shader and `src/render/gait.ts`, `src/render/sitting.ts`), how the
  castle's and the folk band's people were given life (`src/gull/game/castleFolk.ts`, `folkBand.ts` and their views)
  and what `bakedPerson` gives, and choose the cheapest way to a figure that passes beside the street's at 10 m. Say
  which you chose and why. A figure that walks keeps pace with the deck it walks on.
- **Drawn from the game's poses.** Where each figure stands and what it is doing is a function of the vessel's own
  state in `src/gull/game/` (her mover's pose, her timetable's phase: leaving, under way, turning, berthing,
  alongside) and the mission's clock, deterministic, the same on both presets; the view only draws it between steps.
  Nothing reads the wall clock or `Math.random`.
- **Crew are not solid and are in nobody's measured shape.** A vessel's shape is measured from her drawn model by
  `tools/movers-shapes.ts` into `src/gull/game/moverShapes.json`, and the lying vessels' by the bake: a figure built
  into a hull's model would become a post in her solids, and the bake's lists would change. So the figures are a
  group of their own beside the hull's (as her wash and smoke are), named so that the shapes' tool and the bake
  leave it out. After your work `npx tsx tools/movers-shapes.ts` must change nothing in `moverShapes.json`
  (`tests/gull/moverShapes.test.ts`), and the lead's trial bake must change no cell and no list. The gull may land on
  a deck among them: a figure within 0.6 m of where the gull stands steps back or leans away, and one in the place
  the landing assist chooses is passed through by its look (they are not movers, so nothing else is needed; if you
  find a reason to make them movers, say why first in your report and add the kind to `ALIVE_KINDS`).
- **No file is changed.** No figure hides anything from a guard, draws an eye, speaks, or stands on a perch, a
  marker's standing place or a thing a file names. Every file's pilot passes as before (`tests/gull/m5pilot.ts`
  above all, `m5.test.ts`, `strangerFinishes5.test.ts`, `m4pilot`, `m6pilot`, `m6end`).
- **What it may cost.** One instanced mesh for all crews, or the street's own, and **no new shader program at the
  title** (the `gate` suite holds Smooth's title to 56 programs with 55 used, and to 7,730,000 vertices). The
  `budget` suite caps draw calls and triangles at fixed views and File 6's opening on Balanced has about 50,000
  triangles to spare: far figures are few triangles, and beyond 250 m a crew is not drawn. Measure both suites before
  and after and put the figures in your report. Raise no cap.

## Rules for every commit

- Game logic in `src/gull/game/` is deterministic and DOM-free.
- No real person, firm or brand is named or drawn; the jokes are about paperwork and rank, never about Russians as
  people. The garrison's men are human, a bit bored, fond of tea: a mug on the bridge is right.
- Free tools only: every figure is made in code here.
- Vendored code (`src/render`, `src/sim`, `src/app`) is changed only where it must be, each change marked
  `// Gull Britannia:`.
- Type check, lint, your tests and the ones your change touches, each alone, before every push; a picture after
  every change to what is drawn, on Balanced and on Smooth, once on Ultra and once at night (a lamp on the bridge is
  hers already; add no light).

## Verify and hand back

- `tests/gull/crew.test.ts`: every vessel's crew by the plan; each figure's feet on her deck as drawn through a
  whole round (leaving, turning, berthing) and inside her rails; nobody in the funnel, a paddle box, a mast or
  another figure; the same on both presets and from the same seed; File 5's ship as File 5 had her; the measured
  shapes unchanged.
- `moverShapes`, `solids`, `afloat`, `steamer` (find its test), `m5`, `m5pilot`, `strangerFinishes5`, `m4pilot`,
  `m6pilot`, `m6end`, `jets`, `helicopters`, `medals`, `photographs`.
- `npm run e2e -- --only budget` and `--only gate`, before and after.
- Pictures in `docs/screenshots/crew/`: before and after for every vessel at 15 m and 80 m, the steamer leaving her
  buoy and turning off the town, the Higher Ferry loading, the Lower Ferry's tug changing ends, Smooth, Ultra, night.
- `reports/agents/crew.md` as `dec14.md` sets out, with the census, who stands where on each vessel and why (what is
  read, what is guessed), the cost, the paragraph for `CLAUDE.md` at its foot, and D403 to D407.

If time runs short: the paddle steamer and the two car ferries, alive and verified, are worth more than every vessel
begun.
