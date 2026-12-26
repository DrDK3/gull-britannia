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
15 m up, so a beast keeps off a tree's solid too. The game's herds are now HERDCOUNT beasts.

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
GUNPORTROW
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

COUNTTABLE

So these are events. A stranger who never goes near a swan, a cat or a falcon will not hear one: that was chosen
(D421). 

**The scenes**, a minute standing still, before and after with every matched species set 8 m off, which is the most this
can do to a place: gardens -35.0 and -35.0 LUFS, tower -30.9 and -31.0, field -31.4 and -31.4, creek -33.8 and -33.8,
street -29.8 and -29.8, quay -25.6 and -25.6, cliff -30.1 and -30.1. No bed's level, spell or take was changed.
