# Brief: Mother is seen to go (agent farewell)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all
of it binds), then in `reports/backlog.md` the rows W-4, W-1, W-9, V-3, V-4 and S-3 and the decisions D38 and D42,
then `reports/agents/photographs.md` (how a print is planned, taken and shown, and why none is taken where a player
waits), `reports/agents/lastfiles.md` and `reports/agents/m6.md` (how File 6 runs and ends, and what its scripted
flights lean on), and `src/gull/game/story/m6.ts` from end to end (every line of the file, and who says it).

- Branch: `agent/farewell`. Preview port: 4315. Scratch: the path the lead gives you.
- Your ground: File 6's ending (`src/gull/game/m6.ts`, `m6route.ts`, `story/m6.ts`), the file's photographs
  (`src/gull/game/photographs.ts`; the taking and the showing in `src/gull/app/game.ts`, `src/gull/view/gullScene.ts`
  and `src/gull/ui/Print.tsx` only as far as this needs), File 6's own props and figures in the view, and the tests
  of all of them. No scenery, no ground, no bake and no sound are yours. Agent `pushback` has the people's answers,
  the hazards' play and Files 1 and 4: keep out of `townsfolk.ts`, `townsfolkPlay.ts`, `garrisonPlay.ts`, `m1.ts`
  and `m4.ts`.
- Decision numbers: yours are D171 to D173.

## Why

The sixth review (W-4): "Mother leaves on the last ferry at the Dartmouth pontoon (580 to 600 s) while every route
has the gull at the castle, 1.2 km off; told in two radio lines and on the sheets, never seen."

This is the turn the whole campaign has been walking towards. For six files Mother is a voice on a set. In File 6
she is the old lady with the suitcase at the back of the last ferry's queue, the cast's print names her (YEO, Third
Officer, WRNS (retd)), and at 22.45 the skipper says "Good evening, Dorothy. Sit down." and she is gone. A player
who does everything right is at the castle with the chain when it happens, and learns of it from the radio. Testers
said the game lacks story in play and that its characters are thin. Judge every change by: would a stranger notice
it, understand whom they have been working for, and still finish the file?

## What to build

One thing, done whole: **at 22.45 the player sees Mother go, wherever the gull is, and the end sheet keeps it.**

First the figures, on twenty starts of the pilot (`tests/gull/m6pilot.ts`) and twenty of the literal stranger
(`tests/gull/stranger.ts`), with the warrant delivered: where is the gull at T_FERRY − 45 s (boarding begins), at
T_FERRY and at T_FERRY + 20 s; how far from the ferry; flying, perched or on its feet; is there a clear line to the
ferry; and on how many starts did the cast's print of Mother come up before 22.45 (so that the player knows the old
lady's face when the skipper names her). Say them in your report: the design follows from them.

Then decide how she is seen, and say so (D171). The lead's recommendation, to be tested against your figures:

1. **A print in play at 22.45.** The mechanism is there: a print and one line stay four seconds (`PRINT_S`), one at
   a time, only on a quiet screen. "The last ferry, 22.45." with the ferry leaving the pontoon, the old lady with her
   suitcase at the stern rail, and the skipper's line under it. A print must never be taken where a player waits (a
   draw read back at once costs tens of seconds on a software renderer): the cast's prints are taken at the Ready
   gate, with nothing running. This one can be taken there too if the view poses it for that one frame (the ferry
   lies at the pontoon from the start; Mother stood for the shot where `tickQueue` will put her at 22.45), or by
   whatever means your reading of `game.ts` shows is honest: but it is on the screen at 22.45 on a machine at 5
   frames a second as surely as on a fast one. It waits its turn like any print (never over an alert, a banner or a
   lesson), is not lost if the screen is busy at 22.45 (it comes up when the screen is next quiet, or goes to the
   end sheet), and is not shown at all if the file is lost at the ferry (`lostAtTheFerry`: no line of the ending is
   said unless its objective was done).
2. **The end sheet keeps it.** With the warrant delivered, File 6's debrief carries that print as its 'reveal', with
   a caption for each ending as the file's 'end' print has. `tests/gull/photographs.test.ts` holds every print to an
   eye outside every solid, not straight down, with 2 m clear before the lens: this one too.
3. **She is worth looking at.** Whoever is in that print is a figure a stranger can read at the size a print is
   shown: a headscarf, a mackintosh, a suitcase, the file under her arm, as the writing has her. If the figure
   drawn for 'mother' today is a plain civilian, dress her (the figures' own kit: `src/gull/view/figures.ts`; no
   real person, nobody's likeness). The same figure stands in the queue all evening, so the player who flew past
   the pontoon has seen her before knowing it.
4. **Only if your figures say the print is not enough:** something in the world. The skipper says it is lumpy off
   the Castle; a lamp, a wave, a hail across the water that a gull at the castle can see or hear is in keeping. Do
   not move the ferry's track or her time (the file is lost by it, and the queue's rounds, S-197's way out and the
   Dorothy May's mooring are all placed against it), do not take the camera from a gull in the air in a gale, and
   do not add a cut scene.

Stop there. If time is left, do not start a second thing: fly the file again and read every line of its last
three minutes as a stranger would hear them, in order, with the radio's rule, and say in the report what is still
told and not seen.

## The rules of this ground

- File 6 ends where its story ends (CLAUDE.md): 28 s after the ring or with the last train. Nothing here makes the
  file longer, and nothing is said or shown after the sheet is up.
- The broadcast is a story's turn (`sayTurn`): it is never dropped but for the one case the tests hold. Whatever you
  show at 22.45 must not push it out, nor be pushed out by it: say in what order a player gets the two when both
  fall due together, and hold it in a test.
- Every line goes through `Mission.say`, `sayLine` or `sayTurn`; the radio's rule holds (`openings.test.ts`). No key
  letters in text. British English, dry; Mother never explains a joke, and she does not say goodbye. No exclamation
  marks from Section G. Under 140 characters a line. A caption is the print's text alternative: nothing a player
  must know is only in a picture.
- Reduced motion is honoured; a print on the HUD sits on a solid plate at 4.5:1 or better and its text is 16 px or
  more at 1080 lines (the `a11y` suites scan it: `tests/e2e/`).
- Game logic stays deterministic and DOM-free. After any change to player-facing text run
  `tests/gull/story.test.ts` and `tests/gull/text.test.ts`.
- Tests to keep green and to say the numbers of: `m6.test.ts`, `m6pilot.test.ts`, `m6end.test.ts`, `turns.test.ts`,
  `openings.test.ts`, `photographs.test.ts`, the literal stranger's File 6 test if there is one, and a new test of
  your own that holds: the print is due at 22.45 on every seed with the warrant delivered, on none without; it is
  shown within its wait or kept for the sheet; its eye is clear.
- Look at it: a picture of the print in play and of the end sheet with it, on both presets, at 1280×720 and at
  960×540, and one under reduced motion. One browser at a time; the machine is shared (the browser wait is by
  process name, as `dec14.md` says).

## Hand back

`reports/agents/farewell.md`: the figures before, what you decided and why (D171 and any others), what changed,
the interfaces others need, how it was verified (with numbers), every new or changed player-facing line quoted in
full, what is left, and anything the owner must decide. Rows for the backlog in the tables' own form (W-4's state;
your decisions). Push `agent/farewell` after each verified step.
