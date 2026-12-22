# Agent `pushback`: the town and the garrison push back in the files (W-6, Y-2, X-4, X-16, Y-7)

Brief: `reports/agents/briefs/pushback.md`. Branch `agent/pushback`, from `lead/briefs-dec22` 7776f84. Game logic
only: no scenery, no ground, no bake, no shader, no sound, no dependency.

| Item | State |
| --- | --- |
| 1. The town answers on the files' own routes (W-6) | **Built** |
| 2. File 1 meets the garrison once (Y-2, X-4; D163); the hazard medals' reach (X-16; D165) | **Built**; medals measured, none changed |
| 3. File 4's walk out has a decision (Y-7; D166) | **Built**: a new beat of the boat's own people, not `beats`' way over the plates |

"The stranger" is the literal stranger of `tests/gull/stranger.ts` on the review's twenty starts (`REVIEW_SEEDS`),
whole files, before (7776f84) and after.

## 1. The town answers (W-6)

Why there were so few: a person answered a gull within 6 m and about 6.7 m over them, and the stranger flies the
Embankment at 7 to 17 m, over and beside dozens of people. So somebody it is coming towards, or looking at from a
perch, now answers from where they are (`HAIL` and `Townsfolk.hail`, `src/gull/game/townsfolk.ts`): 8 to 28 m off
(20 for a perched gull), up to 17 m under it, inside the way the player looks, with a clear line. The nature each
person already has says which: a shover or thrower shouts up, a feeder holds a crust up, a shooer or a child waves,
someone nervous ducks if it will pass low over them, others point or salute.

- Nothing is thrown or given, nobody is shoved, and none of it is a fuss: no soldier hears it.
- One at a time with every other answer, 9 s after the last, 20 s once there have been eight; not the same person
  twice in a minute. Somebody beside the gull never waits for one: the one further off leaves it to them.
  (Without that rule `firststarts2` failed: ten starts were never once hit by a thrown crust.)
- `ANSWER_GAP_S`, `THIEF_GAP_S` and `FUSS_S` are as they were. Nobody is added, moved or taken away.

Answers in the first five minutes, twenty starts each (File 6's file runs to 11 minutes):

| File | before: min / mean / max | kinds | after: min / mean / max | kinds | finished before / after |
| --- | --- | --- | --- | --- | --- |
| 1 | 2 / 2.3 / 4 | 2 to 4 | **5 / 6.4 / 8** | 3 to 6 | 20 / 20 |
| 3 | 5 / 6.6 / 8 | 3 to 5 | **7 / 8.7 / 10** | 5 to 7 | 20 / 20 |
| 5 | 3 / 4.6 / 10 | 2 to 4 | **5 / 6.6 / 12** | 3 to 5 | 20 / 20 |
| 6 | 0 / 1.3 / 6 (five starts of twenty with none) | 0 to 4 | **3 / 7.6 / 9** (none with none) | 3 to 7 | 20 / 20 |
| 4 | 0 | | 0 (nobody of the street is within reach of its route: roof, river, submarine) | | 20 / 20 |

("Kinds" leaves out the ones who take no notice.) By kind:

- File 1: before, guards their food 20, shoo 16, salute 5, throw 3, point 1. After, shout 33, guard 27, wave 21,
  point 21, holds up a crust 10, shoo 8, salute 5, throw 3.
- File 3: before, shoo 33, feed 30, throw 26, point 23, ignore 12, flee 6, guard 1, dog 1. After, point 43, feed 32,
  throw 25, shout 20, duck 20, shoo 14, ignore 12, flee 6, guard 1, dog 1.
- File 5: before, ignore 27, shoo 25, point 14, flee 13, throw 9, feed 3. After, point 36, ignore 30, shoo 24, flee 13, wave 10, shout 10, throw 6, feed 3.
- File 6: before, point 17, feed 4, flee 3, throw 2. After, wave 38, holds up a crust 36, shout 34, point 26, flee 8, feed 4, duck 4, throw 2.

Where: in File 1 they were nearly all by the clerk's bench (40 of 45 within 30 m of (-300, 300)); now 58 of 128 are
there, 26 by the station on the way in, 34 on the Embankment to Bayard's Cove and on the way home. File 3's are on
the Quay and the Boat Float; File 5's on the North Embankment, half of them about
(-300, 500) and most of the rest about (-200, 700); File 6's (whole files, 220 in all) are 154 about (-300, 200) and 30
about (-300, 300) on the South Embankment, 20 about (-400, 500) and 11 by the castle. The incidents, the times and the worst
wait on the radio are the same file by file (File 1: one incident on every start, 97 to 103 s, 11.9 s).

Tests: `tests/gull/hails.test.ts` (each nature's distant answer, no fuss; not from behind, through a wall or from
far below; one at a time; four stranger starts of File 1). `strangerFinishes34`, `5` and `6` now also ask for three
answers or more (`WholeRun.answers`).

## 2. File 1 meets the garrison once (D163)

The tank's first crossing is as it was (`tankEntrance.test.ts`). When the dispatch is taken, the tank begins a round
again 50 m short of Duke Street's foot, only when the gull is 300 m from both places, or 150 m and with no line to
them, and nobody stands or drives there. It waits behind the houses; when the gull comes within 260 m it rolls to
the street's foot, halts, and once the player is looking its way within 130 m it lays its gun with everything the
gun already has: the plate, the whistle, the turret, Mother. The round is laid 4 m to the river's side, and **the
first round of File 1 is wide by rule wherever the gull is**: a shove, a squawk and "Tank 217 claims a near miss."
No tumble, the beak kept, no rung. After it the gun is as live as in free flight. Nobody comes: it goes on its way
after 90 s. It is a beat of the file (`RANGING`, `GarrisonPlay.callForRange`), not a retuned policy.

- A tank the player had not been told of (3 starts of 20) is introduced as it comes out; before that fix those three
  lost the lay to the reading.
- An aircraft's pass waits while the gun is being laid or the tank is out to lay it (`GarrisonPlay.busy`): on one
  start the jets' warning had taken the plate and the lay was lost. **The cost: the stranger's File 1 now ends with
  no pass on any of twenty starts; before, one passed on 7.** Anyone who stays longer still gets theirs.

Sixty starts, Files 1, 3 and 4, twenty each:

| | before | after |
| --- | --- | --- |
| met a hazard aimed at them (laid on, shot at, struck, tracked) | 0 of 60 | **20 of 60: all twenty of File 1**, none of Files 3 and 4 |
| in File 1: laid on / shot at / near miss / chalked | 0 / 0 / 0 / 0 | 20 / 20 / 20 / 0 |
| finished | 60 of 60 | 60 of 60 |

(The helicopters and the batteries are not laid in the stranger's town, so what they add in the browser is not
counted here.) The gun is laid 79 to 83 s in, and fires at 84 to 88 s, with the gull 38 to 55 m off over the Embankment.
"It missed. One practice round…" is dropped when the file's last lines want the radio, which for the stranger is
always: the toast is the remark.

Does it spoil the first file? By the numbers no: same finish, same time, nothing lost. **Nobody has seen it in a
browser**: I took no picture.

Tests: `tests/gull/ranging1.test.ts` (three stranger starts; the first round wide even dead on the gull and the
second not; the tank's patience).

**The three older hazard medals** (X-16), in a stranger's reach on sixty starts:

| Medal | Won | In reach |
| --- | --- | --- |
| `g.chalked` | 0 before, 0 after | 0 before. After, File 1's gun is live from its second round, 25 s after the first: the stranger's file is over by then, a player who stays can be chalked |
| `g.jet` | 0, 0 | An aircraft passes on 7 of 20 (File 1), 0 of 20 (File 3, over in 71 s), 16 of 20 (File 4) before; 0, 0, 16 after. A pass is the reach; the stranger was struck by none |
| `g.rotor` | 0, 0 | 0: by its schedule a helicopter comes at 150 to 280 s (`HELI_POLICY`), and the stranger's Files 1, 3 and 4 are done at 98 to 168 s. (By the policy's figures: the stranger's town lays no helicopter) |

None is changed: their rules, `where` and `CASES` rows stand (D165).

## 3. File 4's walk out (Y-7, D166)

On the pipe with the wheel, short of the mess table where Ilyin writes home, there was one thing to do: wait. Now
there are two, and the screen says both (`letterChoice`):

- **Wait until he seals it.** Costs up to 35 s of the stores. Nothing else: a Ghost still.
- **{call}.** He has heard a gull in a submarine, and goes aft to ask the captain whether there is a bird. The
  captain says what he always says; he comes back with the answer. The table is clear at once and for about 25 s.
  It costs a question asked aloud: one rung, so the stores hurry by a crate, and a Shadow, not a Ghost. Once a file.

`M4Watch.askTheCaptain`, `Mission4.canAsk`, `longCall`, `letterKey`. "Go" (`letterAsked`) is shown only while he is
away with time enough left to be past his table, from the same clock he walks by; his mind is on the question both
ways, and he looks at nobody. It cannot lose the file by itself. It is not offered with the boat roused (a gull
overhead is looked at then) or with the captain away.

`beats`' way over the plates was not rebuilt: it needed a way down, a lesson and a second wait, to end in the room
with the two ratings. This one uses the captain's joke, which the player has met, and a key they have.

The literal stranger does the first thing named, so it waits; an impatient one (`Stranger.patient = false`, for this
one form of prompt) calls. Ten starts each:

| | wheel | home | wheel to Mrs Wimbush | finished |
| --- | --- | --- | --- | --- |
| before (all wait) | 30.7 s | 127 to 135 s | about 100 s | 20 of 20 |
| after, waits | 30.7 s | 127 to 134 s | 97 to 103 s, 34.6 of it at the letter | 10 of 10, no incident |
| after, calls | 30.7 s | 95 to 99 s | **64 to 69 s** | 10 of 10, one incident |

The pilot, out along the pipe both ways: 20 of 20 unseen, ten Ghosts and ten Shadows. It saves no time by calling
(116 s against 118): it comes as he finishes a page, and then has Borovsky's back to wait for either way. So what a
call buys is the luck of his clock, which is what makes it a choice.

**A fault that was there before me:** the pilot's *old* way out, over the plates past Ilyin on tiptoe
(`outWithTheStores`), fails on 2 of the twenty starts (48514 and 127704), the same two before and after. It is
tested on one seed. The game offers that way to nobody.

Tests: `wayout4.test.ts` (he goes, asks, returns, looks at nobody, once; a call without the wheel sends nobody;
the twenty starts), `m4pilot.test.ts` (both ways on twenty starts).

## Every new line the player can read

| Where | Text |
| --- | --- |
| File 4, prompt `letterChoice` | Ilyin is writing home, and looks up at anything. Wait until he seals it, or {call}: he will go and ask the captain. |
| File 4, prompt `letterAsked` | He has gone to ask the captain. Walk along the pipe over his table with {forward}. |
| File 4, Mother `m4.letter` (changed) | The man at the mess table is writing home. Wait until he seals it. Or be heard, and he will ask the captain. That is a question asked. |
| File 4, Mother `m4.ask` | He has gone to ask the captain if there is a bird. There won’t be. The stores will hurry all the same. Walk on. |
| File 4, Ilyin | That was a gull. In a submarine. I will ask. |
| File 4, Ilyin | Captain. Permission to ask. Is there a bird? |
| File 4, Ilyin | There is no bird. I have asked. |

File 1 has no new line: the gun's own are used.

## Outside my ground (`// handoff: (pushback)`)

- `src/gull/game/movers.ts`, `mission.ts` (`stepMovers`): the movers are told which way the gull looks and whether it
  has a clear line to a point.
- `tools/unit-parts.cjs`: weights for the two new long test files.

## Checks

On the final code, on the shared machine: `npm run typecheck` 0; `npm run lint` 0; `npm test` in full 0 (235 files, 2,017
tests, 41 minutes). `origin/main` had not moved. No build, no browser suite and no picture. The twenty-start figures come
from a probe that is not committed.

Failures on the way, all put right: `firststarts2` (nobody was ever hit by a thrown crust, because a distant answer held up
the near ones); `hails` (ten answers in one start of File 1, so 6 s became 9); three File 1 starts not laid on; and the new
pilot test of File 4, whose pilot was heard by Borovsky once until it kept a second or two in hand on "go" (it turns
before it steps off; the literal stranger was never seen on that "go").

## Sounds I would have liked

A person calling up to a roof, further off and with the street in it: the shout and the wave use the near "oi", "shoo"
and "whoop". A pen put down on a steel table. The gun's report coming back off Kingswear.

## Left, and for the lead

- `CLAUDE.md` (not mine to edit) wants three sentences: hails (`HAIL`), File 1's ranging shot (`RANGING`, and that a
  pass waits for the gun), and File 4's choice.
- Nobody has looked at any of this drawn. Worth one picture: the tank at Duke Street's foot from 80 m down the
  Embankment, with the plate up.

## Decisions

| No. | Question | Built | Recommended |
| --- | --- | --- | --- |
| D163 | Whether File 1 meets the garrison | Once, on the way home: laid on, warned and missed by rule | Keep it |
| D164 | How often the town answers from further off | 9 s apart, 20 s after eight in a file; no fuss | Keep it; `HAIL.gapS` is the one number (6 s gave 8 to 9 in File 1) |
| D165 | Whether a hazard medal should be free flight's alone | None changed | Leave all three as they are. The rotor's is in practice free flight's, but it is secret until earned, so the case misleads nobody |
| D166 | What the call costs in File 4 | One rung (a crate hurried) and the Ghost; once a file | Keep it. A free call would be no decision |
