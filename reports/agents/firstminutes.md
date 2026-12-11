# firstminutes: the first minutes of play (the fourth review's U-1 to U-8, U-11, U-15, U-17)

Branch `agent/firstminutes`, from `origin/lead/next` (which holds `origin/main` at dff3393). Brief:
`reports/agents/briefs/firstminutes.md`. All in `src/gull/` and `tests/gull/`; no scenery, no bake, nothing under
`public/geo/`. One handoff outside `src/gull/`: `tests/e2e/onboarding.e2e.cjs` clears the message bus by hand and now
tells the mission so (`Mission.radioCleared()`), marked `// handoff: (firstminutes)`.

## What changed, item by item

**U-2, holding {land} never climbs** (`gull.ts`: `LAND_FLARE_M = 1`, `LAND_SINK = 2`). While {land} is held and the
gull is not riding lift, the flare may lift it at most a metre above the lowest it has been since {land} went down;
otherwise it comes down at 2 m/s over the ground. {back} alone keeps its kiting. Kept test `landhold.test.ts`: nine
winds (free flight's calm, breeze and gale; each file's), both styles, town and river, 15 m and 40 m, four bearings.
Before: five winds failed, rising up to 39.9 m and never down. After: worst rise 0.78 m, slowest down 20.3 s.

**U-1, no gull on a head; one fuss, one incident.** The landing assist's look ray passes through people
(`World.raycast(..., through)`, `movers.isAlive`). A cry heard by a soldier is one incident a fuss
(`townsfolkPlay.ts`: `FUSS_S = 20`): his question if the noise made him suspicious, otherwise the shout, not both;
cries within the fuss turn his head and no more (`Guard.glance`). No parade rule. Kept tests: `fuss.test.ts` (a
minute of cries every 2 s beside the sentry: 30 heard, 3 incidents, not ALARMED; the old code was ALARMED in 30 s),
and the heads figure in `firststarts1/2.test.ts`.

**U-7, one answer at a time** (`townsfolk.ts`: `ANSWER_GAP_S = 4`; `townsfolkPlay.ts`: `THIEF_GAP_S = 60`). While one
person is answering the gull, and for 4 s after, the others who notice it look at it and do nothing; a thief comes at
most once a minute and only one at a time. Deterministic, the same on both presets (no new random draws).

**U-6, Tank 217 met** (`tankPatrol.ts`: `EARLY_S = [14, 26]`, `EARLY_LEAD_M = 110`; `garrisonPlay.ts`: `TANK_EARLY`
for File 1 and free flight, `VIEW_M = 110`, `VIEW_HALF = 65°`). In those two the first round sets out 14 to 26 s in,
110 m short of the turn by Dartmouth station, so it comes past the station and along the Embankment in the first
minute. It never moves during a lesson (`TankPatrol.allowed`). "Seen" now means in the player's view: within 110 m,
inside 65° of where the gull is looking, nothing in between. Mother's line waits for a quiet radio
(`Mission.radioQuiet`). Later rounds are as before (D20 stands).

**U-3, the radio rule** (`messages.ts`, `mission.ts`).
- Teaching before colour: colour that goes up in the same moment as a line that teaches steps back behind it.
- Colour waits for the radio to have been quiet 1.5 s (`COLOUR_QUIET_S`), is never said over a lesson's prompt, goes
  stale at 15 s (`COLOUR_STALE_S`, was 20) and is dropped while more than 12 s of reading waits (`RADIO_BACKLOG_S`).
- A line that teaches waits in the mission (`Mission.say`, `RADIO_ROOM_S = 12`) while saying it would leave more than
  12 s of reading waiting, and goes in turn when there is room; one given a `moot` test is let go if it is moot by
  then. Urgent lines and urgent moments never wait; when the file ends everything waiting goes at once.
- Under urgent lines (a sighting, the banner down) the bus makes room: a line they cut off goes first, then the
  oldest normal line. Each stays in the log.
- Files 4, 5 and 6 now speak through `say` (they pushed radio events directly).
- Retimed: File 2's Wing welcome (`m2.wing_intro`, four lines) waits for the first hit of the run instead of coming at
  the roost among the orders; File 2's "Scout it first" is moot once Voronova is tagged.

Kept test `openings.test.ts`: each file's first three minutes by the review's literal stranger (`stranger.ts`, the
coach and the bus stepped as the controller steps them). Worst reading waiting, before and after:

| File | Before | After |
| --- | --- | --- |
| 1 | 13.9 s | 7.7 s |
| 2 | 30.1 s | 11.3 s |
| 3 | 23.8 s | 11.4 s |
| 4 | 18.2 s | 8.7 s |
| 5 | 26.3 s (one teaching line behind colour) | 11.0 s |
| 6 | 15.7 s | 8.3 s |
| Free | 6.1 s | 6.1 s |

**U-4, the plates arrive** (`src/gull/app/arrival.ts`). When File 1's lessons end the plates come in one at a time:
the orders at once, the status at 3 s, the wind at 6 s, the courier's clock at 9.5 s; the existing `gb-arrive` fade,
none under reduced motion (both the media query and the game's own setting). Timed from the step the lessons ended.
A test that skips the lessons by hand (`skipTutorial`, now marking `Mission.lessonsSkipped`) has every plate at once,
so the layout and accessibility suites stage as before. Kept test `arrival.test.ts`.

**U-5, the plan after the tag** (`m1.ts`: `Mission1.prompt`, `backTurned`). Once Borovsky is tagged, while the dispatch
is still to take and nothing nearer is on offer, the prompt says the plan instead of the perch's description, and
changes with his back. Kept test `planprompt.test.ts`. Files 2 to 6: File 2 has no hole (the tag opens a new order,
signal the Wing, with its own marker); File 3's tag shows Voronova's routine clock but the prompt says nothing about
when to go for the tin (same hole, smaller); File 4's Golubev tag likewise (the prompt only speaks once the wheel is
in the beak: "Up the ramp, while Borovsky has his back to the hatch."); File 5 has no tag; File 6's tag is optional
colour. Not fixed outside File 1.

**U-8** (`mission.ts`, `theName`): with the file's own paper in the beak and food near, the prompt says what comes
first and offers nothing. **U-15**: a perch's toast once, and not again for that perch within a minute
(`PERCH_TOAST_S`). **U-11, the alert**: I kept File 6's lockdown, because the story and the file's design are built
on it ("Lockdown from the start", `m6.ts` header; `docs/story/missions/m6.md`), and made it say why: the alert plate
reads "Alert: searching · gulls regarded after dark" from the first second (`AlertLadder.standing`), and Mother's
"They’ve ordered that any gull flying after dark is to be regarded…" now comes straight after her welcome instead
of at the first flight. **U-17**: every file's own hook (its `blurb`) under it on the title, locked or not (on a
short screen only the next file's line shows, as before); the briefing's heading counts the orders ("Four orders").

## The twenty starts of File 1, before and after

The review's probe, kept as `tests/gull/m1starts.ts` (pilot, player's inputs only, 180 s each).

| Figure (20 starts) | Before | After |
| --- | --- | --- |
| Landed on a head by the assist | 60 | 0 |
| Swatted | 39 | 0 |
| Pelted | 74 | 16 |
| Fed | 137 | 29 |
| Food stolen | 78 | 24 |
| Shooed | 26 | 20 |
| Kicked | 0 | 2 |
| Voices | 1,092 | 194 |
| Most voices in any 20 s | 20 | 4 |
| Most deeds in any 20 s | 11 | 3 |
| Tank seen within 150 s | 0 | 18 (first at 50 to 84 s) |
| ALARMED | 0 | 0 |

Answers given, before → after: duck 729 → 101, point 648 → 88, shoo 606 → 79, flee 310 → 23, feed 223 → 44,
throw 212 → 68, ignore 77 → 31, swat 39 → 0, guard 36 → 4, kick 8 → 21, salute 2 → 0, chase 0 → 38. Swat is the answer to a gull on someone's head, which the assist no longer
does; a player who walks onto a head is still swatted. Salute was 2 in twenty before and is 0 now. Free flight: the
tank seen within 150 s in 20 starts of 20 (at 16 to 25 s). Kept tests: `firststarts1.test.ts`, `firststarts2.test.ts`
(per start: perched, no head, at most 4 deeds and 6 voices in 20 s, at most 3 thefts, not ALARMED; per ten starts:
the tank seen in nine at least and every answer in `ANSWERS_STILL` given; free flight 18 of 20 at least).

File 2, the review's stranger: before, the people were heard six times (the ladder's log: three shouts, nine
questions, seven sightings) and the stranger was ALARMED at 38 s; after, the people are heard once, one incident. The stranger is
still ALARMED at 40 s, now from its own sightings (it hovers in front of the stand).

**The tank in the other files.** Files 2, 3, 5 and 6 drive the short round, which turns at about (−251, 630–645) and
never goes south of n ≈ 629; File 4 the long one. It sets out 40 to 90 s in from (−494, 731) as before. With the gull
sitting at the file's start, it came within 110 m only in File 5 (158 to 203 s, ten seeds); not within five minutes
in Files 2, 3, 4 and 6. I did not bring it forward there: File 2's crowd and parade fill the Embankment, File 3 is
about the Boat Float at low water, File 4's evening is about the submarine, and File 6 is the night of the finale.
The owner may want it otherwise (below).

## Every new or changed line the player sees

- Prompt, File 1 after the tag: "He is watching the table. Wait for his back." / "His back is turned. The table is
  yours: go." (`story/m1.ts`, `toasts.planWait`, `toasts.planGo`)
- Prompt, any file, its own paper in the beak beside food: "Beak full: the Inspection Order first." (and "the
  courier’s dispatch", "the tobacco tin", "Annex A", "the cipher wheel", "the microfilm canister", "the leave
  warrant"). It replaces "Beak full — [E] set down the … to take the …".
- File 6's alert plate: "Alert: searching · gulls regarded after dark" (`story/m6.ts`, `toasts.standing`).
- Briefing heading: "Orders" becomes "One order", "Four orders" and so on.
- Title: the files' existing hooks now show under the locked files too.

No line was cut from the story. Moved: `m2.wing_intro` (from the roost to the first hit), `m6.dark` (from the first
flight to after the welcome). Delayed by the rule: any line that teaches while 12 s of reading waits. Let go at run
time (still in the log): colour that no longer fits or has waited 15 s; under urgent lines, a line they cut off and
then the oldest that teaches (in File 2's stranger run, "The marks on the road…" heard again, and "Steady. Brake with
{back}…"); "Scout it first…" in File 2 if Voronova is tagged before it is said.

## Interfaces others may need

`Mission.say(speaker, text, dur, priority, moot?)` and `sayLine(id, n, vars, moot?)`; `RADIO_ROOM_S`,
`teachWaiting()`, `radioHeld`, `radioQuiet()`, `radioCleared()`, `lessonsSkipped`, `PERCH_TOAST_S`, `theName()`. `messages.ts`:
`RADIO_BACKLOG_S`, `COLOUR_QUIET_S`, `COLOUR_STALE_S`, `momentIsUrgent`, `radioPriorityOf`, `radioBacklog`.
`World.raycast(from, to, pad, through?)`; `movers.isAlive`. `townsfolkPlay`: `FUSS_S`, `THIEF_GAP_S`,
`stats.fusses`; `townsfolk`: `ANSWER_GAP_S`; `Guard.glance(at)`. `TankPatrol.reset(closed, early)`, `allowed`;
`garrisonPlay`: `TANK_EARLY`, `VIEW_M`, `VIEW_HALF`. `AlertLadder.standing`. `app/arrival.ts`: `ARRIVAL`, `arrived`.
Test helpers: `tests/gull/stranger.ts` (`layFile`, `Stranger`), `tests/gull/m1starts.ts` (`flyStart`, `flyFree`).

## What ran

- `npm run typecheck`: exit 0. `npm run lint`: exit 0. `npm run build`: exit 0.
- `npx vitest run` (the whole suite): 138 files, 1,223 tests passed, exit 0, 328 to 457 s here (290 s before: the new
  `firststarts1/2` take about 100 s each and `openings` 75 s).
- `npm run e2e -- http://127.0.0.1:4250/ --only layout`: first run 31 of 40 (the busiest state lacked the wind and the
  clock: the plates were arriving after `skipTutorial`); after `lessonsSkipped`, 40 of 40, exit 0.
- `npm run e2e -- --only onboarding` (CI had failed its part d: the mission held the lines the suite timed): 46 of
  47 after `radioCleared`; the one left is a. (12.1 s to the first input against 10 s, on this shared machine's
  software renderer), which passed on CI.
- Pictures, 960×540, `docs/screenshots/firstminutes/`: File 1 at 10, 20 (both presets) and 30 s; the plan after the
  tag; the tank on the Embankment from the station roof with Mother's line (both presets); File 2 at 60 s; File 6 at
  4 s with the alert plate's reason. Staged by stepping the game with `game.step`'s parts and the message bus.
  Seen: the plates arrive (the 20 s picture has the orders only; the 30 s one all four); the tank is small at 35 m
  among the cars by the Boat Float.

## Left, and for the owner to decide

1. **The tank in Files 2 to 6** is not brought forward (reasons above). Free flight now meets it at 16 to 25 s in
   every start: the owner may prefer a wider spread there (`EARLY_S`).
2. **The street is much quieter** (deeds and voices down four to five times). If it is now too polite, lower
   `ANSWER_GAP_S` (4 s) first; `THIEF_GAP_S` second.
3. **Teaching lines let go under urgent lines** (kept in the log). The alternative is a pile of 20 s and more after
   a sighting. I recommend keeping it.
4. **File 6 opens searching** with its reason shown; the other choice (open calm, the rule from the first warning)
   would change the file's design. I recommend keeping the lockdown.
5. U-5's smaller holes in Files 3 and 4 are not fixed.
6. A fuss now costs 20 on the ladder (the question) where it cost 30 (shout and question).

## The lead's note on merging (11 December)

Merged on `lead/firstminutes`. Type check, lint, build and the tests passed as handed over (139 files, 1,231 tests).

**The tank's entrance was changed by the lead.** The review's stranger in the browser (`tools/review4`, default preset,
180 s) still did not meet the tank in File 1 or in free flight (`garrison.stats.seen` 0 in both), although the pilots
here met it in 18 and 20 starts of 20. The cause: File 1's lessons end at the first landing, the tank then needed 27 s
to reach Duke Street's foot, and it turns north there; a player who does not linger has gone south to the bench and the
cove by then, and it passes behind them. In free flight it passed within metres of a gull facing a wall.

- `EARLY_LEAD_M` 110 → 50 (the longest lead hidden from the nest and from the air between the nest and the perch),
  `EARLY_S` [14, 26] → [0.5, 1.5].
- `GarrisonPlay.allowed`: where the first round is brought forward (`TankPatrol.early`) it sets out as the gull first
  leaves the ground, lessons or no. It crosses the end of the street while the player learns to land. Nothing is said
  of it during a lesson: Mother's line waits for the lessons to end and a quiet radio, and may be said up to 45 s after
  the tank was last in view (`SEEN_FRESH_S`).
- `inView`: within 25 m (`NEAR_M`) it is met whichever way the gull faces.
- `tests/gull/tankEntrance.test.ts`: four brisk starts; not out while the gull sits on the nest, out within 2 s of
  the take-off and out of the nest's sight, met within 20 s of the take-off.

A brisk pilot on the real town (off after 0, 6 or 20 s on the nest, down on the roof, 0, 3 or 8 s there, then straight
to the cove), 24 starts, measured with the set-out 2 to 6 s in and before it was tied to the take-off: met in all 24,
0.3 to 8 s after the landing; Mother's line 29 to 43 s after the landing in 23, and not said in one (the radio was
busy for longer than 45 s; she will say it at the next meeting).

**The review's stranger in the browser, after the change** (default preset, 960×540, `tools/review4`): File 1: the
tank waits at (−332, 355) while the gull sits on the nest, is out at the take-off (4 s), first in view at 10.5 s as
the gull lands 44 m from it, 23 m off at 16 s and 13 m off at 21 s, then away north past the station (441 n at 46 s).
Mother's line was not said in that first minute: the radio was never quiet (the lessons, lunch, a sandal), and by its
rule colour gives way; she says it at a later meeting. Free flight: out at 1 s, in view at 9.7 s at 80 m, Mother's line
at 17.8 s, 30 m off at 30 s. Before the change both were 0 in 180 s. Pictures: `docs/screenshots/firstminutes/lead/`
(`perf_m1_015s_tank_out_of_duke_street.jpg`, `perf_m1_020s_tank_below_the_roof.jpg`,
`perf_free_020s_tank_and_mothers_line.jpg`).
