# Brief: the first minutes (agent landfall; O-128, the owner's Phase 1)

The owner's message of 29 December is in `reports/agents/briefs/o128-owner.md`, word for word. Read it first, all of it:
the other phases say what the owner thinks the game is short of, and your part must sit with theirs. Yours is
**Phase 1, parts 1a, 1b, 1c and 1e**. Part 1d (the dachshund's joke withdrawn) is the lead's and will be on `lead/b10`
before you are far in: merge `lead/b10` when told, and write nothing about Coco yourself.

The owner found each of these by play, by simulation or in the source, and says which. Treat every one as a finding
to **reproduce first** with a test that fails on today's code (by `tests/gull/pilot.ts` or `tests/gull/stranger.ts`,
with the player's inputs only), then mend, then show the test passing. Where your reproduction differs from what the
owner saw, say so with your numbers; do not argue it away.

## 1a. The landing lesson can lock up

The owner's words: holding flap 2 to 2.75 s puts the gull on the roof in about 10 s; 3.5 s carries it over the roof,
"steer" then stays up and no landing instruction appears for the rest of a 45 s run, even while the gull circles within
reach. They point at `src/gull/game/coach.ts`: "steer" is learnt only by turning the view and bringing it back, and
"land" waits behind it.

- Read the whole of `coach.ts` (File 1's lessons are `takeoff`, `steer`, `flap`, `faster`, `climb`, `land`, `look`,
  `tag`, `snatch` in that order) and `tests/gull/openings.test.ts`, `firststarts1.test.ts`, `firststarts2.test.ts`,
  `strangerFinishes1.test.ts`, `landhold.test.ts` before you change the order of anything.
- Build what the owner asks: **being near the roof brings up the landing instruction whatever came before**, and a
  player who has gone over is told to come round. A lesson passed over this way is not lost: decide whether it is
  taught later, where it first matters, or counted as learnt, and say which and why.
- **Done when** (the owner's own test, to be a test in `tests/gull/`): flap held for 0.5, 1, 1.5, 2, 2.75, 3.5, 4.5 and
  6 s, each with and without looking around, on the real town, all show the landing instruction within 3 s of coming
  within reach of the roof; and the gull that does as it is told is down. Say what "within reach" is in metres and why.
- Look for the same lock in every other file's lessons (a lesson that waits for one way of doing a thing the player
  can do another way), list what you find, and mend what is the same fault.

## 1b. Snatching

The owner's words, each to be answered:

- "An interact press with nothing in reach does nothing and says nothing. Keep the short input buffer, but answer a
  miss." A miss is answered where the player is looking: a small movement of the bird, a sound of its own, and where
  it helps a word saying how far or which way. Never a lecture, never twice in a second.
- "The objective marker hides within 6 m, and reach on foot is 1.5 m. A text prompt covers part of the gap, but
  nothing shows where the item is when a bench hides it. Mark the item itself." Find the two figures in the code
  first and say where they are. The mark is on the thing, is seen through or over what hides it, is plain on Smooth,
  at night and under reduced motion, and does not shout when the thing is in plain view. It must not give away
  anything a file hides on purpose (File 4's wheel inside the hull is marked at the hatch from outside: CLAUDE.md).
- "A second quick press sets the item down. Prevent the accident without making a deliberate drop awkward." Decide
  the rule (a short time after a pick-up in which the same press does nothing, a held press, or another), try it on
  every device, and say what you chose and what you rejected.
- "Cover keyboard, mouse, trackpad, controller and touch." Every one, with a test or a played run for each
  (`tests/e2e/` has the pad's and the touch suites; `src/gull/game/actions.ts` has the actions by name).

`CLAUDE.md`, "A delivery lands" and "After the tag, the plan is on screen" bind: `{interact}` near a drop but out of
reach never sets the thing down, and that stays true.

## 1c. A calmer screen under alert

The owner's words: when File 1's sentry first grew suspicious about ten elements were up, "ALERT: SUSPICIOUS" appeared
twice, and a prompt still said to snatch lunch.

- Reproduce it and take the picture (File 1, the sentry's first suspicion) on Balanced at 960 by 540 and at 667 by 375
  (a telephone held sideways). Count what is up, name each element and say where in the code it comes from.
- Then: **each alert is shown once**; a lesson that no longer fits is retired (and comes back when it fits again, if
  it was never learnt); **wind, place and height are quietened until the danger passes** (the owner's word is
  quieten: dimmed or folded away, not removed for good, and back without a jump). Decide what "the danger has passed"
  is from the alert ladder, and write it down.
- The same rule in every file, by one mechanism, not a case for File 1.
- Accessibility is not relaxed: what remains is on a solid plate at 4.5:1 or better and at least 16 px at 1080 lines;
  the alert is announced once to a screen reader; nothing flashes under reduced motion. The `a11y`, `a11yfiles`,
  `layout`, `fold`, `touch` and `onboarding` suites must still pass.
- `CLAUDE.md`, "After the lessons the plates arrive one at a time" and "The radio has a rule": work with them.

## 1e. Say who and since when

The owner's words: "The title says the town is under occupation. It never says by whom or how it came about. Add one
dry sentence to the title or File 1's briefing, true to the story bible."

- Read `docs/story/bible.md` in full, and the title and File 1's briefing as a stranger meets them.
- **Offer three sentences and use the best**, with the other two in your report. One sentence, dry, British English,
  no exclamation mark, no real person, unit or tragedy, nothing the bible contradicts. Say which place you chose and
  why (the title's layout is about to be another agent's, for the owner's "fewer papers": if you choose the title,
  add the one line and nothing else there).
- After any player-facing line: `tests/gull/story.test.ts`, `text.test.ts`, and `playbill.test.ts` if a page's
  figures change.

## What is yours, and what is not

Yours: `src/gull/game/coach.ts`; the press that picks up and sets down (`Mission`'s `findGrabbable`, `nearestItem`
and the input buffer, wherever it lives: find it and say); `items.ts`; the HUD in play (`src/gull/ui/`,
`src/gull/app/arrival.ts`, `messages.ts`, the HUD state in `game.ts`); the mark on an item (`missionView.ts`);
File 1's briefing or the one line on the title.

Not yours: `guard.ts`, `alert.ts`, `townsfolkPlay.ts`, `garrisonPlay.ts` and what people do (agent `mischief`, at
work beside you on the owner's Phase 2, will change how boldness is noticed and add chains of cause and effect: you
show the alert, it decides when there is one); `chaseCam.ts` and the camera; anything under `src/render/`; sound's
levels (a new effect for the miss is a recipe in `src/gull/app/sound/fx/defs/`, measured with
`node tools/measure-sound.cjs`, with a row in the ledger: `CLAUDE.md`, "Every effect is baked from a model").
Where you need a change in a file that is not yours, make the smallest one, mark it `// handoff:` and list it.

## Hand back

`reports/agents/landfall.md`: for each part, the reproduction (the test's name, what it showed before), what you
built, the test after, and what is left; the three sentences of 1e; every picture before and after (Balanced and
Smooth, and the telephone's size for 1c) in `docs/screenshots/landfall/`; the decisions you took for the owner
(D625 to D632), each built as you recommend and recorded as open; a paragraph for `CLAUDE.md` at the foot.
