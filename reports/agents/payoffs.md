# Payoffs (agent/payoffs)

The four payoffs the script promised are built, in this order:

1. File 1: the hand and the mackerel.
2. File 2: the banner.
3. File 2: the samovar.
4. File 1: the sugar.

For each one, the logic is deterministic in `src/gull/game/`. Each has unit tests and a test flown with the player's inputs only, on both the stand-in town and the real town. Each is drawn in the view and pictured. `BEATS_NOT_YET` is down to the two it was told to keep, `m2.tagged_grushkov` and `m2.compromised`. `NOT_DECIDED` in `awards.ts` is now empty.

Branch `agent/payoffs` holds 10 commits, from `4d24fb1` to `ad3eced`, all pushed.

## The payoffs in play

### 1. File 1: the hand and the mackerel (beat `m1.mackerel`, citation `m1.fish_received`)

- **Trigger:** delivering the dispatch to the pot on the Dorothy May. The friend waits until the operative looks at the wheelhouse, or 4 s at most. He does not wait if the gull is more than 30 m away.
- **What the player sees, over 4.6 s:**
  1. The wheelhouse door opens.
  2. A navy sleeve and a hand come out and take the dispatch from the pot.
  3. The hand goes back in, then comes out again with a mackerel and lays it on the pot.
  4. The door shuts.
- **What Mother says:**
  - When the mackerel is laid: "That hand belongs to a friend. The mackerel is yours."
  - When the gull takes the fish: "He doesn't write. He leaves fish."
- **What it opens:**
  - The mackerel is food worth 30, with a 40-point "From a friend" bonus, so it counts as lunch.
  - The existing optional objective, "see what the friend has left in the pot", becomes active, and taking the fish completes it.
- **How the file ends:** it now finishes once the friend has been and one of these holds:
  - the fish has been taken;
  - 8 s have passed;
  - the gull is more than 20 m away.
- **Scores:** the citation Fish, Received, for taking the mackerel.

### 2. File 2: the banner (beats `m2.banner_seen` and `m2.banner_down`, citation `m2.glory_to`)

- **What is there:** a red banner hangs under the stand's canopy. A guy-rope runs from its south corner down to a peg on the pavement, tied with a clove hitch.
- **The hint:** Mother says `m2.banner_seen` once, while the Order is on the lectern, if the operative looks at the rope from within 24 m. It is the existing line ending "{interact} would see to it."
- **Trigger:**
  - Within 1.4 m of the hitch, the prompt reads `{interact} Slip the clove hitch`.
  - `coach.ts` hides the scout lesson's prompt there (a handoff), because otherwise that prompt covered this one.
  - Works on the ground or in the air. The keyboard and the trackpad use the same `interact` action.
- **What the player sees:**
  - The banner falls as cloth onto the platform party over 1.4 s, free end first. Under reduced motion it is simply down.
  - Grushkov flails and the General shows outrage. Voronova flails for 5 s and barks her existing 'banner' line.
  - She then walks to the deck's south-west corner and points at the peg for 7 s, busy throughout.
  - Mother says `m2.banner_down`.
- **What it opens:** the lectern is left unattended, and the 'document' objective becomes active.
- **Alert:** one incident, one rung: `raiseAlert('script', 10)`.
- **Scores:**
  - Glory To, if the Order is taken during her banner errand (`orderTakenDuring === 'banner'`).
  - The approach counts as Saboteur.
- **Safe to ignore:** left alone, the banner stays up (tested).

### 3. File 2: the samovar (beat `m2.samovar`, citation `m2.fresh_tea`)

- **What is there:** a gold samovar stands on the refreshment table. It is now a prop of its own, and the table is drawn without it.
- **Trigger:** a hit in the samovar, which is a 'tea' target with Voronova as its guard. Guard rules apply:
  - A first deliberate hit starts the errand.
  - A second hit counts as a question.
  - A drop from the flock starts the errand anyway.
- **What the player sees:**
  - Voronova picks the samovar up and carries it in front of her down the stand's steps to the urn.
  - She fills it for 3.5 s, then carries it back.
  - Mother: "In the samovar. She's gone for fresh tea herself, as advertised. Ten seconds. The lectern."
- **What it opens:**
  - The lectern is left unattended for more than 10 s (tested). The 'document' objective becomes active.
  - If the errand is interrupted, she puts the samovar back.
- **Scores:**
  - Fresh Tea, if the Order is taken during the errand.
  - Saboteur, if the samovar was hit by the player.
- **Alert:** the existing 'tea' hit counts as one incident.

### 4. File 1: the sugar (beats `m1.sugar_seen` and `m1.sugar`, citation `m1.without`)

- **What is there:** a white enamel bowl of nine sugar lumps on top of the field kitchen. It is a thing the gull can carry, not food.
- **The hint:** Mother says `m1.sugar_seen` once, when all of these hold:
  - the gull looks at the bowl from within 16 m;
  - the dispatch is still on its table;
  - the lessons are over.
- **Trigger:**
  1. The gull takes the bowl (the prompt reads "Snatch sugar bowl"). The cook flails and cries "The sugar! He has the SUGAR!".
  2. At Borovsky's next 'tea' step in his round, he finds his tea unsweetened.
- **What the player sees:**
  - Borovsky shows outrage: "This tea is not sweet. Who has had the sugar?"
  - He walks up the lane to the kitchen and complains: "Comrade Cook. My tea. It is not sweet. I wish to complain." The cook answers with his own existing line.
  - More outrage, then a sour sip: "Thursday. He says Thursday."
  - Mother says `m1.sugar`.
- **What it opens:** his back is turned to the dispatch table, busy for more than 9 s and more than 9 m away for over 12 s (tested).
- **Alert:** it raises no rung, since nobody was hit and nothing was seen (tested).
- **Scores:**
  - Without, for sending him (`sugarSent`).
  - Saboteur, if the gull is unseen, has no watcher hits and `sugarSent` is true.
- **Safe to ignore:** left alone, Borovsky never goes for the sugar (tested). The errand happens once only.

## Interfaces others need

**`m1.ts` exports:**
- `FRIEND`, the friend beat's geometry and timings in the boat's own frame.
- `friendPose(t)`, which returns `{door, reach, holds}`.
- `SUGAR`.

**Mission1 fields:**
- `friend` (prop), `mackerel` (item), `mackerelAt`.
- `sugar` (item), `sugarSent`.

**`m2.ts` exports:**
- `BANNER`, the hang, the rope and peg, the knot, the reach, the fall time and the hint range.
- `SAMOVAR`, the position, the waypoints for Voronova's errand, the steps ramp, the pace and the fill time.

**Mission2 members:**
- `hitch()`, `nearHitch()`, `bannerDown`.
- `orderTakenDuring` ('banner', 'samovar', 'chaos' or '').
- `samovar` (prop), `samovarHits`.
- The field is named `bannerProp`, because `banner()` is already a Mission method.

**Prop kinds:**
- `friend`: data `{door, reach, holds}`.
- `banner`: data `{deck, peg, fall}`.
- `samovar`: data `{carried, fresh, moving}`.
- The stand's data gains `topBanner: false`, and the refreshments' data gains `samovar: false`.

**Item kinds:** `mackerel` and `sugar` (in `items.ts`).

**View:** `src/gull/view/payoffProps.ts` provides `buildPayoffProp`, `buildPayoffItem` and `syncPayoffProp(o, p, dt, still)`. `missionView.ts` has a `still` flag, true under reduced motion.

**Test helpers:**
- `tests/gull/m1pilot.ts` gains `deliverAndTakeTheFish`, the `CovePilot.onStep` hook and a `home` argument to `unseenRoute`.

## Handoffs (changes outside my files, each marked `// handoff: (payoffs)`)

- `src/gull/game/coach.ts`: the m2 'tag' lesson's `when` gains `&& !nearHitch()`, so that the hitch prompt is not hidden at the peg.
- `src/gull/view/props.ts`:
  - `buildStand(..., topBanner = true)`: without the top banner, the skirt carries `STAND_TEXTS[0]`.
  - `STAND_TEXTS` is exported.
  - New exported `buildSamovar(m, x, y, z)`.
  - `buildRefreshments(m, samovar = true)`.
  - `buildArtProp` passes both flags through.
  - All defaults are unchanged, so other files draw exactly as before.
- `src/gull/game/story/m1.ts` and `story/m2.ts`: the `when` notes and the new lines below. These were in my brief.

## Tests

The last full run (after `dc8f33d`; nothing in the code has changed since) gave:

| Command | Result |
| --- | --- |
| `npm run typecheck` | exit 0 |
| `npm run lint` | exit 0 |
| `npm test` | 78 files, 736 tests, all passing |

New test files:

| File | Tests | Flown tests |
| --- | --- | --- |
| `tests/gull/m1friend.test.ts` | 7 | 2 |
| `tests/gull/m2banner.test.ts` | 7 | 2 |
| `tests/gull/m2samovar.test.ts` | 5 | 2 |
| `tests/gull/m1sugar.test.ts` | 6 | 2 |

In each file the flown tests cover one route on the stand-in town and one on the real town, flown with the player's inputs only. Each flown test checks that the file completes, that the gull is not spotted where it should not be, that the approach is Saboteur and that the award is given.

Changed tests:
- `tests/gull/m1.test.ts`: the operation now waits for the friend, so the wait went from 5 s to 10 s and the test checks the mackerel and the dispatch being Taken.
- `tests/gull/awards.test.ts`: the expected undecided list is now `[]`, because those awards are now decided.

CI on `dc8f33d` (run 48103878245) was cancelled by a newer push of the same code. Before it was cancelled, typecheck, lint, test and build had passed, as had eight browser suites: a11ylast, a11yends, budget, campaign, sound, padmenus, missions and onboarding. Every earlier run on the branch was also cancelled by a newer push. The result of the run on the final commit is in the hand-back message.

## Pictures (`docs/screenshots/payoffs/`, 960×540; scripts in `tools/payoffs/*.json`)

**Friend: `p1_01` to `p1_05`, plus `p1_04_after_detail`**
- The open door, the dark doorway, the navy sleeve and the hand all read.
- The mackerel on the pot is small and only just reads, even after scaling it 1.25.
- In `p1_05` the fish in the bill is barely visible, and a stale "New order: Deliver" flash is still on screen.

**Banner: `b_01` to `b_05`**
- Hung, it reads as red with gold lettering.
- The rope runs to the peg, and the prompt "E Slip the clove hitch" shows at the peg.
- Fallen, it reads as a red strip of cloth sweeping diagonally across the party at about head height. It lands partly behind Voronova rather than squarely on her.

**Samovar: `s_01` to `s_05`, plus `s_03_detail`**
- `s_01`: the samovar on the table.
- `s_02`: her bark and Mother's line.
- `s_03_detail`: Voronova on the steps, carrying the gold samovar.
- `s_04`: the camera clipped up into the canopy. It shows the slogan close up and the lectern unattended, but not the gull.
- `s_05`: the samovar back on the table.

**Sugar: `sg_01` to `sg_05`**
- `sg_01`: the field kitchen with the cook, Borovsky seated with his tea, another soldier, and the gull on the cobbles. The bowl itself is too small to pick out at this distance.
- `sg_02`: the cook's bubble "The sugar! He has the SUGAR!", the beak showing "Sugar bowl" and the prompt to set it down. The radio still shows Mother's opening line.
- `sg_03`: Borovsky by the Custom House, arms up in outrage with his tea, his barrel beside him. No speech bubble at that moment.
- `sg_04`: his bubble "Comrade Cook. My tea. It is not sweet. I wish to complain." at the kitchen, partly covered by a "…" marker, with Mother's `m1.sugar` line on the radio.
- `sg_05`: the dispatch table with nobody at it.

## New player text

**Sugar:**
- `m1.sugar_seen` (Mother): "The garrison's sugar. Borovsky takes four lumps. He would notice three."
- Borovsky's barks:
  - `sugarGone`: "This tea is not sweet. Who has had the sugar?"
  - `sugarKitchen`: "Comrade Cook. My tea. It is not sweet. I wish to complain."
  - `sugarless`: "Thursday. He says Thursday."
- Citation `m1.without`, "Without": "Deprived a sentry of his sugar, and a post of its sentry."

**Banner:**
- Prompt: `{interact} Slip the clove hitch`.

**Items:**
- Names: "Mackerel" (bonus "From a friend") and "Sugar bowl".

Every other line was already written: `m1.mackerel`, `m1.sugar`, `m2.banner_seen`, `m2.banner_down`, `m2.samovar`, Voronova's 'banner' and 'samovar' barks, the cook's `alarmed` line, and the citations. Only their `when` notes changed. `voices.test` passes.

## What is left

1. The fallen banner is not squarely over Voronova; it drapes partly behind her. A tweak to the drape curve in `payoffProps.ts` (`bannerPoint`) would fix it.
2. The mackerel on the pot and in the bill reads only just. A brighter belly, or a slightly bigger fish, would help.
3. In `s_04` the chase camera clips into the canopy near the lectern. This is a camera matter, outside my brief.
4. The slogan's Cyrillic "Т" renders like "Г" (СОВЕГСКОЙ). This is the existing atlas font, not new code.
5. 30 untracked JPEGs in `docs/screenshots/payoffs/` (`01_briefing.jpg` to `22_review.jpg`) are not mine. They were left in place and not committed.
6. The sugar bowl is hard to see from any distance. Mother's hint does the work of making it discoverable.

## For the owner to decide

- **A guard on the move still sees.** `isBusy()` is true only once a guard has arrived at a busy step. So a gull hovering near Voronova while she walks the samovar down the steps can spot-check her and break off the errand. This is by design and consistent with the other distractions, but it can surprise a player.
- **The friend's wait holds up the end of File 1 by up to about 4.6 s, plus up to 8 s more** while the fish sits on the pot. Is that the right length?
- **The banner gives an alert rung (10 heat) but the sugar gives none.** That is because the sugar is never seen. Is that the right balance?

## Lead's note (8 December)

Merged on `lead/payoffs`. Type check, lint and all 736 unit tests pass on the merge. I read the logic and every new
line, and looked at all 22 pictures.

- **My changes.** The mackerel is half as big again (about 45 cm) and glints on the pot like the operation's own
  things, since an order points at it. Nothing else.
- **The three questions.** A guard on the move still sees: it stands, as for every other diversion. The friend's wait
  stands (four seconds at most for the operative's eyes, 4.6 s for the hand, eight more for the fish unless the gull
  takes it or leaves). The banner costs a rung and the sugar does not: it stands. A banner on a Marshal is an
  incident; a cook who has lost his sugar is a cook.
- **The pictures are stepped, not played.** On this renderer the game runs far below its own clock, so the radio in
  the pictures is stale (Mother's earlier line, a late "New order" flash). The lines themselves are tested by name.
  Nobody has played the four payoffs by hand at speed.
- **Left for later.** The fallen banner lies partly behind Voronova; a guard's speech bubble can sit under a toast
  (`sg_04`); the chase camera goes up into the canopy by the lectern (`s_04`, with the camera round, R-5); the sugar
  bowl is found by Mother's hint, not by eye.
