# Brief: the first hour after the four phases, played by someone who built none of it (agent shakedown)

Read `CLAUDE.md` in full, then `reports/agents/briefs/o128-owner.md` (the owner's list of 29 December after testing
with players, word for word), then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and
hand back: all of it binds; its list of the owner's requests is history), then this brief, and then, as you come to
each part, the report of whoever built it: `reports/agents/landfall.md` (the first minutes; fewer papers),
`mischief.md` and `docs/design/trouble.md` (trouble on purpose, the price of boldness), `cove.md` and
`docs/design/cove.md` (Bayard's Cove), `nearlens.md` (the close camera, the white gull), `interiors.md` (the rooms),
`limewash.md` (the town from above), `earshot.md`, `overture.md` and `mixdown.md` (sound), `leads.md` (the roofs a
file opens on). `reports/agents/firstweek.md` and `latefiles.md` show how a review of play was set out here before.

- Branch: `agent/shakedown`. Preview port: the one the lead gives you. Scratch: the path the lead gives you.
- Decisions for the owner, only if you cannot avoid one: D679 to D684. The owner already has some fifty open
  decisions from the last two days to read. **Do not add a feature, a system, a collection, a setting or a new
  joke.** You are here to find what is broken, unclear or contradictory in what was built, and mend it.

## Why you are here

Between 29 and 30 December ten agents answered the owner's list, each on its own branch, each proving its own
part: a landing lesson that cannot lock up, a snatch that answers a miss, a calmer screen under alert, five chains
of cause and effect with the enemy's report, a sentry who notices boldness sooner, Bayard's Cove with three
discoveries and a story, papers held back until File 1 is done, an intercepted report and then one results page, a
camera that keeps out of people, four rooms repainted and relit, a town painted in different years, a white gull
seen against the sky, a new soundtrack, new effects and a mix, and what each place sounds like. The lead merged
them one or two at a time, ran each part's tests and looked at each part's pictures.

**Nobody has yet played the whole of it together, from the title screen, as the stranger the owner's testers
were.** Each agent's pictures are of its own moment. The unit tests' literal stranger (`tests/gull/stranger.ts`)
still finishes every file, which says it can be done; it reads no screen. You are the person who reads the screen.

## What to play, in this order

Build the game, serve it, and play with real input (`tools/shoot.cjs`: read its header; the page-side player in
the scratch directory `encore/tools/` that the lead's launch text names shows how to press real keys from what the
prompt and the marker say). `W=640 H=360` to iterate; a play-through is slow here, so play each part from its own
start. Keep a picture of every moment you write about.

1. **A new player's first ten minutes, with nothing saved**: the title screen (what is offered and what is held
   back), the sentence that says who occupies the town and since when, File 1's briefing, the Ready card, the
   lessons to the landing on the station's roof (hold `{flap}` for 0.5, 2, 3.5 and 6 s, with and without looking
   round), the first snatch (a miss, a second quick press, the item behind a bench), the sentry's first suspicion
   (count what is on the screen), the delivery, the intercepted report, the results page, and back to the title
   (what has now appeared). By keyboard; then by thumb at 667×375 and 844×390 (touch emulation, as
   `tests/e2e/thumbs.cjs` does it); then once on the gamepad's prompts (`g.setDevice('pad')`); once under reduced
   motion.
2. **File 1 again, on purpose**: each chain that File 1 has (`docs/design/trouble.md`): start it, see whether a
   person can tell what happened and why with the sound off, use the opening it gives, then start it a second time.
   Then dive at the sentry's table again and again, as the owner's pilot did, and see what the price is and
   whether it is funny. Read the report each run ends with: is it about what you did, in order?
3. **Files 2 and 3, first sitting, start to sheet**: the same eye. File 2 has the fifth chain (its count). File 3
   has Osipov and the call.
4. **Free flight from the title to Bayard's Cove**: are you drawn there, and from one place to the next, without a
   marker? Find the three discoveries knowing only that there are three. Listen with your eyes: read the captions
   and `g.audio.stats()` for what is sounding where (nobody building this can hear).
5. **The four rooms through the player's camera, in play**: File 4 below decks, File 6's office, File 8's battery,
   File 5's ferry deck: get there by playing (or from each file's "Try again" start), walk the route, and see
   whether the camera, the light and the prompt agree about where to go and what matters.

At each step write, before you look at any code: what you thought you were to do, where you looked, what you
tried, and what surprised you.

## What to look for

- **Two things said at once, or one thing said twice.** A lesson, a plan line, a chain's toast, a danger plate, the
  item's mark and a radio line were written by different hands in the same week. Where do they collide, contradict
  or bury each other? (`CLAUDE.md`: "The radio has a rule", "After the tag, the plan is on screen".)
- **A prompt that names an action that does nothing where the gull stands.** The lead mended two on 30 December
  (File 6's roof over the Colonel's window, File 4's "wheel nearby": `reports/backlog.md`, B-28 and B-29). There
  will be more of the kind.
- **The moment after.** After a chain fires, after a tumble, after the sentry's comic response, after the report:
  is the next thing to do on the screen within a few seconds?
- **What a new player is never told** and needs, and what they are told and never need.
- **The camera** in every place the play takes you: a frame inside a body or a wall, the gull lost, a cut.
- **Timing**: seconds from the title to flying; from the last order to the report; from the report to the next
  file's briefing. The lead found on 30 December that the click on a file had grown from half a second to three
  (B-35, mended): time each file's first click (`g.showBriefing(id, 1)` on a fresh page) and say what you get.
- **Text**: a word cut off, a plate over a button, a line under 16 px at 1080 lines, a key's letter in a line.

## Then mend, in this order, a commit and a test for each

1. Anything that stops a new player finishing File 1, or leaves them not knowing what to do for more than a few
   seconds.
2. Collisions and contradictions between what the screen says and what is true.
3. Anything in the chains a person cannot read with the sound off, or that punishes without saying why.
4. The rest, by how many players would meet it.

Mend with what is there: an order of precedence, a line retired when it no longer fits, a marker moved, a wait
shortened. A test for each mend plays by the player's inputs (`tests/gull/pilot.ts`, `stranger.ts`) and fails
before it. After any player-facing line changes: `tests/gull/story.test.ts`, `text.test.ts`; the stranger's files
(`strangerFinishes1.test.ts` to `9`), `openings.test.ts`, `trouble1.test.ts`, `trouble2.test.ts`, `trouble4.test.ts`,
`troubleReports.test.ts`, `boldness.test.ts`, `firstlanding.test.ts`, `papers.test.ts` and `cove.test.ts` must
still pass: run each alone, to a log with its exit code. What you find and do not mend goes in your report, ranked,
with its picture and how to reproduce it.

## What you leave alone

- File 6's sky: the owner is choosing between three darker versions (`reports/backlog.md`, D662); the switch
  stands at today's.
- The sound's levels and recipes (nobody here can hear; the owner has the reels). A missing caption or a cue that
  never plays is yours to report, and to mend if it is a line of code.
- Fixed scenery, the bake, the roads, the people's plan. Nothing you do should move a cell or a list.
- The taster exercise (`docs/design/exercise.md`) is a proposal waiting for the owner. Do not build it.
- The owner withdrew one joke completely (`tests/gull/withdrawn.test.ts`): nothing of it comes back.

## Hand back

`reports/agents/shakedown.md`: what you played and how (keys, thumb, pad, reduced motion); the first ten minutes
as a table (moment, what was on the screen, what you did, seconds, what was wrong); every fault found, ranked, with
its picture, how to reproduce it, and whether it is mended (commit, test) or left; the timings; which tests you ran
with counts and exit codes; what your last commit's CI run said; any command refused; and, last, the three things
you would do next for a new player, in a line each. Pictures stay in your scratch directory; name the ten the owner
should see.
