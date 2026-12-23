# Brief: a second sitting for Files 5 and 6 (agent sitting5)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all
of it binds), then `reports/agents/briefs/sitting.md` and `reports/agents/sitting.md` (the rule of a second sitting
as built, D174, and what was tried and taken out: File 4's two trials are the lesson), then the ninth review's
section 3 (`reports/reviews/fresh-eyes-2026-12-23-ninth.md`: what a second sitting is like to play, and why File 1's
is one of the three best things in the game and File 3's was not), then `reports/agents/ninth.md` (File 3's dulled
tin, File 5's net, File 6's running clock, the 25 s tail), and in `reports/backlog.md` the rows W-5, X-5, Z-1, Z-2,
Z-10 to Z-13 and the decisions D174 to D177 and D192 to D198.

- Branch: `agent/sitting5`. Preview port: 4343. Scratch: the path the lead gives you.
- Your ground: Files 5 and 6 (`src/gull/game/m5.ts`, `m5dog.ts`, `m5ferry.ts`, `m5watch.ts`, `m6.ts`, `m6light.ts`,
  `m6route.ts`, their `story/` files, `story/second.ts`, their pilots, strangers and tests), and as little as you can of what
  the first round built to offer and keep a second sitting (`operations.ts`, `progress.ts`, the cabinet's row, the
  end sheet: they are made for any file, so a new file should be a line, not a mechanism). No scenery, no ground, no
  bake and no sound are yours: the agents `hollows` (the ground under the roads) and `airnavy` (helicopters and the
  naval vessels' models) are at work there. The steamer's model and her solids are not to change (`steamerSolids`).
- Decision numbers: yours are D218 to D221.

## Why

The owner asked for "a playable, extended, multi-level game" that is best in class. The campaign is about half an
hour of flying and a first sitting is kind on purpose: a stranger finishes every file. The length and the difficulty
go where they cost a stranger nothing: a file that has been finished can be sat again, and the second time the
garrison has read the incident report. Files 1 and 3 have one. The ninth review played both: File 1's is "a proper
second level" with one idea (make a noise and they all come to it) and the reviewer would replay for it; File 3's
was "a harder first level, and shorter than one expects" until it was given a middle (the polished tin that must be
dulled on the weed). D177's standing recommendation, which the owner has left as the default: **File 5 next, then
File 6.**

Judge every change by: would a player who has just finished the file want to open it again, find it is a different
problem, and finish that too?

## What to build

**File 5's second sitting, whole, before File 6's is begun.** If the time runs out, hand back File 5 whole and File 6
as a written plan (D221); do not hand back a half-built file.

First the figures, twenty starts each of the file's pilot and of the literal stranger (`tests/gull/stranger.ts`,
`strangerFinishes5.test.ts`, `strangerFinishes6.test.ts`), for both files as they are on your branch: the time to
finish, the rungs climbed, the longest stretch under one prompt, and which of the file's ways each run used (File 5:
the first crossing or the second, the net, the collar; File 6: the shelter, the queue, the chain, the ring). Say them
in your report. They tell you what the first sitting teaches, and so what the second may take away.

**The idea for File 5** (the first round's proposal; test it against your figures and say what you changed, D218):
the protocol has been amended after a dog lost its collar. The canister is under Comrade Coco's coat, buttoned, and
Krull walks her on a short lead, so lunch must bring the dog to the gull and not the gull to the dog; Kulik's net is
on the paddle box and not the tower. The player must do something they did not do the first time, in a place they
know, and must be able to see why: a new thing on screen (the coat, the short lead, the net's new place) says what
has changed before Mother does.

**The idea for File 6** (D219): the warrant is locked in the tray until the Colonel signs for the evening, and the
searchlight has been told about gulls. File 6's ending is the best thing in the game by two reviews: it is not made
harder and it is not said twice. Propose where a second sitting of the finale ends (the first round's thought: when
the warrant is in Borovsky's hand, with a shorter last scene that does not repeat the first's lines), build it only
if the figures say it is a different problem, and say plainly if it is not worth building.

## The rule of a second sitting (D174, as built: keep to it)

1. **The same file on the same ground, with what the garrison learned.** Each file changes in two or three ways
   that come out of its own story and that the player must do something about. It is never "everything 30 per cent
   worse": a number is turned only where a player can see why. Mother says what has changed in the briefing, in one
   short paragraph, and no line of the first sitting is said that is no longer true.
2. **Offered, not required.** It opens in the cabinet when the first sitting is closed; the campaign's order does
   not change.
3. **Kept apart.** Its own best and grade in the browser's record; an old record loads as it did.
4. **Harder by measurement and finishable by measurement.** A pilot that knows the second sitting finishes on twenty
   starts of twenty; the literal stranger meets the garrison (a rung or more on most starts) and still finishes on at
   least half; a competent pilot's time is half as long again or more than the first sitting's.
5. **The first sitting does not move.** Every test there is today passes untouched; a file's seeded draws are the
   same in both sittings unless the change is the draw.

And what the ninth review added, which binds as much:

6. **It has a middle, and no stretch where the player only waits.** Count the longest stand under one prompt and
   say it. A wait has something to look at (`Mission.closeView`, `restAside`) and never more than File 5's and
   File 6's first sittings now have.
7. **The advice is never the trap** (Z-1): whatever Mother tells the player to do in a second sitting must work when
   done as said, on twenty starts.
8. **The job done, the garrison stands down and the sheet comes within 25 s** (`TAIL_S`, `tests/gull/tails.test.ts`;
   D192, D193).
9. **A second sitting has no lessons** and the plates arrive at once; a prompt never says "go" while an eye is on
   the thing; the delivery rule and the radio's rule hold.

## Things that are yours to know

- File 5 has a second crossing, Kulik's net and the collar's lesson (`CLAUDE.md`: "File 5 has a second crossing, and
  every wait in it is counted"). The 07.05 is File 5's own scripted train; the file hides the `railway` group.
- File 6 is lost when the last ferry leaves without the warrant in Borovsky's hand, its clock runs on beside Mrs
  Wimbush (`RUN_ON`), and its sun runs ahead of its clock. Its pilot misses the shelter on three seeds of twenty
  (56433, 72271, 88109) in the first sitting and did before: say whether that is the pilot or the file, and mend
  the pilot if it is the pilot.
- **Breath.** If `Gull.groundStep` calls `breathe` on your start branch, a gull on its feet or afloat gets its
  breath back (D198, the lead, 23 December); if it does not, it is given back only in easy flying. Build for what
  is on your branch and say which it was.
- A thing the player carries says what it is on the status plate (`ITEM_KINDS.carried`, `src/gull/game/items.ts`).
- New long tests need their weight in `tools/unit-parts.cjs`, or a part of the unit job runs past its limit.
- Every new line is read against `tests/gull/story.test.ts` and `text.test.ts`; no key letters; a radio line under
  140 characters; no exclamation marks from Section G. Comrade Coco barks in German, which means nobody listens to
  her (the owner's own line): keep her as she is written.

## Hand back

`reports/agents/sitting5.md`: the figures before and after for each file built, both sittings (pilot and stranger,
twenty starts: finished, time, rungs, the longest stand); the changes as built and what was tried and dropped; every
new player-facing line, quoted; what you ran and what you saw (type check, lint, the tests by name with their
counts, the browser suites you touched, pictures of each new thing on screen on both presets and of the cabinet's
new rows at 1280×720 and 960×540); what is left; and D218 to D221, each with what was built, your recommendation and
what the owner may want otherwise.
