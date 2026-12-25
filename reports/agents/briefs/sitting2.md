# Brief: a second sitting for File 2 (agent sitting2)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all
of it binds; its list of the owner's requests is history), then `reports/agents/briefs/sitting.md`,
`reports/agents/sitting.md` and `reports/agents/sitting5.md` (the rule of a second sitting as built, D174, and what
was tried and taken out: File 4's two trials are the lesson; File 5's is the latest and the best model), then the
eleventh review (`reports/reviews/fresh-eyes-2026-12-24-eleventh.md`: its section on the campaign's shape, its
table of the stranger's and the pilot's figures, and row C-12), the ninth review's section 3 (what a second
sitting is like to play), and in `reports/backlog.md` the rows C-12, W-3, W-5, X-5 and the decisions D174 to D177,
D192 to D198, D218 to D221 and D246 to D249.

- Branch: `agent/sitting2`. Preview port: 4347. Scratch: the path the lead gives you.
- Your ground: File 2 (`src/gull/game/m2.ts`, `parade.ts`, `story/m2.ts`, `story/second.ts`, its pilots, strangers
  and tests: `tests/gull/m2*.ts`, `m2real.ts`, `parade.test.ts`, `strangerFinishes2.test.ts`), what draws File 2's
  own cast and props (`src/gull/view/` for the parade: find it from `m2.ts`'s props), and as little as you can of
  what offers and keeps a second sitting (`operations.ts`, `progress.ts`, the cabinet's row, the end sheet, the
  last carbon's count: they are made for any file, so a new sitting should be a line, not a mechanism). No scenery,
  no ground, no bake and no sound are yours: agents `houses2` (the town's walls and roofs) and `ground11` (the
  ground, parked cars on the New Ground, St Saviour's apron) are at work there. St Saviour's roof, the Royal Castle
  Hotel's roof and the Embankment as solids do not change.
- Decision numbers: yours are D327 to D330.

## Why

The owner asked for "a playable, extended, multi-level game" that is best in class. The eleventh review measured
the campaign: "Files 2 and 3 are thin beside 5 and 6: File 2 is over in 67 s, cannot be lost and has no second
sitting. […] The campaign is a crescendo, and its first half is an appetiser." Its row C-12 asks for a second
sitting of File 2 "before any ninth file". A first sitting is kind on purpose (a stranger finishes every file, and
File 2 teaches the strike and cannot be lost); the length and the difficulty go where they cost a stranger
nothing: a file that has been finished can be sat again, and the second time the garrison has read the incident
report. Files 1, 3 and 5 have one.

Judge every change by: would a player who has just finished the Inspection want to open it again, find it is a
different problem, and finish that too?

## What to build

**File 2's second sitting, whole.** If the time runs out, hand back a verified state with what is built behind the
first sitting's door untouched, and a written plan for the rest; do not hand back a half-offered file.

First the figures, twenty starts each of the file's pilot (`tests/gull/m2pilot.test.ts`, `m2real.ts`) and of the
literal stranger (`tests/gull/stranger.ts`, `strangerFinishes2.test.ts`) for the file as it is on your branch: the
time to finish, the rungs climbed, the passes flown before the strike, the longest stretch under one prompt, and
which way each run took the Order to the Dorothy May. Say them in your report. They tell you what the first
sitting teaches, and so what the second may ask.

**The idea** (the lead's proposal; test it against your figures, and say what you changed and why, D327). The
garrison has read the report of the last Inspection and has taken three measures, each of which is on the screen
before Mother says a word:

1. **Umbrellas have been issued.** The formation marches with them furled, and a spotter on the stand calls them
   up when he sees the Wing come in the way it came last time: under open umbrellas a strike does not count. So the
   strike must come from where the spotter is not looking, or after he has been given something else to look at
   (the samovar, a dropping on his field glasses, the long call from the other side: use what the file already has
   before you invent). The player learns to read one man's eye, which File 1 taught.
2. **The Order is no longer loose on the lectern.** It is under a weight, or in the adjutant's hand, or chained by
   a length of signal halyard: something that needs one more deliberate act in the chaos, in a window that closes.
3. **The second sitting can be lost.** The parade passes the stand a counted number of times and the tide serves
   the Marshal's launch for a counted time; the plate counts whichever binds. Lost, every open order fails and
   Mother says one line.

That is three ways the file differs, each out of its own story. It is never "everything 30 per cent worse": a
number is turned only where a player can see why. If your figures say a different trio makes a better problem,
build yours and say why.

## The rule of a second sitting (D174 and what the ninth review added: keep to all of it)

1. **The same file on the same ground, with what the garrison learned.** Mother says what has changed in the
   briefing, in one short paragraph, and no line of the first sitting is said that is no longer true.
2. **Offered, not required.** It opens in the cabinet when the first sitting is closed; the campaign's order does
   not change.
3. **Kept apart.** Its own best and grade in the browser's record; an old record loads as it did.
4. **Harder by measurement and finishable by measurement.** A pilot that knows the second sitting finishes on
   twenty starts of twenty; the literal stranger meets the garrison (a rung or more on most starts) and still
   finishes on at least half; a competent pilot's time is half as long again or more than the first sitting's, and
   for this file aim at two to three minutes, not 67 s.
5. **The first sitting does not move.** Every test there is today passes untouched; the file's seeded draws are the
   same in both sittings unless the change is the draw. The first sitting still cannot be lost.
6. **It has a middle, and no stretch where the player only waits.** Count the longest stand under one prompt and
   say it; a wait has something to look at (`Mission.closeView`, `restAside`).
7. **The advice is never the trap**: whatever Mother or a prompt tells the player to do must work when done as
   said, on twenty starts. A prompt never says "go" while an eye is on the thing.
8. **The job done, the garrison stands down and the sheet comes within 25 s** (`TAIL_S`,
   `tests/gull/tails.test.ts`; D192, D193).
9. **A second sitting has no lessons** and the plates arrive at once; the delivery rule ("A delivery lands") and
   the radio's rule hold (`Mission.say`, `sayLine`, `sayTurn`; never push a radio event).
10. **It says what is owed** (D246 to D249, agent `play10`): the cabinet's row and the end sheet say what a second
    sitting asks and what it gave, as Files 1, 3 and 5 do.

## Things that are yours to know

- File 2 flies the Bomber lead (a bigger payload, a little heavier to turn), has no jets, no helicopters and no
  tank's gun by policy (`JET_POLICY`, `HELI_POLICY`, `GUN_POLICY`): do not add them. The tank drives its short
  round in this file.
- "File 2 says how" (`STRIKE_HELP`, `Mission.dropHelp`): that kindness is the first sitting's. Decide what of it a
  second sitting keeps (D328) and hold your choice with a test.
- There are 32 medals and a cap in `tests/gull/medals.test.ts`; a medal for the second sitting is yours to propose
  (D329), one at most. The last carbon counts second sittings (`src/gull/game/story/lastCarbon.ts`) and the
  landing page's `PLAYBILL` (`src/gull/app/playbill.ts`) says how many there are: both must be true when you are
  done (`tests/gull/playbill.test.ts`, `lastCarbon.test.ts`).
- A finger flies File 1 and free flight and no more (`GLASS_FILES`): File 2 is not offered on the glass in either
  sitting.
- New long tests need their weight in `tools/unit-parts.cjs`, or a part of the unit job runs past its limit. Model
  your twenty-start tests on `secondStarts5.test.ts`.
- A new thing on screen (an umbrella, a weight, a chain) is drawn at the fidelity of the things agent's work
  (`reports/agents/things.md`): lofted, not boxes; drawn on both presets; nothing of it solid unless the game needs
  it solid, and then through the mission's own `solids`, never the bake.
- Every new line is read against `tests/gull/story.test.ts` and `text.test.ts`; no key letters (write `{flap}`);
  a radio line under 140 characters; British English; Mother is brisk and never explains a joke; no exclamation
  marks from Section G (the garrison may shout); the satire is aimed at paperwork and authority, never at Russians
  as people.

## Hand back

`reports/agents/sitting2.md`: the figures before and after, both sittings (pilot and stranger, twenty starts:
finished, time, rungs, passes, the longest stand); the changes as built and what was tried and dropped; every new
player-facing line, quoted; what you ran and what you saw (type check, lint, the tests by name with their counts,
the browser suites you touched, pictures of each new thing on screen on Balanced and Smooth and of the cabinet's
new row at 1280×720 and 960×540); what is left; the row C-12 in `reports/backlog.md` brought up to date (a row is
one line of six parts) and D327 to D330 as rows, each with what was built, your recommendation and what the owner
may want otherwise; and a paragraph for `CLAUDE.md` at the foot of your report (you do not edit `CLAUDE.md`).
Merge the lead's branch before your last run, push, wait for your last commit's CI run and say what it said.
