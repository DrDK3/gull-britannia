# Brief: no two people move alike (agent manner)

Read `CLAUDE.md` in full ("A person walks by the ground covered, and the walk is worked once a person a frame, not
in the shader", "Somebody standing or sitting does things there, and their feet stay where the plan put them",
"A deckchair and the person in it are drawn from one side view", "What is carried in the hand goes with whoever
carries it", "A salute of the street is four angles", "A person is a skin, and what they wear is in it", "Two men
in one uniform are two men", "The street's people are solid, the same on both presets, and answer the gull",
"A person's feet are on what is drawn", "Nothing that drives or walks is turned or moved at once", "The garrison's
foot patrols are walkers with a mate", "The people at the castle in free flight go round", "The river's vessels
are manned by a plan, and drawn by the street", "The folk band on the bandstand is a plan" and "The hero gull has
no outline: it is drawn by what each vertex is, and people's cloth by where it is on the body" bind every line you
write), then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all of it
binds; its list of the owner's requests is history), then `reports/agents/walkout.md`, `standing.md`, `people.md`,
`townsfolk.md`, `castlefolk.md`, `cast.md`, `figures2.md` and `portrait.md` (each sitting on people so far, and
what each left), and the code: `src/render/gait.ts`, `idle.ts`, `people.ts` (the people's shader and `ACT`),
`population.ts` (`StreetLife.stepGait`, `stepIdle`, `idleRoom`, and where each person's instance attributes are
written), `sitting.ts`, `bodyShape.ts`, `closeDetail.ts`, `src/gull/view/crewView.ts`, `figures.ts`, `rig.ts` and
`missionView.ts` (how the cast is moved), `src/gull/game/townsfolk.ts` and `townsfolkPlay.ts` (who walks where,
and how each answers a gull: read, and see "what must not change"), `src/studio/subjects.ts` and `studio.html`
(the bench where one person is turned round and a pose is frozen), and the tests `tests/gull/gait.test.ts`,
`idle.test.ts`, `sitting.test.ts`, `salute.test.ts`, `people.test.ts`, `peopleTown.test.ts`, `townsfolk.test.ts`.
Then this brief.

- Branch: `agent/manner`. Preview port: the one the lead gives you. Scratch: the path the lead gives you.
- Decisions you take for the owner: D553 to D558. Build what you recommend and record each as open.
- The owner's words, 28 December: **"Please improve people animations, I need them to be more varied and
  natural."** Before that: "please make people's movement more natural and less stunted" (12 December) and, of the
  castle's visitors, "at the moment they are like statues" (24 December). The owner has now asked three times.

## Why you are here

The street has some 1,290 people, 300 of them walking. Since `walkout` a walker's feet are planted and keep pace
with the ground; since `standing` whoever stands or sits shifts their weight and now and then looks at a watch.
Both were sittings on correctness. What the owner sees is the sum: **everybody who walks, walks the same walk.**
`gaitInto(out, o, phase, stride, run)` has one person in it; the only thing of their own a walker brings is their
height (`strideFor(speed, scale)`). An old man, a child, a girl in a narrow skirt, a private on patrol and a
porter with a case are one set of joints at five sizes. The walk starts and stops as a weight fading in. Nobody
turns their head to anything as they go. Past the near form's reach everyone sways by one rule of the shader.

Two words, two halves:

- **Varied:** a person's walk is theirs, told by who they are, and their neighbour's is another.
- **Natural:** a walk has a beginning and an end, a body turns from the head down, eyes go to things, a load
  changes how it is carried, and a hill is climbed.

## Order of work

1. **Watch first, in filmstrips.** A still cannot show a walk. Make a strip tool of your own (eight to twelve
   frames a stride, the game stepped between frames with `game.frozen`, from the side, from the front and from a
   gull's height) and take strips, before a line is changed, of: ten walkers side by side on the studio's bench;
   the South Embankment at a walking gull's height; Fairfax Place; a patrol pair; the castle's visitors; a ferry's
   crew; a walker starting, stopping, turning a corner, going up Castle Steps and down a kerb; one who flees the
   gull, and one who comes back calm. Then **measure what you see, and keep the measures as your "before"**: how
   alike two neighbours' joint angles are through a stride (the variety between people), the foot's slide while
   planted, the largest change of any joint in a sixtieth of a second, how far the head turns from the body's
   heading and how often. Write down, in order, what reads as a machine.
2. **A walk of one's own.** Give each person a manner worked out once from who they are (`IdleWho` and the
   person's look already say man or woman, child, age, what is worn and what is carried) and from their own
   number, and let `gaitInto` take it: cadence against stride for the same speed, step width and how far the toes
   turn out, how much the arms swing and how bent they are carried, the pelvis's rise and roll, the trunk's lean
   and twist, the head's carriage; an old person's shorter step, stoop and slower swing; a child's quick short
   steps and the odd skip; a narrow skirt's or a heel's short step from the knee; hands in pockets and no swing; a
   soldier's arms; a heavy case that pulls its shoulder down and stills that arm while the other swings wider; a
   pram or a barrow pushed. The numbers are sent as they are now: **the people's shader has fifteen of a program's
   sixteen attribute slots and `portrait` left the last one free on purpose; do not spend it without saying why
   nothing else would do.** Planted feet stay planted and the knees never jump: `tests/gull/gait.test.ts` must
   hold for every manner, not for the mean one.
3. **Beginnings, ends and turns.** A walker who stops takes a last shorter step and brings the feet together; one
   who sets off shifts the weight and leads with a foot; a turn starts at the head and shoulders and the feet
   follow in steps, never a figure spun on its heel like a signpost (the game eases the heading: read how, and
   draw to it); a body leans a little into a corner taken briskly, up a hill the step shortens and the trunk
   comes forward, down it the knees give. On steps the feet land on the treads as drawn where the treads are
   drawn.
4. **Eyes and company.** A walker's head goes now and then to what a person would look at: a shop window they
   pass, the river, a ship, a soldier, a dog, the gull overhead, somebody coming the other way; and comes back.
   Two who walk together (a patrol and its mate, a couple) keep step or pointedly do not, and turn to each other
   to talk. Somebody who gives way on a pavement turns a shoulder. All of it by rule from the person's number and
   the street's clock, the same on both presets, and nothing that changes where anybody is.
5. **Standing, where the last sitting stopped** (`standing.md` §6): the far form's one sway (give it the person's
   own phase and measure, at no cost to a frame); the hand that holds what cannot move; a crowd on an occasion;
   one or two acts that 1967 would have and the street has not (a newspaper, a pram rocked, a child pulled
   along by the hand, a headscarf tied, a bicycle held; the game is for families: nobody lights up).
6. **The answers to a gull.** Flee, kick, throw, feed, shoo, duck, chase, point and salute are the moments the
   player looks hardest at a person. Each should have a wind-up and a recovery, and two people who shoo should not
   shoo alike. Timing that the game reads (when a kick lands, when food leaves the hand) stays exactly where the
   game has it.
7. **Everybody else who is a person.** The files' cast (guards, officers, Mr Widger, the queue at the ferry), the
   garrison's patrols and sentries ("human, a bit bored, fond of tea": a sentry who has stood an hour stands like
   it), the castle's visitors, the vessels' crews, the batteries' crews, the band, the platform's people. Find out
   how each is moved (the street's shader, `crewView.ts`, the cast's own rig) and bring the worst of them to the
   street's standard, in the order a player meets them. Say which you did not reach.
8. **Reduced motion.** Under it a person still walks (legs that do not move while the body travels would be
   worse), but nothing sways, bobs, nods or gestures that need not: say exactly what you still and hold it in a
   test.

## What must not change

- **Where anybody is, and when.** People are solid, the same on both presets, and the files are flown through
  them by tests on twenty seeds: no walker's place, pace, route or pause, no stander's spot, no answer's timing,
  nothing under `src/gull/game/` (if a thing you want needs the game, for instance walkers who stop at a shop
  window, write it as a plan of one page with what it would re-deal, and build it only after everything above is
  done, pictured and pushed, with `tests/gull/firststarts1.test.ts`, `firststarts2.test.ts`, `peopleTown.test.ts`
  and `openings.test.ts` passing unchanged). No bake: the lead's trial bake after you must change no cell and no
  list.
- **The cost of the street.** The walk is worked on the CPU once a person a frame because the shader could not
  afford it, and the standing pose only within the near form's reach. Measure the street's step and a whole
  frame before your first change and after your last, on Balanced and Smooth, as `reports/backlog.md` row C-23
  says (the two builds turn about in one sitting, four readings a frame); the `budget` and `gate` suites must
  pass with no cap raised and no new program at the title on Smooth (53 of 56 used).
- **Nothing that mocks.** A manner is a way of walking, never a joke about a body, an age or a people. The
  garrison is human and a bit bored; nobody limps for a laugh.
- **Other agents' ground:** `windscreen` (the road vehicles' glass and the people seated in them:
  `src/render/period/vehicles.ts`, `geom.ts`; it reads `bodyShape.ts` and changes none of it) and `goods`
  (Kingswear's yard and its men: `src/render/period/platformFolk.ts` and a new plan of yard hands, who use the
  acts that exist: if you add an act a man at work would have, a shovel, a barrow, a lamp swung, a flag shown,
  say so in your report and `goods` or the lead will give it to them).

## What to hand back

`reports/agents/manner.md`: what read as a machine, ranked; what a manner is and how it is worked and sent; the
measures before and after (variety between neighbours, foot slide, the largest jump of a joint, head turns);
filmstrips before and after at the same places on Balanced and Smooth, and near to on Ultra (in
`docs/screenshots/manner/`, JPEG, small: a strip is one picture of many frames); the street's cost before and
after; tests of your own (every manner keeps planted feet and unjumping knees; fifty neighbours are not in step
and no two of twenty are within a tolerance you name of each other's joints through a stride; a stop and a start
never slide a foot more than you say; reduced motion); which people you did not reach; what is left, in the order
a player would notice it; your decisions D553 to D558 as open rows for the lead; every `// handoff:`; and at the
foot a paragraph for `CLAUDE.md`.

If time runs short: steps 2 and 3 for the street's walkers, measured and pictured and pushed, are worth more than
all eight half done.
