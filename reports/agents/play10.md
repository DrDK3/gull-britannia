# Agent `play10`: the tenth review's play

Brief: `reports/agents/briefs/play10.md`. Branch `agent/play10`, from `lead/b10` 9d2a084, `origin/main` cef964e merged
in. No scenery, no ground, no bake, no dependency.

| Item | State |
| --- | --- |
| 1. File 1's second sitting ends, and the prompt is true (B-23) | **Built** |
| 2. File 3's first sitting has a middle (B-5) | **Built** |
| 3. File 5's second sitting flies the river three times (B-9) | **Built** |
| 4. File 6's two long stands (B-19) | **Built**; start 8919 explained, not mended |
| 5. The staff car (B-25) | **Built**: the words |
| Extra, from the lead: titles keep their capitals | **Built** |

## 1. What changed, and what a player sees

**File 1, second sitting.** The review's two pilots had not met a file that would not end: on 16838 and 103947 both
papers were in and the pasty, which is an order and not optional, had been missed (264 and 273 s). The pilot tries again
now, and the screen says so: both papers are in, lunch is still an order. Start 127704 stood 502 s because the dispatch
was out of the beak and the prompt still said to flee. What lies there is now named once nobody is looking, and the way
to it while somebody is. A {flap} held since before a landing takes off again after a second (`HELD_FLAP_S`): the gull
had stood on a roof with the key down.

**File 3, first sitting.** Lt Voronova's list from the air; then the ledge under the Embankment wall while the tower's
glass is on the Boat Float; then the Dorothy May and the call. With the tin it is round by the north and out over the
river, and the ledge again, where the tin is opened, gone through (three layers, a press each) and shut. The photograph
is at the bottom of it, and Mother's line about it is said there. The nest will not have the tin before that. Then the
glass, or Borovsky with his net on the rail above, is waited out, and it is home. The second sitting's stop there is the
shine, in its own words, as before.

**File 5, second sitting.** Mr Tozer's pasty is on the ferry's starboard paddle box. With the first button gone in the
first minute the marker is Mrs Pascoe's at once: down and back is what mid-river is waited for with. Then the wheel,
the circle, and the post off the dog aboard. A slower player has the wheel first and the second lunch at Borovsky's gate,
as before. Krull's eight seconds and Kulik's net are untouched. Three lengths of the river.

**File 6.** After 30 s under the gale's prompt it says to put a row of roofs between you and the wind (measured: less
wind and more way at 3 m than at 25). Start 48514 did not hang over the pot. The gull watched the chain from the rocks
under the Old Battery, flew at the pot, in at a gunport, and beat against the brick of the middle casemate. In there, or
low under that face, the prompt and the marker are now the way out, or over. Far from the pot the ring's order says where
she lies.

**Start 8919, explained.** The key is lost at 577 s because the gull is never down beside Mrs Wimbush: from 208 to 381 s
the gale's prompt ("fly low") and "Hold {land} at the marker" change places every few seconds near the Harbour Office
roof, so the {signal} that sends her by the moon side comes at 539 s, after the light has had her at 512. On the others
it comes at 381. In the backlog.

**The staff car.** Pushed to the slip by No. 4 Section, engine not used, and there it stays: the briefing, Mother, the
soldiers' lines, the record's 06.31 and its instruction from the car, both sittings.

**Titles.** "Snatch Annex A", "Set down Annex A"; ordinary names stay lower case (`bareName`, `mission.ts`).

## 2. Twenty starts, beside the review's

In seconds; the median in brackets. Stranger and pilot as the review flew them (its own runner).

| File | Stranger, review | Stranger, now | Pilot, review | Pilot, now | Longest one prompt, review, now |
| --- | --- | --- | --- | --- | --- |
| 1, second | 18/20, 169 to 264 (171) | 19/20, 169 to 223 (170) | 18/20 (248) | 20/20, 243 to 281 (248) | 27 s, once 502; 33 s, once 28 on the start that is lost |
| 3 | 20/20, 51 to 56 (56) | 20/20, 116 to 139 (119) | 20/20 (73) | 20/20, 92 to 97 (95) | 14 s; 20 s |
| 5, second | 20/20, 472 to 481 (477) | 20/20, 357 to 359 (358) | 20/20 (549) | 20/20, 374 to 387 (376) | 64 s; 57 s |
| 6 | 18/20, 650 to 676 (668) | 19/20, 657 to 679 (668) | 20/20 (636) | 20/20, 631 to 645 (636) | 58 to 209 s; 120 s, and 158 on 8919 |

File 3's target was two to three minutes: the stranger is at the foot of it, and the pilot, which never hesitates, is
under it. File 5's second sitting is not down to the first's 288 s. File 1's lost start is 111866, caught twice at
the watched table. The pilot's File 5 is seen every time (three
times a flight, B, Hooligan; it was A, Shadow at the gate): it takes the film in front of the whole party. The literal
stranger, who goes at once, is seen by nobody. That is the quick way's price (D247). In File 6 the gale's stand is now two lines, and the second can still stand two minutes: it is a
kilometre into the wind.

## 3. Interfaces

`Mission3.counted`, `needsCount()`, `frontStage()`, `M3_FIRST`; `LUNCH_BY` (`m5coat.ts`); `Mission6.batteryWay()`,
`GALE_MORE_S`; `Mission1.strayItem`; `HELD_FLAP_S` (`gull.ts`); `bareName` (`mission.ts`). A test that hands File 3's tin
over sets `m.counted = true`. New tests: `stray1`, `middle3`, `gale6`; `secondStarts5` flies the long way too.

## 4. How it was verified

`npm run typecheck`'s two projects and ESLint on `src/gull` and `tests/gull`: exit 0; `npm run build`: exit 0. Unit tests,
one file at a time, each exit 0, every one after the last change to the file it covers:

- File 1: `stray1` 4, `secondStarts1` 2, `strangerFinishes1` 1, `m1take` 4, `m1pilot` 6.
- File 3: `middle3` 4, `m3` 28, `planprompt34` 15, `wayhome3` 4 (twenty starts), `m3putback` 3, `secondStarts3` 2,
  `strangerFinishes34` 2, `carried` 7, `delivery` 6, `camera` 27, `lastwords` 4.
- File 5: `m5` 31, `m5pilot` 8, `secondStarts5` 4, `strangerFinishes5` 1, `setPiecesView` 8, `keptcolour` 8.
- File 6: `gale6` 6, `m6` 32, `m6pilot` 6, `m6end` 4.
- All files: `openings` 10, `second` 19, `turns` 7, `tails` 3, `medals` 17, `narrator` 13, `story` 16, `text` 6, `m4` 25,
  `flightstyle` 16, `filesFeet` 10, `photographs` 24, `standeasy` 5, `stealth` 32, `permits` 7, `samWake` 13, `awards` 14,
  `analytics` 8, `campaign` 18, `incident` 6, `sound` 37, `landhold` 10, `herringgull` 11, `coach` 13.

After the last merge of `main` (cef964e): type check, lint and build 0; `secondStarts5`, `m3`, `middle3`, `wayhome3`,
`gale6`, `m6end`, `second` again, each exit 0. The twenty starts were flown before that merge.

The browser suites and the whole of `npm test` were not run here; `tests/e2e/missions.e2e.cjs` has File 3's new step in
it and has not been run (another agent's browser was never idle for long enough): CI has it first. Pictures, on Balanced at 960×540: `docs/screenshots/play10/`.

## 5. Handoffs

None. `gull.ts`, `mission.ts` and `coach.ts` are shared by every file and are inside the brief's ground.

## 6. What is left

Start 8919's two prompts; File 1's 111866; the opened tin has no drawing (the papers are in the words), and the tin is
hard to see in the beak from behind on the ledge. A picture on the Performance preset was not taken.

The commits carry the session's own attribution line, not the one the round's rules name.

## 7. For the owner

- D246: shall File 3's nest go on refusing a tin nobody has looked in? *Recommended: yes.*
- D247: may a quick player take File 5's film aboard, before Borovsky's gate? It is quicker, and easier to be seen at. *Recommended: yes.*
- D248: are words and a marker enough to get a gull out of the Old Battery? *Recommended: yes.*
- D249: shall the staff car stay ashore? *Recommended: yes.*
