# Seaplanes (agent `floats`, 28 December 2026)

O-124, the owner: "Please have sea planes taking off, landing and mooring up wihin the game - develop a natural cadene
for flights."

The garrison's courier seaplane now comes in from the sea, lands up the lower reach, taxies to her buoy, lies there while
a launch changes this week's forms for last week's, slips, and takes off down the reach to sea. She does it again after a
gap that is never the same twice, in free flight and once at most in Files 1 and 3.

## The record

`docs/1967/seaplanes.md`. By June 1967 the RAF and the British airlines had given up their flying boats, so an honest
British seaplane on the Dart would have been one private owner's. The Soviet side still flew them. The only real machine
of that month which fits this river is the small one: the An-2 biplane on two floats. The big flying boat (the Be-12 at her
buoy, D274) needs about a kilometre and stays put. The seaplane's landplane figures are read from a source; what she does
on the water (her run, her stop, her draught) is from memory or worked out, and each row says which. Her name («Копия»,
"Copy") and number (26) are the game's own.

## The water

One line, `RUN` in `src/gull/game/seaplanes.ts`: from (−250, 19) off the Lower Ferry, bearing 123°, out between the castles.
Straight water of 2,010 m, against 1,470 m between the ferries, 1,410 m above the Higher Ferry and 1,660 m in the Range.
She touches 650 m out, coming in; stops in 214 to 238 m; and unsticks in 330 m. Her buoy is at (−133.79, −187.63), her
launch's at (−130.74, −256.38).

Nearest approaches over a hundred whole visits, at low water (−2.42 m) and high (2.45 m) turn about, measured and held by
`tests/gull/seaplanes.test.ts`:

| What | Nearest |
| --- | ---: |
| A moored or lying boat, on the water | none within the test's reach; the only one met at all, at (704, −798), is flown over 76.8 m up |
| The Lower Ferry on her track | 104 m |
| The Duke of Devonshire's round | 521 m |
| The bank, on the water | 48.9 m |
| Land as high as she is, in the air | 90.9 m |
| The bed under her floats, at low water | 7.1 m down |
| The bed under the buoys, at low water | 7.3 m down |
| The helicopters' stations, on the water: Kingswear, castles, Embankment, Sandquay | 199, 240, 429, 1,196 m |
| The Dorothy May's buoy of File 6 | 314 m |
| S-197's way in File 6, from the two buoys | 56.8 m |

## A visit

| Phase | Seconds (least / middle / most of 30 visits) |
| --- | ---: |
| `in`: from the sea to the touch | 67 / 67 / 93 |
| `round`: once more round, when she is sent (three of the thirty) | 57 |
| `runoff`: the touch to a taxi | 16 / 17 / 18 |
| `taxi`: to the buoy, the engine cut for the last of it | 65 / 68 / 70 |
| `moored`: the launch comes, lies alongside, goes | 182 / 245 / 314 |
| `slip`, `taxiout`, `runup` | 20, 44, 8 |
| `run`: to the unstick | 26 |
| `climb`: away to sea | 70 |
| The whole visit | 501 / 577 / 645 |

## The cadence

A gap is dealt by the seed and the hour (`nextGap`): a bell leaning to the long side, shorter about 08.45 and 18.00, longer
over dinner, one in twelve a long one, and never within a fifth of the one before. What was dealt then waits for what is in
the way: a boat or a gull in the run, jets, a helicopter, the practice shoot, too little water, wind over 10 m/s. One flight
in eleven goes round for no reason but the pilot's. Kept 45 s, she is late, and Mother may say so.

| Over a hundred seeded days, 06.00 to 21.00 | |
| --- | ---: |
| Flights a day (gaps end to end; no holding) | 66 |
| Gap: least / a tenth under / middle / a tenth over / most | 70 / 83 / 197 / 496 / 1,500 s |
| Middle gap, 07.30 to 10.00 | 144 s |
| Middle gap, 12.00 to 13.12 | 365 s |
| Middle gap, 17.00 to 19.30 | 151 s |
| Days with none | 0 |
| Two gaps running within a fifth of each other | 0 |

| A hundred sittings of twenty minutes of free flight | |
| --- | ---: |
| First seen coming | 47 to 149 s in |
| Sittings with a whole visit | 100 |
| Sittings with the start of a second | 86 |
| Visits that went round | 21 |

An hour of free flight with everything else of the air about: 8 jet flights, 5 helicopters, 3 seaplanes, and no moment
with two kinds at once.

## Which files

| File | |
| --- | --- |
| Free flight | all day, in the calm and the breeze; not in the gale |
| 1 and 3 | one visit at most, in about two files of three (70 of 100 seeds of File 1), never in a lesson |
| 2 | none: the courier is not flown over a saluting base |
| 4 | none: a quarter to nine in the evening, and the errand is at Sandquay |
| 5 | none: nobody alights in mist |
| 6 | none: the gale, the dark, and S-197 in the same reach |
| 7 | none: the cruiser's shoot is across the approach |
| 8 | none: played indoors |
| 9 | none: the hunt is in her water, after sunset |

## The gull

**Sit on the seaplane while her engine is quiet; keep off her propeller, and out of her run, when it is not.**

- Sitting on the water in the run as she comes in: she goes round, once. The second time she lands long, past you.
- On her wings, floats or roof at the buoy: you ride. When the engine is opened up you are blown off behind, unhurt, with
  what you carry. She never carries you away.
- The propeller, or the seaplane at speed: a tumble, the beak emptied, the breath gone, one rung through `HEAT.strike`.
  It never ends a file.
- Behind the propeller: a shove, and nothing else.

Files 1 (unseen and tea routes) and 3 (under the wall) were flown to the end with her visit forced at 0 and at 60 s: no
strike, nothing sent round, the same result and grade of approach as without her (`tests/gull/seaplanesFiles.test.ts`).

## What a player reads and hears

The plate: "Seaplane coming in from the sea: keep out of its run"; "Seaplane coming in again: keep out of its run";
"Seaplane on the water: keep clear"; "Seaplane, engine running: keep off the propeller"; "Seaplane taking off: keep out
of its run"; "Seaplane taking off: get off".

Toasts: "COURIER SENT ROUND: a gull is sitting on the run"; "BIRD STRIKE (POSTAL): Form AV-17 raised, with its marine
annex".

Mother (`src/gull/game/story/common.ts`; each at most once a file, but for the last strike line):

| Id | Line |
| --- | --- |
| `floats.warn` | Their courier seaplane, in past the castles. Keep off its propeller and out of its run. Sit on the run and it must go round. |
| `floats.round_gull` | It has gone round again, on account of one gull. That is two minutes of their petrol. Well sat, Scrumpy. |
| `floats.round_boat` | It has gone round again, for a boat. The boat has not noticed. |
| `floats.round_pilot` | It has gone round again. Nothing was in the way. The pilot did not care for the look of it. There is a box for that. |
| `floats.long` | It has landed long, to go round you. It asked once. It will not ask again. |
| `floats.late` | Their seaplane is late. The timetable has been corrected to agree with it. |
| `floats.moored` | It brings this week’s forms and takes away last week’s, corrected. The launch signs for both. |
| `floats.ride` | You are standing on their post. It is a good view and a safe one, until the engine starts. |
| `floats.putoff` | It is leaving, and you are not on the manifest. Off behind, and no harm done. |
| `floats.wash` | That was its wash. A thousand horses, all breathing out. Beside it, not behind it. |
| `floats.strike` | You have flown into the post. It had four blades and right of way. Shake it off, Scrumpy. |
| `floats.strike_again` | Again. They now keep a form for it with your description already typed. |
| `floats.gone` | It has gone, with last week’s mistakes. There will be more. There is always a next week. |

The review's remarks: "The operative met the garrison’s courier seaplane (occasions: %n%). The post was not delayed. The Committee finds this the most worrying part." "The garrison’s courier was sent round again by a gull sitting on the river. The pilot’s report gives its position exactly, and its attitude at length."

Sounds, all by model: `src_seaplane` (nine cylinders, 700 turns a minute at a tick-over to 2,200 flat out, and the
propeller's air; captioned "Seaplane engine"), `src_floats` (water along the floats), `float_touch` ("Seaplane alighting"),
`prop_wash` ("Propeller wash"); her launch has the harbour launches' engine. The engine measures −27 LUFS at a tick-over
and −18.5 flat out, where a helicopter is −21.7 and the tank −24 to −21. Both beds come round 0.09 or less (1.00 is a
loop). They sound only while she or the launch is under way. Figures in `docs/sound/effects.md`; I have measured them and
not heard them.

## Drawn

`src/gull/view/floatModel.ts` and `seaplanesView.ts`: near and far forms (the switch at 130 m, the launch's at 90 m), the
stars, the name and the number painted into the skin, the two pilots at the controls, a man with a boathook on the port
float at the buoy, a cox and a clerk with the parcels in the launch. From a tick-over up the propeller is a disc with its
yellow tips as a ring; under reduced motion the blades stand still under a plain disc and the spray stands beside the
floats. The spray is the harbour's own `Puffs`, the wake and bow waves the vessels' own. She sheds water for a few seconds
after the unstick, puffs smoke at the start, and shows red, green, white and a landing lamp after dark.

Pictures in `docs/screenshots/floats/`: a strip of the visit on Balanced and on Smooth, near to on Ultra, the evening, and
three with the interface on. They were taken with `tools/floats/shots.cjs`.

## What it costs

CI, the same suites on the same code before (`4a3bbfdf`, whose `src/` and `public/` are those of my base `f92a80d`) and
after (`28f16d94`, the final code, before the last merge of `lead/b10`):

| | Before | After | Cap |
| --- | ---: | ---: | ---: |
| `gate`: made at the title | 1,345 | 1,358 | 1,726 |
| `gate`: vertices at the title | 7,538,271 | 7,556,367 | 7,730,000 |
| `gate`: programs at the title | 53 | 53 | 56 |
| `gate`: loads to the title (another machine each time) | 21.0 s | 19.8 s | |
| `budget`, Smooth, draw calls at the six views | 409, 673, 589, 463, 530, 473 | 409, 673, 589, 463, 531, 473 | |
| `budget`, Balanced, draw calls at the six views | 872, 1217, 1586, 1626, 1885, 885 | 872, 1217, 1586, 1627, 1890, 885 | |

`budget`, `gate`, `settings`, `launch` and `a11y` passed before and after. No cap was raised.

She adds no program when she is drawn (the same count with her and without, on each preset).
The same frame with her and her launch drawn and not, over every pass:

| | Draw calls | Triangles |
| --- | ---: | ---: |
| Balanced, on the run, near | 756 against 742 | 6,217,857 against 6,176,593 (+41,264) |
| Balanced, at the buoy with the launch alongside | 588 against 579 | 5,438,507 against 5,389,871 (+48,636) |
| Smooth, on the run, near | 382 against 372 | 3,244,419 against 3,220,874 (+23,545) |
| Smooth, at the buoy with the launch alongside | 279 against 274 | 2,505,145 against 2,480,966 (+24,179) |
| Ultra, on the run, near | 1,274 against 1,251 | 9,776,873 against 9,690,285 (+86,588) |

Load to the title here (`tools/measure-load.cjs`, three loads each, the machine shared): 33.5, 32.4 and 30.1 s before, 33.6,
28.9 and 28.3 s after. The difference is the machine's, not hers: nothing of her is made before the title but the far forms
and the buoys.

## Tests

Type check and lint clean. Each run alone here on the merged tree, every one exit 0: `seaplanes` 12, `seaplanesFiles` 6,
`seaplanesView` 4 (new, 22 tests); `story` 16, `text` 6, `sound` 37, `loops` 4, `audioLedger` 7, `foley` 14, `crew` 17,
`jets` 49, `jetsFiles` 16, `helicopters` 19, `samPractice` 20, `solids` 24, `movers` 8, `steamer` 17, `afloat` 11. Before the
merge also `soundStore` 1, `stage` 20, `samWake` 13, `jetSound` 10, `coachJets` 3, `townsfolk` 10. The full `npm test` was not
run here; CI ran it in its eight parts on `1040143e` and on `28f16d94`, with every browser suite, all green.

## For the lead to bake

One list and no cell. `sceneryLists` now gives `seaplane-buoys`: two shapes, two things, at (−133.79, −187.63) and
(−130.74, −256.38). After build and `npm run bake:collision`, `npm run bake:diff` should show no square changed and, under
"The lists changed", the scenery's solids with that one list new. Until then the two buoys are drawn and a gull goes
through them; nothing else waits on the bake. They lie in every file, File 6 included, 56.8 m from S-197's way.

## Left, in the order a player would notice

1. Only the pilots' heads show over the cockpit's sill, and the near form's panes are open frames, not glass.
2. She always lands up the reach and takes off down it, whatever the wind (the hills and the town leave no other way).
3. The spray keeps its daylight white in the evening.
4. Nobody on the quays looks up at her.
5. There is nothing about her in the orders of the day or the survey.

## Open for the owner (built as recommended)

| No. | Question | What was built |
| --- | --- | --- |
| D567 | **The seaplane is the garrison's courier, a small Soviet biplane on floats. Right?** | The record has no British seaplane that could be on the Dart to a timetable in June 1967 |
| D568 | **Her water is the lower reach, from off the Lower Ferry to the castles, with her buoy on the Dartmouth side, off Southtown. Right?** | The only straight water with nothing moored in it and no ferry over it |
| D569 | **About three minutes between visits in the morning and evening, six over dinner, and a visit of nine or ten. Right?** | A stranger in free flight sees her inside two and a half minutes; a real courier would come twice a day |
| D570 | **She flies in free flight and Files 1 and 3 only. Right?** | The reasons for the rest are in the table above |
| D571 | **A gull may ride her at the buoy and is put off when the engine opens up; it is never carried away. Right?** | Carried off, the player would lose the file for sitting still |
| D572 | **A gull sitting in the run sends her round once, and that is no incident. Right?** | It gets a toast, a line and the review's ink, and raises no alert |

## Handoffs

Each marked `// handoff: (floats)`:

- `src/gull/game/movers.ts`: her events among the movers'.
- `src/gull/game/mission.ts`: `Mission.floats` made, stepped and told of events; whether she may come, and the wind; the
  review's remarks.
- `src/gull/game/jetsPlay.ts`, `helicoptersPlay.ts`, `samPlay.ts`: nothing of theirs begins while she is under way.
- `src/gull/game/crew.ts`: three helpers exported, and a vessel's moment may be hers. `src/gull/view/crewView.ts`: vessels
  the timetable does not know.
- `src/gull/game/soundscape.ts`, `src/gull/app/sound/` (`recipes.ts`, `driver.ts`, `measure.ts`, `fx/beds.ts`,
  `fx/defs/machines.ts`, `fx/defs/water.ts`, `stage/ear.ts`): her sounds.
- `src/gull/game/story/common.ts`: her lines and remarks.
- `src/gull/view/gullScene.ts`: `alsoUnderWay` may give several wakes. `helicoptersView.ts`: `discGeometry` exported.
- `src/gull/view/heightCapture.ts`: `seaplanes` in `SKIP`; the buoys' list.
- `src/gull/app/game.ts`: the driver, the view, the reset, her plate.
- `tests/gull/sound.test.ts`, `loops.test.ts`: her names in their lists. `tools/unit-parts.cjs`: `seaplanes.test.ts` on `HEAVY`.

## For `CLAUDE.md`

- **The garrison's courier seaplane keeps to one line of water, and that line must stay clear.** `Seaplanes`
  (`src/gull/game/seaplanes.ts`, the 'floats' driver) flies an An-2 on floats («Копия», 26; `docs/1967/seaplanes.md`) in
  from the sea, down on `RUN` (from (−250, 19), bearing 123°), to her buoy (`FLOAT_BUOY`), and away again, in free flight
  and once at most in Files 1 and 3 (`FLOAT_POLICY`; `NO_FLOATS_WHY` says why not the rest). Nothing may be moored within
  25 m of the line from the Lower Ferry to the castles, nor within her swing at the buoy; she waits for a boat or a gull in
  it (`RUN_WATER`) and no jets, helicopter or practice shoot begins while she is under way (`SeaplanesPlay.busy`). In the
  air she is `float:plane`, with no solids; from the touch to the unstick `float:hull` carries the gull, its shape made
  from the plan the drawing is made from (`FP`, `floatShape`; `src/gull/view/floatModel.ts`), its wings tagged 'roof'. The
  rule (`seaplanesPlay.ts`): sit on her while the engine is quiet, keep off the propeller and out of the run when it is
  not; a strike is one rung (`HEAT.strike`) and never ends a file, and she never carries a gull away. The gaps
  (`nextGap`) are dealt by the seed and the hour. Her two buoys are a scenery list (`seaplane-buoys`): a change to their
  place is a bake. The drawn things are `seaplanes` in the bake's `SKIP`. `tests/gull/seaplanes.test.ts` flies a hundred
  visits against the real town at low and high water; `seaplanesFiles.test.ts` flies Files 1 and 3 with a visit forced.
