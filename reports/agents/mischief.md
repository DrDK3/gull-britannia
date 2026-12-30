# Agent mischief: trouble on purpose (O-129)

Branch `agent/mischief`, from `lead/b10`. Brief: `reports/agents/briefs/mischief.md`; the design, written first, is `docs/design/trouble.md`. I read `CLAUDE.md`'s paragraphs about play, the radio, people, guards and tests in full, and the drawing and scenery ones by their headlines.

**Built:** five chains (three in File 1, one in File 2, one in free flight), two of which one other feeds; a log every report is written from, with five people to write it; and a sentry who remembers. The fifth chain, the ten seeds and the flown pictures are in **Second sitting**, at the end. **Left:** what is at the foot of section 8.

## 1. The mechanism

`src/gull/game/trouble.ts`: `TroubleLog` (when, what, who suffered, which time round), `Grudge` (one man's memory of visits) and `send` (a man off on an errand by the distraction steps his tea and tunic already use). It draws no random number, so a run without trouble plays as it did. File 1's chains are `m1trouble.ts`, free flight's `permits.ts`, the words `story/trouble.ts`, the pilots `tests/gull/troublePilot.ts`.

## 2. The chains as built

| | The pasty | The kerb | The mob | The permits |
| --- | --- | --- | --- | --- |
| Where | File 1 | File 1 | File 1 | Free flight, five checks |
| Player | takes the pasty in Mrs Pascoe's sight | drops one on the wet whitewash | sets food down and gives the long call | drops one on a sentry's list |
| Seen, sound off | she runs out waving and points; Borovsky looks up, then trots to her; the corporal leaves his tea and writes | Lapin throws up his hands, the Starshina points, then looks at the roofs; Borovsky goes up to the pump, scrubs a bucket full, carries it | four gulls come down; the cook goes at them with the ladle; the courier stands up; Borovsky goes to the lane's foot to look | he wipes himself, writes the list again; the front of the queue shouts; a bun is put down at the back |
| Gain | both men away from the table until the form is full (over 15 s of nobody watching in the test) | over 12 s of an unwatched table, nothing on the ladder | the courier's clock goes back 75 s, and the sentry is away 14 s | lunch, unattended |
| Risk | the shout is an incident; the corporal, once up, watches the table for 75 s | the Starshina looks up, 1.4 s after the drop, for 1.8 s | the food is gone; a calling gull is conspicuous | another gull has it after about 12 s |
| Goes wrong | come back near with the pasty in the bill: "That is the bird", both men after you. Drop it by her: she has it back and all go home | be within 17 m of him in plain view, no other gull about: "Not the kerb. The roof." | call by the table: they bring the sentry to it, and the clock does not move | hit the queue: lunches go away for the flight |
| Wears out | the next pasty has a colander on it; then only a head turns | 2nd: Lapin fetches his own water. 3rd: a WET PAINT board, and it is no target after | 2nd: two gulls and 30 s. 3rd: the lid is on | 2nd: the list is inside his coat. 3rd: nothing |
| Test | `trouble1` | `trouble1` | `trouble1` | `trouble4` |

**What feeds what.** The mob is the feeder. Called down by the bakery sill, a gull of the town takes the pasty, and the pasty's chain runs with nothing in the operative's bill (`pasty.gulls`, then `pasty.statement`). Called down by the kerb, they walk through the whitewash and the kerb's chain runs with nobody asking where the bird is (`kerb.prints`, then `kerb.water`). Both are tested on two seeds, dispatch taken unseen each time.

**Against the design.** As written, except: the sentry sees only visits that happen, not ones he finds later by a feather; the mob at the kitchen does not also spoil the kerb (the player has to choose the kerb); the coat is shown by the sentry turning his back, not by the clipboard leaving his hand; the fifth chain is not built.

## 3. The price of boldness

*(The first sitting's table. The second sitting changed it: see the ten seeds at the end.)* Eight dives, 2.5 m over the table without stopping, 52 s apart, on the real town (`boldPilot.ts`). Seen, questions asked, highest rung (0 to 3):

| Seed | Before | After | After, seen by the 2nd, 4th and 8th dive | Rung after the 2nd, 4th, 8th |
| --- | --- | --- | --- | --- |
| 7 | 1 / 4 / 1 | 5 / 10 / 3, and the courier sent for on the eighth | 1, 2, 5 | 1, 1, 3 |
| 1967 | 1 / 5 / 1 | 6 / 12 / 3 | 1, 2, 6 | 1, 1, 3 |
| 11 | 1 / 4 / 1 | 4 / 7 / 3 | 2, 2, 4 | 2, 2, 3 |
| 23 | 4 / 6 / 3 | 3 / 4 / 1 | 1, 2, 3 | 1, 1, 0 |
| 42 | 2 / 4 / 1 | 6 / 10 / 3 | 1, 2, 6 | 1, 2, 3 |

Mean sightings 1.8 before, 4.8 after; the third rung on one start in five before, four in five after. **Seed 23 got milder, not dearer** (4 sightings to 3, rung 3 to 1): a changed sentry's round is a different afternoon, and one start in five still gets away with it.

He is sure of the gull 1.25 times as fast on the 2nd visit, 2.2 on the 4th, 3.8 on the 8th (`WARY`). And he does something each time, which is the comic half:

- **1st:** the wind. Nothing.
- **2nd:** he looks up. "You again. It is you, yes?"
- **3rd:** a notice on the table: gulls are not to sit.
- **4th:** he takes the courier's chair and watches from it. One of the two times his back is turned is gone from his round; the river wall stays, so waiting still works.
- **5th:** his mug goes on the dispatch.
- **6th, and each after:** for a minute he does not go to the river wall. "I do not turn my back now. Not for one minute. I will count it." (second sitting)
- **8th:** he sends for the corporal, who stays.

It is still one incident, one rung (`alert.ts` is untouched). `boldness.test.ts` holds the table.

## 4. Three reports

All on seed 7, player's inputs only (`troubleReports.test.ts`; `REPORT_OUT=1` prints them).

**Quiet** (`unseenRoute`; complete, unseen). The log holds only "dispatch gone", so it is the file's own carbon, as before:

> KOMMANDATURA DARTMOUTH · INCIDENT REPORT · Pte G. Borovsky · 3.6.67
> 13.20 to 13.29 Nothing to report.
> 13.30 Courier returned. Table present. Dispatch absent.
> 13.31 Nothing unusual, apart from the gulls.
> RECOMMENDATION: None. Perhaps fewer gulls.
> *Minute by Lt Voronova: A dispatch absent is unusual. The gulls are not. See me.*

**One chain**, the pasty (117 s, complete, unseen, first rung):

> NO. 4 SECTION · STATEMENT OF LOSS (CIVILIAN) · Cpl Y. Dunayev · 3.6.67
> 13.20 Off duty. Tea. Shouting, one. Left tea.
> Same minute. Item: pasty. Number: one. Value: one shilling and threepence. Suspect: gull. Address of suspect: roofs.
> Still 13.20. Table: one. Dispatch: none. This was not on my form.
> 13.21 Table watched. River. Roofs. Pump. Nothing on the list.
> TEA: cold. Third stripe: see previous correspondence.
> *Minute by Lt Voronova: Two men took one statement about one pasty. Who was watching the table? See me, both.*

**Two that fed each other, and one that went wrong** (`troubledRun`: the gulls called down at the sill, the statement, then the kerb hit from in plain view; 267 s, complete, seen once, first rung):

> KOMMANDATURA DARTMOUTH · INCIDENT REPORT · Pte G. Borovsky · 3.6.67
> 13.20 Baker robbed of pasty by gulls (4). Baker audible.
> Same minute. Assisted corporal to take statement. Corporal took the gull's description. I held the pencil.
> 13.21 Starshina told me to look up. Looked up. Gull looked down.
> 13.23 Dispatch left with gull. I saw it go. It is a large dispatch for a gull.
> Same minute. Observed gull. Gull observed me. Threw what I had.
> RECOMMENDATION: That these are written down as one incident. I believe it was one gull.
> *Minute by Lt Voronova: I believe so too. Nobody is to laugh at this report. See me.*

The kerb alone is Starshina Filin's (the defaulters' book), the mob alone the cook's (a return of stores).

**Where it sits.** The carbon's present place, unchanged. I would want it first after the file ends, before any figure: it is the joke's payoff and the player's own doing.

**For another file.** One line in its rules, `report: (m, facts) => ...` (`FileRules.report`, `awards.ts`), and `log.note(t, what, who)` where things happen. The cruiser's gunnery log in `docs/design/exercise.md` would be one `TroubleLog`, one author in `REPORTS` with a line per entry, and `troubleReport` as it stands, except that its clock starts at 13.20 (`FROM_MIN`), which would become an argument.

## 5. Checks

Files' timings (seconds here, on a loaded machine, so read them as "no slower", not as a benchmark):

| Test file | Before | After | |
| --- | --- | --- | --- |
| m1pilot | 21 | 15 | 6 pass |
| unseen1 | 315 | 201 | 2 pass |
| strangerFinishes1 | 225 | 167 | 1 pass |
| m1 | 5 | 4 | 16 pass |
| m1sugar | 10 | 8 | 6 pass |
| m1take | 2 | 1 | 4 pass |

No clean baseline for `firststarts1` and `openings`: my edits began while they ran. `firststarts1` ran out of its own 900 s limit here both during that run and after the changes; on CI, with the changes, it passed.

Also alone, exit 0: troubleReports 5, trouble4 5, story 16, text 6, m1friend 6, awards 14, narrator 13, voices 13, sitting 6, delivery 6, planprompt34 15, permits 7, people 17, withdrawn 3, playbill 5, turns 7, second 28, secondStarts1 2, openings 11 (479 s), m2 6, m2real 3, standeasy 5, hails 4.


**The first CI run failed (e8fa748), in four unit tests, all mine to fix:** `seatView` and `tossedFood` (the notices were lettered on a canvas where a test has no page), `sound` (it reads any `.play('…')` as a sound: the log's counter is now `tally`), and `stealth`, which held the old answer to a stolen pasty (the sentry suspicious, walking over). That behaviour is changed on purpose, so I changed the test: it now expects the chain, and keeps its price as it was (one shout, one question, no sighting, the Ghost gone). All four pass here, and on the second run (45dc0d1), where every unit part passed. That run failed one browser check, `onboarding`'s "from clicking File 1 to the first possible input: under 10 seconds", at 10.5 s. The same check took 6.9 s on the run before with the same work in it, and 6.3 to 7.1 s on the last five green runs of other branches, so I read it as a slow machine (the lead has it as B-35). The third run (181c7c7), before Phase 1 was merged, was green throughout.

**With Phase 1 merged (29a035f):** danger 7, beak 22, firstlanding 32, trouble1 26, trouble4 5, troubleReports 5, boldness 2, stealth 32, m1 16, m1take 4, each alone, exit 0. The boldness table and the three reports came out the same to the letter. The chains raise the danger on purpose, so three new tests watch the screen: the plan ("His back is turned…") is still said while each chain has the table alone, and in the pasty's case through the danger itself. The chains have no lesson of their own and stamp no rung. Bait now carries the mark inside 6 m, as any food does: it gives nothing away, since it is the player who put it there; the permit queue's bun and the pasty under its colander are marked too, which helps. The pictures were taken before this merge, so their screens are the older, fuller HUD.

## Pictures

`docs/screenshots/mischief/`, each link on Balanced and on Smooth (`-balanced`, `-smooth`), 960 by 540, **posed**: a script set off each link in the real town and placed the camera; they are not from the player's own flight. What they show: 1 the statement on the quay (Mrs Pascoe points, the corporal writes, the sentry stands by); 2 the colander on the second pasty; 3 the spoilt kerb, Lapin's arms up and the Starshina pointing; 4 the sentry at the pump with the bucket; 5 four gulls at the field kitchen, the cook over them and the courier up on his crate; 6 the notice, and the sentry in the courier's chair; 6b his mug on the dispatch; 7 the WET PAINT board; 8 the permit queue, with a bun on the pavement at its tail.

One flaw seen: in 6b the sentry, up from the chair, stands with a leg against the table's edge.

## 6. Decisions for the owner (each built as recommended, each open)

- **D633.** Mrs Pascoe's shout stays an incident on the ladder: the pasty's chain costs a rung, the kerb's and the mob's cost none.
- **D634.** One chain is reported by the man it happened to (corporal, cook, Starshina); two or more by Borovsky, who saw a little of each.
- **D635.** He is up to 3.8 times quicker by the eighth visit. A gentler ladder is one line (`WARY`).
- **D636.** The fourth visit takes the bakery corner out of his round for good; the river wall is never taken.
- **D637.** The courier's second lunch gives 75 s, a third 30 s, then no more.
- **D638.** The chains are in File 1's first sitting only; the second sitting is as it was.
- **D639.** A report with trouble in it replaces the file's carbon, not joins it.
- **D640.** Free flight's entry is read by Mother, once a flight for each of its three outcomes.
- **D641.** The permits have no marker and no lesson: they are for finding.
- **D642.** Moot: the fifth chain was built in the second sitting.

## 7. Changes outside my files

- `mission.ts`: `onLongCall`, an empty hook after the long call (`// handoff:`).
- `townsfolkPlay.ts`: `lies`, food a townsperson has put down (`// handoff:`).
- Additions marked O-129, each doing nothing until a chain uses it: `guard.ts` (`wary`), `ambient.ts` (`mob`), `m1watch.ts` (`post`, `lend`, `serveAgain`), `m1.ts`, `awards.ts` (`FileRules.report`), `free.ts`, `story/m1.ts`, `story/common.ts`, `missionView.ts`, `tools/unit-parts.cjs`; and the pasty's expectations in `tests/gull/stealth.test.ts`.

## 8. Left, and known limits

- Nothing in Files 3 to 9 keeps a log yet.
- A player is taught none of this; since the second sitting each has a word or a sight before it.
- The report's clock is in minutes, and a chain is over in one, hence "Same minute" and "Still 13.20".
- No new sound: what is heard is shouts, squawks and calls the game had. Nobody has listened to it.

## 9. For CLAUDE.md

- **Trouble is a log, and the report is written from it.** `src/gull/game/trouble.ts` has the one mechanism for chains of cause and effect: `TroubleLog` (what, when, who suffered, which time round), `Grudge` (one man's memory of visits; `WARY` is how much quicker each makes him, through `Guard.wary`) and `send` (an errand by distraction steps). File 1's three are in `m1trouble.ts` (the pasty, the kerb, the mob; first sitting only), free flight's in `permits.ts`; File 2's is `m2count.ts` (the count; first sitting only); the words and the five reports are `story/trouble.ts`, and `FileRules.report` (`awards.ts`) puts one in place of the file's carbon when a chain ran or the table was visited three times (`troubleReport` takes the second the file's clock starts and what it reads). From the sixth visit Borovsky leaves the river wall out of his round for a minute (`TROUBLE.sitS`), and from the courier's chair he goes round the table's end by two steps of his round. Each chain has one line of colour or a sight before it (`m1.gristle_call`, `m2.counts`, `common.permits_seen`: `tests/gull/leadins.test.ts`): a new chain needs its own. File 2's long call is the count's only on foot beside food near the companies or the stand (`M2Count.foodBy`); everywhere else it is the Wing's signal. A new link notes itself in the log, and every author who would have seen it gets a line, or it is left out of his report. The mechanism draws no random number, so a quiet run plays as it did. A trick must wear out, go wrong by the player's own hand and show with the sound off: `tests/gull/trouble1.test.ts`, `trouble2.test.ts`, `trouble4.test.ts` and `troubleReports.test.ts` fly each with the player's inputs, and `boldness.test.ts` holds what eight dives at the table cost on ten starts. Pictures from a scripted flight in the page, by key events: `tools/mischief/mk.cjs` and `flights.ts`.
