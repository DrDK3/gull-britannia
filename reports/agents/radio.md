# The radio's order, pile-ups and silences (the lead, 15 December 2026)

The sixth review's small story findings: W-10, W-11, W-12, W-13 and W-19. Branch `lead/radio`.

## What was wrong

Recorded with the literal stranger and the narrator beside it (`tests/gull/stranger.ts`, seed 1000), every line as the
mission said it and as the radio put it on the air:

| File | Before | After |
| --- | --- | --- |
| 2 | The sheet 3.0 s after the Order was aboard, over Mother's two lines; 1 of 16 colour lines heard | Mother's line 0 s, her verdict 8 s, Old Nelson 14 s, Mrs Wimbush 17 s, the Padre 21 s, the sheet about 28 s after |
| 3 | After the tin was home (21.0 s): "That's him", "Home, Scrumpy", the tower's man, the ring, the wall, then the turn, then the skipper's name | "Received." 23.9 s, "His name is Reuben Tozer" 44.1 s, the list 48.7 s, the sheet 60.6 s; no set-up line after the tin |
| 4 | The sheet 53.5 s after the wheel, 37 s of it silent; Mother on Borovsky's leave before the Marshal had set off; 1 of 5 colour lines heard | The sheet 32.6 s after; "Received." 3 s, the Marshal's question relayed 18 s, the leave 24.5 s; the sergeant-major and Borovsky's introduction heard in the quiet before |
| 5 | 118 s of silence on the crossing; 1 of 8 colour lines heard; Comrade Coco's history (O-35) never | Coco's history at 31.6 s, straight after her name; a line every 15 to 20 s until 111 s; the longest silence before the exchange 37 s; Krull's remark relayed on the way home |

The cause behind the silences was one rule meeting another. Colour thrown at a busy radio is dropped after 15 s
(`COLOUR_STALE_S`), and a file throws its scene-setting at its opening, which is always busy. And colour is never said
over a lesson's prompt, and File 5's "Wait on her until mid-river" is a lesson's prompt that stands for two minutes.

## What changed

- **A line with a `moot` test waits in the mission until it will be read** (`MOOT_LEAD_S`, `Mission.say`,
  `releaseHeld`): on the radio's queue it cannot be taken back. File 3's set-up beats have such tests
  (`Mission3.mootFor`).
- **A turn may wait for its moment** (`Mission.sayTurn(play, ready)`): File 3's list waits for the skipper's name
  (`M3Watch.named`).
- **File 2 flies home** (`LAP`, `Mission2.tickLap`; D71): three new lines for the Wing (`m2.home`), each said when the
  radio has read the last; every guard off duty from the delivery, so the sheet cannot change.
- **Scene-setting keeps** (`aside` in `src/gull/game/story/types.ts`; `Mission.sayKept`, `sayStory`, `KEPT`,
  `keptOpen`; D72): fifteen lines in Files 2 to 5. One into a quiet radio, the next 12 s after it has been read; none
  to a hunted gull, in a file's lessons, under a lesson's prompt (`Mission.lessonShowing`, set by the coach), in a
  clock's last 30 s or once the file's thing is home; a line that follows a radio line of its own beat goes first.
- **A lesson that is only a wait lets colour over it** (`Lesson.idle`, `CoachPrompt.idle`, `PromptView.idle`;
  `MessageBus.colourMay`): File 5's `circle` lesson until mid-river.
- **Mother relays what the gull cannot read** (D73): `m4.relay`, `m4.leave` (split from `m4.delivered`) and
  `m5.krull_told`, said to a gull aboard or more than 55 m off.
- **File 4's ending** (`MARSHAL`, `PIECE_TIME` 17, `LAST_WORDS_S`): the Marshal comes on from the jetty, 8 m short of
  the plank, when the wheel is home before he has set off; the sheet waits for the last line to be read.
- **File 1's landing lesson, for a gull under the roof** (W-19; `LAND_CLIMB`, `LAND_CLIMB_S`, `climbFirst` in
  `src/gull/game/coach.ts`): `{land}` never climbs, and a gull that came down short of the station's roof was told to
  hold it from the Embankment, sank, was told to take off, and so on. One that has been down with the lesson up and is
  under the roof is told "The roof is above you. Hold {flap} to climb over it." for the first six seconds of each
  flight, then to look and land. A literal player put down at 36 places 6, 10 and 14 m round the roof: 31 reached it in
  30 s before (five looped, with twelve take-offs each), 35 within 8 s now. A lesson's `text` and `nudge` may now read
  the coach's senses (`CoachSense.downs`, `aloft`).

## How it was verified

- `npm run typecheck` and `npm run lint`: clean.
- `npm test` on the branch before the landing lesson went in: 187 of 188 files, 1,654 of 1,656 tests; the two that
  failed (`stealth.test.ts`) waited 8 s for File 2's sheet, which now comes after the flight home, and wait 50 s now.
  After it: the coach's four files, File 1's tests, `firststarts1`, `firststarts2`, `openings`, `strangerFinishes1`,
  `stealth`, `landlesson`, `keptcolour`, `lastwords`, File 5's tests: all pass. The whole suite again on CI.
- `tests/gull/keptcolour.test.ts` (8 tests): the kept queue's rules; the bus says colour over an idle lesson and over
  no other; File 5 by the literal stranger (Coco's line the first colour on the air, within 4 s of her name; every
  aside once, before the exchange; no silence over 45 s before it; Krull's relay after the film; nothing after the
  delivery); File 4 on two starts (received, relay, leave, in that order; the sheet within 40 s of the wheel; no
  silence over 10 s; the Marshal's walk under 20 s).
- `tests/gull/lastwords.test.ts`: Files 2 and 3 after the thing is home.
- `tests/gull/landlesson.test.ts` (3 tests): the first approach as before; six places down by the station, each on
  the roof within 15 s; the climb gives way after `LAND_CLIMB_S` in the air.
- Pictures, 960 by 540: File 5's deck with "She was in the Woofen SS…" on the radio over "Wait on her until
  mid-river"; File 4's Marshal on the jetty 8 m short of the plank, and at her hatch with the leave line on the radio.

## Interfaces others need

- Write scene-setting as `aside('mother', '…')`; write a remark on the moment as `say(…, 'flavour')`.
- Say story lines through `Mission.sayLine` or a file's `beat()`; both go through `sayStory`.
- A file with a thing to bring home overrides `keptOpen()`.
- A lesson whose prompt is a wait gives `idle`.

## What is left

- Files 1, 6 and 7 have no `aside` lines yet: File 1's lessons and File 6's night were tuned line by line.
- File 2's chatter as the Wing drops is still dropped by a full radio (it is on the moment).
- File 5's flight home with the film has a minute with nothing said after Krull's remark.
- The file-length questions (D38, D47, D55) are as they were: nothing here pads a file.
- W-19: a gull standing on the station's canopy against the wall, its look held on the roof, still does not get up
  (it did not before); and on one start in twenty (seed 24757) the review's trackpad stranger is tumbling about
  Bayard's Cove with the dispatch at 200 s, which is another fault and has not been looked into.
