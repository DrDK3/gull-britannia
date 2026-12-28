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

