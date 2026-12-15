# File 2 teaches its strike (the lead; the sixth review's W-3)

## The fault

The review's literal stranger finished File 2 on 4 of its 20 starts, none by a strike. Three things were wrong.

- The one prompt that named `{poop}` ("Fly along the column and {poop}: the Wing drops when you do.") came up as the
  gull left the Wing's roof and was learnt by any drop anywhere. The stranger that drops when told dropped there and
  then, the Wing bombed the Embankment, and the drop was never named again.
- The strike's marker stood on the column's head. A player who goes to the marker and holds `{land}` came down among
  the men, again and again (four incidents in two minutes, measured before the change).
- Mother's "how" (`m2.how`) and the ring's help counted only passes in which the leader dropped, so a player who never
  dropped over the column never heard either.

## What changed

| What | Where |
| --- | --- |
| The strike's marker leads a run: for a gull on its feet or away from the road, the nearer end of the run (n 232 or n 396 on the road's crown, 8 m up); for one flying the road, a point on it 24 m ahead, the way it flies. Followed, it takes a gull along the column from end to end and back. The line is upwind of the crown by the wind's push on a drop from the leader's height, so that over the marker's line the marks fall on the men | `Mission2.runMarker`, `runDrift`, `RUN` (`src/gull/game/m2.ts`) |
| The screen says where the strike stands, and names `{poop}` only at the moment: on its feet with the Wing out (the Wing’s own roof too, whose hint was still how to call them) "Hold {flap} to take off, and fly the road. The Wing forms up behind you."; then "Fly on along the road. The Wing is forming up behind you." / "Fly the road and hold your drop. The column is not between the white lines yet." / "Fly along the column, over the men. Hold your drop until the Wing’s marks are on them." / "{poop} now." | `Mission2.strikeKey`, `strikeWords`; `strikeUp`, `strikeRound`, `strikeNotYet`, `strikeAlong`, `strikeNow` in `src/gull/game/story/m2.ts` |
| "Now" is said when a drop let go 0.3 s from now (a reader's reaction) would put six of the Wing's eight marks on the men, with the column between the lines for a second more and the Wing formed up (each within 0.5 m of its place). It stays up 0.6 s | `RUN.lead`, `marks`, `hold`, `formed`; `Mission2.wingPrediction(lead)`, `wingFormed` |
| The lesson `strike` shows the mission's words and is learnt by the strike alone, not by any drop. With the lessons skipped the mission's own prompt says the same. A nearer prompt (the Order in reach, a bun) comes first, except at the moment itself | `LESSONS.m2` (`src/gull/game/coach.ts`), `Mission2.prompt` |
| A pass over the column between the lines with the Wing formed up and nothing dropped is a pass: Mother says so the first time (`m2.dry`), "how" comes after the second pass without a strike and the ring after the fourth, whichever kind of pass they were | `Mission2.tickRun`, `dryPasses`, `passesMissed` |

## The stranger

`tests/gull/stranger.ts` learnt three readings, each of them what a person told the same words would do:

- in the air it presses `{poop}` when the prompt **begins** with it, 0.3 s after it reads it;
- a prompt that begins "Fly" and names no `{land}` is an order to fly: it steers at the marker and does not land at it;
- told so, it keeps its track on the marker, not its beak (it turns into a cross wind until the road stops sliding
  sideways under it). Pointed at the marker it flew 7 m downwind of the men all the way. Everywhere else it points and
  drifts, as before.

## How it was verified

| Check | Result |
| --- | --- |
| The review's twenty starts, the literal stranger on the real town with the game's traffic, people and tank, 600 s allowed | **20 of 20 finish, every one by a strike made with its first drop** (the review: 4 of 20, none by a strike), each in 49 or 50 s with one incident (shooed by the crowd at its first landing). No incident before the strike on any start. Two things were found by this measurement and mended. On the Wing's roof with the Wing called the screen still said how to call them: it now says to take off and fly the road, and the stranger is up ten seconds sooner. And with that sooner start 6 of 20 took the Order and never delivered it in ten minutes: a private still running to the broken column heard the crowd's shout, left the chaos, saw the gull at the lectern and knocked the Order out of its beak with his cap, again and again (before the roof's line it was 1 of 20, in 170 s with nine incidents: the same fault, met less often). The men sent to the chaos are now taken up with it from the moment they set off (`rapt` on a `DistractionStep`, `Guard.isBusy`), so the window the strike buys opens with the banner |
| "Now" kept its word | 20 of 20 first drops broke the formation. (With "now" at five marks and the Wing counted formed within 1.5 m, 4 of 20 first drops held: a gull still closing on its place put five marks on the men and two drops) |
| `tests/gull/m2strike.test.ts` (new, the stand-in town) | the marker's rule; a drop off the roof does not end the lesson; `{poop}` is on the screen only while the key is "now", and each "now" has the column between the lines, the Wing formed and six marks on the men; four minutes of dry passes bring `m2.dry` once, then `m2.how` once, then the ring; the stranger breaks the formation on three seeds |
| `tests/gull/strangerFinishes2.test.ts` (new, the real town) | three of the twenty starts: signalled, struck, the Order taken after the strike and delivered, no drop outside the lines, never on its feet at the column, no rung before the strike |
| File 2's other tests, the coach's and the story's | pass unchanged (`m2`, `m2miss`, `m2pilot`, `m2real`, `m2banner`, `m2samovar`, `m2occasion`, `coach`, `coachvoice`, `coachair`, `story`) |

## Left open

- The literal stranger now finishes File 2 in under a minute, against a par of three. A person will take several
  passes; the file still cannot be lost.
- The review's third point for this file (at ALARMED with the Order in reach every man throws a cap, and the prompt
  should say how to come in) is not built: with the strike made, the stranger took the Order in the confusion on every
  start. One start in twenty was still knocked about at the lectern for two minutes.
- "Now" is on the screen for about a second. It is a cue for someone who has read the line before it; the line before
  it is what teaches.
- The marker is a point in the air ahead of the gull, not a painted line on the road. A drawn run-in line would be a
  kinder picture of the same thing.
