# File 9, "A Gull On A Post" (agent `periscope`)

The owner's premise (O-116): find a British periscope in Start Bay, guide the submarine in to blow up a Russian boat,
guide her out before jets, boats and helicopters hunt her down. Built as a second postscript that opens when File 7 is
closed. Story: `docs/story/missions/m9.md`. Research and what is guessed: `docs/1967/periscope.md`.

## The design, and why

1. **One rule carries the file: a gull on a post is only a gull on a post.** A periscope under way leaves a white
   feather, and a light that crosses it stops there. Stand on her, or `{call}` and she stops: either way the light goes
   over. The gull is the disguise, so the player is never a passenger.
2. **She goes where the gull goes.** There is no control for a submarine: fly ahead of her, low, and she follows
   (`Tardy`, `src/gull/game/m9sub.ts`). She will not go into shoal water and finds her own way off it.
3. **Act one, the search** (the bay, a play box of its own south of the Range): go high, look for a white line, call.
   Mother's mark closes in at 0, 25 and 50 s, so nobody is left looking.
4. **In on the flood**: the cruiser's lamp, the castle's and a guard boat's. The plate counts each light down.
5. **The lighter**: every fine since 1963, in quadruplicate, and one watchman. His mug goes into his dinghy, he goes
   after it, the painter is let go, and he drifts home with his tea. Nobody is hurt and nobody is in danger.
6. **One torpedo**: fly the line from her to the lighter and call when she is on it. It cannot miss and will not be
   fired off the line. Seven seconds are kept for looking at what happens. Then it rains paper.
7. **Out on the ebb, hunted**: a guard boat behind, a helicopter with a lamp off the castle, then the jets; and forty
   dan buoys with a gull on each, which is the Wing's answer to being asked which post.
8. **Losing is kind**: "Try again" begins at the act that was lost (the bay, the lighter, the shot).
9. The hunters, lamps, alert ladder and aircraft are the game's own. There is no second mechanism.
10. Evening falls through the file: the sun is still up in the bay and gone by the castles on the way out.

## Figures

@@FIG@@

## What was cut or changed by playing it

- The burst was over before the player had turned round: the marker now sends the gull clear, and she lies still for
  seven seconds before she asks to be taken out.
- The helicopter arrived after she had passed the castles, so nobody met it. It comes first now, and the jets when it
  has gone.
- She used to carry on by herself with the gull standing on her. Two strangers of three were lost by it (once up a
  beach, once 180 m from a gull that was calling her). She now stops after seven seconds with no light near.
- She could be trapped off a beach until the tide was done. `tests/gull/m9.test.ts` now starts her from everywhere
  near her channel on several headings, in and out, and she must get on.
- The flood went from twelve minutes to fourteen and the ebb from seven to ten.
- The briefing was cut to under 95 words. A second lighter and a second watchman never got past paper.

## What changed

| Where | What |
| --- | --- |
| `src/gull/game/m9.ts`, `m9sub.ts`, `story/m9.ts` | the file, her steering, the words |
| `src/gull/view/m9props.ts`, `m9effects.ts` | periscope, lighter, dinghy, launch, lights on the water; feather, torpedo track, burst, smoke, paper, buoys, gulls |
| `src/gull/app/sound/` | `torpedo_away`, `lighter_burst` (captioned), the file's two pieces of music |
| `tests/gull/m9.test.ts`, `m9view.test.ts`, `m9pilot.test.ts` (with `m9pilot.ts`), `strangerFinishes9.test.ts` | the rules, the drawing, the flown runs, the literal stranger |

### Handoffs, each marked in the code

- `src/gull/game/world.ts`: `addBox` / `dropBox`, a file's own box of water beside the play area's.
- `src/gull/game/mission.ts`: `sunLag`, how far behind the clock a file's drawn sun begins.
- `src/gull/app/game.ts`: the box dropped with its file; the periscope's hum under way; "Try again" from the stage reached.
- `src/gull/ui/App.tsx`, `EndOfFile.tsx`, `operations.ts`: `after`, the file a postscript follows.
- `src/gull/ui/gull.css`: with eight files listed on a screen under 800 lines, no row has its second line.
- `src/gull/game/photographs.ts`: `stand`, a sitter stood in place for a print taken from a mile off.
- `src/gull/view/m7craft.ts`: the lighter's third cargo (records). `src/render/period/smallShapes.ts`: strokes for Ш, Ф, Ы.

## The bake

Nothing. Every solid of the file is a prop's own, and the bay is open water beyond the grids. No file under
`public/geo/` was touched.

## Verification

@@VER@@

## What is left

- She accepts 6.5 m of water, where a real boat at periscope depth needs more than twice that. The Dart is what it is.
- File 7's missile battery does not wake for File 9 (`WAKE_FILES`), as it does not for File 6: it is evening.
- Speeds and levels of sound were set by measurement; nobody here has heard them.
- The `a11y` suites do not open File 9 by name. Its HUD, briefing and sheets are the game's own components.

## Decisions for the owner

Built as recommended; each is open.

- **D433** The evening of Sunday 25 June 1967, 21.25, on the last of the flood.
- **D434** The target is paper: a records lighter with nobody aboard, the gull having seen to that.
- **D435** The submarine is invented and called the *Tardy* in the text only.
- **D436** "A gull on a post" is the whole file's rule, and nobody is looking for the gull.
- **D437** "Try again" resumes from the act that was lost, and "all in one evening" is paid only from the bay.
- **D438** The shot cannot miss, but will not be fired off the line.
- **D439** The tides are generous (14 and 10 minutes, where a careful gull needs about 6 and 4).
- **D440** With eight files on the title, a short screen shows titles only.

## Slips and refusals

- Two early probe runs wrote `/out.txt` at the root of the machine's file system because a shell variable was empty. The
  file was mine; it was moved into my scratch directory. Nothing else was written outside the worktree and scratch.
- @@REF@@

## For CLAUDE.md

- **File 9 is one rule and one steered boat.** `Tardy` (`src/gull/game/m9sub.ts`) follows the gull she can see within
  240 m (flying or afloat), steers for clear water when the bottom ahead shoals (`clearWater`, by the chart's way given
  her as `way`), and with the gull on her head eases round to the deep water for `IDLE_S` (7 s) and then stops to be
  led. `M9_TRACK` is her channel: every point of it has more than 6.5 m within 12 m either side, and `m9.test.ts`
  starts her from all over it and expects her to get on. The bay is a file's own box (`World.addBox`), open water with
  no grid under it. The prompt and the plate come from the same test as the lights' (`subKey`, `nextLight`), and the
  marker never stands where she could not see a gull (`leadPlace`). The burst, the smoke and the paper are functions of the mission's
  clock (`src/gull/view/m9effects.ts`), so a pause holds them and reduced motion draws them standing. A file that may
  be tried again from part-way sets `stage` (`Stage9`); one whose sun should start late sets `sunLag`; a postscript that does not follow
  the file before it in the list sets `after` in `operations.ts`. Nothing of the file is in the bake.
