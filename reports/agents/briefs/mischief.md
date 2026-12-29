# Brief: trouble on purpose (agent mischief; O-129, the owner's Phase 2)

The owner's message of 29 December is in `reports/agents/briefs/o128-owner.md`, word for word. Read all of it first.
Yours is **Phase 2**, which the owner calls "the game's greatest untapped potential and the most important design
work here": small chains of cause and effect that the player starts, can predict, can exploit, and then reads about
in the enemy's report. This is design work before it is code. Nothing here is a cutscene.

## What the owner asks, in their words

Five chains, at least two that feed into each other. Their three ideas, to be improved on:

1. The pasty. Steal it. Mrs Pascoe gives chase, the corporal is dragged in, the sentry turns to look, and the table
   is unwatched.
2. The whitewash. Spoil a fresh kerb. The sergeant-major sees it, No. 4 Section must repaint, and somebody leaves his
   post.
3. The flock. Drop food and give the long call. Gulls mob the field kitchen, and the courier's lunch runs late.

Their requirements, each of which is a test or a paragraph of your report:

- Reuse guards, noise, company, shooing, the call, droppings and items before inventing a system.
- At least three visible reactions by at least two people, understood with the sound off.
- A real advantage, a real risk, and a way to go wrong. Not a cutscene, not a guaranteed win.
- People stay in character and nobody is hurt. A repeated trick weakens, or somebody adapts.
- The incident report tells what the player did, in order, in the voice of the man who suffered it. Three different
  runs give three clearly different reports.
- The quiet and tea routes still work.

And: **give boldness a price.** The owner confirmed on five starts that a pilot that dived at the sentry's table
eight times in about seven minutes, with breaks between, was spotted one to three times and never passed the first
alert level. Repeated bold visits should be noticed sooner, with a visible comic response. Keep the first mistake
forgiving, and keep the "one incident, one rung" rule in `src/gull/game/alert.ts`.

**Done when** (the owner's words): each chain is completed by a test using player inputs only, the same seed gives
the same result, and the owner has read the three reports.

## Before you design

1. Read `CLAUDE.md` in full, then `docs/story/bible.md` (its Never list binds: no death, injury or cruelty; guards are
   human, a bit bored, fond of tea; the satire is of bureaucracy and authority on both sides), `src/gull/game/alert.ts`
   (the ladder and its header), `guard.ts`, `mission.ts`, `m1.ts` (Mrs Pascoe is there already), `townsfolk.ts` and
   `townsfolkPlay.ts` (who answers a gull how; a fuss in a soldier's earshot is one incident), `garrisonPlay.ts`,
   `parade.ts` and `m2.ts`, `ambient.ts`, `items.ts`, and how a file's intercepted carbon is made today
   (`src/gull/game/story/`: each file's `intercept`, `lastCarbon.ts`, `reactive.ts`, `types.ts`).
2. **Reproduce the owner's boldness finding** as a test before you change anything: a pilot that dives at File 1's
   table eight times in about seven minutes with breaks, on five seeds; report how often it is seen and the highest
   rung, in a table. That table, after your change, is half of your proof.
3. Write the design down **before building**, one page in `docs/design/trouble.md`: for each chain who starts it and
   how (the player's own act), each link (who notices what, by which sense the game already has, and what they then
   do), what the player gains and for how long, what it risks, how it goes wrong, how it weakens when repeated or who
   adapts, what the report says, and which two chains feed each other and how. Choose the files they live in: File 1
   must have at least one (the owner's finding is at its table), and free flight should have one a stranger can
   stumble on. Commit and push that page first, so the lead can read it while you build.

## What to build

- **The chains**, as game logic in `src/gull/game/` (deterministic, DOM-free, seeded through `Rng`), on what is there:
  a guard's routine and his senses, people's natures, the long call, a dropping, an item taken or dropped, a fuss.
  If you need a new mechanism, it is one small module that every chain uses, not one a chain.
- **What is seen**: each link has something drawn that reads with the sound off (a turn of the head, a point, a
  chase, a man with a brush, a queue that grows). The figures' gestures are in `src/gull/view/figures.ts` and
  `missionView.ts`; reuse the answers people already have before adding one.
- **The price of boldness**: memory in the man who is bothered (a table dived at again is watched harder, sooner,
  and he does something about it that a player can see and laugh at), still one incident, one rung, still a forgiving
  first mistake. Say in numbers what a second, a fourth and an eighth visit now cost.
- **The enemy's report**: built from what happened, in order, from a log the mission keeps (events with their times
  and who suffered them), in the voice of the man who suffered it: dry, short, a form more than a story. Three runs
  of one file that differ (quiet; one chain; two chains that fed each other and one that went wrong) must give three
  reports a reader can tell apart at a glance. You write the report's words and the data behind them; **where it sits
  on the end sheet is not yours** (another agent will reorder the sheets for the owner's "fewer papers": keep to the
  place the carbon has today and say what you would want).
- **Tests** in `tests/gull/`, by `pilot.ts` with the player's inputs only, on the real town: each chain started,
  exploited and survived; each chain going wrong; a repeated trick weaker; two chains feeding each other; the same
  seed twice gives the same events; the quiet route and the tea route of each file you touched still finish
  (`strangerFinishes*.test.ts`, the files' own pilots on their seeds); `firststarts1.test.ts` and
  `firststarts2.test.ts` still hold File 1's first minutes; `openings.test.ts` still reads under its limit.

## What is yours, and what is not

Yours: `alert.ts`, `guard.ts`, the files' guards and people (`m1.ts` and the other files you choose, `townsfolkPlay.ts`,
`garrisonPlay.ts`), a new module for the chains, the report's words (`src/gull/game/story/`), the gestures that show a
link, and the radio lines that belong to a chain (through `Mission.say`: the radio's rule binds).

Not yours: `coach.ts`, the press that picks up and sets down, and the HUD (agent `landfall`, at work beside you
on the owner's Phase 1: it shows the alert once and quietens the screen under it, and it marks the item; you decide
when there is an alert); the camera; `src/render/`; the sheets' order. Where you need a change in a file that is not
yours, make the smallest one, mark it `// handoff:` and list it. Both of you will touch `mission.ts`: keep your
changes there small and in functions of their own.

Every new player-facing line: British English, dry, under 140 characters on the radio, no exclamation mark from
Section G (the garrison may shout), no key letters (`{flap}`), no real person, and nothing taken from a film or a
television programme. After any such line: `tests/gull/story.test.ts`, `text.test.ts`.

## Hand back

`reports/agents/mischief.md`: the design as built against the design as written; for each chain its links, its
advantage, risk, way to go wrong and how it weakens, with the test that holds each; the boldness table before and
after; **the three reports in full, set out for the owner to read**, with the run that made each; pictures of each
visible link on Balanced and Smooth in `docs/screenshots/mischief/`; what each file's timings did (the files' pilots,
before and after); the decisions you took for the owner (D633 to D642), each built as you recommend and recorded as
open; a paragraph for `CLAUDE.md` at the foot.
