# standing: people who stand and sit do something there

The owner, December 2026: "I need people to be moving - at the moment they are like statues." Branch
`agent/standing`. The castle's own people were agent `castlefolk`'s; this is the street's thousand. Drawing only: no
bake, no game logic, nobody's feet moved, no words for the player.

## 1. What each kind of person does

Every one of them, on clocks of their own (`src/render/idle.ts`): looks somewhere else every three to seven seconds (one
look in three straight ahead, the rest 40 to 65 degrees off, the shoulders following a fifth of the way); goes over to
the other foot (the pelvis 4.5 to 7.5 cm to a side, the free knee eased and its heel up, the toe where it was); has
the arms at something for about 20 seconds in 24; and does one larger thing in each turn of a third clock.

| Who | Arms, by turns | The larger things | Every |
| --- | --- | --- | --- |
| Standing, a man | folded, both or one hand in the pockets, behind the back, hanging | wristwatch, hat, chin, rocking on the toes, a scuffed heel, shading the eyes, a stretch, a yawn | 8 s |
| Standing, a woman | folded, clasped before her, a hand on a hip, hanging | the same | 8 s |
| A child | hanging, hands on hips, behind the back | twisting from side to side, up and down on the toes, looking up, scuffing | 5 s |
| In a queue | as standing | leaning out to look past whoever is in front (three times in nine), watch, rocking, hat, yawn | 7.5 s |
| Talking | as standing | turns of 5.2 s: one talks with one hand or both, the others look at them and nod; one turn in five ends in a laugh all round | |
| Holding a cup or a cone | the thing before the chest, the other hand in a pocket or on the hip | to the mouth, tipped, and down | 8 s |
| A sentry with a clipboard | reads it, a pencil in the other hand | writes, looks up | 8 s |
| Holding out a permit | held out | shows it about, looks at the watch | 8 s |
| With a basket | on the arm | hitches it up, hat, watch | 8 s |
| Fishing | both hands on the rod | lifts the rod and lets it down, the line with it | 9 s |
| At a rail | both on the rail | a hand to the chin, looking up, shading the eyes, easing a knee; the gaze goes along the rail | 9 s |
| On a bench | on the lap, folded | a leg over the other or both stretched out (17 s), looking up, a yawn, the hat, the watch | 9 s |
| In a deckchair | on the lap, folded, both behind the head | looking up, shading the eyes, a yawn; the legs stretched | 11 s |
| At chess | a hand to the chin | moves a piece | 8 s |
| The garrison on duty | behind the back, hanging | wristwatch, a scuffed heel, a yawn behind the hand, a stretch | 13 s |
| A lookout | the glasses, still | an easing of the knees | |

## 2. How it is worked and sent

- `idlePose(who, t, calm, out)` is a pure function of the person and the street's clock: no state, no random stream.
  `reachTo` solves an arm for a hand put somewhere; `legInto` solves a leg for a heel up over a toe that stays.
- `StreetLife.stepIdle` (`src/render/population.ts`) lays it over the walk's sixteen numbers by a weight: in over
  0.6 s, out over 0.25 s, nought for anyone walking or answering the gull, dropped at once by someone getting up.
- Only within the near form's reach (60 m; 35 m on Smooth), only before the camera; every frame within 9 m, every
  second to 18, third to 30, fourth beyond. It fades into the far form's sway over the last eighth of the reach.
- The shader gained the forearm's turn in, the shift of the pelvis and the head's two turns, in numbers that were sent
  and not read (`iGaitC.w`, `iMotion.xy`) and one more on `iTone`: no new attribute slot, draw or triangle.
- What is in the hand goes with it (`carryInto`, `HeldProps.place`). The basket and the rod joined the five things that do;
  the rod stays laid on the rail when its holder turns to a gull.
- Under "reduce motion" each holds one pose of their own, not all the same one.

## 3. Before and after

Free flight, the camera still, the game stepped between pictures (960 × 540). The figures are pixels changed (by more
than 30 of 765) in the middle of each standing or sitting person's box, a person on average, after 1 s and after 5 s;
whoever a walker passes before is left out. Clouds' shadows and the like are in both columns: Smooth's 305 at the kvass is mostly that.

| Place, mean distance | People | Balanced before | Balanced after | Smooth before | Smooth after | Picture |
| --- | --- | --- | --- | --- | --- | --- |
| The Lower Ferry's queue and permit check, 14 m | 25 | 96, 331 | 485, 724 | 113, 374 | 743, 973 | ferry.jpg |
| Bandstand deckchairs, Royal Avenue Gardens, 16 m | 43 | 21, 53 | 166, 283 | 26, 50 | 152, 354 * | chairs.jpg |
| The kvass barrel's queue, 9 m | 9 | 103, 216 | 423, 515 | 305, 434 | 516, 634 | kvass.jpg |
| The South Embankment, 12 m | 10 | 69, 179 | 219, 418 | 74, 195 | 256, 488 | rail.jpg |
| The North Embankment's barrier, 10 m | 3 | 171, 351 | 385, 756 | 178, 398 | 371, 798 | barrier.jpg |
| The Pannier Market, 10 m | 2 | 52, 209 | 351, 364 | 50, 223 | 449, 461 | market.jpg |
| The chess tables, 19 m | 19 | 43, 103 | 137, 321 | 52, 123 | 161, 361 | chess.jpg |
| The South Embankment from the air, 28 m | 22 | 12, 34 | 52, 103 | 10, 27 | 47, 96 | far25.jpg |

Of the 43 in the deckchairs, 18 had changed less than 2 % of their box after 5 s; now none has. Each picture in
`docs/screenshots/standing/` is before (top) and after (below), a second apart; `strip.jpg` is six frames of the Lower
Ferry half a second apart; `poses.jpg` is the studio's sheet. No shader error or warning in any picture's log.
\* Taken before the deckchair sitters' stretched legs were made smaller (the front bar came through a skirt); the
Balanced figures and pictures are after it. All the "after" pictures but the deckchairs' were built before the last
merge of `lead/b10`, which brought only the steamer's and the floating bridge's changes.

## 4. The street's cost

`StreetLife.update` over a minute of free flight's path at 60 frames a second on the real town (a throwaway probe, the
old three files and the new ones turn about, on a machine others were using; milliseconds a frame):

| | Balanced: mean, median, quickest tenth | Smooth: mean, median, quickest tenth |
| --- | --- | --- |
| Before | 1.33, 1.15, 0.90 | 1.02, 0.91, 0.80 |
| After | 1.46, 1.19, 0.92 | 0.97, 0.90, 0.80 |
| | +9 %, +4 %, +2 % | -5 %, -1 %, -1 % |

The idle work alone was about 0.13 ms on Balanced; it is paid for by two savings in the same loop (`Object.assign` for
each of the thousand, and five look-ups of a buffer by name for each person drawn). Not counted: the upload of the
held things that moved, now from the first that moved to the last and no more.

## 5. Tests

`npm run typecheck` 0, `npm run lint` 0, `npm run build` 0. Each alone, all passing: `idle` (15, new), `heldProps` (8, one new,
the list of what goes with its holder changed), `gait` 9, `sitting` 6, `people` 17, `peopleTown` 6, `townsfolk` 10,
`streams` 4, `folkBand` 8, `lookouts` 4, `platformFolk` 4, `samCrew` 7, `additions` 10, `additionsStreet` 9, `bodies` 4,
`bandPlay` 13, `figures2` 7, `handThings` 3, `closeup` 4, `besidecamera` 3, `flagsWind` 5. `npm run e2e -- --only budget`:
35 of 35, both presets, no cap raised. The full `npm test` was not run here: CI runs it.

## 6. What still stands too still

- Beyond the near form's reach: the shader's small sway, as before (D299).
- The garrison on duty and the lookouts, by design (D297).
- The right hand of whoever holds what cannot move with it: a dog's lead, a suitcase, a crabbing line, a bucket, and the
  additions' people holding something their model draws. Their heads, weight and other hand move.
- An occasion's crowd (File 2) once it is stirred turns to talk by the shader's old gesture.

Not built: a newspaper's page (nobody in the street has a newspaper) and the garrison straightening for an officer
(the street has none): D298.

One thing changed that was not meant to: a merged mesh's things take their colour by their place in its list, so with
the baskets and rods out of it some buckets, balls and dogs are another of their colours (the same on both presets).

## 7. Outside my ground (`// handoff:`)

- `src/studio/subjects.ts`: poses `<kind>.<doing>` for a person of the street and the sheet `folk-idle`.

## 8. For the owner

D296 (how often), D297 (the garrison stiller), D298 (newspapers, an officer), D299 (the far form), in `reports/backlog.md`.
