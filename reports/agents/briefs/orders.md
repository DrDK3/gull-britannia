# Brief: orders of the day, and a reason to come back (agent orders)

Read `CLAUDE.md` in full, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand
back: all of it binds; its list of the owner's requests is history), then `docs/story/bible.md` (the voice, Section
G, the Committee, the pantry ledger, Form 7G, the Never list: all of it binds), then `reports/agents/medals.md`,
`badges.md` and `survey.md` (what the game already awards and keeps between visits, how each was built and
proved), `src/gull/app/progress.ts` from end to end, `src/gull/game/free.ts`, `survey.ts`, `medals.ts`,
`fieldbook.ts` and `awards.ts`, and the title screen and its sheets (`src/gull/ui/Landing.tsx`, `App.tsx`,
`Logbook.tsx`, `MedalCase.tsx`, `FieldBook.tsx`). Then this brief.

- Branch: `agent/orders`. Preview port: the one the lead gives you. Scratch: the path the lead gives you.
- Decisions you take for the owner: D441 to D448. Build what you recommend and record each as open.
- The owner's request this serves: O-117.

## Why

The owner, 26 December 2026, in their own words:

> I need your help to make sure that players stay engaged with the game - I want them to enjoy free flight mode,
> but I want them feeling engaged, challenged and rewarded by the game progression. I need to retain the player,
> which requires mechanisms such as daily challenges.

Today a player who has closed the files has free flight with one standing order (Form 27G, the survey: about
forty stations and three ranks), a medal case, and a field book of fifty species. All three are lists that end.
Nothing is different tomorrow, nothing says what to do next, and nothing a player earns can be seen in the world.
Judge every change by: does a player who has ten minutes know what today's ten minutes are for, enjoy them, and
have a reason to open the game tomorrow that is not a nag?

## The rules of this piece of work (they are not adapted)

- **Free, private and kind.** Nothing is bought. Nothing leaves the machine: no account, no server, no network
  call, no leaderboard; everything is kept as `progress.ts` keeps things (read leniently, only ever added to, a
  bad value ignored and never thrown on). No dark patterns: nothing is taken away for a day missed, nothing
  counts down at the player, nothing interrupts play to ask them back, no notification. A streak, if there is one,
  is the Section's joke about attendance and forgives ("leave is granted retrospectively").
- **The game stays deterministic.** `src/gull/game/` reads no wall clock. The app reads the calendar once, at the
  title, and hands the game a day (a whole number: the player's own calendar date, so that "today" is their
  today), and everything follows from that number through `Rng`: the same day gives the same orders on every
  machine. A test or a picture sets the day by a hook, never by the clock.
- **It is in the world's voice.** Orders are Section G's paper: numbered, itemised, dry. Mother is a private
  citizen after File 6 and still numbers things; the Committee queries the cost of everything to the halfpenny.
  Pay is lunch (Standing Order 4) and the pantry ledger is where it is written down. No exclamation marks, no key
  letters, a radio line under 140 characters, and a reward is never "XP".
- **Accessible.** Every order can be done with the keyboard alone and with a trackpad, in both styles of flight;
  every plate is on a solid ground at 4.5:1 and 16 px at 1080 lines; every sheet scrolls in `SheetBody`; every
  stamp and sound has its caption; reduced motion is honoured. The `a11y*`, `layout`, `fold` and `touch` suites
  hold the title and its sheets: they are yours to keep green.
- **Free flight stays free.** A player who wants only to fly is never told off, timed or failed. Orders are
  offered, on a plate that can be turned off as the survey's pin can.

## What to build (the lead's recommendation: test it, change what your figures say is wrong, and say so)

1. **Orders of the day.** Three a day, from the day's number, of three weights: one that a visit of five minutes
   does, one that takes a flight's worth of skill, one that sends the player back into a file. Every kind is
   something the game can already measure, so each is a rule over a tally (as a medal is: `earned(tally)`), not a
   new mechanism:
   - *a round*: stand on today's four stations in one flight, in any order (the survey's own perches);
   - *a delivery*: carry today's paper from the Dolphin's back sill to today's dead drop without setting it down
     (a real item, `items.ts`; "A delivery lands" in CLAUDE.md is the rule for the last ten metres);
   - *a sighting*: enter today's creature in the field book again, today (`spotter.ts`: in view, near enough,
     long enough);
   - *an exercise in the air*: under the Higher Ferry's wires and over the castle in one glide; a minute on the
     tank; from the College's clock tower to Kingswear's tower inside a time, into the day's wind;
   - *the garrison's attention*: a jets' pass or a helicopter's visit sat out on a perch within sight of it; a
     practice round drawn and not taken;
   - *a file sat again*: any file closed today with nothing on the ladder, or a second sitting, or today's file
     at a grade.
   Write the table so that a new kind is one entry and one test. No day may be impossible, unfair or dull: a test
   deals four hundred days and holds that every order names things that exist, that no day repeats the day
   before, and that the hard order is not always the same kind; and a pilot (`tests/gull/pilot.ts`, the player's
   inputs only) does one order of every kind on the real town. Say in the report how long each kind takes.
2. **Where the player meets them.** At the title, without a click: today's three orders on Section G's paper,
   each ticked or open, in the title's own style and inside its caps (the `gate` suite counts what the title
   makes: no new shader program, nothing animated on the loading screen). In free flight: the orders' plate shows
   the nearest open order with its marker, as the survey's pin does, and gives way to a lesson, an alert or a
   file's own prompt. Done, an order is stamped where it happens (a stamp, a sound, one line from Mother) and
   never by a sheet that stops the flight.
3. **A ladder with the next rung in sight.** One service record for the whole game: Form 7G, as the bible has it
   (Mother's handwritten line, citations, reprimands), with a seniority that every earned thing adds to: files
   closed and their grades, stations fixed, species entered, medals, orders done. Grades of the Section with
   names worth earning (the survey's Chainman, Leveller and Surveyor are the manner; they stay as they are), and
   always on the page: what the next grade is and the three nearest things that would earn it. The record is a
   sheet from the title, and the title shows the grade and the next rung in one line.
4. **Something a rung gives, that can be seen.** Rewards are the game's own and never power that makes a file
   easier:
   - *the pantry ledger*: orders pay in lunch, itemised, and the Committee queries the total;
   - *the nest keeps things*: each grade, and each tenth order, leaves one small object at Scrumpy's nest that is
     there on the next visit (a teaspoon of the garrison's, a regimental button, a ferry ticket, a chess piece):
     modelled, lit and placed as the owner's direction on the picture asks (below), listed on Form 7G, and
     drawing only (nothing solid, no bake);
   - *more of the harbour's day*: free flight's choice of weather grows by grade (a dawn, a dusk with the lamps
     lit, a gale), if your reading of `weather.ts` and the sky shows it can be had honestly on all three presets.
     If it cannot, say so and leave it: do not ship a sky that looks unfinished.
5. **A week has a shape.** One standing order a week (from the week's number): larger, done over several visits,
   kept between them, with its own entry on Form 7G. And a line the player can copy (the `Share` card's manner,
   `src/gull/ui/Share.tsx`): the day, the orders done, the grade: text only, nothing sent.
6. **The first visit is not a wall.** A player who has not finished File 1 sees none of this but one quiet line;
   the orders begin when File 1 is closed, with orders that need only what the player has opened. Say what a
   player sees on day one, day two and day seven, with pictures.

## Order of work (a commit for each; push after each)

1. The logic and its tests: `src/gull/game/orders.ts` (the table, the day's deal, the tally's rules, the record
   kept between visits, the seniority and its grades), hosted in free flight as the survey is and watched in the
   files as the medals are (`MedalWatch` is the pattern: an observer that reads and changes nothing that is
   played). `tests/gull/orders.test.ts` and the pilot.
2. The keeping: `src/gull/app/progress.ts` (a new key, versioned, read leniently), and the day handed in from the
   app (`src/gull/app/game.ts`) with a hook for tests and pictures.
3. The title's paper, the plate in free flight, Form 7G's sheet, the stamp and its sound (synthesised, captioned,
   set by measurement: nobody building this can hear).
4. The nest's objects and, if it can be had honestly, the harbour's day.
5. Play three days in a row by the hook, from a fresh machine, and cut what a stranger would not miss.

## Rules for every commit

- Other agents are at work: `periscope` builds a new file (File 9: it adds a row to the title's list of files
  and its own `m9*` files; keep out of `operations.ts`, `briefings.ts` and the files' list but to read them, and
  mark any change there `// handoff:`), and others on the street's people and on the fields. A file that does
  not exist yet cannot be in an order: deal orders from `OPERATION_IDS` as it stands when the day is dealt, so a
  new file joins by itself.
- Nothing here is solid and nothing here is fixed scenery: you bake nothing. The lead runs a trial bake on
  hand-back, and it must change nothing.
- After any change to the player's words run `tests/gull/story.test.ts` and `tests/gull/text.test.ts`.

## The picture

The owner's standing direction (CLAUDE.md, "The picture") binds what you draw: the title's paper is paper (a
form with a letterhead, typed and stamped, not a web card), the nest's objects are modelled and lit to be looked
at from a gull's length away, and the stamp lands like a stamp. Look on Ultra first, then Balanced and Smooth.

## Verify and hand back

As `dec14.md`. The figures: how long each kind of order takes the pilot; the four hundred days' deal (kinds by
weight, no impossible day); what a fresh player sees on days one, two and seven (pictures at 1280x720 and
960x540, and at 667x375 for the title); the `gate`, `budget`, `a11y`, `a11yends`, `a11yfiles`, `a11ylast`,
`layout`, `fold` and `touch` suites before and after; the load time before and after (`tools/measure-load.cjs`);
the tests you ran, each alone, with counts and exit codes; what your last commit's CI run said. Then
`reports/agents/orders.md`: the design and why, what changed, the interfaces others need (how a new kind of order
or a new reward is added), how it was verified, what is left, D441 to D448, every `// handoff:`, any command that
was refused, and a paragraph for CLAUDE.md at its foot (you do not edit CLAUDE.md).
