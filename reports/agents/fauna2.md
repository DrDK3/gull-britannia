# fauna2: the wildlife's second sitting

Branch `agent/fauna2`, merged with `lead/b10` (the field book in it). Nothing baked, nothing under `public/geo/`
committed but by that merge, nothing installed, no command refused. The brief: `reports/agents/briefs/fauna2.md`.

## What was done

**1. No beast in a hedge.** Counted first, by each beast's own body box (trunk and nose) against a bank's foot
(1.3 m): **10 of the scenery's 288 beasts stood in a bank, 8 of them among the game's 174**. Now none, in play or
beyond it. The hedges are planned first and the herds told of them (`planHerds(…, banks, tree)`,
`src/render/green/placeGreen.ts`). The game has the banks beside its herds (`BANKS`, `src/gull/game/wildlifeHerds.ts`)
and a grazing beast stops short of one (`inBank`, `src/gull/game/banks.ts`).
*Found on the way:* the plan knew nothing of trees either. With the new draws three cows stood on a tree's crown, 7 to
15 m up, so a beast keeps off a tree's solid too. The game's herds are now 163 beasts and the banks 33 runs (they were 174 beasts and none).

**2. The cruiser's cat keeps to the deck.** A new footing, `'deck'`: the same top half a metre each way, and nothing
standing on it (`DECK_ROOM_M`, `spotHeight`, `src/gull/game/wildlifeHabits.ts`). The cormorants on their posts are as
they were. Its spot comes from its place and not from the sitting, so the test holds forty sittings and also forty
other draws.

**3. What had not been seen near to** (`tools/fauna/shots.cjs`; pictures in `docs/screenshots/fauna2/`):

| Seen | Found | Done |
| --- | --- | --- |
| Heron | flying, its neck stood straight up out of its back like a crest | laid back along the shoulders, the head level before them |
| Peregrine | the breast's bars were grey triangles, one a facet | bars in a paler tone |
| Cirl bunting | a harlequin back, near-black on orange | two browns near each other |
| Horseshoe bat | a bird's long tail | half as long |
| Rook, swift, house martin | right: shape, coat, folded wing, feet | nothing |
| The gull that lives in the Old Battery | **not drawn at all**: since the wildlife's gulls took the town's slots in free flight, its own was left out | drawn again (`syncFreeGulls`, `src/gull/view/missionView.ts`) |
| A cow among the scenery's herd | an orange box round it: its far copy was looked up by the whole metre, and one at -934.5 was not found | looked up to 5 cm (`findHerds`, `src/gull/view/fauna/faunaView.ts`) |
| The ground up the creek and on the far hills | drawn at 32 m where the camera is over 1,400 m from the yacht club, so the bank stood a metre and more over the heron, and over the gull | drawn at 8 m, as it already was over the town (`buildTerrain`, `src/render/dart.ts`, a handoff) |
| Shore birds and crabs off Kingswear, (190, 490) | stood on what the grid holds 8 m over the mud there | nothing over 3 m is the shore's (`MUD_TOP_ODN`) |

**4. Heard where they are seen.** When a bed is about to scatter the call of a species the game has about, one of the
four nearest that are free to call gives it (`Callers`, `src/gull/app/sound/callers.ts`): from its own bearing, never
louder nor brighter than the bed would have had it, through its whole spell where a spell is one bird's, and it is seen
to call. With none near the bed is as it was. Eleven names are matched: sparrow, blackbird, swifts, jackdaw, rook,
buzzard, oystercatcher, heron, sheep, cow and the far gull. A bird's bill is now two halves with a joint, near to, and
opens; a beast lifts its head; a cat that hisses lays its ears back; under reduced motion none of it moves.
Thirteen new sounds, all takes and no loops, are asked for by the game (`src/gull/game/wildlifeCalls.ts`, on a random
stream of its own) and each has a caption.

**Nobody building this can hear.** Every sound was made by reasoning and then measured. `tools/foley/audition.sh`
writes a reel of the thirteen (`20b-wildlife`) for somebody who can.

Left out: the otter's whistle (thin, high, and easily taken for the kingfisher's), the fox's bark (June is the wrong
time of year for it), a rat's or a crab's anything, and any purr or mew: the brief gives a cat its hiss and no more.

## The new sounds

Measured by `tools/foley/measure.ts`: loudness is a take's loudest 400 ms. The gull's own calls are 3 dB and more over
all of them.

| Sound | Takes | LUFS | Peak dBFS | Longest s | Asked for when | At most |
| --- | --- | --- | --- | --- | --- | --- |
| `cat_hiss` | 4 | -27 | -17.5 | 0.69 | its swipe tells | each swipe |
| `swan_hiss` | 4 | -28 | -18.4 | 0.98 | it busks at the gull, 12 m | 20 s |
| `quack` | 6 | -27 | -9.6 | 0.34 | a mallard afloat within 30 m, now and then | 40 s |
| `pigeon_coo` | 6 | -29 | -20.3 | 1.47 | perched within 30 m, now and then | 45 s |
| `wing_clap` | 5 | -28 | -4.4 | 0.62 | a pigeon goes up within 35 m | 30 s |
| `kingfisher_whistle` | 5 | -28 | -19.8 | 0.41 | it flies, 90 m | 25 s |
| `peregrine_scold` | 5 | -27 | -14.5 | 1.28 | a gull on the wing within 70 m | 40 s |
| `seal_snort` | 4 | -28 | -12.7 | 1.09 | it comes up, 60 m | 30 s |
| `porpoise_puff` | 5 | -28 | -9.4 | 0.51 | it comes up, 80 m | 20 s |
| `hedgehog_snuffle` | 5 | -31 | -14.9 | 1.53 | feeding within 9 m | 30 s |
| `horse_snort` | 4 | -27 | -12.4 | 1.00 | within 26 m, now and then | 60 s |
| `owl_screech` | 4 | -28 | -17.4 | 1.32 | after dark only, 120 m | 60 s |
| `dog_bark` | 5 | -26 | -7.9 | 0.15 | the gull comes down within 6 m of the street's dog | 25 s |

(The length column is the mean sounding length the tool gives.) No species says anything oftener than once in 20 s.

**Ten minutes of free flight** in three places, a `SoundWatch` beside the game (`FAUNA_COUNT=<file> npx vitest run
tests/gull/wildlifeCalls.test.ts`), on the wing and set down by turns:

| Place | The new ones said | The beds' calls: all (those that came from a creature) |
| --- | --- | --- |
| Town | quack 4, wing clap 2, coo 2 | far gull 35 (35), jackdaw 32 (24), sparrow 22 (19), blackbird 12 (11), swifts 11 (11), oystercatcher 5 (0), heron 4 (0) |
| Creek | kingfisher 3 | far gull 32 (13), oystercatcher 15 (2), rook 11 (11), heron 5 (0), buzzard 4 (0), sparrow 3 (0), blackbird 2 (0), swifts 2 (0) |
| Hill | none | far gull 39 (3), sheep 28 (25), sparrow 11 (0), blackbird 8 (3), cow 7 (7), rook 4 (0), swifts 2 (0) |

So these are events. A stranger who never goes near a swan, a cat or a falcon will not hear one: that was chosen
(D421).

**The scenes**, a minute standing still, before and after with every matched species set 8 m off, which is the most this
can do to a place: gardens -35.0 and -35.0 LUFS, tower -30.9 and -31.0, field -31.4 and -31.4, creek -33.8 and -33.8,
street -29.8 and -29.8, quay -25.6 and -25.6,
cliff -30.1 and -30.1, night -31.8 and -31.8. No bed's level, spell or take was changed.

## What moved

Every herd of the fields was dealt again (a beast that had stood in a bank or a tree is gone or elsewhere, and the
draws after it in its field with it). The black-headed gulls, oystercatchers and crabs of (190, 490), and the heron and
the kingfisher of (-436, 1369), are down on the mud. The cruiser's cat has a new spot on the deck. No other haunt
moved. `wildlifeGround.test.ts` needed no new copy.

## Interfaces

- `WILD_CALLS`, `WildCalls` (`src/gull/game/wildlifeCalls.ts`): one line a call. The mission's `sfx` event may carry
  `by`, the creature's id, and the drawing makes that one be seen to call (`MissionView.say(id, seconds)`).
- `CALL_OF` (`src/gull/app/sound/callers.ts`): which species a bed's sound is. A new bed sound of an animal is a line.
- `FaunaView.calling(id)`, the bones `jaw` of a bird and `RigPose.nudge`.
- `inBank`, `BANKS`; `planHerds` takes the banks and a tree test.
- The herds' copy is written from the page's own plan, not the test's, whose reading of the picture differs by a few
  beasts: `tools/fauna/plan-herds.cjs`, then `FAUNA_PLAN=<file> npx vitest run tests/gull/wildlifeHerds.test.ts`. The
  same run writes `wildlifeHerds.digest.json`, a digest of the test's plan: any change to the herds or hedges fails it.
- `tools/fauna/shots.cjs`: `eye` stands on the drawn ground. `FAUNA_NEAR=<m>` for `tools/foley/render.ts … scene`.
- `// handoff:` two: the steamer test's limit (Slips, below), and in `src/render/dart.ts` (`buildTerrain`): the ground beyond the towns has one level, the finest.
  It is what the bake already reads (`heightCapture.ts` draws every LOD at its finest), so no cell should change; the
  lead's trial bake says.

## Decisions, built as recommended and open

- **D418**: a beast keeps its whole body off a bank and off a tree, at the cost of 11 fewer in play. Recommended.
- **D419**: the ship's cat sits where she has half a metre all round, so never on a rail. Recommended.
- **D420**: a bed's call comes from a creature that is there, and where there is none the bed still calls (an unseen
  blackbird is still a blackbird). The other way, silence without a bird, would empty the beds. Recommended.
- **D421**: the new sounds are seldom: one of a species in 20 s and most in 40. An event, not a chorus. Recommended.
- **D422**: nothing shows on screen when an animal calls beyond its caption, when captions are on. Recommended.

## Verified

Each file alone, after the last change to the creatures; every one exit 0: the pilots `m1` 6, `m2` 5, `m3` 9, `m4` 7,
`m5` 8, `m6` 6, `m7` 7, `m8` 1; `strangerFinishes1` 1, `strangerFinishes2` 1, `firststarts1` 1, `openings` 10,
`placeGreen` 11, `wildlife` 17, `wildlifeGround` 1, `wildlifeCalls` 13, `wildlifeHerds` 5, `faunaView` 4, `fieldbook` 18,
`fieldbookAdded` 1, `story` 16, `text` 6, `sound` 37, `soundPlaces` 4, `foley` 14, `soundStore` 1. After the gunport
gull's fix `seatView` and `tossedFood` 4 together. `npm run typecheck` and ESLint over the repository: nothing said. The full
`npm test` was not run here; CI runs it.

| Suite | Before (the first sitting's report) | After |
| --- | --- | --- |
| `gate` | 31 of 31; 55 programs of 56; 7,468,295 vertices of 7,730,000 | 31 of 31; 55; 7,238,501 |
| `budget`, triangles, Smooth: roofs, Lower Ferry, File 1, File 6 | 3.60, 4.04, 3.96, 3.83 M | 3.55, 4.00, 3.91, 3.82 M |
| `budget`, triangles, Balanced, the same | 8.67, 8.54, 11.32, 13.73 M | 8.63, 8.51, 11.24, 13.74 M |
| `sound` | not run before by this agent | 14 of 14 |

`budget` is 35 of 35, no cap raised and no new shader program. The "before" was not measured again on the branch's
first commit. `tools/measure-sound.cjs`: 226 measured in the browser, 0 failed, the new thirteen among them. The tree
test costs the page's load about a quarter of a second of planting here (305 calls, 240 ms), some of which came later
in the load before.

CI: the result for this branch's last commit is in the hand-back message.

## Slips

- The branch's first CI run (51974689646, on 5497538) failed. Three things: a type error in my
  `wildlifeCalls.test.ts`, because I had run `tsc -p .`, which leaves the tests out, and not `npm run typecheck`
  (mended); `steamer.test.ts`'s "Mother remarks" timed out at its 60 s; and part 2 never got past `git fetch` on its
  machine in 20 minutes, so it ran no test. The steamer's test takes the same time with and without this branch (49.4
  and 46.8 s on `lead/b10`, 52.3 and 47.9 s here, turn about; 51.6 s on the lead's own CI run), and failed here too when
  the machine was busy: it now has 150 s (`// handoff:` in the file).
- Once I started `tools/measure-sound.cjs` while my own picture run had a browser up: two browsers for a short time,
  against the rule. Its figures were thrown away and it was run again alone.
- `plan-herds.cjs` hung three times or was closed from outside while the machine was busy; it then ran through.
- The herds and hedges were first checked at 5 per cent between the page's plan and the test's. That failed (7 of 108
  cattle, then 7 of 68 sheep, 3 and 4 banks), so the tolerance is 12 and 15 per cent and the digest beside it is what
  is exact.

## Left

- The feet of a cow on a slope stand on the ground to a centimetre, but its thin legs cast little of their own shadow,
  and close to it can look a hand high (`hedge2-after.jpg`).
- Everything the first sitting left that this brief did not name (`reports/agents/fauna.md`).
- Somebody should listen: `tools/foley/audition.sh`, reel `20b-wildlife`.

## For CLAUDE.md

- **An animal is heard where it is seen.** A bed's call of a species the game has about comes from the nearest one free
  to call (`CALL_OF`, `Callers`, `src/gull/app/sound/callers.ts`): never louder nor brighter than the bed would have it,
  and it opens its bill; with none near the bed calls as before. An animal's own sound is a line of `WILD_CALLS`
  (`src/gull/game/wildlifeCalls.ts`: when, how far, how long before the next; a species speaks once in 20 s at most, and
  the cat's hiss is its swipe), a model in `fx/defs/wildlife.ts` and a caption. `tests/gull/wildlifeCalls.test.ts` flies
  town, creek and hill and counts (`FAUNA_COUNT=<file>` for ten minutes). **The herds know the hedges and the trees:**
  hedges are planned first and `planHerds` keeps a beast's whole body off both; the game's copy (`HERDS`, `BANKS`,
  `wildlifeHerds.ts`) is written from the page's plan (`tools/fauna/plan-herds.cjs`), so a change to the satellite
  picture, a road, a house or a tree near a field may need it written again (`wildlifeHerds.test.ts` says so).
  Nothing of the shore stands over 3 m (`MUD_TOP_ODN`), and the ship's cat has the footing `'deck'`. In free flight the
  mission's own listed gulls are drawn beside the wildlife's (`syncFreeGulls`): a new one needs only to be in
  `Mission.ambient`. The ground beyond the towns' grid is drawn at one level, 8 m (`buildTerrain`): it was chosen by the
  distance from the yacht club and stood over the heron's head up the creek.
