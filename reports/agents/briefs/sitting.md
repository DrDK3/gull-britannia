# Brief: the second sitting (agent sitting)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all
of it binds), then in `reports/backlog.md` the rows W-5, X-5, X-2, V-8 and Y-6 and the decisions D38, D40, D47, D55,
D108 to D111, D146 and D163 to D166, then `reports/agents/middles.md`, `walkout.md`, `beats.md` and `pushback.md`
(what each short file has in it today, what was measured, and what was tried and taken out), and
`src/gull/game/awards.ts`, `medals.ts`, `operations.ts` and `src/gull/app/progress.ts` (how a file is offered, rated
and kept).

- Branch: `agent/sitting`. Preview port: 4317. Scratch: the path the lead gives you.
- Your ground: how a file is offered and rated (`operations.ts`, `awards.ts`, `medals.ts`, `progress.ts`, the title's
  cabinet and the end sheet in `src/gull/ui/` as far as this needs), and Files 1, 3 and 4 (`m1.ts`, `m3.ts`,
  `m3watch.ts`, `m4.ts`, `m4watch.ts`, their `story/` files, their pilots and tests). No scenery, no ground, no bake
  and no sound are yours. Agent `farewell` has File 6's ending and the photographs: keep out of `m6.ts`,
  `m6route.ts`, `story/m6.ts`, `photographs.ts` and `Print.tsx`, and make the smallest change you can in `game.ts`
  and `App.tsx`, which you share.
- Decision numbers: yours are D174 to D177.

## Why

The one finding that has stood open through three reviews (W-5, X-5): "The campaign is about 27 minutes of flying
and does not get harder; the stranger finishes Files 1, 3 and 5 on every start, never alarmed." The owner asked for
a playable, extended, multi-level game that is best in class. Every round since has refused to pad a file (D55: "do
not pad"), and that was right: a first sitting is kind, a stranger finishes it, and that must stay true.

So the length and the difficulty go where they cost a stranger nothing: **a file that has been finished can be sat
again, and the second time the garrison has read the incident report.** Judge every change by: would a player who
has just finished a file want to open it again, find it is a different problem, and finish that too?

## What to build

One thing, done whole for one file before the next is begun: **a second sitting of Files 1, 3 and 4.**

First the figures, on twenty starts each of the pilot and of the literal stranger (`tests/gull/stranger.ts`), for
Files 1, 3 and 4 as they are on your branch: the time to finish, the rungs climbed, the times each guard had the
gull or the thing in his eye, and which of the file's ways (the long call, the log, the samovar, the lever, the
choice at the letter, the way home under the glass) each run used. Say them in your report. They tell you what the
first sitting teaches, and so what the second may take away.

Then the rule, and say it (D174). The lead's recommendation, to be tested against your figures:

1. **The second sitting is the same file on the same ground, with what the garrison learned.** Nothing new is
   drawn and nobody new is written unless a change needs it. Each file changes in two or three ways that come out
   of its own story and that the player must do something about: the trick the first sitting teaches works once or
   not at all, a second pair of eyes is where the easy way went, the window is shorter, the hazard that was kind is
   live from the start (File 1's ranging shot is no longer wide by rule; D163). It is never "everything 30 per cent
   worse": a number is turned only where a player can see why. Mother says what has changed in the briefing, in one
   short paragraph, and no line of the first sitting is said that is no longer true.
2. **It is offered, not required.** Finishing a file's first sitting opens its second in the cabinet (the title's
   file list), under the file, reached by keyboard and pad as everything there is. The campaign's order and what
   opens what do not change, and a stranger who never sits twice loses nothing. The name is yours to propose (the
   lead's working name is "second sitting", as lunch has them); no exclamation marks.
3. **It is kept apart.** A second sitting has its own best and its own grade in the browser's record (a versioned
   change to `Progress`: a browser with the old record loads as it did, `tests/gull/` holds it), its sheet says
   which sitting it was, and it never overwrites the first sitting's record. Whether it earns the file's medals or
   one of its own is yours to recommend (D175): `tests/gull/medals.test.ts` wants a `CASES` row for each medal.
4. **It is harder by measurement and can be finished by measurement.** For each file: a pilot that knows the
   second sitting finishes it on twenty starts of twenty; the literal stranger that walked through the first
   sitting calm now meets the garrison (a rung or more on most starts) and still finishes on at least half of
   them; and a competent pilot's time is half as long again or more, with no stretch of it where the player only
   waits (count the longest wait, as `walkout` did). If a file cannot be made so without padding, say so and leave
   that file alone.
5. **The first sitting does not move.** Every test there is today passes untouched: a second sitting is a variant
   the mission is made with (`conditionsFor` and `createMission` are where a file's conditions are chosen today),
   never a branch that the first sitting's code path can wander into. A file's seeded draws are the same in both
   sittings unless the change is the draw.

Do File 1 whole first: the rule, the cabinet, the record, the sheet, the briefing's paragraph, the tests, the
pictures. Push it. Then File 3, then File 4. If the time runs out, hand back what is whole and leave the rest as a
written plan in your report (D176); do not hand back a half-built file. Files 5 to 8 are not yours this round: say
in your report what each one's second sitting would change (D177).

## Rules that are yours in particular

- The radio's rule, the lessons, the plan prompts and the delivery rule all hold in a second sitting. A prompt
  never says "go" while an eye is on the thing; a lesson the player has had is not said again (a second sitting
  has no lessons: the plates arrive at once).
- A second sitting can be lost only in the ways the first can (the clock, the ladder's top), and says why.
- Every new line is read against `tests/gull/story.test.ts` and `text.test.ts`; no key letters; a radio line under
  140 characters.
- The cabinet's new row is on a solid plate at 4.5:1, at least 16 px on a 1080-line screen, and the `layout`,
  `fold`, `a11y` and `padmenus` suites still pass (run the ones you touch, one browser at a time).
- New long tests need their weight in `tools/unit-parts.cjs`, or a part of the unit job runs past its limit.

## Hand back

`reports/agents/sitting.md`: the figures before and after for each file built, both sittings; the rule as built
and what was tried and dropped; every new player-facing line, quoted; the storage change and how an old record
loads; what you ran and what you saw (type check, lint, the tests by name with their counts, the browser suites,
pictures of the cabinet and of a second sitting's sheet on both presets); what is left; and D174 to D177, each
with what was built and what the owner may want otherwise.
