# QA: one incident, one rung; the campaign end to end; consistency; F-8 to F-10

Branch `agent/qa`. Commits: `2aeca3b` (the rule), `4b51a1e` (the campaign suite), `9f67f1c` (consistency),
`611710e` (F-8), `f0236c1` (F-9), `c050d7f` (F-10), then the backlog and this report. Merged `origin/main` at each
step (the launch kit last); no conflicts.

## 1. One incident, one rung

**The rule, as `src/gull/game/alert.ts` now states it at the top.** A single mistake costs one rung at most, however
many guards notice it and however many alarms follow in the same few seconds.

- An incident is opened by a raise of the ladder while none is open. The rung the ladder stands on then is the
  incident's rung.
- It stays open `INCIDENT_SPELL` = 4 s from that first raise, fixed: later raises do not stretch it, so a player who
  keeps making mistakes keeps opening new incidents and can still be lost. (A sliding window would let a drop every
  2.5 s hold one incident open for ever.)
- Every raise while it is open belongs to it: logged, and adds heat, but the heat stops one short of the rung two above
  the incident's rung. From "searching" an incident can reach "alarmed", never the top.
- A raise after the spell opens a new incident from wherever the ladder then stands.
- Only an incident opened on "alarmed" reaches the top, so the top always takes a separate mistake after the warning.

**Announced once.** One "ALERT: …" banner a climb (by construction). A second SPOTTED or SUSPICIOUS banner in the same
incident is not shown; the sighting is still counted and the whistle still carries (`mission.ts`). On reaching
"alarmed" the base mission has Mother say the file's `mN.alarmed` beat (new in every story module, under 140
characters, no key names, `urgent`). File 1's line about the mug joins its warning as the beat's second line. Files 4
to 6 had the same warning as a toast; the toast is gone and Mother says it.

**Interfaces.** `AlertLadder.incidents`, `.incident` (`t`, `n`, `from`, `kinds`), `.isOpen(t)`, `.hasHad(kind, t)`,
`INCIDENT_SPELL`. `Mission.alarmedBeat` (set in each file's `setup`). `hasBeat(id)` in `story/index.ts`.
`tests/gull/climb.ts` (`climbTo(m, level)`) takes a mission up the ladder one incident a rung, for tests that used to
set a rung with one big scripted raise.

**Files 4 to 6 keep their private copies** (`onGuardState`/`onGuardAlert` overrides, File 6's light spell). Removing
them would not be identical: they keep follow-on questions and sightings off the ladder altogether (no heat), and
File 4's sighting spell slides. With the rule in the ladder as well, what changes there is what the owner asked for: a
question and a sighting within 4 s of each other now climb one rung, not two. File 4's Lockdown pilot needed more
passes down the passage (the whole crew seeing it at once is one rung now).

**Measured** (`tests/gull/incident.test.ts`, the clumsy player of `tests/gull/clumsy.ts`: a drop on the soldiers every
2.5 s or every 6 s, the gull parked on the nest; times from the first drop; "before" is the same script on `ab6ab67`):

| File, clumsy player | Before | After |
| --- | --- | --- |
| 1, a drop on the sentry every 2.5 s | top at 11.1 s after **3 hits**, alarmed and the top in the same instant (no warning); Compromised at 24.1 s | alarmed (Mother warns) at 16.1 s, top at 21.1 s after **6 hits, 5 incidents**; Compromised at 34.1 s |
| 1, every 6 s | top at 19.1 s after 3 hits; Compromised at 32.1 s | alarmed 25.1 s, top 31.1 s after 5 hits, 5 incidents; Compromised at 44.2 s |
| 1, the pilot that keeps landing on the table (`compromisedByAlarm`) | Compromised at 76 s, 3 sightings | Compromised at 153 s, 6 sightings, 5 incidents |
| 2, drops on the stand's sentries every 2.5 s | top at 8.7 s after 4 hits | alarmed 11.1 s, top 16.1 s after 7 hits, 4 incidents. File 2 cannot be lost |
| 2, every 6 s | top at 19.1 s after 4 hits | alarmed 19.1 s, top 25.1 s after 5 hits, 5 incidents |
| 3, drops on the search party every 2.5 s | top at 8.8 s after 3 hits; Compromised (Lockdown) at 58.8 s | alarmed 11.1 s, top 16.1 s after 6 hits, 4 incidents; Compromised at 66.1 s |
| 3, every 6 s | top at 37.1 s after 5 hits; Compromised at 87.2 s | the same times (hits 6 s apart were already separate); 7 incidents |
| 3, read on the mast (`compromisedByReading`) | Lockdown at the 4th read (51, 107, 163, 219 s), review at 253 s | the 5th (…, 239 s), review at 285 s: a read after the ladder has cooled climbs one rung, not back to its own |

Still losable: Files 1 and 3 by the clumsy player (asserted), 4 (the noisy walk, Lockdown), 5 and 6 (their pilots and
tests, unchanged). An unseen run still outscores a loud one in every file (the existing pilot and stealth tests, all
passing: File 1 Ghost 1550+ against the farm's Compromised 70; File 2 unseen beats the farm by more than 300; Files 3 to
6 every quiet route above the loud one).

Tests changed, each with its reason in the commit: the ladder unit test raises a spell apart; File 1 ladder tests climb
with `climbTo`; the File 1 farm runs 16 drops (it now lasts 34 s, not 24); File 3's repeated-read test lets the glass
look away 2.2 s, not 1.2, and the reads pilot expects 5 reads; File 4's noisy walk goes up and down until Lockdown;
File 6's three sightings come a spell apart; `layout.e2e.cjs` stages "searching" as two incidents.

## 2. The campaign, end to end

`tests/e2e/campaign.e2e.cjs`, one page load and two reloads, 78 checks, 105 to 142 s here; 5 min 12 s for the whole
CI job (install and build included). It checks: a fresh profile offers File 1 only; each file entered by the button a
player presses (the title's File 1, then each review's "Proceed to File N"), through briefing and Ready gate; each
losable file lost once first (Files 1, 3, 4, 5, 6: File 2 cannot be lost in play), with "Try again" first on every
sheet, nothing filed, nothing unlocked, no next file offered, and "Try again" starting it over; then won (ended through
the game's hooks, as the accessibility suites do): intercept, debrief (File 6: Afterwards) and review in order, filed in
the stored progress, the next file offered first with the focus on it, Form 7G a page a file; File 6 offers no next
file and the title says the campaign is complete with every file open; after a reload, six files done and six pages;
progress cleared, File 1 alone; "Unlock all operations" (Settings, Assists) opens all six with nothing on file, and off
again, File 1 alone.

`tests/gull/campaign.test.ts`: every file in `operations.ts` is in order in the title list and the story, builds on its
day, has a briefing with orders, lessons or none (the coach builds on it), a rule for every personnel entry in
`awards.ts`, a story line for every beat its source plays, a start, a Compromised end, the warning at "alarmed", its
own Compromised review line, a pilot test, and its place in the unlock order.

## 3. Consistency across the six files

From data dumps of each file's first minute and its ends, and 960×540 shots of the built game (`tools/m1shots.json`,
`tools/m2shots.json` new; `tools/campaignshots.json` for every opening and an end of each). Fixed:

- **The clock slot** read four ways ("Courier back from lunch 13.30", "Crates left: 24 21.26", "Search: boat 1 of 9
  13.14", "S-197: 400 m to the mouth 22.58"). Now "what happens (count) time" everywhere: "Hatch shuts (24 crates left)
  21.26", "Search reaches the Dorothy May (boat 1 of 9)", "S-197 meets the boom (400 m to go)", "Train leaves
  Britannia Halt". The toasts keep their counts.
- **Optional objectives** begin with a verb ("take supper from the galley", "find lunch on the mud", "accept a pasty",
  "receive the Padre's blessing"). The drop is "the lobster pot on the Dorothy May" in every file (it was "aboard",
  "on", "the Dorothy May's pot"). File 2's first objective drops its parenthetical hint; Mother says it anyway.
- **The first radio line**: File 3 was the only file in which Mother did not greet the operative ("Afternoon,
  Scrumpy. Low water. …").
- **Review lines** for the main goal: "The dispatch brought to …", "The Inspection Order brought to …", as Files 3 to 6
  have it (was "Dispatch delivered to …").
- **A Compromised review** said "the dispatch will be on that table again tomorrow" in all six files. Each file has
  its own `lost` line now (story modules), read by the review (one handoff line in `src/gull/ui/EndOfFile.tsx`).
- **"Lunch is not optional"** was said at 21.10 in a submarine, at breakfast, and in File 6, where eating nothing is an
  objective. `Mission.lunchExpected`, off in Files 4 to 6.
- Mother's voice: no exclamation marks, nothing over 140 characters (the story tests); the new lines are hers.

Seen and left (larger, or not mine): rank abbreviations differ between guard names ("Pte. Borovsky", "Cpl. Dunayev")
and the story ("Lt Voronova", "Pte G. Borovsky"): a change across names, barks and tests. File 4's opening shows the
objective marker as a very large diamond at 85 m. File 3's opening HUD has no wind panel (the others do). File 1
hides its optional objectives until later; Files 2, 4, 5, 6 show them from the start. Files 2 to 6 give no prompt in
their first minute (they assume File 1 was played). File 6's "eat nothing. Lunch is not served after dark" is kept as
written: it is a joke, and Mother does not explain those.

## 4. The backlog's bugs

- **F-8** (`611710e`). An alternative intercept body may now carry its own footnote. File 1's unseen and seen
  reports have minutes that answer them. Two more of the same: File 4 Compromised showed the deck log of a stolen
  wheel and Golubev's "It walked" with the wheel still aboard (it has its own log and note now), and File 5
  Compromised showed Krull's complaint about a gull that had lost. Tests in `awards.test.ts` and `m4.test.ts`.
- **F-9** (`f0236c1`). The box was the crate the courier sits on at lunch. `MissionView` placed it once, when built,
  with `GullScene`'s water level of the last frame drawn; after File 3 (−2.42 m) it stood 3.6 m up, at roof height
  (the art round 3 picture was taken after File 3 shots). It is placed each frame now (handoff edit in
  `src/gull/view/missionView.ts`). `tests/gull/seatView.test.ts` fails on the old code (4.5 m off) and passes.
- **F-10** (`c050d7f`). Not the vendored water. `toScene` measured from the last frame's water level, and the
  controller places the mission's people, props, mud and boats before `render()` sets the new one: the first frame of
  File 3 put the Boat Float's mud and boats 3.6 m down, under the water plane. On a software renderer that first frame
  lasts about ten seconds. `GullScene.setWaterLevel` (handoff edit in `src/gull/view/gullScene.ts`) is now called when
  a day's conditions are applied and at the start of every frame. Shot before and after from the steps. One side
  effect for whoever writes shot scripts: a free camera set straight after `startOperation` is now placed at the new
  day's water, not the old one, so an old script's framing may differ slightly after a change of file.

## Edits outside my brief (handoff)

`src/gull/ui/EndOfFile.tsx` (one line: the review's Compromised line from the story), `src/gull/view/missionView.ts`
(seat crates placed each frame), `src/gull/view/gullScene.ts` (`setWaterLevel`), `src/gull/app/game.ts` (two calls),
`tests/e2e/layout.e2e.cjs` (two incidents). Each is marked.

## Verified

`npm run typecheck`, `npm run lint`, `npm test` (460 tests in 47 files after the last merge) before each commit; the
campaign suite against the build here (78 of 78); CI on `611710e` green in every job, `campaign` included. Screenshots
looked at: all six openings, the reviews, F-9 and F-10 before and after.

## For the owner

1. **File 2 cannot be lost.** It has a ladder and now a warning, but nothing happens at the top, and its
   `m2.compromised` beat is still "Not yet built". Decide whether File 2 should have a Compromised end (Voronova takes
   the Order indoors), or whether its top should do something short of it.
2. **The warning's grace.** The top needs a separate incident after "alarmed", which is at least 4 s later. Mother's
   warning takes about 6 s to read in flight. A short grace (no top within the warning's reading time) would be
   kinder; it would also lengthen every loss by a few seconds.
3. **The spell's length** (4 s, as File 4 chose). Longer forgives a guard who turns from question to certainty
   slowly; shorter makes a clumsy player's loss come sooner.
