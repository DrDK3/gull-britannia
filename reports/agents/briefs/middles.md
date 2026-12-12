# Brief: a middle for Files 3 and 4 (agent middles)

You are one of several agents on Gull Britannia. Read `CLAUDE.md` first (all of it), then the fifth fresh-eyes review,
`reports/reviews/fresh-eyes-2026-12-11-fifth.md`: section 2 (the pilots' figures, the literal stranger, and its pages
on Files 1, 3 and 4), "The campaign as one thing", and finding V-8; then decisions D38, D46 and D47 in
`reports/backlog.md`, the level briefs `docs/story/missions/m3.md` and `m4.md`, and the reports of the two agents
before you in these files, `reports/agents/finish.md` and `reports/agents/lastfiles.md`.

**The fault.** A competent player finishes File 3 in 96 s and File 4 in 206 s, on twenty seeds of twenty, and meets
nothing on the way. File 3 promises a search party working down a typed list towards the Dorothy May, a sergeant
reading gulls' legs from a tower, nets on the roofs and five ways to the tin; the quiet route is under the wall, onto
the boat, home, and the list has not reached boat two. File 4 has a submarine with six compartments, a captain who will
not see, a samovar and a lever marked ALARM; the quiet route is down the hatch, 52 s perched over the wireless office
with nothing said, the wheel, out. Everything good in these two files is beside the route, not on it. The campaign
does not get harder as it goes; only the waiting grows.

**The job.** Each of the two files gets one thing in the middle of its quiet route that the player must get past by
doing something, having watched; and File 4 is harder than File 3, which is harder than File 1. The owner's test is
the guide's: would a stranger notice it, enjoy it, and finish the level?

- Branch: `agent/middles`, from the ref the lead gives you. Push after each verified step. Never push to `main`.
- Preview port: 4259. Scratch: the path the lead gives you.
- Before handing back, merge `origin/main` into your branch and run everything again.
- Free assets only (rule 1). No new npm dependency.
- **Never run two browsers at once.** Before any picture run, wait until `pgrep -f chrom | wc -l` is 0 and has stayed
  0 for 20 s. Prefer unit tests: this brief is game logic first.
- Nothing here should move anything in the fixed scenery. **Do not commit anything under `public/geo/`.** A thing a
  file brings with it (a man, a prop) is the file's own: a guard, an `Npc`, a `Prop`, drawn by `missionView.ts`.
- Do File 3 first, whole (design, build, pilots, tests, pictures, commit), then File 4. Stop when one is done rather
  than leave two half done. File 1 is not yours to lengthen: it stays the short, kind one (D47).

## 1. Write the design down first (an hour, no code)

`docs/story/missions/middles.md`, committed before anything else, and short: for each file,

- the quiet route as it is flown today, second by second, from the pilot (`tests/gull/m3pilot.ts`, `m4pilot.ts`) on the
  real town, and where on it the player decides nothing;
- the one new beat: where it stands on that route, what the player sees, what they must do, what happens if they do
  not, and how each of the file's other ways (File 3 has five, File 4 five) meets it or goes round it;
- what the screen says at that moment (the prompt, the plate, Mother's one line), in the words you will ship;
- the length you expect: the competent pilot, and a first-time player.

Rules for the design. They matter more than any idea of mine below.

1. **Use what the file already has.** The obstacle is made of the file's own machinery (File 3: the list and its clock
   in `m3watch.ts`, Sorokin's glass in `spotter.ts`, the nets and Borovsky's shrimp net, the Wing, the glint, the
   carbon; File 4: the stores' clock in `m4watch.ts`, sound on steel, Golubev's ears, the captain who will not see, the
   samovar, the lever, the dog). Do not bolt on a new system, a new meter or a new kind of failure. If the file's five
   ways are good, the best middle is one that makes the player choose and use one of them.
2. **Something to do, not something to wait for.** The 52 s over the wireless office is the thing to cure, not to
   copy. A wait is allowed only while the player is watching for a moment they then act on, with the plate counting
   it (`Mission.watchWindow`) and the plan's prompt saying "wait" or "go" by the rule in `CLAUDE.md` ("After the tag,
   the plan is on screen": "go" is never shown while an eye is on the thing).
3. **The screen says what it is and what to do.** The literal stranger (`tests/gull/stranger.ts`) does only what the
   prompt names. It must still deliver in both files (`tests/gull/strangerFinishes34.test.ts`), so the middle has a
   prompt that names the action, with action tokens (`{interact}`, `{land}`), never a key letter.
4. **Failing it is fair and funny.** One incident is one rung, as everywhere. A player who gets it wrong is seen,
   shooed, netted or put out on the quay in a bucket, by the file's own rules, and can try again; nothing new ends a
   file at a stroke. The comedy is bureaucracy and boredom on both sides (rule 3): forms, lists, tea, a man doing
   exactly what his orders say. Guards are human and fond of tea. Nothing from any film.
5. **Harder by file.** File 3's middle asks for one thing done at the right moment. File 4's asks for two things in
   order, or one thing under Golubev's ears. Say in the note how a player who has finished File 3 is ready for File 4's.
6. **The clocks still fit.** File 3's clock is the list (a boat every seventy seconds, the Dorothy May ninth) and File
   4's the stores (a crate every twenty seconds, twenty-four crates). If the new route is longer than the clock is
   kind to, retune the clock, the nudges (300 s, then 600 s) and the grade's par in the same commit, and say what you
   changed. A clean quiet route must still earn the top grade.

The lengths to aim at, by the competent pilot on twenty seeds: **File 3 three and a half to five minutes, File 4 five
to seven.** A first-time player takes half as long again. If your design cannot reach these without padding, hand
back shorter files that are full rather than longer ones that wait, and say so.

Two starting points from the review, to take or leave: in File 3, the search starting at the Dorothy May's end of
the list on some seeds, or a man of the party told to stand by number nine until the list reaches her, whose eyes one
of the five ways must take off the pot; in File 4, Golubev not leaving his set of his own accord, so that the samovar,
the lever, or a noise made somewhere else on purpose is what moves him. Read the files before you trust either: the
lead has not flown them with these changes.

## 2. Build File 3's middle

- In `src/gull/game/` (`m3.ts`, `m3watch.ts` and what they use), deterministic, with its unit tests in
  `tests/gull/m3.test.ts` or a new file beside it.
- The pilot (`tests/gull/m3pilot.ts`) flies the new quiet route with the player's inputs only, and at least one of the
  other ways; twenty seeds, `1000 + 7919 k` for k = 0 to 19. Report finishes of twenty, the times, the grade, and
  where any seed stopped. A seed the pilot cannot finish is a finding about the file until shown otherwise.
- The stranger still delivers (`strangerFinishes34.test.ts`), the opening still holds its reading under 12 s
  (`openings.test.ts`), the plan's prompt keeps its rule (`planprompt34.test.ts`), the story's turn is still said
  (`turns.test.ts`; lastfiles may have changed how a turn gets past the chatter, D46: keep its rule), the jets' pass
  still flies the file (`jetsFiles.test.ts`), and the end sheet's photographs still look at something
  (`photographs.test.ts`).
- What is drawn: anything new the player must read (a man, a prop, a notice) is drawn so that it reads from the chase
  camera at the distance the player first meets it. Take a picture of the moment on both presets and look at it.

## 3. Build File 4's middle

The same, in `m4.ts`, `m4watch.ts`, `m4boat.ts`; the pilot is `tests/gull/m4pilot.ts` (three ways in today: the stores,
the samovar, the tower; keep all three flying on twenty seeds). Two things particular to File 4:

- **Sandquay's yard is newly at work** (`CLAUDE.md`, "Sandquay's yard is at work, and File 4 plays through it"): the
  crabber, the crane and the sloop on her cradle are solid, and the guards on the wing's roof look across them. Fly
  the file with the yard as it is on `main`; do not move the yard.
- **The inside of S-197 must be shown to be seen.** The review could not photograph it. Whatever your middle is, take
  a picture of it from the chase camera as a player would have it, inside the boat, and put it in your report.

## What agent lastfiles left in File 4 (12 December)

Read its report's section "File 4 stranger". Of twenty literal strangers seven never get the wheel today: five drop
down the hatch and stop on the crate ramp's perch, 24 m from the wheel (the stranger walks towards a marker only when
it is within 12 m), and two of those that walk stop at the 0.3 m sill of the door between the torpedo room and the
crew space, which a person would hop. `strangerFinishes34.test.ts` holds what it can today. While you are in the
boat, make that route one a literal stranger gets down: you may teach the stranger (`tests/gull/stranger.ts`) to walk
towards a far marker when the prompt names `{forward}`, and to hop when its walk is stopped and the prompt names
`{flap}`, because a person does both; or take the sill out of the walk if nothing depends on it. Say which you did,
and the count of twenty before and after. Agent lastfiles also noted that `Mission.prompt` still writes "[E]" and
"[F]" in its own text, which the coach rewrites for the screen (`src/gull/game/coach.ts`): leave that as it is.

## What must not break

- Game logic stays deterministic and DOM-free (rule 4); every objective by keyboard and by trackpad (rule 5).
- The radio's rule (every line through `Mission.say`, `sayLine` or `sayTurn`; teaching before colour; under 140
  characters), the plates' arrival, the delivery's landing (`delivery.test.ts`), the jets' policy, the tank's short
  round in File 3, the townspeople's answers.
- File 1 and its tests, untouched: `firststarts1.test.ts`, `firststarts2.test.ts`, `strangerFinishes1.test.ts`,
  `m1take.test.ts`, `tankEntrance.test.ts`.
- Files 5 and 6 and the checkpoints agent lastfiles built.
- The `missions` and `campaign` browser suites fly every file: a longer file makes them longer. Each must stay under
  15 minutes on CI (`CLAUDE.md`, "CI is your second machine"). Run `npm run e2e -- --only missions` and
  `-- --only campaign` once each at the end, when no other browser is running, and report their times before and
  after. If one grows past its limit, say so in the report; do not split or thin a suite yourself.
- `npm test` must not grow by more than two minutes: size the twenty-seed runs as the existing pilots' tests do.
- `npm run typecheck`, `npm run lint` and the whole of `npm test`, each to a log with its exit code checked (never
  through a pipe); `npm run build`.

## Report

`reports/agents/middles.md`: for each file, the design in three sentences, what changed, the figures before and after
(pilots on twenty seeds: finishes, times, grades; the stranger; the longest stretch in which the player decides
nothing), **every new or changed line a player reads, with where it is said**, the pictures of the moment on both
presets, the browser suites' times, what is left, and anything the owner must decide (the lengths above all: they
are D38's recommendation, built without the owner's word).
