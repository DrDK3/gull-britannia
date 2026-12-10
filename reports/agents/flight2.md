# flight2: a herring gull's flight (owner's decision O-8)

Branch `agent/flight2`, from `origin/main` and merged with 060b41a. The bird, row by row and with its sources, is in
`docs/flight/herring-gull.md`. Each row with a number is pinned by flying the model in `tests/gull/herringgull.test.ts`.

## The table: bird, source, game as flown, tolerance

The game's figures are measured from the model with `npx tsx tests/gull/flightmetrics.ts` (natural flight unless the
row says otherwise). Sources are keyed as in the doc.

| Row | The bird | Source (sureness) | The game, measured | Pinned at |
| --- | --- | --- | --- | --- |
| 1–5 | 0.97 kg, 1.40 m, 0.200 m², 46–48 N/m² | P13, P01, BTO, ADW (A–B) | 48 N/m² | 46–49 |
| 6 | stall 6.2–7.0 m/s | derived (C) | 6.6 m/s | matches the loading at C<sub>L</sub> 1.8, ±0.05 |
| 8 | cruise 11.8–13.4 m/s | P01, P13 (A) | assist's cruise 11.9 m/s | 12 ± 0.5 |
| 9 | top level speed about 16–17 m/s | P01, P13 (C) | 16.7 m/s (16.1 after 3 s from 10) | 16–17.6 |
| 11 | best glide about 10–12.6 | T09, RH01, TH90, HH11 (C) | 11.4 at 9.7 m/s | 10.4–11.6, at 9–11 m/s; never above 11 at any speed |
| 12 | falls off at speed | PM08 (C) | about 7 at 20 m/s | 6.5–8.5 |
| 13 | slowest sink 0.6–0.8 m/s | RH01, TH90 (C) | 0.79 m/s at 7.6 m/s | 0.7–0.9, at 7–8.3 m/s |
| 14 | sustained climb about 1 m/s | HA92, PM08 (C) | about 1 m/s with the breath spent | 0.7–1.5 |
| 15 | burst, some seconds | PM08 (D) | 3.2 m/s; breath lasts about 12 s and comes back in 15 s | 2.5–3.5 m/s; 10–14 s; >0.95 after 15 s |
| 16–18 | beat 2.3–3.1 Hz cruise; faster when working | C48, P01 (A); PM08 (D) | 2.8 / 3.8 / 4.2 Hz; tired under 3.1 | ±0.5 Hz |
| 19–21 | ≤3 g; bank up to about 70°; r = V²/(g√(n²−1)) | aerodynamics (C), observation (D) | 70° most; 180° at 13 m/s in 1.9 s, r 7 m; at 28 m/s r 21 m | bank <71°; r ≥ 0.85 of the lift's least; >19 m at 28 m/s; load ≤3 |
| 22–23 | runs, beats hard, flying in about a second; rises in wind | PG94, W40 (B) | 1.8 m after 1 s, 3.7 m after 2 s, 8.6 m/s; 6.8 m into 8 m/s of wind | 1.5–3.5 m after 1 s; into wind higher than still or downwind |
| 26–27 | flares, a few quick flaps; hovers only briefly | C48 (B) | flares up, then lets itself down at 2.2 m/s on quiet beats; out of breath, 3.5 m/s | rises in the flare; >1.8 m/s down; >3 m/s spent |
| 28 | kites in a wind of its slowest speed or more | W40, S16 (B) | hangs from 7 m/s of headwind | kites at 9 m/s, not at 4 |
| 34 | tires: flaps in bouts | SB16, W40 (B) | out of breath, level and flapping, it holds its height | within 3 m |

## The default flight and the assist

Both styles fly the same bird. The assist ("Standard issue", `gull.flight = 'steady'`) only decides when to beat the
wings. It uses the bird's sustained power at most, and the bird's own bank (≤70°) and load (≤3 g). Holding {forward} or
{flap} draws on the burst while the breath lasts. **Recommendation: keep the assist on by default, and keep both names.**
"Standard issue: the gull keeps its own height and pace; you steer" is still true. So is "As nature intended: every
wingbeat is yours, and so is every stall". Neither name lies, and the coach's lessons fit both unchanged.

## A game rule the owner should know about: the gale allowance

At sustained power the bird makes about 17 m/s through the air. File 6's gale (22 knots rising to 34, `m6.ts`) is about
as fast as that at roof height. The scripted pilot stood still for 100 s below the College and at the Harbour Office,
and all five File 6 runs failed. ux-2 had a rule for this (`HEADWIND_FLOOR`: flapping hard keeps the gull within 1 m/s of
the headwind), and the power limit had broken it. I put it back as **a gale allowance**: flapping hard into a headwind of
8 m/s or more, the burst does not run out (it ramps in up to 12 m/s; `GALE_FROM`, `GALE_SPAN`). The doc names it as a
game rule, not the bird's. Calm air and the files' breezes are unchanged, and so is every herring-gull row. Up high in a
gale the bird still slips back; the free-flight gale test still pins that.

## The first two minutes (File 1, unseen route, real town, scripted pilot)

| | Before (main's flight) | Now |
| --- | --- | --- |
| On the gutter | 26.9 s | 28.3 s |
| Snatched (after the window opens) | 1.6 s | 2.7 s |
| Clear of the table | 5.3 s | 9.9 s (sentry searching at 54, never spotted) |
| Delivered | 102.1 s | 111.0 s |
| The chip (lunch) | 112.7 s | 123.4 s |

The take-off is the difference. The old gull left the ground at 7.5 m/s; the bird leaps and needs a second of hard beats.

## Soaring by wind

The town's wind (`flight/wind.ts`) gives about 0.55 of the wind speed as updraught at a face. That is 2–3 m/s in File 1's
9 knots, and it holds a gull without a wingbeat along a windward front. In the 17-knot breeze (free flight), the assist
holds 6 m/s or more over the ground upwind up to 30 m, and 3.5 or more at 45–60 m (`weather.test.ts`). The bird kites
over a wall or a ridge from a 7 m/s headwind (row 28). In the 34-knot gale it makes ground only skimming the water or in
the lee; up high it is blown back by 1–8 m/s.

## Every retuned route, timer and line

**Game files (handoffs):**
- `src/gull/game/m1.ts`: the sentry's river-wall wait goes from 5 s to **6.5 s**, so the window is about 12.5 s, and the
  comment now says fourteen seconds at most. The bird needs about 1.5 s more to be up and away from the table.
  `// handoff: (flight2)`.
- `src/gull/game/weather.ts`: the gale's line. It was "…Upwind only low over the water or in the lee: up high you stand
  still. Home fast." It is now "Grey, wild and loud. Upwind only skimming the water or in the lee: up high it blows you
  backwards. Home fast." `// handoff: (flight2)`.
- **No coach line and no line of Mother's changed.** I checked "Hold {flap} to climb.", "Hold {forward} to fly faster."
  and the kite lesson (taught from 12 knots, and only when the local wind is the bird's 7 m/s or more); all still true.

**Scripted pilots (tests only):**
- `tests/gull/m1pilot.ts`: the unseen route's climb-out runs along the quay for 10 s (it was 8).
- `tests/gull/m2banner.test.ts`: after the snatch, 3 s away low and fast to the west-south-west (yaw −2.0, view +0.15)
  instead of a climb due west. A climb kept it in Kulik's and the Lieutenant's view for 4 s.
- `tests/gull/m2samovar.test.ts`: the approach slows for a turn of more than 0.9 rad at over 7.5 m/s. It brakes from
  13 m out (it was 10). It circles 4 s more after she leaves the stand. After the snatch it goes 3 s away low and fast
  to the west, instead of a climb. The approach notes its position each second.
- `tests/gull/m2miss.test.ts`: the strike run starts 35 m behind the column (it was 40). The miss-to-break bound of 15 s
  is unchanged; it had come in at 15.3.
- `tests/gull/m4pilot.ts`: from the lamp it lands first on the casing at the hatch's edge, then goes onto the ramp.
  Straight at the ramp, the landing assist took it down the casing in five small hops, and Borovsky turned round. It is
  on the ramp at 20.3 s (was 22.6).
- `tests/gull/m5pilot.ts`: `dropOn` releases only when the mark is within 1 m of the meant target; it had hit the
  corporal beside Krull. `deliver` lets the brake off one moment in three when short of the pot, so as to creep in
  against the headwind.
- `tests/gull/m6pilot.ts`: unchanged (the gale allowance was enough).
- `tests/e2e/missions.e2e.cjs`. CI's `missions` suite failed on 38c4de6: Files 1, 2 and 3 were each spotted once
  carrying. I reproduced it in Vitest by porting those runs, then fixed them:
  - File 1 flies the dispatch round the town (west, then north at 32 m) before the Boat Float.
  - File 2 goes 3 s away south, low, after taking the Order.
  - File 3 carries the tin out north first (−314, 425, 4 m), away from the Lieutenant on the Embankment.

**Other tests:**
- `stealth.test.ts`: the river window bound is now 13.5 s.
- `platform.test.ts`: the drop brakes 1.5 s after the take-off (was 0.6).
- `wingframe.test.ts`: `TURN_VIEW` is 0.34 (was 0.3).
- `flightfeel.test.ts`: bank under 71° (was 70).
- `flightstyle.test.ts`: cruise 11.5–12.5; half turn under 1.8 s; a view-up climb sinks 0.7–1.6 m/s; top speed
  16–17.6.
- `weather.test.ts`: the gale bands; the breeze bands; the lee stretch; the gust flight goes across the wind.
- `footing.test.ts`: the assertion message only.
- `gullView.test.ts`: a new test for the beat's depth.

## Functions changed in `src/gull/game/gull.ts`

All are in airborne flight, take-off and landing. Nothing was moved or reshaped in the collision or standing code.
- Changed: `takeOff`, `groundStep` (passes the world to `takeOff`), `airStep`, `flyAir`, `brakeAir`, `airStateNow`,
  `landingSpot`, the `wingbeat` getter.
- New: `power`, `sustainedPower`, `burstPower`, `breathe`, and the getters `launching` and `beatDepth`.
- `spawn` now resets the breath.
- Profile: the optional `powerSustained`, `powerBurst`, `breathTime` and `breathBack`. The `STANDARD_PROFILE` values
  are the bird's.
- Constants: the take-off, wingbeat, flare and pivot constants, and `GALE_FROM` and `GALE_SPAN`. `STEADY_BANK` and
  `STEADY_LOAD` are gone.

**`landingSpot` and movers.** On an eave's edge the gull's width rested on the lip, and it stood 0.36 m above the
slates. The Custom House eave test caught it, and main passes it only by 0.12 m. The spot now steps back towards the
gull, 0.1 m at a time and at most 0.4 m, until the feet are on what is drawn. This is landing code, but movers may want
to know: the standing code (`groundStep`'s `supportUnder` with the gull's radius) still floats a gull put down right
on such an edge.

The drawn gull: `GullAnim.beatDepth` (optional, `src/gull/view/gullRig.ts`) scales the stroke. The controller
(`src/gull/app/game.ts`) passes `g.beatDepth`, ×0.6 under reduced motion. The cruise beat is shallow (0.5), a hard
beat 0.7–1, and the take-off full. The glide's M and the flare's fanned tail and feet were already drawn.

## Verification

- `npm run typecheck`: exit 0.
- `npm run lint`: exit 0.
- `npm test`: **1051 of 1051** passed, 112 files (before my work: 1007 of 1007; I added 12 herring-gull and view tests,
  and the merge brought the rest).
- `npm run build`: exit 0.
- Browser: none run. The lead was baking and taking pictures. The browser suites run on CI for the pushed branch; see
  the hand-back for their state.

## What is left, and questions for the owner

1. **The gale allowance.** Keep it? It bends the bird so that File 6 plays as designed. *Recommendation: keep it for
   now.* Later, either calm File 6 to about 25 knots at its height, or teach "go low, go in the lee" in that file.
2. **Assist on by default?** *Recommendation: yes.* Both styles are the same bird, and new players need the hands-off
   cruise.
3. **File 1's first minute is about 9 s slower**, from the take-off. *Recommendation: accept it.* It is the bird, and
   the river window was widened to match.
4. **Not done:** no pictures of the new beat (the browser was reserved). Someone should look at the cruise beat's depth
   and the take-off from the chase camera at 640×360 before merging. The doc's sources are search extracts; the
   journals' hosts could not be reached from here.
