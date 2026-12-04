# parade: File 2's strike made readable, and a miss made cheap

Branch `agent/parade`. Backlog rows M2-1 to M2-4. M2-5 (a second route) is not built; a proposal is at the end.

## Summary

- **Where:** the road in front of the stand is marked. Whitewashed kerb stones run along both sides between two white lines, with a white post and a red pennant at each corner. A strike counts while the middle of the column is between the lines.
- **When:** a line on the HUD's watch plate (top centre, on the solid plate): `○ Column at the stand in 23 s` while the Wing is to be signalled or the strike made, then `▶ COLUMN AT THE STAND · 17 s` in bold green capitals for as long as a strike counts. A whistle (already in the sound recipes, captioned "Whistle") sounds as the column comes between the lines.
- **What:** while the Wing is out, each of its eight drops is a square mark on the ground where it would land if the leader released now. A hollow white square on a dark edge means road; a filled red square means a man. Nothing pulses.
- **A miss:** the Wing comes round. After a pass that leaves the formation standing, it circles over the column for 2.5 s and re-forms on the leader with a fresh load. The first signal is still given from the hotel roof. After that the call carries from anywhere. From a wasted pass to the formation broken, the scripted pilot took **80 s on main and 13 s now**.
- **Marchers** walk at the column's pace with a held correction. They never stop while the column marches. They turn about where they stand at each end of the beat, and halt to re-form after chaos.

## What changed

| File | What |
| --- | --- |
| `src/gull/game/parade.ts` | `Marcher`: `targetVel`, `speed`; march = column pace + correction to slot (gain 1.5/s, at most +1.0 m/s, never below 0.6 of the pace); walk cycle timed to speed. `AllyGull`: `comeRound()` (circle `REJOIN_AFTER` = 2.5 s, then Follow with a fresh load of 4), `comingRound`, `loaded()`, `pending`, `canRelease(n)`, `releaseDelay(along, closing)` (the release's own sum, now shared with the prediction) |
| `src/gull/game/m2.ts` | `stepColumn()` (pure: march, halt, about turn) used by the parade and by the countdown; `columnN()`; `inZone()` now tests the column's middle between `M2.zoneSouth` 286 and `zoneNorth` 326 (was the head between 288 and 322), not during chaos; `strikeCounts()` = in zone, or out of it for at most `ZONE_GRACE` 2.5 s (a drop's fall); `wingPrediction(): WingMark[]`; `cue()`; `zoneForecast(inside)`; whistle on entering the zone; the Wing comes round after a failed pass and goes home after a break; the call carries after the first signal; each marcher has his own `Rng`; the column halts while it re-forms (the re-form's 6 s start once all are on their marks, or after 20 s) |
| `src/gull/game/story/m2.ts` | Lines below; objective `signal_again` removed (nothing sets it now) |
| `src/gull/view/missionView.ts` | `buildParadeLines` (one mesh, about 1,300 triangles), `WingBoxView` (three instanced meshes of 8, hidden when empty), `showWingBox` |
| `src/gull/game/mission.ts` | `// handoff: (parade)` `cue(): { text; live } \| undefined`, undefined by default |
| `src/gull/app/game.ts` | `// handoff: (parade)` `HudState.cue` published from `m.cue()`; `missionView.showWingBox = playing && settings.dropMarker` |
| `src/gull/ui/Hud.tsx`, `gull.css` | The cue on the existing watch plate (`gb-cue`, `gb-cue-live`), with a sign (▶ / ○) as well as colour |
| `tests/gull/parade.test.ts` (new) | marchers' speed never below 0.55 of the pace while marching (300 s, four about turns), about turn in place, re-form, the zone, the grace, the cue and its countdown and whistle |
| `tests/gull/wingbox.test.ts` (new) | the box's shape; real drops land on the marks; predicted hits match hits |
| `tests/gull/m2miss.test.ts` (new) | the pilot misses, recovers and strikes; the call carries; the Wing goes home after a break |

The route ends moved from 262/350 to 256.6/355.4 (`M2.routeSouth/North` are where the head halts). After the about turn the head sets off 5.4 m back, from 262 and 350 as before, so the men's extremes on the road are unchanged.

## Interfaces others need

- `Mission.cue()` → `HudState.cue` → the watch plate. Any mission can use it.
- `Mission2.wingPrediction(): WingMark[]` (`point`, `onTarget`, `ally`, `along`). It only reads.
- `Mission2.inZone()` still means "a strike released now counts". `strikeCounts()` adds the grace for drops already falling.
- `missionView.showWingBox` (set each frame by the controller).
- Browser autopilot (`tests/e2e/missions.e2e.cjs`): unchanged. It uses `setParade` and `inZone()`, which keep their meaning.

## Numbers

**Miss to next strike.** `tests/gull/m2miss.test.ts` runs the same pilot on both versions, with the player's inputs only. It scouts, signals and loiters, then meets the column head-on as it comes between the lines and releases 8 m wide of it. Then it recovers as a player would: it goes again if the Wing is back on the wing, and otherwise flies to the roof, waits for the reload and signals.

| | main (2d325ee) | agent/parade |
| --- | --- | --- |
| Wasted release → Wing back on its slots, loaded | 54.2 s | 7.8 s |
| → a strike that would count (Wing ready, column in the zone) | 70.8 s | 7.8 s |
| → formation broken | 80.2 s (seeds 3 and 5: 147 to 149 s; their first strike after the roof also failed) | 13.0 s (12.9 to 13.2 s over seven seeds) |

An earlier version of the script, which wasted its pass in the middle of the window, gave 32.9 / 53.5 / 56.7 s on main. The test asserts under 10 s to a possible strike and under 15 s to the break.

**The window during which a strike counts.** It is now measured on the middle of the column: 40 m at 1.3 m/s, about 31 s per pass (was 26 s). A beat is 71.8 s of marching and a 3 s halt, so the window opens about every 75 s. Hits landing up to 2.5 s after the column leaves still count. The countdown predicts the opening to within one step.

**The box.** On the open road, the real drops land within 0.23 m of their marks (two seeds). Over the column, 16 hits were predicted and 16 scored (three seeds).

**Tests.** 669 pass: the 658 from main unchanged, plus 11 new. `npm run typecheck` and `npm run lint` are clean.

## New and changed player-facing lines (all in `src/gull/game/story/m2.ts`)

- m2.signalled, new second line, Mother: "The marks on the road are where theirs will land. Put them on the column, between the white lines."
- m2.miss, Mother (was "…They’ve gone to reload. Signal again from the roof."): "The Wing has bombed the Embankment. The Embankment was not the target. They’re coming round. Go again."
- m2.held, Mother (was "The formation held. The Wing is going back to reload. Signal again from the roof, and drop as they pass the stand."): "The formation held. The Wing is coming round. Go again while the column is between the white lines."
- m2.held, Padre (was "Back to the roof, chaps. Loaves and fishes."): "Round again, chaps. Loaves and fishes."
- m2.held_elsewhere, Mother (was "…They only break in front of the stand, where the Colonel can see it happen."): "Good hits, wrong place. They only break between the white lines, where the Colonel can see it happen."
- Toast `withYou`: "The Wing is with you already"
- HUD `cueDue`: "Column at the stand in %s% s"; `cueLive`: "Column at the stand · %s% s" (shown in capitals)
- Removed: the objective "Signal the Bomber Wing again from the hotel roof".

## Pictures

All shots are in `docs/screenshots/parade/`, built and served on port 4197 and posed through `window.__gull.game` with `frozen` set. `p1`, `p2` and `p4` are at 1280×720 with the side and bottom HUD hidden; `p3` is at 640×360 with the full HUD.

- `p3_cue_due_roost.png`: on the hotel roof after the signal, with the Wing beside the gull. The watch plate reads "○ Column at the stand in 14 s", plain white on the dark plate, clear and legible.
- `p1_box_on_column.png`: from the chase camera at 14 m, flying south with the column marching up the road in front of the stand. The plate reads "▶ COLUMN AT THE STAND · 22 S" in bold green capitals. Several hollow white squares of the box are visible just behind the column's rear rank, but a wingman's own model hides part of the box at this angle. In this pose none of the marks were on a man (the 7 kn wind from 250° carries the drops east, and the leader was a few metres short). That is the box doing its job, but this picture does not show a red mark. The player's own gull is not visible in the frame; I did not chase down why in the posed shot.
- `p2_box_on_road.png`: the same view over the empty road north of the stand. The box reads as eight white squares in two files of four on the east half of the road and the pavement. The near pair of white posts with red pennants and the white line across the road mark the north end of the zone. It reads, but modestly: the real road already has white dashed edge and centre lines, which compete with the kerb stones from flying height.
- `p4_saluting_base.png`: a low free camera east of the stand, looking north-west over the road. The whitewashed kerb stones run along both sides of the road between the lines; a post and pennant is visible at the corner. The stones are clear close up. From the chase camera they are a weaker cue than the pennants.

What I would do next for "the place": something with more area that cannot be confused with road paint, such as a strip of red carpet along the pavement in front of the stand, or bunting strung between the four posts. I did not do it, to stay cheap in triangles.

## What is left

- The place is marked, but from flying height the kerb stones compete with the real road's own white lines (see Pictures). The pennants and the HUD cue carry most of it.
- I did not check the new HUD cue's contrast with axe. It uses the existing plate and the existing `--good` colour, which is about 13:1 on the plate, at the HUD's 16 px base. CI's a11y suites will scan whatever File 2 screens they visit.
- The kerb stones are placed 3.3 m either side of the column's line. I checked them only in the screenshot. Where the real road is narrower, they may sit on the pavement edge.
- The `budget` suite counts draw calls. The view adds up to 4: the parade-ground mesh, always drawn in File 2, and the box's 3 meshes, drawn only while the Wing is out. CI on `ba2f821` (everything up to the box and the lines): every job green, `budget` and `missions` included. The last commit (larger marks and pennants, the report) was pushed afterwards; check its run.
- Narrator beat `m2.formed` ("Formed up…") can now fire again after the Wing re-forms. Each beat plays once, so this is harmless.
- One unit test from main, `stealth.test.ts` "an unseen run outscores a poop-spam run", turned out to be sensitive to the order of draws from the mission's random stream: any change to how marchers move flipped one drop. Giving each marcher his own `Rng` stopped the marchers drawing from the shared stream, and the test passes unchanged. It is still fragile in principle.

## Proposal: a second route through File 2 (M2-5, not built)

**The Band.** The bible already has the garrison on parade since 10.55, waiting for the tide, and in `story/m2.ts` the Marshal is visiting while Grushkov shows off his garrison. A garrison that has stood on parade all day needs music, so add the regimental band: six men with brass, on the promenade north of the stand by the station, off duty until the Marshal's launch is sighted. The second route uses them instead of the Wing.

- **Scout:** tag the Bandmaster (a new guard, bored, fond of tea; his routine is a march list on a music stand weighted with a mug).
- **The trick:** the march list is a sheet of paper. Swap it, or foul it, and the band strikes up the wrong march at the wrong moment. On the Marshal's arrival they play the slow march as the column passes the stand at quick time. Half the column changes step, the other half does not, and the formation tangles in front of the stand with no gull in sight. That breaks it as surely as the Wing, and the Adjutant leaves the lectern for the same reason: the Colonel wants someone shot, and she has the list of who.
- **Why it fits:** it is bureaucratic sabotage, a document in the wrong place, which is Section G's trade and the house voice ("The band has been issued the wrong march. I issued it."). It keeps the satire on drill and paperwork. It rewards the stealth player, who scouts and handles paper, as the Wing rewards the bomber. It reuses the column, the zone (the band must be cued while the column is between the white lines, so the new cue still teaches the timing), and Voronova's distraction.
- **Cost:** one new guard and routine, one prop (music stand and sheet), one swap interaction with the existing beak and item code, a band of six figures from the existing cast with brass held as a prop, about eight lines, and a pilot test for the second route. Scoring: the "Order taken without a strike" remark and the `m2.eyes_front` citation already exist and would need a sibling ("The band was issued the wrong march"). Roughly the size of one backlog M row.

## For the owner to decide

1. Should the Wing re-form on the leader indefinitely after failed passes? That is how it works now. The alternative is a cap, for example two comebacks and then home to reload. Indefinite plays best in the pilot and for a stranger.
2. Should the call carry from anywhere after the first signal? The roof stays the set piece for the first signal.
3. The widened zone (286 to 326 on the column's middle) and the 2.5 s grace make the strike more forgiving.
4. The proposal above.

## Lead's note on the merge (4 December 2026)

- **Lines read.** All six new or changed lines are in the house voice and under 140 characters; none names a key.
- **The cue's unit.** Under the capitals transform the live cue read "22 S". Its words are now written in capitals (`cueLive`) and the transform is gone, so the unit stays a small s.
- **The place.** The agent's own finding was that the kerb stones are lost among the road's paint from flying height. I added a pair of 4.6 m posts at each line with a string of thirteen red and white pennants over the road (`buildParadeLines`, about 340 triangles more) and widened the lines to 0.6 m. Seen on the default preset from 14 m up, from the south and from the north: each string reads as a red and white bar across the road, a gate at each end of the stretch. No shader warning.
- **The agent's questions, on the defaults I have taken** (the owner may overrule any of them): the Wing comes round without limit; the call carries from anywhere after the first signal from the roof; the wider zone and the 2.5 s grace stay. The second route ("The Band") waits for the owner.
- `npm test` on the merge: 682 of 682 (the terraces' tests are in since the agent branched).

