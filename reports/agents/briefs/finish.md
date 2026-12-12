# Brief: a stranger finishes a file (agent finish)

You are one of several agents on Gull Britannia. Read `CLAUDE.md` first (all of it), then the fifth fresh-eyes review,
`reports/reviews/fresh-eyes-2026-12-11-fifth.md`: its section 2 ("Every file from its third minute to its end sheet")
and, in section 6, findings V-1, V-2, V-4, V-5, V-6, V-12 and V-16. Its rows are at the top of `reports/backlog.md`.

The review played every file to its end with a literal stranger (`tests/gull/stranger.ts`: a player who does what the
screen says and nothing else) and that stranger finished **none of 42 runs**. The competent pilots finish nearly all.
So the game is winnable and a stranger cannot win it, and the reasons are small and specific. Your job is those
reasons, in the review's order. Each is separate: do them in this order, commit each on its own with its test, and
stop when one is done rather than leave two half done.

- Branch: `agent/finish`, from the ref the lead gives you. Push after each verified step. Never push to `main`.
- Preview port: 4256. Scratch: the path the lead gives you.
- Before handing back, merge `origin/main` into your branch and run everything again.
- Free assets only (rule 1). No new npm dependency.
- **Never run two browsers at once.** Before any picture run, wait until `pgrep -f chrom | wc -l` is 0 and has stayed
  0 for 20 s. Iterate at `W=640 H=360`; hand back pictures at 960×540 on both presets (`QUERY='?quality=high'` and the
  default). Prefer unit tests to pictures: most of this brief is game logic.
- Nothing here should move anything solid. If something does, do a trial bake (`npm run build`, `npm run
  bake:collision`, `npm run bake:diff`, `npm run build`, `npm test`), report the diff's table, then `git checkout --
  public/geo` and leave the real bake to the lead. **Do not commit anything under `public/geo/`.**
- Every new line a player reads is in the house voice (`CLAUDE.md`, "Writing for the player"): British English, dry,
  short, no key letters (`{land}`, never a letter), under 140 characters on the radio. Mother is brisk and never
  explains a joke. List every new line in your report, with where it is said.
- Another agent (kingswear4) is redrawing Kingswear's station and village at the same time. Keep out of `src/render/`
  except where this brief sends you; mark anything there `// handoff: (finish)`.
- A third agent will take Files 2, 5 and 6's length and waits next (V-3, V-7, V-9, V-11). Of File 6 you change only
  what V-4 names.

## The acceptance test for the whole brief

The stranger, whole files, twenty seeds each (the review's method: `reports/agents/critic5.md`, "The numbers"; its
probes were scratch files, so write yours as kept tests, sized to stay inside the suite's time: `npm test` takes about
eight minutes here and must not grow by more than one):

- **File 1: the stranger takes the dispatch and finishes on at least 15 of 20 seeds** (today 0 of 20).
- **Files 3 and 4: the stranger who has the item delivers it** on every seed where it gets the item (today 0 of 7).
- If the stranger itself needs to learn something a real player would plainly do (it cannot read a marker, say), teach
  it only what the screen says in words or shows with a marker, and say in your report what you taught it. Do not
  make it a pilot: its worth is that it knows nothing.

## 1. A delivery lands (V-1)

Holding `{land}` at a delivery's marker lands the gull on the perch beside it, 2 to 8 m from the nest in File 3 and
3 m from Mrs Wimbush in File 4, and the hand-over never happens; the marker's pull then lifts the gull and the same
thing happens again, for 17 minutes in one run. Read `Gull.landingSpot` and the snap to a perch
(`src/gull/game/gull.ts`), `Mission.dropInRange`, `interact` and `deliver` (`src/gull/game/mission.ts`), and how
Files 3 and 4 end (`m3.ts`, `m4.ts`).

Make it so that a player carrying what an objective wants, who comes down within about 10 m of where it is wanted,
ends up delivering it without knowing more than the screen says:

- the landing assist prefers the wanted drop's own standing place when the gull carries what it accepts and it is
  within reach (about 10 m), over any other perch;
- once the gull is on its feet near the drop with the item, the prompt says the one thing to do, with its action
  (`{forward}` to walk, the action that hands over), and the hand-over is taken from anywhere a player would call
  "at the nest" (within about 3 m on the same level), not only from one point;
- nothing here makes a delivery happen by accident in flight: Files 1 to 6's scripted flights (`tests/gull/m*pilot.ts`)
  pass unchanged, and a gull that flies over a drop with the item still has to choose to let go;
- File 5's circle and File 6's hand-overs use the same drops: check them and say what changed for them.

## 2. File 1's moment to steal (V-2)

From the Custom House gutter the chase camera looks over slates at the river (`docs/screenshots/review-5/
m_m1_028_gutter_table.jpg`, `m_m1_060_window.jpg`), the table is under the eaves behind the gull, and the prompt when
the sentry turns is "His back is turned. The table is yours: go." (`planGo`, `src/gull/game/story/m1.ts`;
`Mission1.prompt`, `backTurned`, `m1.ts`). Twenty strangers of twenty never took the dispatch.

- When the back turns, the player must be able to see where to go and read what to do: the table (or a marker on it
  with its distance) in view from the perch the file sends them to, and a prompt that names the action that takes the
  dispatch. If the gutter cannot show the table, send the player to a perch that can (the lamp, the wall), and make
  the scout's objective end there. Look at it from the chase camera, not only in a test.
- "Go" is still never shown while an eye is on the table (`tests/gull/planprompt.test.ts`).
- The courier's clock (13.30) is the file's limit: say in your report how long the stranger now has in hand.

## 3. File 6 does not play its ending to a player who has not earned it (V-4)

In File 6 the last ferry leaves at about 577 s whatever the gull has done; the key, the chain, the hand-over and the
blessing are then marked failed, the skipper, the Marshal and Old Nelson speak, Mother says "Thank you, Scrumpy" with
the warrant still in the in-tray, and the file runs on for ever with its first order open (`m6.ts`).

- When the last ferry goes without what it needed, **the file is lost** there, as the other files are lost, with its
  own intercepted carbon and its own review remarks, in the garrison's voice as the other files' are (read all six
  files' lost sheets first: `src/gull/game/story/`). This is the reviewer's recommendation and the lead's decision
  (D42 in the backlog); the owner may change it.
- No line of the ending is said unless the objective it belongs to was done. Go through every line of File 6 after
  500 s and tie each to its cause.
- A test: a gull that never leaves the nest loses File 6 at the last ferry with a sheet; a pilot that wins hears the
  ending once (`tests/gull/m6pilot.ts`).
- While there: check the other five files for the same fault (an ending line said to a player who did not do the
  thing, or a file that cannot end) with a parked gull, and report what you find. Fix what is small.

## 4. The story's turns are read (V-5)

"I've seen their list. It's in my handwriting." (File 3, about 58 s), "Nobody sold us, Scrumpy. We were minuted."
(File 5, about 538 s) and File 6's broadcast are the plot, and each is said while the player is steering home. Hold
each of the campaign's turns until the gull is on its feet or perched and the radio is quiet (`Mission.radioQuiet`),
or until the file ends, whichever is first; never drop one. List the lines you treated as turns (there are few: do
not hold ordinary chatter). `tests/gull/openings.test.ts` must still pass.

## 5. Long texts do not hide under the fold (V-6)

At 960×540 the briefing's fourth order and the end sheets' last sentences are cut off with no sign of more:
File 3's and File 5's debriefs lose the sentence that sets up the next file, the INTERCEPTED sheets their signature,
the Compromised review its remarks (`docs/screenshots/review-5/a03_briefing_m1.jpg`, `e_m3_won2_debrief.jpg`,
`e_m5_won2_debrief.jpg`, `e_m2_won1_intercept.jpg`, `e_m1_lost4_review.jpg`; the screens are in `src/gull/ui/`).

- Every such text either fits, or shows plainly that there is more and scrolls by keyboard, wheel and trackpad
  (rule 5), with the focus order intact for a screen reader.
- A check in the `layout` browser suite (`tests/e2e/`) at 1280×720 and at 960×540: for the briefing and for each kind
  of end sheet, the last line is in view or the "more" sign is. Keep the suite under its time (CLAUDE.md, "CI is
  your second machine"); nothing may animate on the loading screen.

## 6. File 4's silence (V-12) and the coach against the jets (V-16)

- File 4 has 52 s (33 to 85 s) with no line and no plate while the gull waits over the wireless office for Golubev.
  File 1 shows its sentry's routine on a plate after the tag; give File 4 the same for Golubev (what he will do and
  in how long), from the same test `Mission4.officeClear` uses, so the plate and the plan's prompt never disagree.
- In free flight, while the jets' warning is up ("Jets up-river: go low"), the coach's prompt says "Wind enough to
  kite. Turn to face it, over a wall or a ridge if you can." (`src/gull/game/coach.ts`; `JetsPlay`,
  `src/gull/game/jetsPlay.ts`). Hold every coach prompt while a warning or a pass is on; a test.

## What must not break

- Game logic stays deterministic and DOM-free (rule 4); every objective by keyboard and by trackpad (rule 5).
- The radio's rule (`Mission.say`, never a pushed event), the plates' arrival, the plan prompts' rule.
- Every scripted flight (`tests/gull/m*pilot.ts`), `openings.test.ts`, `firststarts1.test.ts`, `firststarts2.test.ts`,
  `landhold.test.ts`, `planprompt.test.ts`, `planprompt34.test.ts`.
- `npm run typecheck`, `npm run lint` and the whole of `npm test`, each to a log with its exit code (never through
  `tail` in an `&&` chain); `npm run build`; the `layout` suite if you changed a screen (`npm run e2e -- --only
  layout`).

## Report

`reports/agents/finish.md`: for each of the six, what changed, how it was verified (with numbers: the stranger's
finishes of twenty, before and after), the pictures' names (`docs/screenshots/finish/`), every new line a player
reads, what the stranger was taught, what is left, and anything the owner must decide.
