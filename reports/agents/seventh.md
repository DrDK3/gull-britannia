# seventh: File 7 finished by a stranger, and the seventh review's radio and prompt faults

Branch `agent/seventh`, from `origin/main` at 3ec1f56. Brief: `reports/agents/briefs/seventh.md`; review:
`reports/reviews/fresh-eyes-2026-12-16-seventh.md`. Everything is in `src/gull/` and `tests/` (plus one line in
`tests/e2e/fold.e2e.cjs`). No scenery, no bake, nothing under `public/geo/`. No `// handoff:` was needed.

## X-1. The literal stranger finishes File 7

**Before** (the review, the same stranger on the same twenty seeds): 0 of 20; about 132 sweeps off her deck a run;
no prompt for some 355 of 600 s; Mother silent from 89 s to 300 s.

**After** (`tests/gull/strangerFinishes7a.test.ts`, `7b`, seeds 0 to 19 of `REVIEW_SEEDS`): **20 of 20** finish.
Samovar hit at 56.5 to 97.6 s, file over at 96.6 to 135.2 s; swept off her deck 0 to 3 times; chalked 1 to 10 times;
2 or 3 passes; the most reading waiting at any moment 11.7 to 11.8 s (the rule's 12). Each run is held to: read the
signal, file complete, samovar hit, at most four sweeps, no stretch of more than 30 s with no prompt before the hit,
the worst wait under `RADIO_BACKLOG_S`, and no teaching line left behind.

What changed (`src/gull/game/m7.ts`, `gull.ts`, `mission.ts`, `story/m7.ts`):
- **The ventilator is not landed at.** `GullHost.refuseSpot` (new, optional): the landing assist will not choose a spot
  the file refuses. File 7 refuses anywhere over her while the samovar is to be hit (`Mission7.refuseSpot`,
  `overHer`). The brief named `dropTakesNow` (File 5's circle); that answers "may I land in the drop?", but the
  stranger was landing on her deck *near* the drop, a spot the assist chose from the look, so the refusal belongs at
  the assist. `{land}` over her now simply holds the glide.
- **The prompt names the one thing**, from the hose's own test (`aboardHer`, `ventKey`, `VENT_PROMPT`):
  - on her deck: "Off her deck before the hose: {flap}. Then {poop} from over the ventilator, on the wing."
  - swept off, or on her deck again: "Off her deck before the hose: {flap}."
  - at the ladder, low: "Fly up at the ladder: {flap}. Over the gun tub, then {poop} on the ventilator."
  - within 26 m of the vent and over her deck: "Fly over the ventilator, at the after funnel’s foot. Let go on it: {poop}."
  - when a drop let go 0.3 s from now goes down it (File 2's pattern, `NOW`, `Mission.dropPrediction(lead)`,
    `Gull.predictDrop(world, target, lead)`): "{poop} now."
  - in the air under her side: "Fly aft along her port side, below her deck, to the ladder." or "Fly forward under
    her side, round her bows low, to her port side."
  - far off: "Fly in to her bows, low. Dead ahead of her, nothing fires."
  - The old "Climb:" prompt is gone (it said climb where the lane said low).
- **Mother says how, once** (`PASS_HELP`, `sayHow`): after the second sweep (new beat `m7.howDeck`: "Not on her deck.
  On the wing, over the ventilator, and let go: {poop}. You need not land to post a letter.") or after the second
  missed pass (the existing `m7.how` line 0), then `m7.how` line 1 ("You may ask the Wing: {signal}…", moot once
  asked, unasked or hit). The ring and label show after the third missed pass or the fourth sweep (`dropHelp`).
- **No landing lesson on or about her.** `Mission.tumbleTip()` (new, protected, true by default); File 7 says the
  tumble's landing line only when the gull is far from her (`sightOf === 'far'`).
- **The ending is paced** (`ENDING`, `tickEnd`): the hit, the cease-fire and the lead's lines and Mr Widger's are said
  one at a time as the previous is read, the cease toast with its line, the sheet 3 s after the last (cap 50 s). Before,
  they all went in one second under a backlog and the file ended 20 s after the hit with half of them unheard.
- `m7.deck` and `m7.chalked` are moot once the samovar is hit.

Kept tests: `strangerFinishes7a/7b.test.ts` (with `tests/gull/stranger7.ts`); `m7.test.ts` "File 7: at the
ventilator (X-1)" (`{land}` over her never snaps to her deck; the deck prompt; the over and now prompts lead to a
hit; two sweeps give `m7.howDeck` once and the Wing line, not `m7.how` line 0; `dropHelp` at four sweeps; no tumble
tip on her). The stranger (`tests/gull/stranger.ts`) gained the review's trial reader at the code wheel (`readSheet`).
The competent pilot (`m7pilot.ts`, ten seeds) still finishes; `toTheEnd` now allows 55 s for the paced ending.

## X-12. File 7's opening lines

- The generic delivery prompt agrees with its thing: `ITEM_KINDS` has `plural` (chips), and the prompt says "go" for
  a plural. File 7 now reads "Hold {flap} to take off. The chips in newspaper go to the gull on the punt." A test
  (`m7walkin.test.ts`, X-12) walks every mission's items and checks the verb against each label.
- "Mr Tozer’s chips are at your feet: {interact}…" is moot once the chips are not lying there (13.3 s after they were
  taken, before). If they are in the beak by its turn, a new line 2 is said in its place: "Mr Tozer’s chips are for
  him. Low, and dead ahead of her." (moot once he has them).

## X-3. The jets

- `Jets.seedFor(fileId, sortie, missionSeed, sitting)`: the passes depend on the mission's seed and on a sitting drawn
  once a page in the controller (`src/gull/app/game.ts`, app layer, not the game), so first sittings differ.
- `Coach.jetsOn` holds the prompt only for a gull the aircraft could touch: airborne, tumbling, or 15 m (`SAFE_LOW`) or
  more over the water. On its feet, perched or afloat under that, the prompt stays.
- `JetsPlay.allowed`: no new pass once the file's own thing is done (`primaryDone`). The new seeding put a File 4
  warning over the relay line after the wheel was delivered (`keptcolour.test.ts`, seed 56433); a pass then is only
  noise between the player and the sheet.

**Figures** (the review's stranger on the twenty review seeds, first sitting; `_probe` harness, not kept; the review's
numbers are "before"):

| | Before | After |
| --- | --- | --- |
| File 1 | 20 complete, 105 to 132 s; jets on all 20, at 92.3 s; held up 12 to 25 s, perched at the Dorothy May | 20 complete, 97.7 to 108.6 s; jets on 7 of 20, at 77.7 to 90.3 s; held on its feet 0 s; held in the air at most 4.4 to 13.6 s |
| File 4 | 20 complete, 144 s; jets on all 20, at 95.1 s; held 16.6 s | 20 complete, 136.2 to 141.2 s; jets on 9 of 20, at 61.0 to 101.9 s; held on its feet 0 s; longest held in the air 0 to 16.8 s |
| Free flight (8 runs of 200 s) | jets at 47.6 s on every first sortie; held 9 to 27 s | jets at 69.1 to 148.5 s; held 13 to 27 s, all but 2.5 s of it in the air (2.5 s on a high roof station, over `SAFE_LOW`) |

What moved: no first sitting meets the aircraft at the same second; in File 1 the jets now come on about a third of
first sittings (before every one), since the pass times are drawn afresh; in the air the prompt is still hidden under
the warning (there it could send a gull into the pass). The kept tests: `jetsFiles.test.ts` (Files 1, 3, 4 with a
pass forced), `firststarts1/2.test.ts`, `openings.test.ts`, `coachJets.test.ts` (new: File 1, perched low, the
prompt stays under the warning; in the air high it is held). All passed. I kept the brief's line "on its feet and
under `SAFE_LOW`": a strike needs a flying gull, so a gull on a high roof is safe too, but the prompt there may tell
it to take off into the pass.

## X-10. Free flight's survey and the tank

- A station's lines are said with a moot test: dropped once the next station is fixed or 20 s after its own
  (`STATION_STALE_S`). Never two stations on.
- `GarrisonPlay.gunnery`: before the first lay of a file, Mother's introduction ("Tank, medium, one, with L-plates…")
  is said if it was not, at once as an urgent line (`Mission.sayLineNow`, new), and the lay waits while it is read
  (`introUntil`).
- Tests: `survey.test.ts` (four stations fixed in quick succession: every line aired is aired before the next station
  and within 20 s), `tankGun.test.ts` (free flight's stranger on two seeds: the introduction before the first lay, and
  a lay still happens).

**Figures** (free flight, the stranger, 8 runs of 200 s): before, the tank laid at 30 s and fired at 33.4 s every run
and was introduced at 87 s. After: introduced at 34.8 s on every run (an urgent line, `Mission.sayLineNow`), laid on
the gull once every run, after the line was read; no round was fired in these 8 runs (by the time the line is read,
about 7.6 s, the stranger has flown on and the commander stands down). A first version held the lay for a quiet radio
and lost the lay altogether on a busy survey (0 lays in 4 runs); that is why the line is urgent. Survey stations:
11 or 12 fixed in 200 s; no station's lines heard after the next was fixed.

## X-11. The pin above

`FreeFlight.prompt`: within 15 m on the plan and 2.5 m or more under the pin (`PIN_ABOVE`):
- in the air: "Fly up over the roof first: hold {flap}. The pin is above you."
- on its feet: "The pin is on the roof above you. Hold {flap} to take off and climb over it."

The air line begins "Fly" and names no `{land}` (holding `{land}` never climbs). `survey.test.ts` holds both.

## X-14. "More below"

`SheetBody`'s plate stands on a full-width sticky pad with the paper's own background and an edge rule
(`.gb-more-below`, `.gb-more-below-plate` in `gull.css`), so the last lines scroll clear of it instead of under a
floating label. The `fold` suite now checks the pad spans the body.

`fold` suite: 36 of 36 at 1280x720 and 960x540, with the new check that the pad spans the body and reaches its foot.
Looked at: File 7's briefing at 960x540 (the pad sits on the foot rule, no text shows under it; a first try at
`bottom: 0` left the order list showing between the pad and the buttons, because a sticky box keeps inside the
scroller's padding: the inset is now `-28px`).

## X-2. File 7 is a postscript

- Briefing: "A postscript: over by eleven." (The lead, at the merge: the agent's line was "A postscript, not a campaign: one ship, one samovar, and a morning that is over by eleven either way.", which took the brief to 92 words against the 80 of `tests/gull/story.test.ts` and the words up front to 113 against 95 in `text.test.ts`; CI found it. The third paragraph lost "on a punt under her bows", which the first order says.)
- Committee, always: "A postscript is not a file. The Committee has filed it."
- `parTime` 150 s (was 210). The competent pilot hits at about 57 s and the paced ending adds about 40 s; the
  stranger is over at 97 to 135 s.

### D94 for the owner: a second beat for the cruiser

**Recommendation: build the lead's chase, as the way home, and make it pay off the walk-in.**

- *What.* After the samovar, two of the Protokol's own gulls (the ship's, fat on galley scraps, with opinions about
  visitors) come off her mainmast and chase Scrumpy down her side and out over the lane. A gull caught is cuffed: a
  tumble at most, never the file. At the ladder Seaman (Gull) Baklanov, recruited with the chips, comes up off the punt
  and sees them off ("They are cooks. I am signals."), and the gull flies home to the Dorothy May with the cease-fire
  going on behind. The ending lines already paced by `ENDING` play over the flight home, not over a stopped gull.
- *Why this and not the review's other two.* The hose on the way out repeats the deck's punishment, and the samovar's
  lid before the drop adds a step to the one part strangers already find hard. The chase is a second thing to do with
  the flying the file has just taught (low, under her side), gives the walk-in a return, and puts a beginning, middle
  and end into a 57 s file without making the hit harder.
- *Cost.* About two days for one agent: two pursuers reusing the Wing's `Wingman` (already a scripted flying gull in
  `m7.ts`) with a steering rule and a cuff (the chalk's shove, without chalk), one Baklanov flight, eight to ten lines,
  a "home" objective with the Dorothy May as its drop, the pilot (`m7pilot.ts`) and the stranger (`stranger7.ts`) to
  fly it, and a pass on the par (150 s becomes about 190 s). No scenery, no bake.
- *Risk.* The stranger: the chase must have a prompt ("Low, down her side. Baklanov has the ladder.") and must never
  end the file; the kept 20-seed test would hold it.

## X-4 and X-16

Not built. What the stranger meets now, from the runs above (first sitting, review seeds; File 3 not rerun):

| | File 1 (20) | File 4 (20) | Free flight (8 runs, 200 s) |
| --- | --- | --- | --- |
| Jets | warning on 7 of 20; 0 strikes | warning on 9 of 20; 0 strikes | one pass every run; 0 strikes |
| Tank | seen on 19 of 20, introduced at 38.9 to 45.6 s; no lay | not seen | introduced at 34.8 s, one lay every run, no round fired |

So the hazards are met a little more and still never bite. The tank's round across a file's own ground (X-4) and the
medals in reach (X-16) are still open.

## Verification

All on this branch, judged by exit code:

- `npm run typecheck`: 0. `npm run lint`: 0 (with the probes removed).
- Long batch (`openings`, `firststarts1/2`, `jetsFiles`, `strangerFinishes1/2/34/5/6/7a/7b`, `tankEntrance`,
  `helicopters`, `jets`, `coachJets`, `keptcolour`): 16 files, 119 tests, exit 0 (1,206 s).
- Earlier batch (`coach`, `survey`, `tankGun`, `tankEntrance`, `delivery`, `carried`, `turns`, `messages`,
  `keptcolour`, `lastwords`, `jets`, `medals`, `awards`, `cruiser`, `campaign`, `m7*`): 256 passed, 3 failed
  (`keptcolour` File 4 seed 56433; `m7pilot` seeds 1967 and 4), all three mended (no new pass once the file's thing is
  done; the ending's cap 50 s and `toTheEnd` 55 s), then `m7pilot`, `keptcolour`, `m7`: 38 of 38, exit 0.
- After the tank's line was made urgent: `tankGun`, `tankEntrance`: 13 of 13, exit 0.
- `npm run build`: 0. `npm run e2e -- --only fold`: 36 of 36, exit 0 (and again after the inset fix: 36 of 36, exit 0).
- The full `npm test` was not run here (shared machine, another agent's browser suites running): left to CI.
- Trial bake: none; nothing in the scenery changed.

## What is left

- X-4, X-16 (above). File 3 was not reprobed for hazards.
- File 7: after the hit there are still 40 to 50 s with no prompt while the ending is said (nothing to do but listen;
  D94's chase would fill it).
- Free flight: the tank's first lay rarely gets to fire on a stranger now that it waits for its introduction.
- The jets' sitting seed is drawn with `Math.random` in the controller (app layer, allowed); tests use sitting 0.

## The lead's notes at the merge (16 December)

- Merged onto the branch that has agent `ground7`'s bake (the South Embankment's ranges, by File 1's ground).
  `m7`, `m7walkin`, `coachJets`, `survey`, `tankGun`, `strangerFinishes7a`, `afloat`, `riverTraffic` there: 8 files,
  121 tests, exit 0.
- **A page under a web driver is always sitting 0** (`src/gull/app/game.ts`): the sitting is drawn with
  `Math.random` once a page, and the browser suites and the picture tools must meet the same aircraft at the same
  second on every run.
- D94 is in the backlog as recommended, and is the first item of the next play agent's brief
  (`reports/agents/briefs/homeward.md`), with D55's two second things and X-4.
