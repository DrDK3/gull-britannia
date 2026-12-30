# earshot: the town sounds of its places (O-130, for O-127)

Nobody building this can hear. Every figure says which measurement it is. The engine's own render is
`tools/measure-stage.cjs` on the built game; "worked out" is `tools/foley/places.ts levels`, on the tests' real town.

## What changed

- **`src/gull/game/tellers.ts`** (new, pure, seeded, on the file's clock). `TELLERS` is the list: where each sound is, how
  far it reaches, how often it comes, when, and what is seen beside it. `Tellers` adds the sounds that belong to things that
  happen: a man set down, the lieutenant's boots, the ferry's ramp and wheels, a van on the hill, the clock, the bugle.
  `SoundWatch` steps it, the driver plays it. No guard hears any of it, and nothing in the game reads it.
- **A place's sound has a place.** Each is one placed source, heard round the stage's corners like any other. It is whole
  to its recipe's `ref` (5 to 14 m for the small ones; the brief said about 5), eased out over the last two fifths of its
  reach, and silent past it.
- **One caller at a time.** Of the callers ahead (75 degrees either side of the way the gull goes) and further than 12 m,
  only the nearest speaks, once in 12 to 20 s, never within 3 s of another, never as the clock strikes. A caller within
  12 m is the place the gull is at and keeps its own time.
- **The lee** (`crowdBehind`, `soundscape.ts`). The murmur of the town is asked for past what stands between, on quays and
  yards by the water; streets are left alone. Nothing is pinned to the cove.
- **Callers give way** (`GIVES_WAY_TO`, `ASIDE_DB`, `fx/mix.ts`; the engine's `aside`): one rule, for the list's first six families.
- **`tell` is in `MUST_HEAR`**, at the level a guard gives it.
- **The hush.** While the red cloth is up (`Cove.warned`) nothing of the cove's sounds, and no caller, within 60 m, but his boots going away.
- The bench has `placeWalk`, `placeTable`, `placeAlone` and `stepsBack`, and `overBed` takes a way of listening.

## The sounds

All 20 are models written in `src/gull/app/sound/fx/defs/district.ts`: this project's own work, no licence owed. The crease
alone also has one of the desk's CC0 paper cuts under it, already credited. No package was installed and nothing was fetched.

| Sound | Where (e, n) | Reach | When |
| --- | --- | --- | --- |
| `draughtsman`, `draughtsman_take` | the board in Bayard's Cove | 40 m, caller | each move, 6 to 14 s; about one in five is a take, with a second click |
| `ticket_flutter` | the impound ticket on the dinghy | 12 m | over 4 knots |
| `cloth_snap` | the neighbour's line (−310, 37); the castle's flag (532, −641) | 25 m; 40 m | by the wind, none under 4 knots |
| `paper_crease` | the lieutenant in the fort's yard | 32 m, caller | five or six, then 6 to 11 s; only while he folds |
| `port_cluck` | the fort's five river gunports | 25 m | each on its own time; below 0.6 m of tide the old `drip` instead, 18 m |
| `slip_weed` | the foot of the Lower Ferry's slip (−293, 104) | 28 m | below 0.6 m of tide |
| `ferry_lip` (and the old `ramp`) | the slip's head (−287, 104) | 50 m (140 m) | when she lands: the ramp, then three lanes of cars |
| `change_down` | Newcomen Road's hill (−352, 180) | 70 m | a van or a bus going by |
| `bottle_crate` | the Cherub's door (−374, 262) | 34 m, caller | 9.00 to 18.00 |
| `rowlock` | the Boat Float (−317, 396) | 30 m, caller | not at low water; an oar shifting, since nobody rows there |
| `counter_stamp` | the booking office (−279, 371) | 26 m, caller | 7.00 to 20.00 |
| `clock_quarter`, `clock_hour` | St Saviour's tower (−412, 348), 24 m up | 400 m | see below |
| `bugle_far` | the College (−617, 985) | 420 m | seven hours of the day; it comes back off the fronts |
| `inn_door` | the Floating Bridge Inn (−266, 957) | 55 m, caller | opening hours |
| `market_patter` | the Pannier Market (−476, 404) | 60 m, caller | 8.00 to 16.00; no words |
| `shop_bell` | Foss Street (−446, 458) | 24 m, caller | 9.00 to 17.30 |
| `hand_mower` | a garden in Above Town (−430, 178) | 45 m | 9.00 to 19.30 |
| `bosun_pipe` | the cruiser (930, −1000) | 300 m, caller | 6.00 to 22.00 |
| the mill's overflow (the old `bed_stream`) | the head of Warfleet Creek (−20, −535) | 60 m | always |

Pitches are the score's: the quarters D and A, the hour a low D, the bugle in G, the pipe A to D, the shop bell D.

**The audit** (`npx tsx tools/foley/audit.ts <names>`): every sound has 4 to 10 takes, no two over 0.72 alike, true peak at
−2.9 dB or under, loudness within 0.6 dB of its figure. Two flags are left standing: `slip_weed` "harsh" (9 dB proud at
3.2 kHz: its small stones) and `counter_stamp` "dull". An ear should settle both. The takes are dealt from the engine's
bag, so none is heard twice running.

## St Saviour's clock

It strikes by the file's own day. Free flight and File 1 begin at 13.20, so in ten minutes of either it is heard **once**:
two ting-tangs as the tenth minute ends. No ten minutes that begin there hold more than three strokes (`tellers.test.ts`).
The most there can be is ten, at ten o'clock, in Files 6 and 9 if they are played that long.

Over the bed, the engine's render, 6 m over the roofs with nothing between:

| | 50 m | 150 m | 250 m |
| --- | --- | --- | --- |
| Quarter, loudness (LU) | +3.5 | +3.3 | +2.5 |
| Hour, loudness (LU) | +4.9 | +5.1 | +4.5 |
| Its best third of an octave (dB), quarter / hour | 16.5 / 14.6 | 14.8 / 14.0 | 13.4 / 14.9 |

Built as recommended: quarters, and the hour alone without four quarters before it. It is an ordinary world sound under the
jets' and the band's approved levels, which were not touched. Its level against a jet or the band was not measured side by side.

## The walk

`tools/foley/places.ts walk`, then `placeTable`, on speakers. The walk was begun at the one moment in fifty minutes that
meets the ferry and the lieutenant both, so a player will not meet all of it in one visit. "Over" is the sound's loudest
400 ms against the bed's loudness; "band" is the third of an octave it stands furthest out in, against the bed there, which
is nearer to how a click is heard.

| Place | Sounds | Distance | Over (LU) | Band (dB) |
| --- | --- | --- | --- | --- |
| 1. File 1's nest | none of these | | | |
| 2. Over the cabin | the wireless, as before; none of these | | | |
| 3. The ferry's slip | `ramp` | 17 m | −5.7 | +10.4 |
| | `ferry_lip` ×3 | 16 m | −4.7 | +4.0 |
| 4. The end of the cove's quay | `draughtsman` | 34 m | −15.5 | −1.3 |
| | `cloth_snap` | 15 m | −4.5 | +1.6 |
| 5. Beside the board | `draughtsman` | 4 m | +1.4 | +18.7 |
| | `ticket_flutter` | 5 m | −1.3 | +13.1 |
| | `cloth_snap` | 11 m | −2.5 | +7.9 |
| | `boot` ×44, going away | 22 m | −12.0 | −0.4 |
| 6. The fort's doorway | `boot` | 9 m | +1.5 | +13.3 |
| | `port_cluck` | 12 m | −4.8 | +5.7 |
| 7. The fort's yard | `paper_crease` ×11 | 7 m | +5.1 | +19.5 |
| | `port_cluck` ×9 | 7 m | +5.2 | +15.0 |

Callers' log: 27.1 s ramp, 39.7 click, 46.5 click, 107.8 boots, then creases from 149.4.

**What the table says against the design.** The first click, from 34 m, is under the bed: the board does not call from the
end of the quay, only from about 20 m. The ferry's wheels are weak beside her own engine. The order is the design's, but the
hush between the click and the boots lasts 53 s.

**At half its reach, with nothing between** (the brief asks about 6 dB), by band: ticket 9.9, washing 8.0, port 10.3, drip
13.4, crease 17.4, slip 5.8, crate 8.0, rowlock 7.8, stamp 11.2, inn 6.9, patter 15.9, shop bell 16.0, mower 5.1, castle's
flag 6.2, pipe 17.8, click 16.3, ramp 9.1, wheels 11.4, hill 11.0, bugle 13.9. By loudness most are between −4 and +3 LU.
So "6 dB over" is met by the band and **not** by loudness. A wall between takes up to 12 dB more.

**The lee**, worked out with the real street's people, off the town's murmur: beside the board 4.5 dB, the cove's end 4.4,
the ferry's slip 3.3, the fort's yard 12.9; the Embankment 0.6, the nest 0.4, the Boat Float none, and streets untouched
(the test holds all but the slip, the cove's end and the nest). The brief asked for about 6 in the cove. Forty of the street's people stand on that quay in plain sight,
and they are heard.

## What must be heard

`overBed`, the score in, best third of an octave over the scene (dB): speakers / telephone band / headphones.

| Cue | calm | street | watched3 | warning |
| --- | --- | --- | --- | --- |
| **tell** (new) | 9.8 / 11.9 / 11.2 | 7.5 / 8.0 / 8.7 | 5.1 / 6.9 / 5.3 | 8.8 / 10.4 / 9.1 |
| objective | 15.7 / 16.5 / 16.5 | 15.6 / 16.2 / 17.2 | 11.7 / 12.9 / 11.8 | 24.4 / 26.7 / 24.2 |
| tag | 13.3 / 14.3 / 13.2 | 14.7 / 15.0 / 15.5 | 6.0 / 8.0 / 6.2 | 20.5 / 21.3 / 20.6 |
| deliver | 11.0 / 12.0 / 11.4 | 12.8 / 13.4 / 14.3 | 7.1 / 9.5 / 7.2 | 17.1 / 18.1 / 17.0 |
| rung_up_1 | 26.8 / 28.4 / 27.6 | 27.1 / 27.7 / 28.7 | 24.9 / 27.3 / 25.2 | 30.6 / 33.7 / 30.9 |
| rung_up_2 | 17.6 / 18.1 / 17.6 | 24.7 / 25.3 / 26.3 | 13.1 / 15.5 / 13.4 | 31.2 / 34.4 / 31.6 |
| alert | 26.9 / 28.5 / 27.4 | 26.6 / 27.4 / 28.3 | 22.4 / 24.9 / 22.6 | 27.6 / 29.7 / 28.0 |
| whistle | 29.8 / 30.3 / 30.0 | 34.0 / 34.7 / 33.7 | 20.3 / 22.0 / 20.2 | 35.5 / 36.9 / 35.6 |
| oi | 19.5 / 21.4 / 20.2 | 19.9 / 20.6 / 20.7 | 14.7 / 17.9 / 14.6 | 23.3 / 24.8 / 23.0 |
| sam_siren | 20.3 / 22.8 / 20.3 | 22.1 / 24.3 / 22.6 | 13.3 / 15.7 / 13.6 | 23.3 / 24.8 / 23.3 |

`tell` is the weakest of them, 5 dB when the garrison is alarmed. Being in the list, it also has the score step back for it,
as `room.test.ts` asks of everything there: 4 dB for 0.6 s, the least of any cue. (I had missed that rule; CI found it.) That is
a small change in what the music does near a guard. `tell`'s row was measured again with it and is the same to 0.1 dB: this
measure sets the cue against the scene without it, so it does not show the music giving room. The old cues are where they were to a tenth of a dB on
speakers and the telephone band (there was no headphones baseline: `overBed` could not take it before).

**Giving way**: under `tell` the places' own share is at −2.9 dB after 0.20 s and −3.0 by 0.35 s, and coming back from 1.2 s
(`stepsBack`, the gain itself).

**The mix's states**: calm, carrying, watched3 and paused, measured alone in a fresh browser, equal the baseline to the
hundredth (−21.03, −21.05, −16.80, −34.06 LUFS). When all the states were run last in a browser that had already done four
long jobs, calm, carrying and watched3 read 0.6 to 1.1 LU lower with the same peaks, and so did the pause menu, which has
only music in it. I take that for the measuring; I did not find its cause.

## Cost

`measure-stage.cjs cost`, ms of rendering a second, the worst case, three runs each:

| | Before | After |
| --- | --- | --- |
| Speakers | 689, 729, 717 (711) | 762, 766, 755 (761): +7.0% |
| Headphones | 726, 743, 729 (733) | 794, 789, 805 (796): +8.6% |

Under the tenth allowed, but not by much, and in all three runs. The worst case plays none of the new sounds and the graph
has one gain node more, so I expected less; other agents were using the machine and I cannot say how much of it is theirs.
The voice and bed caps are as they were. Nothing is made before the first gesture, and each new sound only when the gull is near.

## Checks

Type check and lint exit 0. Run singly on the merge with `lead/b10`, each exit 0: `tellers` 17 (new), `cove` 13, `sound` 37,
`soundPlaces` 4, `foley` 14, `audioLedger` 7, `stage` 20, `stagePlaces` 9, `wildlifeCalls` 13, `music67` 14, `story` 16,
`text` 7, `playbill` 5, `room` 3: 179 tests. The `sound` browser suite here: 40 of 40, exit 0 (before the score's step back for
`tell`). The full `npm test` was left to CI. `sound.test.ts`'s list of long far sounds was widened
by three (the clock's two and the bugle).

The reel: `/tmp/claude-0/s/115872963749/scratchpad/agents/earshot/reel/` (not committed): the walk in 86 s, cut in four
places, the walk uncut, and each of the 20 sounds alone, three takes 5 m off (the clock, the bugle and the pipe at 30 m).

## Left

Not made, for want of anything seen beside them or of time: a mallet and a kettle from the slip to the cove, the sentry's
tune, a sash window, a cellar flap, a sewing machine, the bank's door and cups, a tap left running, the butcher's shutter,
the cruiser's ventilators. Places are estimates from the map: the inn's door, the mower's garden, the mill's overflow. The
licensing hours are a custom assumed. The lieutenant comes out without a sound, which is a strict reading of the hush.

## For the owner (built as recommended, open)

- **D668** How often the clock strikes: quarters, and the hour alone. The other choice is the hour only.
- **D669** Whether callers can be turned off: no setting now. They are under the effects volume.
- **D670** How far the cove's lee goes: 4.5 dB, with its own people heard. A full 6 wants fewer people on that quay.
- **D671** Whether the board should call from the end of the quay (it would have to be some 6 dB louder, and is a small sound).
- **D672** Whether 53 s of hush in the cove is right now that there is something to miss.
- **D673** Whether the score should give way to `tell` at all, since a man turns at every post.

## Handoffs

- `src/gull/game/cove.ts`: a turn at the board is 6 to 14 s, not 9; the board's own `tap` is gone; `moves`, `took`, `boardAt`, `nextMove`, `goingBack` are read by `tellers.ts`.
- `src/gull/app/sound/stage/room.ts`: the score's step back for `tell`.
- `defs/machines.ts`: `stickSlip` exported. `tools/measure-stage.cjs`: an argument `"@file.json"` is that file's contents.

No command was refused.

## For CLAUDE.md

> **What a place says of itself is a list, and one caller speaks at a time.** `TELLERS` (`src/gull/game/tellers.ts`) has
> each place's own sound: where, how far, how often, when, and what is seen beside it. `calls` makes it a caller: of those
> ahead and over 12 m off only the nearest speaks, once in 12 to 20 s, never within 3 s of another nor over St Saviour's
> clock. It is on the file's seed and clock, no guard hears it, and nothing in the game may read it. While the cove's red
> cloth is up (`Cove.warned`) nothing within 60 m may sound but the lieutenant's boots: the missing click is the cue. A new
> place's sound is a line there, a model in `fx/defs/district.ts` and a recipe; set its level with
> `tools/foley/places.ts half` and the bench's `placeTable`, by the band and not by loudness. They step back 3 dB for
> what matters (`GIVES_WAY_TO`, `fx/mix.ts`): a new cue a player acts on is named there and in `MUST_HEAR`. The town's
> murmur is asked for past what stands between, by the water only (`crowdBehind`). `tests/gull/tellers.test.ts`.
