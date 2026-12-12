# Agent finish: a stranger finishes a file

Brief: `reports/agents/briefs/finish.md` (the fifth review's V-1, V-2, V-4, V-5, V-6, V-12, V-16). Branch `agent/finish`,
from `lead/round6` at 6922815, with `origin/main` merged in.

## The stranger's numbers

The literal stranger (`tests/gull/stranger.ts`) on the review's twenty starts (seeds 1000 + 7919k, k = 0 to 19), each
file from its first second.

| File | Before (the review) | Before (this stranger, 6922815) | After |
| --- | --- | --- | --- |
| 1, finishes | 0 of 20 | 0 of 20 (never took the dispatch; out of time at 613 s) | 20 of 20, at 93 to 95 s |
| 3, delivers when it has the tin | 0 of 5 with the tin | 0 took the tin (14 still trying at 260 s, 6 compromised) | 20 took it, 20 delivered (tin at 16 to 21 s, home by 35 s) |
| 4, delivers when it has the wheel | 0 of 5 with the wheel | 13 took the wheel, 0 delivered (420 s) | 13 took it, 13 delivered (by 40 to 55 s) |

File 1's time in hand before the courier (13.30, about 613 s of the file's clock): about 520 s on every start.
"Before (this stranger)" is the same stranger as after, played against the game at 6922815, so the columns differ
only by the game's changes; the stranger's own lessons (below) were needed as well.

## What changed, by finding

### V-1: a delivery lands (`src/gull/game/mission.ts`)

- The landing assist (`Mission.findPerch`) prefers where the order on hand wants the thing in the beak: the drop's
  standing place (a perch on it, a spot on what is under it, or the nearest perch from which it takes the item), when
  the mark is within the assist's reach, in view (or within 10 m and less than 90° off), and looked at at least as much
  as any other perch (5° of grace). The look is from the gull's head, so a mark over the edge of the roof it stands on
  (the Dorothy May's wheelhouse) counts. With an empty beak the same goes for the thing under the marker
  (`snatchPlace`: the file's own thing knocked out of the beak, or File 3's tin once the lid is up), but only where the
  gull looks: just up beside it and going elsewhere, it is not taken back down to it (File 5's pasty).
- On its feet within `HAND_OVER_M` (3 m) and 1 m of level, `dropInRange` takes the item (`DELIVERY_REACH` = 10 m,
  `HAND_OVER_M`, `HAND_OVER_DH` are exported).
- The prompt says the one thing to do: in the air "The tobacco tin goes to the nest. Hold {land} at the marker."; on
  its feet within 10 m "Hold {forward} to walk to the nest, then {interact}." {interact} within 10 m of the wanted drop
  but out of reach toasts "Closer. Walk up to the nest." instead of setting the thing down; nothing is delivered by
  flying over (tests/gull/delivery.test.ts).
- "You've dropped it" is said once in 20 s, is no longer urgent, waits if the radio is full and is moot once the thing
  is back in the beak; urgent lines alone that do not fit drop the older ones waiting (`MessageBus.makeRoom`).
- **File 5's circle** is exempt (`Mission5.dropTakesNow`): landing straight in the circle moved the exchange 4 s
  earlier and broke Krull's coat in the scripted flight. Its delivery to the pot is the generic rule.
- **File 6** is untouched by V-1: Borovsky's warrant goes by its own hand-over.

### V-2: File 1's moment to steal (`src/gull/game/m1.ts`, `story/m1.ts`)

- {land} looking at the table brings the gull down on the table beside the dispatch (`Mission1.snatchPlace`,
  `drop:table`), not on the gutter or the lamp beyond it; looking at the lamp still lands on the lamp
  (tests/gull/m1take.test.ts).
- The plan prompt names the actions: "His back is turned. {flap} off, {land} on the table, {interact} to take the
  dispatch." (on a perch) and "His back is turned. {land} on the table, then {interact} to take the dispatch." (in the
  air).
- "Go" is never shown while an eye is on the table, and now also not while the sentry has the gull itself in his eye
  (`backTurned`: `!watchingNow && !noticing`): the stranger had stared at him from the lamp after the tag and flew in to
  a man already at 60 per cent.
- A dispatch knocked out of the beak has the marker back on it (`strayItem`, from `lostFromBeak`: knocked or crashed
  out, not set down on purpose).
- The mug line of the alarmed beat applies only while the dispatch is on the table (`alarmedLineApplies`).
- From the chase camera (`docs/screenshots/finish/balanced_m1_table_from_lamp.jpg`): from the quay lamp the table and
  its dispatch are in the middle of the picture, with Borovsky beside them. From the Custom House gutter
  (`balanced_m1_table_from_gutter.jpg`) they are not: the table is under the eaves, and the picture is of the river
  with the marker's arrow at the edge. The lamp is the perch to watch from, and its hint says so.

### V-4: File 6 is lost at the last ferry without the warrant (`m6.ts`, `story/m6.ts`, `awards.ts`)

- A gull that never hands Borovsky the warrant loses the file when the last ferry goes (`lostAtTheFerry`): every open
  order fails, Mother says `m6.lost_ferry`, and the file is Compromised 7 s later. No ending line (the ferry, Voronova,
  the ring, "compromised" with its ring) is said unless its objective was done.
- Its own intercepted carbon (Cpl. Dunayev's pontoon-gate return, `RULES.m6.intercept` index 1) and its own committee
  remark; the review keeps the "Always." remarks without the ring's.
- Files 1 to 5 with a parked gull (no input from the start to the end or 25 minutes): File 1 and File 2 never leave
  their lessons and say only their opening; File 3 says the search's boats seven and eight, then "compromised" (577 s);
  File 4 the crates and "compromised" (481 s); File 5 the Padre mid-river and "compromised" (267 s). No ending line
  without its objective: none needed the fix. (Probe only; not kept as a test: about seven minutes.)

### V-5: the story's turns wait to be read (`Mission.sayTurn`)

A turn waits until the gull is on its feet or perched and the radio is quiet (`radioQuiet`, nothing held), or the file
ends (`completeMission` says every turn still waiting); none is dropped. The turns, and only these:

- File 3, `m3.home`: "Received." / "I’ve seen their list. It’s in my handwriting. I typed it in April, for the
  Committee’s auditors."
- File 5, `m5.delivered`: the minutes, ending "Nobody sold us, Scrumpy. We were minuted."
- File 6, `m6.broadcast`, with Golubev's "She signed it" 7 s and the resignation 13 s after it airs (all three at once if
  the file ends first).

`tests/gull/turns.test.ts`; `openings.test.ts`, the scripted flights of Files 3, 5 and 6 and `m5.test.ts` pass.

### V-6: long texts (`src/gull/ui/SheetBody.tsx`)

The briefing and every end sheet scroll in a `SheetBody`: while there is more below, a plate at the body's foot says
"More below" with a drawn arrow (`Sign` 'down'), in ink on paper, 16 px, never read out and taking no clicks; it goes
when the reader reaches the end. The body takes the focus (keyboard scrolling; it was already so on the end sheets)
and scrolls by wheel and trackpad. The `layout` suite (section j) checks the briefing and the intercept, debrief and
review, lost and won, at 1280×720 and 960×540: the last line or the plate is in view, and scrolled to the end the last
line is and the plate has gone (the won debrief is lengthened to File 5's length for the check). 61 of 61 passed.

Pictures, 960×540, both presets (`balanced_` with `?quality=high`, `performance_` the default), in
`docs/screenshots/finish/`: `*_briefing_more.jpg` (the fourth order under the plate), `*_briefing_end.jpg`,
`*_debrief_m1.jpg`, `*_review_more.jpg`.

### V-12: Golubev's plate (`m4.ts`, `guard.ts`, `mission.ts`, `app/game.ts`)

`Mission.watchWindow(g)` gives a tagged man's plate its "Watching / Looking away · n s" line. File 4 answers for
Golubev from `golubevAway()`, the very test `officeClear` now calls, with the clock from `Guard.windowLeftFor` (he
watches nothing on his routine, so the plate had no clock). Test in `planprompt34.test.ts`: the plate's "Watching" is
never beside a "go", its state is Golubev's part of the plan's test at every step, and it changes when the plate said
it would. The plate can say "Looking away" while the plan still says "wait" for a man below with the wheel in his eye
(the plan's other half): the plan prompt is the stricter, and they never disagree the other way.

### V-16: the coach against the jets (`coach.ts`)

While the jets' cue is on (`JetsPlay.cue`: the warning and the pass), the coach shows no prompt and its lessons'
clocks stand still. `tests/gull/coachJets.test.ts`: free flight in a breeze with a pass forced at 25 s.

## What the stranger was taught (`tests/gull/stranger.ts`)

- On its feet it does the first action a prompt names ({interact}, {eat}, {signal}); walks to the marker when the
  prompt names {forward} and the marker is within 12 m; waits where it is, looking at the marker, when told "Wait";
  takes off at once when {flap} is the first thing named, otherwise after 2.5 s.
- In the air it presses {interact} only when that is the first thing named (it had pressed it on "{land} on the table,
  then {interact}" and was not ready when the snatch came).
- It lets go of {scout} once the screen stops asking for it (it stared at the sentry after the tag).
- Gliding in to land counts as flying; in a tumble it is hands off (it once held {flap} through one and stood for ever).
- `wholeFile` and `REVIEW_SEEDS` play a file whole; `tests/gull/strangerFinishes1.test.ts` (six starts of File 1) and
  `strangerFinishes34.test.ts` (three of File 3, four of File 4) keep a few inside the suite's time.

## Every new line a player reads

| Where | Line |
| --- | --- |
| File 1, plan prompt on a perch | His back is turned. {flap} off, {land} on the table, {interact} to take the dispatch. |
| File 1, plan prompt in the air | His back is turned. {land} on the table, then {interact} to take the dispatch. |
| Any file, prompt, in the air with the order's thing | (The thing) goes to (the place). Hold {land} at the marker. |
| Any file, prompt, on its feet within 10 m | Hold {forward} to walk to (the place), then {interact}. |
| Any file, toast, {interact} near but out of reach | Closer. Walk up to (the place). |
| File 6, radio, the last ferry gone without the warrant | The ferry has gone, and Borovsky is still on the pontoon. That is that. Come home, Scrumpy. |
| File 6, intercepted carbon, same | PONTOON GATE. RETURN OF PASSENGERS, LAST FERRY. Cpl. Dunayev. / 22.41 Pte Borovsky. Ticket, yes. Warrant, no. Stood aside. Rules. / 22.44 Lady, one. Suitcase, one. Heavy. Noted. / 22.45 Ferry departed. Borovsky, on pontoon. Correct. / 22.46 Gull, one. On rail. Paper, none. Regarded. |
| File 6, the carbon's footnote | Minute by Lt Voronova: Pte Borovsky to take the 07.05. The warrant is in the Colonel’s tray. It always is. |
| File 6, committee remark | A leave warrant was found in the Commandant’s in-tray at 22.45. The Committee notes that this is where leave warrants are kept. |
| Briefing and end sheets | More below |

## Checks

After merging `origin/main` (b52364a), each to its own log:

- `npm run typecheck`: exit 0. `npm run lint`: exit 0.
- `npm test`: exit 0, 148 files, 1,268 tests, 623 s (the suite at 6922815: 142 files, about 495 s here; the new files
  are delivery, m1take, turns, coachJets, strangerFinishes1 and strangerFinishes34, and the machine was shared).
- `npm run build`: exit 0.
- `layout` suite (`node tests/e2e/layout.e2e.cjs` against `vite preview` on 4256): 61 of 61, exit 0.
- Every scripted flight (`m1pilot` to `m6pilot`), `openings`, `firststarts1`, `firststarts2`, `landhold`,
  `planprompt`, `planprompt34` pass within the suite.
- Nothing solid moved; no bake was needed and nothing under `public/geo/` changed.

## What is left

- From the gutter the table cannot be seen (under the eaves). A player who waits there is told "go" for a table he
  cannot see; the camera would have to lean out over the edge, or the gutter's hint send him to the lamp.
- File 4: 7 of the twenty starts never get the wheel (the stranger stays on the hotel roof or is put out in the bucket);
  V-1 is about the ones that do. That is the next file's work for the stranger.
- A parked File 1 or File 2 never leaves its lessons (nothing ends them); the review did not ask for an end there.

## For the owner

- In File 3 the stranger has the tin home at 35 s and "I’ve seen their list" waits for the file's own chatter (the
  ring, the tower, Tozer) to be read: it is heard at 62 s, the gull on the nest. A turn can wait a while in a talkative
  file; the alternative is to cut colour for it.
- "Go" in File 1 now waits while the sentry has the gull in his eye. A player who stares at him from the lamp sees
  "He is watching the table. Wait for his back." although he is watching the gull; a line of its own would be clearer.

## The lead's notes on merging (12 December)

- Merged on top of Kingswear's fourth pass and its bake: `npm run typecheck` 0, `npm run lint` 0, `npm test` 0 (149
  files, 1,273 tests), `npm run build` 0.
- The stranger's twenty starts of File 1, run again by the lead with the changes below in: 20 of 20, at 93 to 95 s.
- **File 6's lost sheets said the warrant never left its tray** ("Paper, none", "The warrant is in the Colonel's
  tray. It always is.", "found in the Commandant's in-tray"). That is right for a gull that did nothing, and wrong for
  the commoner loss, a player who took the warrant and was late (the review's five pilots that failed at Borovsky had
  it in the beak). The carbon and the Committee's remark now have a second copy for a warrant that left the tray
  (`RULES.m6.intercept` gives 2 when `warrantAt >= 0`; `tests/gull/m6.test.ts`).
- **File 1's "wait" when he is watching the gull**: the prompt is now `planSeen` when no eye is on the table but one is
  on the gull (`Mission1.tableWatched`; `tests/gull/planprompt.test.ts`). It keeps the word "Wait", which the literal
  stranger acts on.

| Where | The lead's new lines |
| --- | --- |
| File 1, plan prompt, no eye on the table but one on the gull | He is watching you, not the table. Wait until he looks away. |
| File 6, the carbon's last entry, warrant taken and not given | 22.46 Gull, one. Late. Regarded. |
| File 6, that carbon's footnote | Minute by Lt Voronova: Pte Borovsky to take the 07.05. The Colonel’s tray is one warrant short. I have not asked the gull. |
| File 6, committee remark, same | A leave warrant left the Commandant’s in-tray by gull and was not delivered in time. The Committee observes that it still travelled faster than the minutes. |

