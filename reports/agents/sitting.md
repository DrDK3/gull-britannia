# Agent `sitting`: Files 1 and 3 can be sat again, harder (W-5, X-5)

Brief: `reports/agents/briefs/sitting.md`. Branch `agent/sitting`, from `lead/small22` 789f199. No scenery, no ground,
no bake, no sound, no dependency.

| Item | State |
| --- | --- |
| The rule, the cabinet, the record, the sheets | **Built** |
| File 1, second sitting | **Built**; meets the brief's bar |
| File 3, second sitting | **Built**; meets the brief's bar |
| File 4, second sitting | **Not built.** Tried twice, did not reach the bar, taken out; plan below (D176) |
| Files 5 to 8 | Not mine: proposals below (D177) |

## 1. Figures

Twenty starts each (`REVIEW_SEEDS`). "Rungs" is the highest the alert ladder stood. "Wait" is the longest stretch in
which the player only waits. These were counted by throwaway probes that are not in the repository; one start in four
of each second sitting is held by `tests/gull/secondStarts1.test.ts` and `secondStarts3.test.ts`.

### First sittings, as they are

| File, who | Finished | Time | Seen | Rungs | Wait |
| --- | --- | --- | --- | --- | --- |
| 1, pilot, unseen from the gutter | 20 | 124 to 127 s, A+ Ghost | 0 | 1 | |
| 1, pilot, a drop in the tea | 20 | 109 to 113 s, A Saboteur | 0 | | |
| 1, stranger | 20 | 97 to 100 s | 0 | 1 | 8 to 12 s |
| 3, pilot, under the wall | 20 | 90 to 94 s, A+ Ghost | 0 | 0 | |
| 3, pilot, the glint | 20 | mostly 126 to 130 s, A Saboteur | one start of 20: 3 times | 2 on that one | |
| 3, stranger | 20 | 71 s | 0 | 0 | 14 s |
| 4, pilot, the stores | 20 | mostly 147 to 151 s, A+ Ghost | 0 | | |
| 4, pilot, the samovar | 20 | 127 to 135 s, A Saboteur | 0 | | |
| 4, stranger | 20 | 160 to 168 s | 0 | 0 | 35 s |

A few of File 4's pilot runs (two or so a way) came out up to 30 s shorter than the range given; I took them for
faults of the pilot's route and did not look further.

### Second sittings, as built

| File, who | Finished | Time | Seen | Rungs | Wait |
| --- | --- | --- | --- | --- | --- |
| 1, pilot who knows it | **20** | 245 to 254 s (twice the first), A Shadow | 0 | 1 to 2 | |
| 1, stranger | **17** | 169 to 205 s | about once | 3, typically | 5 to 19 s |
| 3, pilot who knows it | **20** | 148 to 168 s (1.7 times), A+ Ghost on about five, A Shadow on the rest | 0 | 0 to 1 | |
| 3, stranger | **17** | 95 to 102 s | 3 to 11 times | 2 to 3 (every start) | 1 to 7 s |

The strangers that did not finish: File 1, three lost to the courier (seeds 80190, 135623, 103947); File 3, three lost
(32676, 88109, 143542). Seed 143542 had never ended when it was first counted: a fault, since mended (section 4). The
stranger's twenty of File 3 were flown again after the mend, and it is a loss at 143.6 s; the rest are as they were.

The stranger's File 3 is 95 to 102 s, a third longer than its first and not half: the brief's "half as long again" is
asked of the competent pilot, and is met there.

## 2. The rule as built (D174)

- A second sitting is the same mission made with `sitting: 2` (`createMission(id, world, seed, weather, sitting)`). It
  keeps the file's `id`. Every branch on it reads `=== 2`, so the first sitting never meets one. Its words are one
  table, `src/gull/game/story/second.ts` (`SECOND`); an entry there gives the briefing, the cabinet's button, the
  sheets' texts and the Committee's remarks.
- A radio moment says the second sitting's own line, or the first's where that is still true, or nothing (`silent`).
  There are no lessons: every order is open and every plate is up at once.
- **File 1.** Borovsky's tea has a saucer on it, so the drop in the tea does nothing; a mug stands on the dispatch from
  the start and clatters; Cpl Dunayev is on the lane from the start; the courier keeps a carbon, which is wanted too;
  the clerk's chips are gone, so lunch is Mrs Pascoe's pasty; the tank's first round is no longer wide by rule. The
  answer is one rule Mother gives: they all come to a noise. The pasty and the carbon each make one, once.
- **File 3.** Osipov may not count gulls, so the long call moves him not at all; the search begins at boat four; the lid
  that shines is with the photographer; Borovsky's net costs a rung, because he must write it down. The answer is the
  lid, on the station's roof, where the tower's glass finds it and Osipov is sent.
- Both are lost only as the first is: the courier, or the party at boat nine, or the top of the ladder. The sheet says why.
- **In the cabinet**: a closed file has a "Second sitting" button beside it with its own grade. The Ready slip, the
  stamps on all three sheets and the review's spoken label say "Second sitting", and its review leads back to the
  cabinet. The review of a first sitting that is won says the file can be sat again.
- **The record** (`src/gull/app/progress.ts`): a new optional field, `second`, by file, with a total and a grade. It is
  absent until there is one, so an old record loads, and is written back, exactly as it was; anything unreadable in it is
  left out. A second sitting never touches `done` or `best`. The shared card says ", second sitting".

## 3. Tried and dropped

- A medal of its own (D175): the tray is at the thirty its test allows.
- File 3: the long call at first still turned Osipov's head for two seconds, which lifted the lid. He now looks no
  further than the pot.
- **File 4, two trials** (commit 594847a, reverted in 17f3842; `m4.ts` and `m4watch.ts` are as they were). *First:* the
  captain has a report that the pipes drip, so Golubev wipes his log and stays; the samovar is screwed down; the lever
  works nothing; Krull looks up along the pipes; the answer is a drop on the captain's chart. The stranger finished in
  162 s, against 160 to 168 s before, and its only rung was the one the answer costs. *Second:* the machine is locked as
  well until Golubev's log is spoilt too. The wheel came at 74 s for 47 s, about a fifth more over the file by estimate
  (it was never finished: two starts of two were lost), most of it standing on a pipe, and turning about on the 0.65 m
  pipe walks the gull off it with a wheel it cannot hop back up with. More of that would be padding.

## 4. What is left

**File 4 (D176).** The words and the ideas at 594847a are worth keeping. It wants first (a) a way to turn on the spot on
the pipes, and (b) a different way out and not a longer way in: Golubev counts his wheels after the last time and the
hatch is watched, so the wheel goes out by the conning tower. Then measure again before writing the rest.

**Files 5 to 8 (D177).** Each out of its own story; none tried or measured.

- **File 5.** The protocol has been amended after a dog lost its collar: the canister is under Coco's coat, buttoned, and
  Krull walks her on a short lead, so lunch must bring the dog to the gull and not the gull to the dog; Kulik's net is on
  the paddle box and not the tower. The first to build: the stranger finishes this file on every start.
- **File 6.** The warrant is locked in the tray until the Colonel signs for the evening, and the searchlight has been told
  about gulls. Its ending should not be made harder or said twice: the second sitting may want to end when the warrant
  is in Borovsky's hand.
- **File 7.** The samovar has a lid and a sentry, and there is a second samovar.
- **File 8.** Pichugin has chained the gun; what else would he go to see? He reads aloud: the file read out of order.
- **File 2** cannot be lost and does not need one.

**For the lead, in the first sitting of File 3 (not touched):** the same fault as seed 143542's is there. If the tin is
put back in the pot after the party has begun on boat nine, nobody is left to lift the lid and the file never ends. The
mend is to take `m.sitting === 2 &&` out of the test in `tickPiece` (`src/gull/game/m3watch.ts`); I left it because the
brief says that the first sitting does not move.

**Changes outside my ground:** `src/gull/game/garrisonPlay.ts` (File 1's ranging shot; marked `// handoff:`),
`items.ts` (the carbon), `src/gull/app/game.ts` (the sitting passed through; `onFinished` uses `withRun`),
`src/gull/ui/App.tsx` (the button and the Ready slip).

## 5. What was run

On CI at d962eb1, everything passed (run 51233146587): type check, lint, build; the unit tests, 2,042 in 239 files; and
all seventeen browser suites, among them `fold` 42 of 42, `layout` 40, `padmenus` 104, `a11y` 15 and `campaign` 109.
After it only this report, the test weights and the backlog changed, and then `main` was merged in (6378083, with
`farewell`): that merge was run on CI as well, and its result is in the hand-back message.

- New tests: `second.test.ts` (13: both files' rules, the record old and new, the tin put back late),
  `secondStarts1.test.ts` and `secondStarts3.test.ts` (2 each: every fourth of the twenty starts, pilot and stranger);
  second-sitting cases in `story.test.ts` and `text.test.ts`. On CI: 240 s, 107 s and 40 s (`tools/unit-parts.cjs`).
- `padmenus` now reaches a second sitting with the D-pad, opens its briefing and comes back; `a11y` scans a cabinet with
  second sittings and measures the button's words at 1080 lines.
- **One existing test was changed**: `m7walkin.test.ts` keeps a list of every file's own things, and the carbon was added
  to it. No expectation about a first sitting moved.
- **What the first full run on CI found, now mended:** that list; the cabinet at 960 by 540 with six files done was 10 px
  too tall; the grade on the button was 14 px and not 16; and the button's spoken label did not contain its words. With
  a best on every file as well, the cabinet at 960 by 540 now shows the grades and leaves the points to a screen reader.
- **Locally the whole unit run did not pass**: 11 of 2,042 failed on a machine shared with browsers, one of them the list
  above and the other ten on their time limits. All ten pass on CI.
- Pictures looked at: the cabinet at 1920 by 1080, 1280 by 720 and
  960 by 540; both second briefings; both at play; the sheets of Files 1 and 3 (the review of each on both presets).
  At 960 by 540 File 1's title ends close against its grade: legible, not handsome. The sheets were reached by a script
  that sets the file won, so the ten-second times on them are the script's.
- **Not checked:** nobody has played either sitting by hand, in a browser, from end to end: finishing them is measured by
  the pilot and the stranger in the game's logic. Nobody here can hear sound; none was added.

## 6. Every new line

Also, outside the table: the cabinet's button "Second sitting"; the stamps' and the Ready slip's "· Second sitting"; the
shared card's ", second sitting"; and on a first sitting's review, won: "The garrison has read the report on this file. It
can be sat again: “Second sitting”, beside it in the cabinet." The score's two rows in File 1 are "The dispatch brought
to the Dorothy May" and "The carbon brought to the Dorothy May"; the carbon in the beak is "Carbon copy". In File 1 the
two lines of `m1.second.clear` and of `m1.second.one_in` are either-or.

### File 1

- Blurb: Saturday again. A saucer on the tea, a mug on the dispatch, and a carbon.
- Briefing: Saturday is to be held again. The garrison has read the report of the first one and adopted its recommendations. The tea has a saucer on it. The dispatch has a mug on it. Corporal Dunayev is on duty. The courier keeps a carbon beside him at lunch. The tank has found its range. / We want both papers. They will all come to a noise, and they cannot come to two.
- Orders: Secure lunch from Mrs Pascoe. | Take the dispatch and the carbon. | Deliver both to the Dorothy May.
- Dossier: Operative SCRUMPY, / Private Borovsky’s report of the first sitting made one recommendation: fewer gulls. Lt Voronova returned it as not within the garrison’s power, and he made four more. All four were adopted. / One: a saucer on the sentry’s tea. Two: a mug on the dispatch, which cannot now be lifted without a clatter. Three: a corporal at the foot of the lane, who counts. Four: a carbon of everything, kept by the courier, who signs for it. / The clerk on the Embankment now lunches indoors. He has not said why. That leaves Mrs Pascoe, whose voice will bring every soldier on the cove. So will the courier’s, if anything should happen to his carbon. / A paper with a carbon has not been stolen, merely borrowed. Take both. You have one beak, so that is two journeys, or one journey and a quiet roof. / Tank 217 fired wide last time. It has since been shown how not to. / The courier is back at half past one, as before. Nobody recommended that he hurry.
- Order `scout`: Optional: scout the sentry, or the corporal
- Order `lunch`: Lunch: the pasty on Mrs Pascoe’s sill, eaten or stashed at the nest
- Order `dispatch`: Take the dispatch from the table. There is a mug on it
- Order `carbon`: Take the carbon from beside the courier, up the lane
- Order `deliver`: Deliver both papers to the lobster pot on the Dorothy May
- Prompt `planWait`: The table is being watched. Wait for both backs, or give them a noise to go to.
- Prompt `planSeen`: One of them is watching you, not the table. Wait until he looks away.
- Prompt `planUp`: They are looking this way. {flap} off, and {land} at the marker: the gutter, above the table.
- Prompt `planUpAir`: They are looking this way. Hold {land} at the marker: the gutter, above the table.
- Prompt `planFlee`: They have seen you. {flap} off, and away over the roofs to the marker.
- Prompt `planFleeAir`: Fly. They have seen you. Over the roofs, to the marker, and stay out of reach.
- Prompt `planLost`: They are searching. {flap} off, and {land} at the marker: the fort’s wall. Wait there.
- Prompt `planLostAir`: They are searching. Hold {land} at the marker, the fort’s wall, and wait there.
- Prompt `planSearch`: They are searching. Wait here until they go back to their rounds.
- Prompt `planSoon`: Both backs are turned. Wait until they are further off.
- Prompt `planLate`: One of them is about to look back. Wait for the next round.
- Prompt `planLoud`: Both backs are turned, but they will hear the mug. {flap} off, {land} on the table, {interact} twice, and go.
- Prompt `planLoudAir`: Both backs are turned, but they will hear the mug. {land} on the table, {interact} twice, and go.
- Prompt `planGo`: Nobody is in earshot. {flap} off, {land} on the table, {interact} twice: the mug, then the dispatch.
- Prompt `planGoAir`: Nobody is in earshot. {land} on the table, {interact} twice: the mug, then the dispatch.
- `m1.second.start` (The player takes control on the nest: no lessons, every order open.) mother: Afternoon, Scrumpy. Saturday again. They have read the report, so expect to find it in force. / mother: Two men on that table now, and a mug on the dispatch. It will clatter. Have them elsewhere when it does.
- `m1.second.noise` (First within 100 m of the courier’s table.) mother: They come to a noise, all of them. Mrs Pascoe makes one over a pasty. The courier would make one over his carbon.
- `m1.second.tagged` (The sentry tagged.) mother: Private Borovsky, the same round as before. It is the only part of the report he did not write.
- `m1.second.tagged_corporal` (The corporal tagged.) mother: Corporal Dunayev. Table, river, roofs, pump. He counts as he goes, and he does not lose count.
- `m1.second.gutter` (Perched on the Custom House gutter.) mother: Still a lovely spot. It was in the report, but nobody could find a form for a gutter.
- `m1.second.lamp` (Perched on the quay lamp.) mother: That is the saucer. Recommendation one. He is rather proud of it.
- `m1.second.lid` (A drop lands on the saucer over Borovsky’s tea.) mother: On the saucer. The tea is unharmed, and so is his round. It will have to be the tunic, or something louder.
- `m1.second.tunic` (Borovsky leaves for the pump after a hit on his tunic.) mother: Direct hit. He’s gone to the pump to scrub. That is one of them. The corporal is still counting.
- `m1.second.sugar` (The sugar gone from the field kitchen: at his next sip Borovsky goes up the lane to complain.) mother: No sugar, and he has gone to say so. That is one of them. The corporal does not take sugar.
- `m1.second.clear` (Somebody shouts, and both soldiers go: nobody within earshot of the table, the dispatch still on it.) mother: They have both gone to see. Nobody is in earshot of that table. Mug first, then the dispatch. / mother: Both up the lane, and nobody at the table. A carbon can be put down on a roof for a minute, Scrumpy. Section G has no rule.
- `m1.second.pasty` (The pasty is in the beak.) mother: The pasty. They will all be there directly, which is to say not at the table. Eat it on the way.
- `m1.second.lunch_done` (Lunch secured, a paper still to deliver.) mother: Morale restored. Now, the papers.
- `m1.second.got_dispatch` (The dispatch is in the beak.) mother: That is the dispatch. The pot, on the Dorothy May. Mind the tank. It is no longer firing wide.
- `m1.second.got_carbon` (The carbon is in the beak.) mother: That is the carbon, and that was the courier. The pot, Scrumpy, and keep a roof between you and the tank.
- `m1.second.one_in` (The first of the two papers delivered: the first line when the carbon is still to come, the second when the dispatch is.) mother: One of two. The carbon is at lunch with the courier, up the lane. He will not leave without it. / mother: One of two. The dispatch is still on that table, still under its mug.
- `m1.second.mackerel` (As m1.mackerel: the friend’s hand, and the gull taking the fish.) mother: The friend, as before. The mackerel, as before. Nobody recommended anything about him. / mother: Two papers, one mackerel. He does not haggle.
- `m1.second.complete` (Both papers delivered, lunch done, and the friend has been.) mother: Both copies, and lunch. They have nothing left to take a copy from. Come home, Scrumpy.
- `m1.second.courier_recalled` (The ladder tops out: the courier is sent for.) mother: They have sent for the courier. The table first, then his carbon. What he finds goes in his satchel.
- `m1.second.courier_bill` (Two minutes before the courier is due, either paper still where he left it.) mother: The courier has asked for his bill. Two minutes, Scrumpy, and he collects whatever is left.
- `m1.second.courier_back` (The courier finds the table bare and goes back up the lane for his carbon.) mother: No dispatch, so he has gone back for the carbon. Be there before him.
- `m1.second.compromised` (The courier puts a paper in his satchel: Compromised.) mother: He has a copy, and one copy is all they need. Come home, Scrumpy. We shall hold Saturday again.
- borovsky: One pasty. Was it a GULL, madam? / You SIGNED for it? / It has a SAUCER now. I recommended the saucer.
- dunayev: Describe the pasty. / Statement. In duplicate. Yes. I KNOW.
- utkin: My carbon! I signed for the CARBON! / The table is bare! My CARBON!
- Debrief, won: DEBRIEF. The dispatch and its carbon agree on every point, which the Committee finds more suspicious than if they had not. Neither says anything we did not know on the first Saturday. That was not the purpose. The garrison now believes that a paper can be taken from under a mug, a corporal and a lunch, and has begun to guard the mug. The friend sent one mackerel for two papers. Section G considers the rate fair.
- Debrief, lost: DEBRIEF. The courier finished his lunch, collected what he could still find, and signed for it. One copy is as good as two, which is what a carbon is for. The four recommendations are to be adopted throughout the District on the strength of this afternoon. Section G notes that Saturday can be held again. It generally is.
- Debrief (Compromised because the alarm topped out and the courier was sent for.) DEBRIEF. The garrison sent for the courier, and the courier came at a run, first to the table and then to his carbon. He has at least one of them, and one is all he needs. Section G had asked for a noise. It had in mind one or two. Mother has asked the Committee for another Saturday.
- Intercept: KOMMANDATURA DARTMOUTH · INCIDENT REPORT (SECOND) · Pte G. Borovsky · 3.6.67 / 13.20 All recommendations in force. Saucer on tea. Mug on dispatch. Corporal on lane. / 13.29 Mug present. Dispatch absent. / 13.30 Courier referred us to the carbon. / 13.31 Carbon absent. / 13.34 Corporal Dunayev asked for this report in duplicate. I did not know what to say to him. / RECOMMENDATION: Fewer papers. / Minute by Lt Voronova: This is the only copy. I am keeping it in my hand. See me.
- Intercept (Compromised: the courier collected what was left.) 13.30 Courier collected his papers, as found, and signed for them. In ink. / 13.31 Gulls present (several). Counted by Corporal Dunayev. He says nine. / RECOMMENDATION: A saucer for every man. / Minute by Lt Voronova: Approved. Forty saucers. See me about the ninth gull.
- Committee (Always.) The Committee notes the recovery of one (1) dispatch, for the second time, and one (1) carbon of it, for the first.
- Committee (A drop on the saucer.) The saucer is reported undamaged. The Committee has asked where the garrison obtained it.
- Committee (Both papers in the pot before the courier asked for his bill.) Both papers were removed before the courier had finished his pudding. He was not told until he had.
- Lost: The operation was lost. The operative was not. Nothing is filed, and Saturday can be held again.

### File 3

- Blurb: The ebb again. Nobody counts gulls, and the list has a start.
- Briefing: Operation OTLIV is to be held again, with the tide’s co-operation. The Adjutant has read the report. Private Osipov is forbidden to count gulls. The first three boats were searched before lunch. Private Borovsky must now write down whatever he catches. The sardine-tin lid has been issued to the photographer, to light the Colonel. / The tin is back in the pot. Osipov still looks at anything that shines.
- Orders: Get Pte Osipov’s eyes off the pot. | Take the tin from the Dorothy May. | Bring it home to the nest before boat nine.
- Dossier: Operative SCRUMPY, / The ebb is to be held again. The report of the first found that thirty-one premises were searched, that nothing was found, and that a gull went home with something. Lt Voronova has underlined the gull. / Her measures are four. Private Osipov, who stands by the Dorothy May with his eyes on her pot, is not to count gulls, whatever they call him. The first three boats on the list were done before lunch, so the party begins at boat four. Private Borovsky, who let a gull out of his net, is to enter every gull he nets in a book. And loose articles liable to shine have been collected from the Embankment. / There was one such article: the lid of a sardine tin. The photographer has it on the bollard by the station’s jetty, where it puts a little light under the Colonel’s chin. He looks up from it only to wind on. / Sergeant Sorokin is on the tower. What he sees shining on a roof, he sends Osipov to look at, as before. Nobody has thought to forbid it. The list, and the net on the hotel roof, would each move Osipov too. / The skipper has put the tin back where it was. He says it is where it lives.
- Order `osipov`: Get Pte Osipov’s eyes off the Dorothy May’s pot: something shiny on a roof will do it
- Order `boat`: Land on the Dorothy May while he is away
- Prompt `shineFetch`: Osipov has the pot in his eye, and no longer counts gulls. The lid at the marker shines: fetch it.
- Prompt `shineCarry`: He is sent to anything that shines. Fly the lid to the station’s roof, at the marker.
- Prompt `shineDrop`: {interact} Let the lid go, on the station’s roof
- Prompt `shineAway`: The lid is out. {flap} off, and {land} at the marker, under the wall: he will be sent to look at it.
- Prompt `shineAwayAir`: The lid is out. Hold {land} at the marker, under the wall: he will be sent to look at it.
- Prompt `shineWait`: Wait here. The glass will find the lid, and Osipov is sent to look at it.
- Prompt `awayWait`: Osipov is away, but the glass is on the Boat Float. Wait for it to move on.
- Prompt `awayAir`: Osipov is away, but the glass is on the Boat Float. Keep flying: he cannot read a leg in flight.
- Prompt `awayGo`: Nobody has the pot in his eye. {flap} off, and {land} on the Dorothy May’s wheelhouse.
- Prompt `awayGoAir`: Nobody has the pot in his eye. {land} on the Dorothy May’s wheelhouse.
- Prompt `lidSoon`: Wait here. The skipper is lifting the lid.
- Prompt `lidUp`: The lid is up: get beak-close to the pot and {interact}.
- Prompt `seenHere`: Osipov has the pot in his eye, so the lid stays down. {flap} off, before the glass comes round.
- `m3.second.start` (The player takes control on the nest: no lessons, every order open.) mother: Afternoon, Scrumpy. The same ebb, the same tin. They began before lunch, so they are at boat four. / mother: Osipov is by the Dorothy May, and may not count gulls. He may still be sent to look at something shiny. Find him something.
- `m3.second.sorokin` (Sixteen seconds in.) mother: Sergeant Sorokin is back on the tower, reading legs. Yours still has eleven pounds four shillings on it.
- `m3.second.osipov` (Beside the Dorothy May a while with Osipov’s eyes on her pot.) mother: He won’t count for you, Scrumpy. It’s in writing. Something that shines, on a roof, and he’ll be sent.
- `m3.second.no_count` (The long call given in Osipov’s hearing, the first time.) mother: He heard you. He isn’t allowed to. It’ll have to be something that shines.
- `m3.second.got_lid` (The lid is in the beak.) mother: That is the Colonel’s chin gone dark. Up on the station’s roof with it, where the tower can see.
- `m3.second.glint` (The lid holds Sorokin’s glass, and Osipov is sent.) mother: He has it in his glass, and Osipov is sent for. Half a minute, Scrumpy, and nobody at that pot.
- `m3.second.boots` (As m3.boots: near the Colonel, or two and a half minutes in.) filin: Comrade Colonel. The mud at boat seven is where it was. / grushkov: Ankle boots! To change them would look like doubt! And smile, Starshina! / mother: They have changed the list, the sentry and the lighting. They have not changed the boots.
- `m3.second.borovsky_net` (Borovsky nets the gull (once): held for three seconds, entered in the book, and let go.) borovsky: …You. I have to write it down this time. / borovsky: Gull. One. Escaped. I am sorry. It asks for the time as well. / mother: He let you go, and he has entered it. That is one boat fewer on their list. He did apologise.
- `m3.second.boat` (Landed on the Dorothy May.) skipper: Afternoon. Same again? / mother: He put it back himself. He says that’s where it lives.
- `m3.second.taken` (The search party reaches boat nine (always), as m3.taken.) dunayev: Boat nine. Crab pots, four. Persons, one, the same. / skipper: I’ve the flask ready. Mind that soft bit. You’re in it. / mother: Mr Tozer has gone up with them again. He was asked if he would like to stay aboard. He said he’d said. / mother: He won’t leave her, and they won’t leave him. Bring the tin home.
- `m3.second.home` (The tin is at the nest.) mother: Received. Again. / mother: They’ve typed the list out afresh, on their own machine. They have kept my spelling. I find I mind that more.
- `m3.second.compromised` (The party reaches boat nine with the tin still aboard, or Lockdown.) mother: They have the tin. They had the receipt made out already. Come home, Scrumpy. / mother: There are two ebbs a day. We shall ask for another.
- osipov: I heard. I am not to count them. It is in writing. / Gulls. A number of them. I have not said which.
- skipper: He’s not counting today, my handsome. Find him something else.
- Debrief, won: DEBRIEF. The tin has come home for the second time, and will have to stop going back. The garrison now believes that a man forbidden to count gulls can still be sent to look at a sardine tin, and has begun to list what may be looked at. The list was thirty-one premises long when we last saw it. The photograph of the Colonel came out dark below the nose. He has asked for it to be described as resolute.
- Debrief, lost: DEBRIEF. The tin went up to the College, where a shelf had been cleared for it. The Adjutant has read every dispatch in it and has underlined the gull. Mr Tozer walked up with them and was given his own chair. Section G has no complaint about the tide, which did its part. Another has been requested.
- Intercept: KOMMANDATURA DARTMOUTH · OPERATION OTLIV · RETURN, SECOND SITTING / Premises searched: 31. Begun before lunch, as directed. / Subversive material recovered: nil. / Gulls counted: nil, as directed. Gulls present: not nil. / Losses: 1 lid, sardine tin, on charge to the photographer. / Pte Osipov left his post to look at something shining, as directed. By the time he was back, nothing was. / Assessment: a complete success, and better lit than it looks. Col. A. I. Grushkov. / Minute by Lt Voronova: Every man did as he was directed. I should like to know who is directing them.
- Intercept (The tin was taken.) Premises searched: 9, which was enough. / Subversive material recovered: 1 tin (dispatches, 1965 to date). Receipt attached. Receipt was typed on Friday. / Persons detained: 1 (fisherman, elderly, brought own flask, was given own chair). / Assessment: a complete success. Col. A. I. Grushkov. / Minute by Lt Voronova: It smells of bait. I have read it twice.
- Committee (Always.) The Committee notes that the tin has been recovered from the enemy’s attention twice, and asks whether it might be kept somewhere else.
- Committee (The lid was used.) One sardine-tin lid was found on the station’s roof. The Committee regards it as returned to the open.
- Committee (Borovsky netted the gull.) An entry has been made in a book concerning the operative. The entry is brief, and regrets itself.
- Lost: The operation was lost. The operative was not. Nothing is filed, and there is another ebb.
