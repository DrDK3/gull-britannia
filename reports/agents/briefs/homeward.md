# Brief: a second beat for three files, and hazards that are met (agent homeward)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all
of it binds), then the seventh review, `reports/reviews/fresh-eyes-2026-12-16-seventh.md` (sections 3 and 9: X-2,
X-4, X-5, X-16), then `reports/agents/seventh.md` (what the last play agent built, and its recommendation D94) and
`reports/agents/middles.md` (the two "second things" it proposed: D55 in `reports/backlog.md`).

- Branch: `agent/homeward`. Preview port: 4276. Scratch: the path the lead gives you.
- Your ground: `src/gull/game/` (Files 7, 3 and 4, their watches and stories, the garrison's play), the mission's
  own props and their drawing in `src/gull/view/` where a new thing must be seen, and the tests of all of them. No
  fixed scenery, no ground, nothing that needs a bake: a new thing in a file is the file's own prop and solid
  (`laneSolids` in File 7 is the pattern), never a change to the town. Another agent (`castleway`) has the scenery
  on the way to the castle; keep off St Petrox, Warfleet and Castle Road.
- Decision numbers: yours start at D105.

## The owner's words that govern

> "I need to transform this project into a playable, extended, multi-level game ... this game really needs to be a
> best-in-class experience"
>
> "Testers criticised the graphics, the gameplay and flight feel, the lack of story in play, the onboarding and the
> thin characters."

The seventh review's stranger finishes File 3 in 61 s (the tin home at 21 s), File 1 in about 100 s, File 4 in 140 s
and File 7 in 97 to 135 s, never alarmed, and met no hazard in 86 runs. "Extended" is not padding: each beat below
is one more thing to do with what the file has just taught, with a character in it and a line worth hearing.

## What to build, in this order

Each is closed by tests that play it: the competent pilot on its seeds **and** the literal stranger
(`tests/gull/stranger.ts`) on twenty, finishing 20 of 20, with the radio's reading waiting under 12 s
(`tests/gull/openings.test.ts` is the pattern) and no stretch of more than 30 s without a prompt while there is
something to do. Retake the "before" figures first.

1. **D94: File 7's way home** (`src/gull/game/m7.ts`, `story/m7.ts`). After the samovar, two of the Protokol's own
   gulls (the ship's cooks' gulls, fat on galley scraps, with opinions about visitors) come off her mainmast and
   chase Scrumpy down her side and out over the lane. A gull caught is cuffed: a shove, at most a tumble, never an
   incident that ends the file and never the beak's loss of anything the file needs. At the ladder Seaman (Gull)
   Baklanov comes up off the punt and sees them off, and Scrumpy flies home to the Dorothy May (`M7.dorothy`) with
   the cease-fire going on behind: the last words (`ENDING`, `tickEnd`) are said over the flight home, not over a
   stopped gull, and the file ends when she is home and the last line is read (or at a cap). Reuse `Wingman`
   (`AllyGull`) for the pursuers with a steering rule; a "home" objective whose drop is the Dorothy May, with
   something to stand on at it (`standingPlace`); a prompt for every leg ("Low, down her side. Baklanov has the
   ladder." is the register); eight to ten lines, of which Baklanov has two. The chase must be escapable by the
   flying the file taught (low, under her side, dead ahead) and must be fair to a keyboard and to a trackpad.
   Under reduced motion nothing new flashes. The pilot (`m7pilot.ts`), the stranger (`stranger7.ts`,
   `strangerFinishes7a/7b.test.ts`), `m7.test.ts`, `m7walkin.test.ts`, the par (about 190 s) and the end sheet's
   remarks go with it. If the walk-in was skipped (a lead who knows the way), Baklanov was never fed: say what
   happens then (he comes anyway, or the lead outflies them), and test both.
2. **File 3's way home** (D55; `src/gull/game/m3.ts`, `m3watch.ts`). The tin is home 21 s after it is taken. With the
   tin in the beak the straight way back to the nest is under Sgt Sorokin's glass and over the nets: give the way
   home one thing to get past by doing something (agent `middles` proposed going round low by the Boat Float's rail,
   20 to 40 s more), from the same tests the guards' eyes use, with the plan's prompt saying wait or go
   (`Mission3.glassAway`, `planKey`: "go" is never shown while an eye is on the thing) and Mother's line said once.
   Keep File 3 the soft one (an earlier decision: File 3 is the soft read): no new way to lose it. `m3.test.ts`,
   `m3pilot.ts` on twenty seeds, `planprompt34.test.ts`, `strangerFinishes34.test.ts`, `camera.test.ts`.
3. **File 4's walk out** (D55; `src/gull/game/m4.ts`, `m4watch.ts`). With the wheel in the beak, the man writing home
   on the plates looks up at a gull unless he is sealing his letter (20 to 30 s more): the same shape, the plan's
   prompt honest about it, and File 4 the longer of the two. `m4pilot.ts` on twenty seeds, `planprompt34.test.ts`,
   `strangerFinishes34.test.ts`.
4. **X-4: a hazard is met while a file is played.** In 86 runs nothing struck, chalked or cost a rung, and the tank
   laid its gun in no file. Bring one hazard into each of Files 1, 3 and 4 at a time when the player is playing and
   can answer it (after the lessons, not in the last words: `JetsPlay.allowed`, `GUN_QUIET_S`, `TANK_EARLY`,
   `SHORT_TURNS`), told before it bites (the plate, Mother once) and answerable by the rule the player was told
   (a roof between, height, keep crossing; low for the jets). The rules that do not move: one incident, one rung;
   a strike or a round never ends a file; the tank is never where it blocks a file's own thing; a file's thing
   knocked from the beak gets its marker back (`strayItem`). Then X-16 follows by itself: say how often the
   stranger and the pilot now win each hazard's medal (`src/gull/game/medals.ts`), and change no medal's rule.

If time runs short, stop after a whole numbered item, verified and pushed, and say which are not built. Do not
start an item you cannot finish.

## The rules of this ground

- Every line is said through `Mission.say`, `sayLine` or `sayTurn`; a line that teaches has a `moot` test if its
  order may be done by then; colour only into a quiet radio. British English, dry; Mother never explains a joke; no
  exclamation marks from Section G (the garrison and the ship's gulls may shout); under 140 characters; no key
  letters (`{flap}`, `{poop}`, `{land}`, `{interact}`).
- Nothing of any film: no name, line, tune or look (rule 3). The satire is of rank, forms and mealtimes, never of
  Russians as people: the cooks' gulls are proud of their galley, not villains.
- Game logic stays deterministic and DOM-free (`Rng`, no wall clock). A new moving gull is the file's own, like the
  Wing; a new kind of living mover joins `ALIVE_KINDS`.
- A new prompt gives way to a nearer one, to the jets' warning for a gull in the air (`Coach.jetsOn`) and to the
  lessons; a lesson that can be on the screen when the file's thing is in reach gives way to the action.
- The files' other tests must hold: `keptcolour`, `turns`, `lastwords`, `openings`, `firststarts1/2`, `jetsFiles`,
  `tankGun`, `tankEntrance`, `medals`, `awards`, `campaign` (unit), and the browser suites `missions` and
  `campaign` on CI. A scripted flight that shifts because a file is longer is retimed, not loosened.
- Look at what you add: a picture of the chase from the chase camera on both presets, and of each new prompt on its
  plate at 960×540.

## Hand back

`reports/agents/homeward.md`: for each item, the figures before and after (the pilot's and the stranger's times on
twenty seeds, alarms, the busiest 20 s of the radio, the longest stretch with no prompt), every new line in full,
the tests kept, what is not built, and anything the owner must decide (from D105).
