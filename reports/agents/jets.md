# Agent "jets": the Air Regiment's low passes down the Dart

Branch `agent/jets`. The owner (11 December 2026): "random Russian jets from the era flying down the river on a low
pass - this introduces the risk of bird strikes. Keep the humour, but introduce it as a risk for the gulls." Later
the same day: "a strike should count as a rung". Research: `docs/1967/jets.md`. Backlog row O-10.

## What a stranger sees, hears and risks

At an unexpected moment, a few minutes into free flight or into Files 1, 3 or 4, the following happens.

1. **The warning, twelve seconds out.**
   - A rumble with a thin whine comes from up-river, in four swells, each louder than the last. It is captioned
     "Jets coming down the river".
   - The watch plate at the top of the screen says **"Jets up-river: go low · 12 s"** and counts down
     (`*_warning_plate.jpg`).
   - The gulls wheeling over the water drop to a few metres above it. "When the flock goes low, go low."
   - The first time in a file, Mother says so (`*_flock_warning.jpg`, `*_flock_low.jpg`).
   - Where no flock is about (free flight has none of its own), three of the harbour's gulls are wheeling 60 m ahead
     of Scrumpy, over the water, and go low with the rest.
2. **The pass.**
   - One, two or three aircraft come down the river at about 40 m above the water and 400 km/h, banking through the
     bends (`*_type_*.jpg`, `*_pair_*.jpg`).
   - The roar is captioned "Jets roar overhead", then "Jets going away to sea".
   - The plate says **"Jets passing: stay low"** until three seconds after they are by.
   - A wingman is always a little late and a little low. A three has an odd one out of another type.
   - The lead waggles his wings as he comes abreast of the College.
   - Now and then a gull that has not noticed is bowled over in a puff of feathers. It flies off over the hill
     complaining, and is back on its round a minute later.
3. **The risk.**
   - **A gull in an aircraft's way is struck** (`*_after_strike.jpg`, `*_after_strike_away.jpg`). It tumbles, drops
     what it carries and loses its breath, in a burst of feathers. The sound is a thump, two coughs from the engine,
     and feathers.
   - The aircraft smokes and climbs away home.
   - The alert ladder goes up one rung. A toast says "BIRD STRIKE: Form AV-17 raised. A gull is named in it".
   - Mother speaks. Six seconds later the Anti-Gull Section's notice follows: "gulls are responsible for keeping clear
     of aircraft".
   - **A gull near the line is caught in the wash** (`*_after_wash.jpg`). It is shoved aside and down and rolled,
     loses some height, and keeps what it carries. It is not an incident.
4. **The way out.**
   - Fly under 15 m above the water.
   - Or be on your feet: on a roof, on the ground, or afloat. Then nothing touches the gull; at most its feathers are
     ruffled.
   - Or keep 25 m to either side of the line the aircraft fly. At the cruise that is about two seconds' flying.
5. **The review.** It says one of these:
   - how many passes there were and that the operative kept low; or
   - how often it was blown about; or
   - that it was struck, "and the aircraft came off worse, and has said so on Form AV-17"; or
   - why no aircraft flew in this file.

Pictures, 960×540, both presets: `docs/screenshots/jets/` (`bal_` balanced, `?quality=high`; `perf_` performance,
the default here):

| Picture | What it shows |
| --- | --- |
| `type_mig21`, `type_mig17`, `type_su7` | Each type close up, from 22 m off its left side and a little above, with Dartmouth's waterfront behind |
| `pair_embankment` | A pair of Su-7s from the South Embankment, eye height, over the Kingswear woods (24° lens) |
| `pair_roof` | The pair from a roof on the Dartmouth side (30° lens) |
| `pair_air` | The pair from 30 m above and to the side: echelon, wingman late |
| `warning_plate` | The plate, twelve seconds out, the gull at 11 m over the moorings |
| `flock_warning` | Mother's warning in flight, six seconds out; the status line "flying with the gulls" |
| `flock_low` | The harbour's gulls skimming the water ahead of the pass, Scrumpy above them at 11 m |
| `after_strike` | The gull tumbling, the toast, the rung (Suspicious), Mother |
| `after_strike_away` | The struck lead climbing away down the harbour, smoking |
| `after_wash` | The gull righting itself after the wash, Mother's line on the wash, "Alert: calm" |
| `dusk_m4` | A pair at File 4's dusk, against the sunset over the town |

Pictures with the HUD hidden were taken with a fixed camera (`GullScene.freeCamera`). Every pose was reached by
stepping the game with the player's own rules (the pass forced at a chosen moment, as the tests do).

## The aircraft (research against assumptions)

`docs/1967/jets.md` has the sources. Three silhouettes that cannot be confused, in natural metal with red stars and a
red two-digit nose number from the game's own list. No unit's badge and no slogan.

| Game name | Type | Length / span / height (m) | Why |
| --- | --- | --- | --- |
| delta fighter | MiG-21F-13/PF | 14.1 / 7.15 / 4.1 | The front-line fighter of 1967. A tailed delta with a cone in a round nose intake |
| swept fighter-bomber | Su-7B/BKL | 16.8 / 9.31 / 5.0 | The main attack type of the 1960s. Big and long, 60° wings with fences, two belly tanks |
| old swept fighter | MiG-17F | 11.26 / 9.63 / 3.8 | Second line by 1967. Open intake, three fences a wing, tall fin. The odd one out |

**Found:** dimensions, sweep, intakes, fences, tanks and dates for all three types.

**Assumed (a game choice):**
- the height and speed of the pass (a flypast's, not a real attack run's);
- the odd one out of a three being another type;
- no low flying in mist or a gale.

Models: `src/gull/view/jetModels.ts`, built from lathes, panels and fins in code. They have 648, 720 and 730
triangles.

## Path, height, speed, margins (`src/gull/game/jets.ts`)

- **The path.** The flight comes down the valley's middle (`RIVER_PATH`, 22 points) from 3 km up-river at 150 m. It
  passes the harbour at `PASS_H` 44 m ODN and climbs out to sea past the castle.
  - The path is a Catmull-Rom spline resampled every 2 m.
  - The bank comes from the curvature averaged over ±110 m (`atan(v²κ/g)`). It is capped at 60° and rolls at no more
    than 80° a second.
- **Speed.** `PASS_SPEED` 110 m/s.
- **Where each aircraft flies.**
  - The flight's lateral offset is ±28 m and its lift 0 to 8 m.
  - The wingman is 45 to 65 m behind, 26 m right and 3 m low.
  - The odd one is 70 to 90 m behind, 22 to 30 m left and 2 to 4 m low.
- **Margins** (tested over every offset and slot): at least **10 m** clear of every baked cell and scenery solid,
  and at least **25 m** over the terrain beyond the grids. The worst measured were 16.6 m and 28.8 m.
- **Strike.** The plane of an aircraft's middle sweeps past the gull. The gull is struck if it is within the rolled
  cross-section: half the span plus 1.2 m across, and 2.6 m up or down.
- **Wash.** The gull is caught in the wash if it is within 24 m across and 10 m up or down, and was not struck.
  - The lowest aircraft over the water is 30 m and more above it at the springs' high water (4.8 m ODN).
  - So below `SAFE_LOW`, 15 m above the water, nothing reaches the gull. This is tested at high water.
- **Warning.** At least 10 s anywhere in the play area, and at least 18 s anywhere in the town (tested).

## Schedule per file (`JET_POLICY`, drawn from the seed)

The seed is the file's name plus the sortie: every attempt is its own, so a player cannot set a watch by it. The
clock runs only while the file is in play: not in lessons, not at the Ready gate, not in the review.

| File | Aircraft? | First pass | Between passes | At most | Why (as the review says it) |
| --- | --- | --- | --- | --- | --- |
| Free flight | yes | 45–150 s | 150–270 s | no limit | a stranger meets one in 3½ minutes (tested over 40 seeds) |
| File 1 (dawn, Kingswear) | yes | 70–140 s after the lessons | 210–320 s | 2 | |
| File 2 (the parade) | no | | | | "The Air Regiment was not invited to the parade, and has put that in writing." |
| File 3 (St Saviour's) | yes | 60–150 s | 180–300 s | 3 | |
| File 4 (dusk, the stores) | yes | 60–150 s | 180–300 s | 3 | navigation lights show after dark (`dusk_m4`) |
| File 5 (the mist) | no | | | | "Nothing flies low in a river mist, which the Section counts among the mist's virtues." |
| File 6 (the gale) | no | | | | "The Air Regiment does not fly low in a gale. Section G does. This has been noted." |

File 5's own scripted train and hidden `railway` group are untouched; the jets' group is `jets`, and no file hides
it. In Files 2, 5 and 6 the driver is never allowed to begin a pass.

**Acceptance flights.** File 1 (unseen and tea), File 3 (under the wall) and File 4 (with the stores) were each
flown with the first pass forced at 0, 25, 50 and 80 s (`tests/gull/jetsFiles.test.ts`). None was struck, and every
outcome was unchanged. The other m*pilot flights are in files with no passes.

## The rule, and how the game teaches it

**When the flock goes low, go low: under 15 m over the water, or on your feet, and nothing touches you.**

The game teaches it in four ways, so that no one sense is needed:
- by ear: the growing roar, captioned;
- by eye: the plate with its countdown, and the flock dropping;
- by Mother, once a file;
- by the wash, which costs nothing but a fright. Mother calls it a warning: "That was the wash. The next one may be
  the aeroplane. Lower, or on a roof."

The quiet HUD still shows the plate, as it shows a file's own watch cue. There are no passes during lessons.

## What a strike and a wash cost

**A strike:**
- `knockGull` with strength 11: tumble, drop, breath 0, a big puff of feathers;
- one incident on the ladder (`HEAT.strike` 30, one rung);
- at the top rung it is paperwork only (heat capped below `ALERT_TOP`), so **it never ends a file**;
- it never touches a gull on its feet, perched or afloat (a ruffle of feathers instead);
- it does not count as a knock by a guard (`knockGull(…, cap = false)`).

**A wash:**
- a shove of 3.5 to 9 m/s aside and 2 to 6 m/s down;
- 0.9 s of buffet that rolls the gull and carries it down and aside, never lower than 1.5 m over what is under it;
- the gull's steady-flight recovery is reset, so the height is really lost;
- the gull keeps its item, and it is **not** an incident.

## New lines (all in `src/gull/game/story/common.ts`; no Russian words)

Radio (Mother), each under 140 characters:
- `jets.warn` (urgent): "Aircraft coming down the river, Scrumpy. When the flock goes low, go low. Or sit on something. They do not stop for gulls."
- `jets.wash`: "That was the wash. The next one may be the aeroplane. Lower, or on a roof."
- `jets.strike`:
  - "You have struck an aeroplane. The aeroplane came off worse. You will be named in the report."
  - "One gull, one aircraft, one form. The garrison has it in writing now. Keep your head down for a while."
- `jets.strike_again` (urgent): "Again. The Air Regiment is running short of the form. Keep off the river when they come."

Toasts:
- "BIRD STRIKE: Form AV-17 raised. A gull is named in it" (bad)
- "Anti-Gull Section: gulls are responsible for keeping clear of aircraft" (warn)

Plate:
- "Jets up-river: go low · N s"
- "Jets passing: stay low"

Review remarks:
- `jets_strike`: "The operative was struck by an aircraft of the Air Regiment (occasions: n). The aircraft came off worse, and has said so on Form AV-17."
- `jets_wash`: "The operative was blown about by low-flying aircraft (occasions: n). The aircraft did not notice. The Committee did."
- `jets_clear`: "Low-flying aircraft passed (n). The operative kept low, as a gull does, and is in nobody's report."
- `jets_parade`, `jets_mist`, `jets_gale`: as in the table above.

## Sounds (synthesised, `src/gull/app/sound/recipes.ts`; every one captioned)

| Id | What | Caption |
| --- | --- | --- |
| `jet_approach` | Brown rumble and a thin whine, 3.4 s, played four times as it grows (−15, −10, −6, −3 dB) | Jets coming down the river |
| `jet_pass` | Tearing roar dropping in pitch, 3.5 s, the loudest in the game | Jets roar overhead |
| `jet_away` | Rumble fading to sea | Jets going away to sea |
| `jet_wash` | A hard buffet of air | Jet wash |
| `jet_strike` | Thump, two coughs of the engine, feathers | Bird strike |
| `feathers` | Puff of feathers and an indignant call | Feathers fly |

## Drawing, budget and load

`src/gull/view/jetsView.ts` draws:
- one mesh for each aircraft about, posed between steps from the game's poses;
- navigation lights (one set of points, after dark);
- smoke from a struck aircraft (one instanced mesh, laid along its way and aged on the game's clock);
- feathers (one instanced mesh; they fall without fluttering under reduced motion).

When nothing flies, the group is hidden and costs nothing; at the fixed views of the budget suite nothing flies.
Nothing is built or drawn on the loading screen. Nothing reads back from the graphics card.

Cost of a pass, on top of a normal frame:
- in the main view, at most 3 draw calls and 2,100 triangles for the aircraft;
- plus the aircraft in the shadow cascades;
- plus at most one call each for lights, smoke and feathers.

Measured with `tools/budget.cjs` against main at c18b1a5 (with the trains), at two fixed views, on both presets:

| View, preset | Main: calls / triangles / programs | This branch |
| --- | --- | --- |
| s05_town_roofs_oblique, balanced | 972 / 8.09 M / 116 | 972 / 8.09 M / 120 |
| s11_trots_midriver, balanced | 939 / 6.67 M / 120 | 939 / 6.67 M / 124 |
| s05_town_roofs_oblique, performance | 421 / 3.50 M / 64 | 421 / 3.50 M / 66 |
| s11_trots_midriver, performance | 474 / 3.19 M / 67 | 474 / 3.19 M / 69 |

Draw calls and triangles do not change. The two to four extra shader programs are the jets' materials, compiled
with the scene; the budget suite does not cap programs. Geometry and texture memory are unchanged to 0.1 MB.

Load to the title screen (`tools/measure-load.cjs`, three runs each, default preset, on a shared machine):

| | Runs (s) | Median (s) |
| --- | --- | --- |
| Main | 14.9, 12.5, 15.1 | 14.9 |
| This branch | 11.3, 15.1, 14.0 | 14.0 |

That is within the machine's noise. Nothing of the jets' is built before the title screen except three empty meshes.

## Tests

- `tests/gull/jets.test.ts`: 34 tests.
  - The schedule: deterministic, the first pass within 3½ minutes over 40 seeds, sizes, wingman and odd one, no pass
    when not allowed, the file policies.
  - The track: clearances, low in the harbour, bank and roll limits, banks into the turn, the warning times.
  - The safe band at high water.
  - A flown strike (head-on, crust lost, breath gone, one rung) and a flown wash (crust kept, height lost).
  - Flown escapes (go low, go aside) from five places, and a control that holds its line and is hit.
  - The flock goes low; a straggler is bowled over and comes back; harbour gulls join where none are about.
  - Never on feet or afloat; one rung and no top-out; the wash is not an incident; the remarks.
- `tests/gull/jetsFiles.test.ts`: 16 tests. Files 1, 3 and 4 flown on the real town with the first pass forced at
  four moments.
- The whole suite after merging main (with the trains): **126 files, 1,170 tests, all passing** (main alone: 124 files, 1,120).

## Handoffs (`// handoff: (jets)`)

- `src/gull/game/movers.ts`: `JetEvent` joins `MoverEvent`.
- `src/gull/game/mission.ts`:
  - `jets` (JetsPlay);
  - `allowed` set before the movers step;
  - jet events passed on;
  - `jets.step`;
  - `knockGull`'s `cap` argument;
  - the remarks.
- `src/gull/game/alert.ts`: `HEAT.strike`.
- `src/gull/game/ambient.ts`: `goLow`, `circling`, `bowl`, and the low/bowled states.
- `src/gull/game/story/common.ts`: the lines and remarks above.
- `src/gull/app/sound/recipes.ts`: the six sounds.
- `src/gull/app/game.ts`:
  - the driver and view added in `addMovers`;
  - the seed in `layMovers`;
  - `jetsView.sync`;
  - the HUD cue (`m.cue() ?? m.jets.cue()`).
- `src/gull/view/heightCapture.ts`: `jets` is never baked.

**No bake is needed.** Nothing fixed moved, and the aircraft are a mover with no deck, so no solids.

## Added by the lead on merging (view only)

The lead's own pictures on both presets showed the aircraft right close to, and pale specks against a pale sky from
across the harbour; head-on at 350 m an aircraft is a dot three pixels wide. Two things were added to
`src/gull/view/jetsView.ts`, neither of which touches play:

- **Exhaust.** Every aircraft trails a thin dark line about 240 m long (the engines of 1967 smoke at full power): one
  instanced mesh of open tubes, 12 triangles a length, a length every 6 m lasting 2.2 s on the game's clock, laid
  along the way the tail came (`*_exhaust_embankment.jpg`, `*_exhaust_going.jpg`, `*_exhaust_kingswear.jpg`).
- **A landing lamp** under each nose, lit for the pass and put out on an aircraft that has met a gull: one set of
  points, drawn at a fixed size, which is what a gull looking up-river sees first (`*_lamps_upriver.jpg`: three
  lights over the far shore, 850 m off).
- The smoke and the exhaust are cleared when a new file begins (the mission's clock starts again; without that, the
  last file's smoke could come back at the same second of the next).

Cost while a flight is about: two more draw calls and at most 1,600 triangles. Nothing while nothing flies.

## What is left

- No camera shake on a pass or a strike. It was deliberately left out for reduced motion and comfort; a small one
  behind the setting would be easy.
- No browser suite plays a pass. The unit tests fly them on the real town, and the pictures were taken in the real
  game.
- Only one flight style was tested for the escapes (steady, the default); natural flight uses the same geometry.
- Kingswear's hill and the College are passed at 44 m and more; nobody has yet asked whether the College would
  complain.

## For the owner (with my recommendations)

1. **File 2 has no flypast.** The parade's strike run is its own climax. *Recommended: keep it so.* A flypast over
   the parade would be the obvious joke, but it would compete with the file's ending.
2. **Files 5 and 6 have none** (mist, gale). *Recommended: keep.*
3. **How hard a strike bites.** One rung (`HEAT.strike` 30), as you asked. It is paperwork at the top rung, so it
   never ends a file. *Recommended: keep.*
4. **How often.** Free flight: the first pass in 45 to 150 s, then every 2½ to 4½ minutes. In a file: at most two or
   three. *Recommended: keep. Say if it should be rarer in the files.*
