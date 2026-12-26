# Agent critic12: the twelfth fresh-eyes review, the buildings

Branch `agent/critic12`, port 4365. **No game code was changed.** The review is `reports/reviews/fresh-eyes-2026-12-26-twelfth.md`; its seventeen findings are at the top of `reports/backlog.md` (H-1 to H-17, all Open).

## What was done

- **A census of every building as the game builds it** (`tools/review12/census.ts`): 5,963, of which 2,821 are in play. By metres of street front in the two towns, 35 per cent is decided by a source, 52 by a street's rule, 13 by the building's number alone; in all the play area 29, 41 and 30 (61 per cent of the buildings).
- **27 places at three distances** on Balanced, six of them on Smooth and Ultra, by evening and by night; 29 buildings near to; the sittings' own lists, each with a verdict.
- **Three tools beside the census:** `level.ts` (which long outlines the terrace rule would cut on level ground, and into how many houses), `holes.ts` (hipped roofs that break at an inner corner), `places.cjs` with `run.sh` (the eyes and the queue of batches).

## What changed on a second look

- **The broken roofs.** My first count was "66 roofs come apart". Six more pictures showed three of those whole from above. The tool now tells apart a slope that is open to the sky from the yard (34 houses) and one that is only nearly upright (73). One open roof has been seen in a picture (k2327); the other 33 are computed. I set up eyes in four yards (`look_yard_*` in `places.cjs`, k3024 first) and never got the browser for them.
- **Building 3083** stays flat by the owner's own answer (D96). I had asked for a pitched roof; H-3 now asks for its walls only.
- Agent `blocks`' brief arrived while I worked. What it has in hand is marked so in the review.

## What I could not do

- **No budget run of my own**: the machine's one browser was taken. Section 7 uses recorded figures and says which.
- The pictures and the census are of 9e1c418. The bays' merge came after; I did not build again.
- Five eyes landed inside or on something and are not used: Bayard's Cove on foot, the tide house, one inn, one shop, and the school near to.
- Shimmer, pop-in, a real graphics card, a telephone: not to be judged from these stills.
- What any unlisted house looked like in 1967. Fourteen questions a resident could answer from memory are in section 6.

## For the owner

1. **Were these at Townstal in June 1967: the industrial estate, and the schools at Milton Lane?** Our own notes date them to the 1970s and leave them standing only because nobody had traced them. *Recommended: take the five largest out (H-7).*
2. **Cutting the level terraces into houses (H-1) needs more room on Smooth than there is.** *Recommended: build Townstal's plain on Smooth, and raise no cap.*
3. **What was the tall plain building on the Embankment (3083), and had its end wall windows?** *Recommended: give it windows now, as a guess, and mark it as one (H-3).*

## Commands

| Command | Result |
| --- | --- |
| `npm run build` (9e1c418) | exit 0 |
| `npm run typecheck` (after the merge) | exit 0 |
| `npm run lint` (after the merge) | exit 0 |
| `census.ts`, `level.ts`, `holes.ts` under `tools/review12/` | exit 0; the census matched 26,473 of 26,500 wall pieces to a building |
| 12 batches of pictures | exit 0 each |
| The four yards | exit 1: gave way to another agent |
| `tools/budget.cjs` | gave way; stopped by me before it ran |
| Unit tests | none run: nothing they read was changed |
