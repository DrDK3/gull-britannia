# The exercise after File 2: Qualification, Low Flying (Vessels)

Agent `qualify`, branch `agent/qualify`. The proposal is `docs/design/exercise.md`, the brief `reports/agents/briefs/qualify.md`.

A row on the title once File 2 is done. From the Dorothy May's wheelhouse the gull flies at the cruiser's bows, down File 7's lane under File 7's own guns, and out past her stern to the Examiner's chair, which is on a raft. It takes about fifty seconds, cannot be lost, and ends in the ship's gunnery log, written from what the gull did, and then a form.

## What is where

- `src/gull/game/gunlane.ts`: the cruiser's lane and her light guns, taken out of `m7.ts` whole. `GunLane` is a `Mission` that knows her frame (`at`, `inShip`), what her guns can see (`sight`), the lay, the bursts and the chalking. `Mission7` and `Exercise` both extend it.
- `src/gull/game/exercise.ts`: the exercise (`q1`, `EXERCISE_ID`): orders, prompts, markers, the log's events, the three grades, `Results.exercise`.
- `src/gull/game/story/exercise.ts`: every word of it, the log's author and `exerciseWords()`. `story/trouble.ts` can now write a report to the second and with a second footnote.
- `src/gull/view/examRaft.ts`: the chair on its raft. Drawing and the file's own solids: nothing of it is fixed scenery and **nothing needs a bake**.
- `src/gull/ui/ExerciseEnd.tsx`: the log's page and the form's. The row is in `App.tsx`, after Free flight (`data-exercise`).
- `src/gull/app/progress.ts`: `qualified?: { grade, time }`, optional, so an old save reads as before; `withQualification` keeps the better. `service.ts`: one line on the service record.

## The three logs, as the pilot's three flights wrote them (seed 1967)

### by the form
CRUISER PROTOKOL · THE RANGE · GUNNERY LOG (LIGHT GUNS, CHALK) · Lt Melkov, acting · 8.6.67  
09.40.00 Took over the light guns. Guns: correct. Chalk: in its box. Targets: none. This is usual.  
09.40.02 Gull, one, right ahead, very low. No gun bears over the bows. I have written to the builders about this.  
09.40.24 Gull close to port, below the deck. Not engaged: the guns do not look down. Nor, by order, do we.  
09.40.28 Gull between the ship and the store lighters. That space is for stores.  
09.40.29 Gull passed under the forward boat boom. Painters report wind.  
09.40.31 Gull passed under the after boat boom also. That is not chance. That is a route.  
09.40.41 Found, made fast to our stern: raft, one. On the raft: chair, one. On the chair: the gull. Nobody has signed for the chair.  
CHALK: expended, nil. To be accounted for, nil. I have ruled a line under it. It is a very straight line.  
Minute by the Supply Officer: If nothing was fired, why is there a page? Lt Melkov: It was a good gull.  

### up into the guns and back
CRUISER PROTOKOL · THE RANGE · GUNNERY LOG (LIGHT GUNS, CHALK) · Lt Melkov, acting · 8.6.67  
09.40.00 Took over the light guns. Guns: correct. Chalk: in its box. Targets: none. This is usual.  
09.40.02 Gull, one, right ahead, very low. No gun bears over the bows. I have written to the builders about this.  
09.40.24 Gull close to port, below the deck. Not engaged: the guns do not look down. Nor, by order, do we.  
09.40.28 Gull between the ship and the store lighters. That space is for stores.  
09.40.29 Gull passed under the forward boat boom. Painters report wind.  
09.40.31 Gull passed under the after boat boom also. That is not chance. That is a route.  
09.40.33 Gull to port, where the guns can see it. Engaged with chalk.  
09.40.35 Gull outside the store lighters, in plain view. Engaged with chalk. It did not seem to be hiding.  
09.40.37 Gull chalked. It fell a little way, thought about it, and went on.  
09.40.43 Gull chalked a second time. It is the same gull. It is whiter.  
09.40.47 Found, made fast to our stern: raft, one. On the raft: chair, one. On the chair: the gull. Nobody has signed for the chair.  
CHALK: expended, 8 rounds. On the gull, 2. In the sea, 6. All of it to be accounted for by noon.  
Minute by the Supply Officer: Chalk is issued for exercises. Was this an exercise? Lt Melkov: Not one of ours.  

### outside the lighters
CRUISER PROTOKOL · THE RANGE · GUNNERY LOG (LIGHT GUNS, CHALK) · Lt Melkov, acting · 8.6.67  
09.40.00 Took over the light guns. Guns: correct. Chalk: in its box. Targets: none. This is usual.  
09.40.02 Gull, one, right ahead, very low. No gun bears over the bows. I have written to the builders about this.  
09.40.16 Gull ahead, but high enough to see. Engaged with chalk.  
09.40.21 Gull chalked. It fell a little way, thought about it, and went on.  
09.40.26 Gull chalked a second time. It is the same gull. It is whiter.  
09.40.30 Gull to port, where the guns can see it. Engaged with chalk.  
09.40.31 Gull outside the store lighters, in plain view. Engaged with chalk. It did not seem to be hiding.  
09.40.33 Third time. I begin to feel I know it.  
09.40.40 Chalked. See above.  
09.40.53 Gull to port, where the guns can see it. Again. Nobody has told it.  
09.41.16 Found, made fast to our stern: raft, one. On the raft: chair, one. On the chair: the gull. Nobody has signed for the chair.  
CHALK: expended, 24 rounds. On the gull, 7. In the sea, 17. All of it to be accounted for by noon.  
Minute by the Supply Officer: Chalk is issued for exercises. Was this an exercise? Lt Melkov: Not one of ours.  

## The briefing

SECTION G / EXERCISE  
THE RANGE, OFF DARTMOUTH · THURSDAY 8 JUNE 1967 · 09.40 HRS  
Qualification, Low Flying (Vessels)

> Every year each operative qualifies in low flying past a vessel. There is a form.
>
> The Section has no vessel. The garrison’s cruiser is in the Range for the day. The Navy has not been asked.
>
> The Examiner is the Chairman of the Committee. He does not go afloat. He has sent his chair. It is on a raft, astern of her.
>
> She fires chalk at gulls.

1. In over her bows, under seven metres.
2. Down her port side, below her deck, under both boat booms.
3. Out past her stern. Land on the chair.

MOTHER, for the Committee

## Mother's remark, by the grade

- **Clean:** Qualified. It is good for one year. I have looked for the reason we need it and there is another form.
- **Chalk:** Qualified, with chalk. The form has a box for chalk, so somebody has done this before you.
- **Route:** Qualified. You went round the outside. There was no box for that. I have ruled one.

## Every new line

- `exercise.title` Qualification, Low Flying (Vessels)
- `exercise.row` Exercise: Low Flying (Vessels)
- `exercise.blurb` two minutes, one cruiser, one form; it cannot be lost
- `exercise.briefing.file` SECTION G / EXERCISE
- `exercise.briefing.dateline` THE RANGE, OFF DARTMOUTH · THURSDAY 8 JUNE 1967 · 09.40 HRS
- `exercise.briefing.brief` Every year each operative qualifies in low flying past a vessel. There is a form. The Section has no vessel. The garrison’s cruiser is in the Range for the day. The Navy has not been asked. The Examiner is the Chairman of the Committee. He does not go afloat. He has sent his chair. It is on a raft, astern of her. She fires chalk at gulls.
- `exercise.briefing.orders[0]` In over her bows, under seven metres.
- `exercise.briefing.orders[1]` Down her port side, below her deck, under both boat booms.
- `exercise.briefing.orders[2]` Out past her stern. Land on the chair.
- `exercise.briefing.signed` MOTHER, for the Committee
- `exercise.objectives.bows` Fly in over the cruiser’s bows, under seven metres
- `exercise.objectives.lane` Go down her port side, under both boat booms
- `exercise.objectives.mark` Land on the Examiner’s chair, astern of her
- `exercise.perches.dorothy:wheelhouse.name` Dorothy May’s wheelhouse
- `exercise.perches.dorothy:wheelhouse.hint` At anchor, dead ahead of the cruiser. Time is taken from here.
- `exercise.perches.chair.name` The Examiner’s chair
- `exercise.perches.chair.hint` On loan from the Committee. It is a good chair.
- `exercise.toasts.time` Time is being taken
- `exercise.toasts.chalked` Chalk on the form: %n%. Your breath is gone, and comes back
- `exercise.toasts.near` Chalk, close by. Get out of her sight
- `exercise.toasts.offForm` Not the route on the form. The chair will still do
- `exercise.toasts.onForm` Back on the route on the form
- `exercise.toasts.done` The chair: occupied
- `exercise.prompts.off` Take off: {flap}. Then straight at her bows, low.
- `exercise.prompts.up` Take off: {flap}. Then low, for the marker.
- `exercise.prompts.bows` Fly straight at her bows, low: under seven metres.
- `exercise.prompts.round` Fly low, close round her bow, and down the side with the lighters.
- `exercise.prompts.lane` Fly low, between her and the lighters, under both booms.
- `exercise.prompts.stern` Fly lower still, close along her side, and out past her stern.
- `exercise.prompts.back` Fly low, for the marker: the chair is astern of her.
- `exercise.prompts.land` Land on the chair: hold {land} at the marker.
- `exercise.prompts.seenAhead` Fly low. She can see you: under seven metres, dead ahead of her.
- `exercise.prompts.seenHigh` Fly lower. She can see you: down, below her deck.
- `exercise.prompts.seenWide` Fly close in. She can see you: up against her side, below her deck.
- `q1.start[0]` Good morning, Scrumpy. The examination begins when you leave the wheelhouse. Straight at her bows, under seven metres.
- `q1.start[1]` She cannot fire over her own bows, or down her own side. Anywhere else, it is chalk.
- `q1.idle[0]` The Examiner is a chair. It can wait all day, and it is being paid to. Off you go, with {flap}.
- `q1.arc[0]` Good. Now her port side. She is facing you, so that is on your right.
- `q1.lane[0]` Between her and the lighters. There are two booms across it. Under both, please. The form is particular.
- `q1.stern[0]` That is the difficult part. Her deck is lower from here, so you must be. Close to her, past her stern: the red flag is the chair.
- `q1.seen[0]` A whistle means her guns have you. Then it is chalk. Down, out of their sight, before they finish.
- `q1.chalkHigh[0]` Chalk. It brushes off. You were too high: her guns do not point down. Get below her deck.
- `q1.chalkWide[0]` Chalk. It brushes off. You were out in the open. Right up against her side, they cannot see you.
- `q1.offForm[0]` That is not the route on the form. Land on the chair all the same. I shall see if there is a box for it.
- `q1.away[0]` You have left the examination. It has not left you. The marker is on it whenever you like.
- `q1.passed[0]` That is the chair. Sit still a moment. He likes people to sit still.
- `melkov.seen[0]` Gull. Port light guns, stand by the chalk.
- `melkov.seen[1]` The gull again. Stand by.
- `melkov.seen[2]` Yes. I see it. Stand by.
- `melkov.fire[0]` Chalk! One round! Count it!
- `melkov.fire[1]` Again! And count it!
- `melkov.fire[2]` Carry on! I am counting!
- `melkov.under[0]` Below us. Leave it. That is free.
- `melkov.under[1]` It is under the deck. Nobody lean out.
- `melkov.chalked[0]` A hit. That one I can account for.
- `melkov.chalked[1]` A hit. Write it down.
- `remark.clean` Qualified. It is good for one year. I have looked for the reason we need it and there is another form.
- `remark.chalk` Qualified, with chalk. The form has a box for chalk, so somebody has done this before you.
- `remark.route` Qualified. You went round the outside. There was no box for that. I have ruled one.
- `as.clean` Qualified
- `as.chalk` Qualified, with chalk
- `as.route` Qualified, by a route not on the form
- `record.clean` Qualified: low flying, vessels
- `record.chalk` Qualified: low flying, vessels, with chalk
- `record.route` Qualified: low flying, vessels, by a route not on the form
- `form.stamp` SECTION G / FORM 12L (VESSELS)
- `form.heading` Certificate of Qualification, Low Flying
- `form.rows.vessel` Vessel
- `form.rows.route` Route
- `form.rows.booms` Boat booms passed under
- `form.rows.chalk` Chalk on the candidate
- `form.rows.time` Time, wheelhouse to chair
- `form.rows.before` Best before it
- `form.rows.examiner` Examiner
- `form.vessel` One cruiser. Not asked.
- `form.onForm` On the form
- `form.offForm` Not on the form
- `form.nil` Nil
- `form.noBefore` None. This is the first.
- `form.examiner` One chair. Present throughout. Did not comment.
- `form.kept` Entered on the service record.
- `form.better` Better than the last. The service record has been corrected.
- `form.notBetter` Not better than the last. The service record keeps the last, and says nothing.
- `form.signed` MOTHER, for the Examiner
- `offered` Added to your folder: an exercise. It is on the title, beside the files. It has no number and cannot be lost.
- `log.heading` CRUISER PROTOKOL · THE RANGE · GUNNERY LOG (LIGHT GUNS, CHALK) · Lt Melkov, acting · 8.6.67
- `log.lines.gun.watch` Took over the light guns. Guns: correct. Chalk: in its box. Targets: none. This is usual.
- `log.lines.gun.idle[0]` Crabber at anchor, right ahead. Gull on its wheelhouse. Neither has moved.
- `log.lines.gun.idle[1]` The same gull. I have stopped looking at it. It has not stopped looking at us.
- `log.lines.gun.gull` Gull has left the crabber. Something is happening.
- `log.lines.gun.arc[0]` Gull, one, right ahead, very low. No gun bears over the bows. I have written to the builders about this.
- `log.lines.gun.arc[1]` Gull right ahead again, very low. The builders have not replied.
- `log.lines.gun.lost[0]` Gull in sight. Trained on it. Gull gone before the order. It was going to be a good order.
- `log.lines.gun.lost[1]` Gull in sight, and gone again.
- `log.lines.gun.open.ahead[0]` Gull ahead, but high enough to see. Engaged with chalk.
- `log.lines.gun.open.ahead[1]` Gull ahead and high again. Engaged.
- `log.lines.gun.open.port[0]` Gull to port, where the guns can see it. Engaged with chalk.
- `log.lines.gun.open.port[1]` Gull to port, where the guns can see it. Again. Nobody has told it.
- `log.lines.gun.open.outside[0]` Gull outside the store lighters, in plain view. Engaged with chalk. It did not seem to be hiding.
- `log.lines.gun.open.outside[1]` Gull still outside the lighters. Engaged.
- `log.lines.gun.open.starboard[0]` Gull to starboard. The starboard guns were surprised to be asked. Engaged with chalk.
- `log.lines.gun.open.starboard[1]` Gull to starboard. Engaged.
- `log.lines.gun.open.over[0]` Gull over the ship. Engaged with chalk. Some of the chalk came down on us.
- `log.lines.gun.open.over[1]` Gull over the ship. Engaged. Swept up afterwards.
- `log.lines.gun.open.astern[0]` Gull astern, going away. Engaged with chalk, for form’s sake.
- `log.lines.gun.open.astern[1]` Gull astern again. Engaged.
- `log.lines.gun.chalked[0]` Gull chalked. It fell a little way, thought about it, and went on.
- `log.lines.gun.chalked[1]` Gull chalked a second time. It is the same gull. It is whiter.
- `log.lines.gun.chalked[2]` Third time. I begin to feel I know it.
- `log.lines.gun.chalked[3]` Chalked. See above.
- `log.lines.gun.ceased` Gull out of sight. Ceased. Chalk expended, rounds: %n%.
- `log.lines.gun.under.port` Gull close to port, below the deck. Not engaged: the guns do not look down. Nor, by order, do we.
- `log.lines.gun.under.starboard` Gull close to starboard, below the deck. Not engaged. There is nothing on that side to look at.
- `log.lines.gun.lane[0]` Gull between the ship and the store lighters. That space is for stores.
- `log.lines.gun.lane[1]` Gull between the ship and the lighters again. It has no stores.
- `log.lines.gun.boom[0]` Gull passed under the forward boat boom. Painters report wind.
- `log.lines.gun.boom[1]` Gull passed under the after boat boom also. That is not chance. That is a route.
- `log.lines.gun.overboom` Gull passed over a boat boom. The boom is for boats. No regulation.
- `log.lines.gun.met[0]` A noise to port. The gull has met part of the ship. No damage to the ship.
- `log.lines.gun.met[1]` A second noise to port. No damage to the ship.
- `log.lines.gun.lighter` Gull sitting on a store lighter. A gull that sits is not a target. It is stores.
- `log.lines.gun.deck` Gull sitting on our deck. The guns do not bear on our deck. This is considered a good feature.
- `log.lines.gun.water` Gull on the water. Not engaged. It is allowed to swim.
- `log.lines.gun.away` Gull left, towards the land. Guns secured.
- `log.lines.gun.back[0]` Gull came back. I think the same gull.
- `log.lines.gun.back[1]` Gull came back. I know it by the chalk.
- `log.lines.gun.chair[0]` Found, made fast to our stern: raft, one. On the raft: chair, one. On the chair: the gull. Nobody has signed for the chair.
- `log.footnote` Minute by the Supply Officer: Chalk is issued for exercises. Was this an exercise? Lt Melkov: Not one of ours.
- `log.otherwise` Minute by the Supply Officer: If nothing was fired, why is there a page? Lt Melkov: It was a good gull.
- `File 7’s briefing, qualified only` You have qualified for this. That is not the same as being ready.

The key before each line is its place in `exerciseWords()`; `%n%` is a count.

## The flights

The pilot, with the player's inputs only, on the real town. The time is the form's, wheelhouse to chair. The same seed gives the same log.

| Route | Seed | Grade | Time (s) | Booms | Rounds | Chalked |
| --- | --- | --- | --- | --- | --- | --- |
| by the form | 1967 | clean | 41.1 | 2 | 0 | 0 |
| by the form | 1 | clean | 41.3 | 2 | 0 | 0 |
| by the form | 2 | clean | 41.2 | 2 | 0 | 0 |
| by the form | 3 | clean | 41.2 | 2 | 0 | 0 |
| by the form | 4 | clean | 41.1 | 2 | 0 | 0 |
| by the form | 5 | clean | 41.3 | 2 | 0 | 0 |
| by the form | 6 | clean | 41.3 | 2 | 0 | 0 |
| by the form | 7 | clean | 41.3 | 2 | 0 | 0 |
| up into the guns and back | 1967 | chalk | 47.0 | 2 | 8 | 2 |
| up into the guns and back | 1 | chalk | 49.5 | 2 | 8 | 4 |
| up into the guns and back | 2 | chalk | 48.6 | 2 | 7 | 3 |
| up into the guns and back | 3 | chalk | 47.0 | 2 | 8 | 2 |
| up into the guns and back | 4 | chalk | 47.2 | 2 | 8 | 3 |
| up into the guns and back | 5 | chalk | 66.7 | 2 | 9 | 3 |
| up into the guns and back | 6 | chalk | 49.6 | 2 | 8 | 4 |
| up into the guns and back | 7 | chalk | 46.6 | 2 | 8 | 2 |
| outside the lighters | 1967 | route | 76.6 | 0 | 24 | 7 |
| outside the lighters | 1 | route | 73.0 | 0 | 27 | 12 |
| outside the lighters | 2 | route | 89.3 | 0 | 25 | 12 |
| outside the lighters | 3 | route | 76.8 | 0 | 24 | 8 |
| outside the lighters | 4 | route | 58.9 | 0 | 25 | 7 |
| outside the lighters | 5 | route | 64.1 | 0 | 24 | 9 |
| outside the lighters | 6 | route | 71.6 | 0 | 24 | 13 |
| outside the lighters | 7 | route | 57.7 | 0 | 23 | 8 |

The literal stranger, who does what the screen says and no more:

| Hand | Seed | Outcome | Time (s) | Booms | Rounds | Chalked | Longest reading wait (s) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| mouse | 1 | clean | 45.4 | 2 | 1 | 0 | 0.0 |
| mouse | 2 | clean | 42.5 | 2 | 1 | 0 | 0.0 |
| mouse | 3 | clean | 45.2 | 2 | 1 | 0 | 0.0 |
| mouse | 4 | clean | 42.3 | 2 | 1 | 0 | 0.0 |
| slowest trackpad | 5 | clean | 42.5 | 2 | 1 | 0 | 0.0 |
| slowest trackpad | 6 | clean | 42.5 | 2 | 1 | 0 | 0.0 |
| thumbs | 1000 | complete, no button missing | 47.2 (the file's clock) | | | | |
| thumbs | 8919 | complete, no button missing | 47.3 (the file's clock) | | | | |
| thumbs | 16838 | complete, no button missing | 47.2 (the file's clock) | | | | |
| thumbs | 24757 | complete, no button missing | 47.3 (the file's clock) | | | | |

It cannot be lost: `exercise.test.ts` waits five minutes on the wheelhouse, flies to Dartmouth and back, is chalked ten times, and flies straight to the chair from astern. Each can still be flown to the chair and ends with a form.

## File 7 is unchanged

- A probe took eleven runs of File 7 and hashed the flight, the guns, the alert, the prompts, the events and the orders at every step (sha256). The digests were the same before the lane was taken out of `m7.ts`, after it, and on the finished branch with `lead/b10` merged.
- Its own tests were not edited and pass: `m7`, `m7pilot`, `m7walkin`, `m7craft`, `cruiser`, `latefiles`.
- Its briefing is letter for letter the same unless the player has qualified (D698; `exerciseDesk.test.ts`).

## The first click and the frame

One run each on this machine's software renderer at 960×540, with other work on the machine. They show that the exercise costs no more than File 7. They are not a player's figures.

| Preset | | Title to briefing (s) | Begin to Ready (s) | Ready to flying (s) | In all (s) | Frame at the start, median of 10 (ms) | Draw calls | Triangles |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Smooth | The exercise | 3.2 | 5.0 | 1.7 | 10.0 | 644 | 233 | 1,183,405 |
| Smooth | File 7 | 4.1 | 5.5 | 2.0 | 11.6 | 680 | 266 | 1,308,408 |
| Balanced | The exercise | 7.5 | 9.6 | 4.2 | 21.2 | 1334 | 359 | 1,900,706 |
| Balanced | File 7 | 8.3 | 10.9 | 4.9 | 24.1 | 1466 | 411 | 2,077,684 |

The exercise uses the figures and models File 7 uses, less its story's, and the raft.

## Decisions, each open

- **D693** Its own id, `q1`, and its own class. The lane and the guns are shared (`GunLane`). A mode of File 7 would have needed a test at every one of File 7's story beats. It is in `OPERATION_IDS`, and on purpose not in `OPERATIONS`, `FILE_IDS` or `STORY`: it has no number, medal, orders, photograph or field book page.
- **D694** Thursday 8 June 1967, 09.40, the morning after the parade: 6 knots from 240°, clear, the ebb at about 0.9 m, which leaves enough of her side to hide under. The bible's calendar and wind tables have the row.
- **D695** The mark is the Examiner's own chair, on a raft made fast to her stern, under a red flag. Standing anywhere on the raft ends the exercise.
- **D696** A chalking costs the tumble, the breath and an entry on the form. There is no alert ladder, because there is nobody to fool. `alert.ts` is untouched.
- **D697** Clean is better than chalk, chalk than the route, then the shorter time. It can be bettered and never lost. It is worth 3, 2 or 1 days' seniority, on one line of the service record.
- **D698** Added, for those who have qualified only: "You have qualified for this. That is not the same as being ready."

## Verified

Type check and lint are clean and the build succeeds. The full `npm test` was not run here, by the brief; CI runs it. Each file alone, on the branch with `lead/b10` merged unless it says otherwise:

| Unit tests | Result | Exit |
| --- | --- | --- |
| exercise | 33 passed (33) | 0 |
| exerciseWords | 4 passed (4) | 0 |
| exerciseDesk | 11 passed (11) | 0 |
| examRaft | 3 passed (3) | 0 |
| exerciseStranger | 10 passed (10) | 0 |
| story | 16 passed (16) | 0 |
| text | 7 passed (7) | 0 |
| playbill | 5 passed (5) | 0 |
| tails | 4 passed (4) | 0 |
| narrator | 13 passed (13) | 0 |
| m7 | 27 passed (27) | 0 |
| m7pilot | 7 passed (7) | 0 |
| m7walkin | 12 passed (12) | 0 |
| m7craft | 3 passed (3) | 0 |
| cruiser | 15 passed (15) | 0 |
| latefiles | 5 passed (5) | 0 |
| filesFeet | 12 passed (12) | 0 |
| campaign | 20 passed (20) | 0 |
| orders | 19 passed (19) | 0 |
| openings | 11 passed (11) | 0 |
| troubleReports | 5 passed (5) | 0 |
| streams | 4 passed (4) | 0 |
| figuresView (before the merge) | 10 passed (10) | 0 |
| wildlife (before the merge) | 17 passed (17) | 0 |
| jets (before the merge) | 49 passed (49) | 0 |
| papers (before the merge) | 11 passed (11) | 0 |
| coachvoice (before the merge) | 1 passed (1) | 0 |
| second (before the merge) | 28 passed (28) | 0 |
| music67 (before the merge) | 14 passed (14) | 0 |
| music (before the merge) | 14 passed (14) | 0 |
| sound (before the merge) | 37 passed (37) | 0 |
| medals (before the merge) | 17 passed (17) | 0 |
| fieldbook (before the merge) | 18 passed (18) | 0 |
| messages (before the merge) | 15 passed (15) | 0 |
| photographs (before the merge) | 27 passed (27) | 0 |
| touch (before the merge) | 18 passed (18) | 0 |
| lastCarbon (before the merge) | 10 passed (10) | 0 |

Browser suites on this machine, each alone, all exit 0: `exercise` 21 of 21, `campaign` 117 of 117, `layout` 40 of 40, `fold` 41 of 41, `papers` 44 of 44, `touch3` 6 of 6. `layout` and `exercise` ran before the last change to the title's row, here; CI ran them after it.

What failed on the way:

- `fold` and three checks of `campaign`: at 960×540 with the campaign complete and File 8 found, the new row pushed "The last carbon" out of view. There the exercise now shares free flight's row, by its first word (`1-title-campaign-done-balanced.jpg`). My first mend passed here and failed on CI, whose letters are a little wider.
- `papers` counted the title's rows without the exercise: its list knows it now.
- `touch3` failed once on CI (run 52940178695): File 4 by thumb was compromised at 48 s. The same suite passed here and on the next CI run, and nothing of mine is in File 4. `reports/agents/glass.md` records earlier failures of the same suite at File 4. I did not look for the cause.

CI: run 52944049553 on commit cabad13 passed whole (type check, lint, build, the eight parts of the unit tests, every browser suite). The commit after it holds pictures and this report only.

Pictures, Balanced and Smooth, are in `docs/screenshots/qualify/`.

## Handoffs

Marked `// handoff: (qualify)`: `src/gull/ui/App.tsx`, `src/gull/ui/EndOfFile.tsx`, `src/gull/app/game.ts` (3), `src/gull/game/service.ts`, `src/gull/game/mission.ts`, `src/gull/view/figures.ts`, `src/gull/view/missionView.ts`, `tests/gull/orders.test.ts`, `tests/gull/text.test.ts`, `tests/gull/campaign.test.ts`, `tests/gull/filesFeet.test.ts`, `tests/e2e/fold.e2e.cjs` (2), `tests/e2e/papers.e2e.cjs` (2).

Smaller, one or two lines each and not all marked: a row or a word for `q1` in `operations.ts`, `story/index.ts`, `jets.ts`, `seaplanes.ts`, `wildlifePlan.ts`, `touch.ts` (`GLASS_FILES`), `ordersDesk.ts`, `briefings.ts`, `src/studio/subjects.ts`, `tests/gull/stranger.ts` and `tools/unit-parts.cjs` (`HEAVY`: `exerciseStranger`, 130 s); `trouble.ts` and `story/trouble.ts` for a report to the second.

## What is left

- Nobody has heard it. It has no sound of its own: the guns, the chalk and the whistle are File 7's, the music is free flight's.
- At 844×390 the title's folder and the form scroll, as every sheet there does; Mother's remark is under the form's "More below".
- The timings above are single runs.
- Of `CLAUDE.md` I read in full the paragraphs on play, the interface, the story, the radio, touch, orders, medals, CI, File 7 and the cruiser. Of those on the town's scenery I read the headlines only, and changed none of it.

## For the owner

- The six decisions above. D697's seniority and D698's line are the two a player would notice.
- The row on the title is "Exercise: Low Flying (Vessels)", shorter than the operation's own title, so that it fits; at 960×540 with a file found it is "Exercise" alone. Say if you want the whole of it.

## The paragraph for `CLAUDE.md`

- **The exercise after File 2 is File 7's lane with none of its story.** `Exercise` (`src/gull/game/exercise.ts`, id `q1`) and `Mission7` both extend `GunLane` (`src/gull/game/gunlane.ts`), which has the cruiser's frame, what her light guns can see, the lay, the bursts and the chalking: a change there changes both, so fly `m7pilot.test.ts` and `exercise.test.ts` after it. It is offered on the title once File 2 is done (`data-exercise`, `src/gull/ui/App.tsx`), to somebody who may be five files short of File 7, so no word of it may tell what File 7 is about: every line is in `src/gull/game/story/exercise.ts`, and `tests/gull/exerciseWords.test.ts` holds the list of what is not said. It is in `OPERATION_IDS` and in no list of files (`OPERATIONS`, `FILE_IDS`, `STORY`): no number, medal, order, photograph, field book page or narrator; and a new table keyed by operation needs a row for `q1` or a reason to leave it out. It cannot be lost. The result is her gunnery log, written from what the gull did (`gunneryLog`), then Form 12L (`src/gull/ui/ExerciseEnd.tsx`); the save has one optional field, `qualified` (the better grade, then the better time: `withQualification`), and the service record one line. File 7's briefing has one more line for somebody who has qualified and is otherwise untouched (`briefingFor`). The Examiner's chair is on a raft made fast to her stern (`src/gull/view/examRaft.ts`): the file's own prop, never baked, so anything new astern of her keeps clear of it. `tests/e2e/exercise.e2e.cjs` plays it whole by two thumbs.
