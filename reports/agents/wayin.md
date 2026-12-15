# File 4 for a stranger: the way in and out on screen (agent wayin, finished by the lead)

Agent wayin was stopped by the agents' weekly usage limit with its work committed (three commits of 12 December) and no report. The
lead took its branch (`origin/agent/wayin`) onto `lead/wayin` on 15 December, on top of everything that
had reached `main` since, read every line of it, and ran it. This note stands in for the agent's report.

## The fault

The literal stranger (`tests/gull/stranger.ts`: it reads the prompt and the marker and does the first thing the
screen names) took the wheel on 0 of the review's 20 starts. The marker was in the loading hatch, so it flew at the
hatch with Pte Borovsky facing it; the one line about his back never said whether it was turned now, and named no
action; inside, the screen sent it down the deck plates past the crew; and "Up the ramp, while Borovsky has his back
to the hatch" was said whether his back was turned or not (`reports/agents/briefs/wayin.md`; the sixth review's W-2).

## What changed

- **A place to watch from first.** The order's marker is on S-197's bow until the gull has perched on a watching perch
  outside his eye (`WATCH_PERCHES`: the lamp, her bow, the stores) or tagged him (`Mission4.watchedHatch`,
  `onPerchedHook`, `onTagged`). The lesson says so: "Watch him from her bow first."
- **Wait and go, from his own eyes.** `Mission4.wayKey` is the prompt from then on. At the hatch: `inWait`, `inSeen`
  (an eye on the gull itself), `inGo` on a perch and `inGoAir` in the air, shown only while his back has `IN_GO`
  (2.5 s) or `IN_GO_AIR` (1.6 s) left in it and no eye is on the hatch or the gull (`hatchClear`, `backLeft`,
  `hatchWatched`, `gullWatched`). His plate, tagged, says the same (`watchWindow`).
- **A window a first-timer can make.** `{land}` looking at the hatch comes down on the crate ramp in one, glided onto
  from straight over the hatch (`Mission4.findPerch`, `Perch.via`: a handoff in `src/gull/game/gull.ts`); before, the
  landing assist stood the gull on the casing beside it. And his back is 4.4 s at the plank where it was 2.4 s
  (`TAKES_WAIT`, `src/gull/game/m4watch.ts`), the watch after it shorter by as much: about seven seconds in twenty.
- **Inside.** On the ramp the line is the pipe run (`wayPipes`), on the pipes the wireless office (`wayAlong`), then
  the plan the middles gave it (the log, the wheel); with the log spoilt and Golubev back, the marker is on the
  samovar (`teaMarker`). The `hop`, `heavy` and kite lessons give way to the way's line.
- **Out with the wheel.** Back along the pipes (`outAlong`: "Don't flap."), wait under the casing aft of the hatch
  (`OUT_WAIT_A`), up the ramp on his back (`outGo`, `OUT_GO` 3.2 s), over her port side into the river (`outPort`),
  paddle out beyond his eye and past her bow (`outPaddle`, `PADDLE_OUT_C`, `PADDLE_TO_A`), then fly (`outAway`). The
  marker stands on each step's own place (`wayMarker`).
- **The camera in a room** (a handoff in `src/gull/view/gullScene.ts`): on the pipe run the walls held the lens inside
  the gull. Where the clamped eye is nearer than 1.1 m it goes back along the room, or out across it beside her, and
  the view turns most of the way to her (`standOffInRoom`). It applies to every room, the carriages' too.

## How it was verified (the lead, on the merged branch)

- `tests/gull/m4.test.ts`, `planprompt34.test.ts`, `strangerFinishes34.test.ts`, `m4pilot.test.ts`, `story.test.ts`,
  `camera.test.ts`: 90 of 90.
- A probe (not kept) of the literal stranger on all twenty of the review's starts: 20 of 20 aboard at 18 s with no
  rung, the wheel at 31 s from inside the boat, delivered to Mrs Wimbush at 112 s, never spotted. One run traced line
  by line: every step it took was the one the screen named.
- Pictures on both presets by the agent (`docs/screenshots/wayin/`) and of the merged build by the lead.

## Left open

- The stranger now finishes File 4 in under two minutes, against a par of seven. That is the screen doing its job,
  and a person is slower than the stranger; but the file's difficulty for a competent player was already thin (the
  fifth review's V-8), and a longer back makes it thinner. The owner may want the back shorter again once people
  have played it (D56).
- The way out is long to read at the hatch's foot. Nothing is said aloud there; a line of Mother's would help a
  player who does not look at the prompt.
