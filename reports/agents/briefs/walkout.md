# Brief: a way home for File 3, a walk out for File 4, and hazards that are met (agent walkout)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all
of it binds), then the seventh review, `reports/reviews/fresh-eyes-2026-12-16-seventh.md` (sections 3 and 9: X-4,
X-5, X-16), then `reports/agents/middles.md` (the two "second things" it proposed: D55 in `reports/backlog.md`) and
`reports/agents/homeward.md` (the same kind of beat, built for File 7 on 16 December: read how its prompts, its
order, its gates and its tests are made, and copy the shape).

- Branch: `agent/walkout`. Preview port: 4277. Scratch: the path the lead gives you.
- Your ground: `src/gull/game/` (Files 3 and 4, their watches and stories; for item 3 the garrison's, the jets' and
  the helicopters' play), a mission's own props and their drawing in `src/gull/view/` where a new thing must be
  seen, and the tests of all of them. No fixed scenery, no ground, nothing that needs a bake: a new thing in a file
  is the file's own prop and solid, never a change to the town. Another agent (`castleway`) has the scenery on the
  way to the castle; keep off St Petrox, Warfleet and Castle Road. File 7 (`m7.ts`, `m7home.ts`, `story/m7.ts`) was
  finished by agent `homeward` and is not yours: leave it as it is.
- Decision numbers: yours start at D108.

## The owner's words that govern

> "I need to transform this project into a playable, extended, multi-level game ... this game really needs to be a
> best-in-class experience"
>
> "Testers criticised the graphics, the gameplay and flight feel, the lack of story in play, the onboarding and the
> thin characters."

The seventh review's stranger finishes File 3 in 61 s (the tin home at 21 s), File 1 in about 100 s and File 4 in
140 s, never alarmed, and met no hazard in 86 runs. "Extended" is not padding: each beat below is one more thing to
do with what the file has just taught, with a character in it and a line worth hearing.

## What to build, in this order

Each is closed by tests that play it: the competent pilot on its seeds **and** the literal stranger
(`tests/gull/stranger.ts`) on twenty, finishing 20 of 20, with the radio's reading waiting under 12 s
(`tests/gull/openings.test.ts` is the pattern) and no stretch of more than 30 s without a prompt while there is
something to do. Retake the "before" figures first.

1. **File 3's way home** (D55; `src/gull/game/m3.ts`, `m3watch.ts`). The tin is home 21 s after it is taken. With the
   tin in the beak the straight way back to the nest is under Sgt Sorokin's glass and over the nets: give the way
   home one thing to get past by doing something (agent `middles` proposed going round low by the Boat Float's rail,
   20 to 40 s more), from the same tests the guards' eyes use, with the plan's prompt saying wait or go
   (`Mission3.glassAway`, `planKey`: "go" is never shown while an eye is on the thing) and Mother's line said once.
   Keep File 3 the soft one (an earlier decision: File 3 is the soft read): no new way to lose it. `m3.test.ts`,
   `m3pilot.ts` on twenty seeds, `planprompt34.test.ts`, `strangerFinishes34.test.ts`, `camera.test.ts`.
2. **File 4's walk out** (D55; `src/gull/game/m4.ts`, `m4watch.ts`). With the wheel in the beak, the man writing home
   on the plates looks up at a gull unless he is sealing his letter (20 to 30 s more): the same shape, the plan's
   prompt honest about it, and File 4 the longer of the two. `m4pilot.ts` on twenty seeds, `planprompt34.test.ts`,
   `strangerFinishes34.test.ts`.
3. **X-4: a hazard is met while a file is played.** In 86 runs nothing struck, chalked or cost a rung, and the tank
   laid its gun in no file. Bring one hazard into each of Files 1, 3 and 4 at a time when the player is playing and
   can answer it (after the lessons, not in the last words: `JetsPlay.allowed`, `GUN_QUIET_S`, `TANK_EARLY`,
   `SHORT_TURNS`), told before it bites (the plate, Mother once) and answerable by the rule the player was told
   (a roof between, height, keep crossing; low for the jets). The rules that do not move: one incident, one rung;
   a strike or a round never ends a file; the tank is never where it blocks a file's own thing; a file's thing
   knocked from the beak gets its marker back (`strayItem`). Then X-16 follows by itself: say how often the
   stranger and the pilot now win each hazard's medal (`src/gull/game/medals.ts`), and change no medal's rule.

If time runs short, stop after a whole numbered item, verified and pushed, and say which are not built. Do not
start an item you cannot finish. The last agent built one item of four in its sitting: plan for two.

## The rules of this ground

- Every line is said through `Mission.say`, `sayLine` or `sayTurn`; a line that teaches has a `moot` test if its
  order may be done by then; colour only into a quiet radio. British English, dry; Mother never explains a joke; no
  exclamation marks from Section G (the garrison may shout); under 140 characters; no key letters (`{flap}`,
  `{poop}`, `{land}`, `{interact}`).
- **After any change to player-facing text, run `npx vitest run tests/gull/story.test.ts tests/gull/text.test.ts`.**
  A briefing's brief is held to 80 words and its words up front to 95; a line added to File 7's briefing without
  those two tests failed CI on 16 December. A new speaker needs its place in the cast (`story/cast.ts`,
  `story/types.ts`), with samples.
- Nothing of any film: no name, line, tune or look (rule 3). The satire is of rank, forms and mealtimes, never of
  Russians as people: a guard is a man with a letter to write, not a villain.
- Game logic stays deterministic and DOM-free (`Rng`, no wall clock). A new kind of living mover joins
  `ALIVE_KINDS`.
- A new prompt gives way to a nearer one, to the jets' warning for a gull in the air (`Coach.jetsOn`) and to the
  lessons; a lesson that can be on the screen when the file's thing is in reach gives way to the action. A clock
  that the story has stopped comes off the plate (File 7's tea clock is cleared at the hit).
- The files' other tests must hold: `keptcolour`, `turns`, `lastwords`, `openings`, `firststarts1/2`, `jetsFiles`,
  `tankGun`, `tankEntrance`, `medals`, `awards`, `campaign` (unit), `delivery`, `m1take`, and the browser suites
  `missions` and `campaign` on CI. A scripted flight that shifts because a file is longer is retimed, not loosened.
- Look at what you add: a picture of each new beat from the chase camera on both presets, and of each new prompt on
  its plate at 960×540. Wait for the browser by process name, as `dec14.md` says; another agent shares the machine.

## Hand back

`reports/agents/walkout.md`: for each item, the figures before and after (the pilot's and the stranger's times on
twenty seeds, alarms, the busiest 20 s of the radio, the longest stretch with no prompt), every new line in full,
the tests kept, what is not built, and anything the owner must decide (from D108). Before you hand back, fetch and
merge `origin/main` (a merge, never a rebase) and re-run typecheck, lint and your tests.
