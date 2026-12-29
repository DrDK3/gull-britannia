# A taste of the spectacle: a proposal (the owner's Phase 3, 29 December 2026; decision D663)

The owner's words: "File 7's run under the cruiser is locked behind six files, and its story gives away the ending.
Do not unlock it. Propose a short, spoiler-free exercise built from the same run, for after File 2."

This is a proposal. Nothing here is built, and File 7 stays where it is.

## What the run is, and what its story gives away

File 7 ("Elevenses", `src/gull/game/m7.ts`) has four things a stranger would want early: the cruiser herself, the
largest thing in the game; a rule that can be read off her and then used (every gun bears on a flying gull within
range, **except** dead ahead and low, where she cannot fire over her own bows, and under her side below her deck);
a lane nine metres wide down her port side, between her hull and three store lighters and under two boat booms; and
practice rounds of chalk that tumble a gull and never end the file.

What its story gives away, and what the exercise must therefore never say or show: that Section G has been
dissolved and Mother has resigned; why the cruiser is there and what happens at eleven; the gull on the painters'
punt and his signal; the friend who turns up at the gun tub; and where the run ends and what is let go there.

## The proposal: "Qualification, Low Flying (Vessels)"

**Where it sits.** Offered on the title once File 2 is done, beside the files and not among them: it has no number,
it is an exercise. Two to three minutes. It can be flown again; it cannot be lost.

**The premise, in Section G's voice.** Every operative must qualify once a year in low flying past a vessel under
way or at anchor. The Section has no vessel. The only one in the district large enough to satisfy the form is the
garrison's cruiser in the Range, and the Navy has not been asked. Mother's briefing is a memorandum about a form
(four or five lines); she does not explain why the form exists.

**What the player does.**

1. Starts on the Dorothy May at anchor between the castles, dead ahead of the cruiser (File 7's own start), with the
   ship filling the view.
2. Is told the rule once, as the examiner's conditions, and sees it on the screen as File 7 shows it (the file's
   own cue on the plate, `Mission7.cue`).
3. Flies in over her bows, low; down the port lane under the two booms; and **out past her stern**, to land on the
   mark the examiner has left (a dan buoy astern of her, or the Dorothy May brought round: the one new thing). The
   run stops short of everything that is File 7's own: no punt, no ladder, no climb, no gun tub, no ventilator.
4. Reads the result, which is the enemy's: an extract from the cruiser's gunnery log, in her gunnery officer's
   voice ("10.52. One gull, port side, low. Not engaged: outside the arc. 10.53. Same gull. Engaged with chalk. The
   chalk is to be accounted for."), by what the player actually did, in order. This is the same idea as the incident
   reports of Phase 2 and should use that agent's mechanism.

**What makes it a game and not a ride.** The lane is narrow and the booms are low; going high or wide is chalk, a
tumble and the breath gone (File 7's own rule, unchanged); her lee under the side gives the breath back. The form
has three grades, by what happened: qualified; qualified, with chalk; qualified, by a route not on the form (for the
gull that goes round the outside of the lighters and takes the bursts). A time is kept and shown, with the best
before it. There is nothing to carry and nobody to fool.

**Reward.** One line on the service record that is already there ("Qualified: low flying, vessels", with the
grade), and Mother's one remark. No new book, list or medal: the owner asked for no further collection.

**What it costs to build.** File 7's world, guns, lane, lighters and rounds are used as they are (`Mission7` already
has `skipWalkIn` for its tests): the exercise is a short mission of its own on the same setup, with its own start
line, end mark, briefing, result and tests. One agent, about a day, with File 7's pilot (`tests/gull/m7pilot.ts`)
as the model for its acceptance test; the title's list and the `campaign` suite are the other files it touches.
Nothing is baked: the cruiser and the lighters are there already.

**What it costs File 7.** A player who has flown the exercise meets File 7 knowing the lane and the guns' rule.
File 7 keeps everything its story is about: why, the gull on the punt, the climb, the tub, the friend, the end. Its
first briefing line could acknowledge the form ("You have qualified for this. That is not the same as being ready.")
for those who flew it, and say nothing to those who did not.

## Alternatives considered

- **Free flight only, no exercise**: in free flight Mother says what she is the first time the gull comes within
  380 m. Cheapest, but a stranger does not find the lane, and there is no result to read.
- **The same run as one of the day's orders**: fits the orders of the day, but an order has no briefing, and the
  spectacle would be met by chance.
- **A timed race round her**: easy to explain, but it throws away the one thing that makes the run good, which is a
  rule read off the ship.

## The decision

D663: build the exercise as proposed, offered after File 2; or keep to free flight. *Recommended:* **build it**,
after the first minutes (Phase 1) and the chains (Phase 2) have landed, since it leans on the report's mechanism
from the second and on the title's new layout from the first.
