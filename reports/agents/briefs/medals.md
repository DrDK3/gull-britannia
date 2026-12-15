# Brief: agent `medals` (the owner, 15 December 2026, seventh message; backlog O-64)

Read `CLAUDE.md` first, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and how to
hand back: all of it binds), then this. Your first commit puts this file at `reports/agents/briefs/medals.md`.

## What the owner said

> "Please develop a medal award system and display method for in-game and free flight achievements."

A stranger should notice an award the moment it is earned, enjoy what it is called, find all of them in one place,
and want the ones still missing. It is a showcase feature: the drawing of the medals and the case matters as much as
the rules.

## The voice

Section G is a small Civil Service department and its honours are grudging, itemised and deadpan: a citation reads
like a memorandum ("For conduct on the South Embankment not inconsistent with standing orders."). Mother never
explains a joke and nobody uses an exclamation mark. The garrison issues awards of its own, on forms, for things done
to its property (a gull chalked by Tank 217's practice round, a gull carried off by the 07.05, a parade ground
struck): the player collects those too, and they are funnier for being from the other side. The satire is aimed at
bureaucracy on both sides, never at Russians as people.

Invent every name, ribbon and design. No real honour's name, ribbon, shape or motto is used or closely imitated
(British, Soviet or anyone's), no real person, no brand. A Russian line is never smaller than the English under it,
and Russian is only used where you are sure of it (short, checked words; the bilingual notices in
`src/render/dressing/texts.ts` show the house style).

## What to build

1. **The rules, in the game** (`src/gull/game/medals.ts`, deterministic and DOM-free, with `tests/gull/medals.test.ts`).
   - A table of medals: id, name, who awards it (Section G or the garrison), class where it has classes, ribbon
     (colours, drawn in code), a one-line citation, a hint for one not yet earned (or none: a few are secret and show
     as "Classified" until earned), and where it can be earned (which files, or free flight).
   - A pure function from what a play-through did to what it earned. Read what the missions already keep before
     adding anything: the end sheets' facts and scoring (`mission.ts`, each file's module and its `story/`), the alert
     ladder, the survey's 22 stations (`free.ts`, `survey.ts`), `townsfolkPlay` (fed, shooed, food stolen),
     `jetsPlay` and `helicoptersPlay` (struck), `garrisonPlay` (chalked, riding the tank), the trains (aboard, carried
     off), the movers a gull can ride (the ferries, the paddle steamer), the cruiser. Where a feat needs a count the
     game does not keep, add a small counter beside the thing that happens (mark it `// handoff: (medals)`), counted
     on the simulation's clock, never the wall's.
   - About two dozen to thirty medals, every one of which a test earns and a test fails to earn. A spread to start
     from (improve it): one for finishing each of the seven files, a higher class for finishing it unseen and for
     what each file's own sheet already praises; the whole campaign; free flight's survey in three classes; landings
     that take skill (the cruiser's forecastle, the College's clock tower, a moving train's roof and off again before
     the tunnel, the tank); a ride on each kind of mover; a long time on the wing without a perch; things the town
     does to a gull (fed, kicked at, robbed by another gull); the garrison's own (chalked, struck by an aircraft,
     carried off, counted aloud by Pte Osipov). Nothing may reward cruelty, and nothing may need the mouse.
   - An award is given once, and its class can rise. Earning is never lost by failing later.

2. **In play**: when one is earned, a toast with its ribbon and name on a solid plate ("Awarded" and the name; the
   citation is for the sheet and the case). Not the radio: the radio has its rule (`CLAUDE.md`). One at a time, queued,
   never over a lesson's prompt, the jets' or a helicopter's warning, or a story's turn; a short synthesised sound
   (`src/gull/app/audio.ts`); under reduced motion it appears and goes without moving. In free flight this is the
   whole ceremony, so it must be seen: hold it at least 4 s (`PRINT_S` is the model).

3. **On the end sheet** (`src/gull/ui/EndOfFile.tsx`, inside `SheetBody`): "Honours and awards", the ones earned in
   this file, new ones marked, each with its one-line citation. The sheets are long already: keep it compact, and the
   `fold` suite must still pass.

4. **The medal case**: one screen, reached from the title screen and from the pause sheet (and from the end sheet's
   section), showing every medal: earned ones drawn in full (a ribbon and a medal drawn in code, SVG or canvas, no
   image asset; a class shows on the ribbon), with citation and where it was earned; unearned ones as outlines with
   their hint; secret ones as "Classified". A count ("9 of 28"). The garrison's awards sit apart, as forms. Keyboard
   alone and trackpad alone; a gamepad if the other sheets take one (`padNav.ts`); focus kept and returned
   (`dialog.ts`); every text on a solid plate at 4.5:1 and at least 16 px on a 1080-line screen; names for a screen
   reader; right at 1280×720 and 960×540. Look at `Logbook.tsx` and `Settings.tsx` for how a sheet is built here.

5. **Kept between visits** (`src/gull/app/progress.ts`): which medals, which class, and in which file each was first
   earned. An old save loads cleanly; a bad value is ignored, not thrown on; whatever resets progress resets these.

## Rules of the ground

- No scenery, no bake, no new dependency, no asset from outside. Everything drawn is drawn in code.
- No key letters in any text (`{flap}` tokens where an action is named).
- Nothing may wait for the graphics card where a player waits, and nothing animates on the loading screen.
- Files' behaviour is not changed: a counter may be added, a rule of play may not. Every scripted flight must still
  pass (`tests/gull/*pilot*`, `stranger*`, `openings`).
- Tests: the rules (`tests/gull/medals.test.ts`: every medal earned and not earned, names unique, every text free of
  key letters and under its length, the record's round trip through storage, an old save); one file flown by the
  pilot to its sheet earning what it should; and a browser check: the case opened from the title and from pause by
  keyboard alone, an axe scan through `scanner()` (`tests/e2e/lib.cjs`), the toast seen in free flight. Put the browser
  check in an existing suite only if it stays under 15 minutes on CI; otherwise a small suite of its own that builds
  nothing.
- Pictures for the report: the toast in play, the end sheet's section, the case with some earned, some not and one
  secret, at both sizes.

## Hand back

`reports/agents/medals.md`: the table of medals with how each is earned, the interfaces (how a new medal is added:
it should be one entry and one test), what was verified with numbers, every `// handoff:`, what is left, and what the
owner must decide (the names above all: list every name and citation in the report so the lead and the owner can
read them in one place).
