# No two people move alike (agent `manner`, 28 December 2026)

The owner: "Please improve people animations, I need them to be more varied and natural." Branch `agent/manner`, from
`lead/b10`. Nothing under `src/gull/game/` was changed: nobody's place, pace, route, pause or answer moved. No bake, no
new dependency, no new program, no new instance attribute.

## 1. What read as a machine, worst first

From filmstrips taken before a line was changed, and the measures of section 4.

1. **One walk.** Two walkers' joints through a stride at their own pace were 1.3° apart at the middle, and the 5th
   percentile 0.1°. An old man, a girl in a skirt and a private walked the same walk at different sizes.
2. **Turns.** A body turned about its own middle with both feet on ice: the bearing foot slid 770 mm a second.
3. **The files' cast** (guards, officers, Mr Widger) and the castle's visitors walked on two sines, by a clock: the
   bearing foot slid 560 mm a second. In a file's first minutes they are the people a player looks at hardest.
4. **Starts and stops** were a walk fading in and out where it stood: 40 to 60 mm of skating at each.
5. **Eyes ahead.** A walker's head was never off the way they went: 0.0 per cent of the time.
6. **Answers to a gull** began at full stretch and ended between two frames, and everybody shooed the same shoo.
7. **The far crowd** swayed in step, by one rule of the shader.

## 2. How it works now

- **A manner** (`src/render/manner.ts`, `mannerOf`): some twenty figures worked out once from who somebody is (look, child,
  old, armed, bag, something held) and their own number: stride against cadence, how long both feet are down, step
  width and toe-out, the knees' bend, heel strike, push-off, the trunk's twist, roll and lean, each arm's swing and bend, how the head is
  carried, and where a hand is (`HANDS`: a pocket, behind the back, a handle hanging, the rifle's sling, the waist, a load).
  `gaitInto` takes it (`src/render/gait.ts`). `EVEN` is the old walk to the last bit, for whoever does not pass one.
- **Feet** (`src/render/footwork.ts`, `Footwork`): each foot is put down at a place in the world and stays there until it is
  lifted; the pelvis, the knee and the toe follow. The first step is short, the last brings the feet together, someone
  who stands with a foot astray steps it home, a turn on the spot is made in steps (5 rad/s at most), the body comes round
  after the way it goes (a fifth of a second behind, never more than 0.75 rad while going) and the head before it, a corner is leant into, a slope
  leant against and trodden with shorter steps, and a foot lands on what is drawn under it. Only people within the near form's reach
  and before the camera have their feet worked so; the rest walk plainly, the far ones every other frame.
- **Eyes** (`src/render/gaze.ts`): a walker looks at a window, the water, their feet, whoever is coming, a gull within
  13 m; a patrol's two men turn to each other as one talks; people who pass close draw a shoulder in. By the street's clock and their
  own number, so the same on both presets.
- **Answers** (`src/render/answers.ts`): a shoo, throw, kick, offer, point and look are each person's own size and
  speed, begin from where the arms were, and come back in a seventh of a second. The game's timing of an answer is untouched, and
  the salute is as drilled.
- **To the shader:** the sixteen joint figures as before. Two shoes' turns and their places aside go in the fractions of
  `iTone`'s three whole numbers, so the sixteenth attribute slot is still free.
- **The cast** (`src/gull/view/figures.ts`, `walkOn`) takes the same walk, manner and feet on its own bones, by its own
  thigh and shin. **The vessels' people** (`src/gull/view/crewView.ts`) keep their feet on the plank, in the vessel's frame.
- **Reduced motion:** people walk, each in their own manner, with their feet kept. Glances, shoulders drawn in, the lean into a corner,
  the tip at a start or stop, the head's dip and the sway of those standing are stilled. `tests/gull/manner.test.ts` holds it.

The place a person is drawn at is the game's. The way they are drawn facing lags the game's in a turn, as above.

## 3. Reached, and not

| People | Now |
| --- | --- |
| The street's 312 walkers, patrols among them | all of it |
| The street's standing and seated people | answers, steps when they turn, the far sway; their idle acts are as `standing` left them |
| The castle's visitors in free flight, guards, officers, every named person of the files | their own walk and feet when they walk; their gestures as they were |
| Ferry, steamer and launch hands and passengers | their own walk and feet |
| File 2's march and band | not reached: a parade step is one step on purpose (D555), but its feet still slide |
| Battery crews, the folk band, the platform's people, sentries | as part of the street; nothing of their own added |
| File 6's ferry queue | as the cast; nothing else added |

Not done of the brief: new 1967 acts for those standing (a newspaper, a pram rocked, a headscarf tied, a bicycle
held); a child led by the hand; anything new for an occasion's crowd.

## 4. Measures

`tests/gull/drawnFigure.ts` works a person back from what the shader is given, on the real street. Five places (from the
South Embankment to Bayard's Cove, and one in Kingswear), 40 s each with the gull away and 40 s with it on its feet among them; people
before the camera and within 45 m. The bearing foot is whichever of a shoe's two ends is stiller.

| | before, quiet / gull about | after, quiet / gull about |
| --- | --- | --- |
| Bearing foot slides, mm a second | 59.3 / 59.5 | 7.0 / 13.9 |
| ... walking straight on | 11.7 / 13.2 | 3.2 / 6.2 |
| ... turning | 771 / 805 | 13 / 49 |
| Slid at each start or stop, mm | 48 / 57 | 6 / 11 |
| Head more than 0.25 rad off the way | 0.0 % / 0.0 % | 25 % / 25 % of the time, 17 / 12 looks a minute |
| Two walkers' joints apart, 5th / middle / 95th percentile | 0.11° / 1.27° / 3.40° | 3.4° / 11.9° / 31.5° |
| A joint in one frame, 99th / 99.9th percentile (rad) | 0.152 / 0.286 | 0.179 / 0.333 |
| The body's turn in one frame, most (rad) | 0.067 / 0.150 | 0.066 / 0.083 |
| Worst slide in any one frame, mm | 44.9 / 60.6 | 70.0 / 56.9 |
| The cast (a 20 s beat with a turn about) | 561 mm a second | 21 |

Two are worse and are what a real first step costs: a quicker joint at the 99th percentile, and one frame in two minutes of walking where a
knee held to 21 rad/s leaves its foot 70 mm out.

### Cost

`tools/manner/cost.cjs`: `StreetLife.update` on the South Embankment, four readings of 240 steps, two builds turn about, on a shared machine with a software renderer.

| | before | after |
| --- | --- | --- |
| Balanced, ms a frame | 1.28, 1.28 | 1.35, 1.42 |
| Smooth, ms a frame | 1.11, 1.16 | 1.10, 1.31 |
| Draw calls, Balanced / Smooth | 594 / 298 | 594 / 298 |
| Programs, Balanced / Smooth | 123 / 71 | 123 / 71 |

About a tenth of a millisecond. Whole-frame times on this machine ran from 26 to 227 ms from one frame to the next in either build, so they
say nothing either way; what the card is asked for is the same.

## 5. Pictures

`docs/screenshots/manner/`: strips, `before_` and `after_` the same people at the same moments. Made by
`tools/manner/strip.cjs` from the list in `tools/manner/strips.cjs`. Balanced
unless the name says `smooth` or `ultra`. `w07_turn` and `w08_stop_start` show most; `f01` (File 1), `f06` (File 6, evening) and `c01` (the castle's lookout)
are the cast, for which no strip was taken before (the machine's one browser was in demand): their before is the measure. On Ultra: near, and a hazy evening.

## 6. Checks

- `npm run typecheck`, `npm run lint`, `npm run build`: clean.
- Each alone, all passed: manner 12, gait 9, idle 15, sitting 6, salute 4, people 17, peopleTown 6, townsfolk 10, heldProps 8, crew 17,
  patrols 5, bandPlay 13, bodies 4, footing 12, platformFolk 4, castleFolk 8, figuresView 10, streams 4, parade 6, photographs 27.
  Three expectations of `idle.test.ts` were changed to match: a walker now has a sway of their own (up to 37 mm), the forearms' turns come back apart, and a
  pointing arm is read through `shaderArms`.
- CI on 22ce070 (everything but the last two small changes to the feet): all jobs passed. Minutes there, and on `lead/b10` at 6de1fd4: `gate` 9.7 (13.3),
  `budget` 16.1 (16.0), `settings` 8.8 (9.3), `launch` 11.7 (7.3), `a11y` 16.5 (12.9). No cap was raised. The browser suites were not run here.
- Programs at the title: 53, as before. Load to the title here, three runs: 25.8 s at the middle.

## 7. For the owner (all open, built as recommended)

- **D553** Nobody's walk is a limp or a joke; an old person's is shorter, lower and a little bent, no more.
- **D554** A walker looks at something about a quarter of the time, and at a gull only within 13 m.
- **D555** The drilled stay drilled: the salute is the same for everyone, and File 2's march is one step.
- **D556** The body may be drawn up to a fifth of a second behind the way the game has turned it; the place never is.
- **D557** Anybody the game moves faster than 2.6 m/s is drawn running, whatever it calls it.
- **D558** Past the near form (60 m, 35 on Smooth) and behind the camera nobody's feet are kept, for the cost's sake.

## 8. Handoffs

- `src/gull/app/game.ts`, one line: the street's `gaze` is told where the gull is.
- `src/render/bodyShape.ts` was not touched.

## 9. Left

The band's and the march's feet; the new standing acts of section 3; a pair of friends walking together who are not a patrol talk
to nobody; the gestures of the cast (one `shoo` for all of them).

## 10. A paragraph for `CLAUDE.md`

- **Everybody walks a walk of their own, and a foot put down stays where it is.** `mannerOf` (`src/render/manner.ts`) gives a
  person some twenty figures from who they are and their own number, and `gaitInto` takes them (`EVEN` is nobody's in particular). `Footwork`
  (`src/render/footwork.ts`) keeps each planted foot at its place in the world and answers with the way to draw them facing, which lags the
  game's in a turn (`stepped.yaw`): place what they hold by that, never by the game's heading. A shoe's turn and place aside ride in
  the fractions of `iTone`, so keep its whole numbers whole; one attribute slot is still free. `Gaze` (`gaze.ts`) turns heads and `Answers`
  (`answers.ts`) gives each their own shoo, both by the street's clock and changing nobody's place. The files' cast (`walkOn`, `figures.ts`) and the
  vessels' people (`crewView.ts`, in the vessel's frame) take the same walk: a mover of people hands `Footwork` where they are each frame, and
  `carried` when what they stand on moves. `HURRY`: past 2.6 m/s they are drawn running. `tests/gull/manner.test.ts` and
  `figuresView.test.ts` hold the feet; look at any change in a strip (`tools/manner/strip.cjs`), not a still.
