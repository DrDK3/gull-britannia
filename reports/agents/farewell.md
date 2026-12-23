# farewell: Mother is seen to go (23 December)

Brief: `reports/agents/briefs/farewell.md` (W-4). Branch `agent/farewell`. No scenery, ground, sound or bake.

**At 22.45 a print comes up of the last ferry leaving, with Mother at the stern rail and her suitcase in her hand,
wherever the gull is. The debrief keeps the same print.**

## 1. The figures before

Twenty starts of the pilot and twenty of the literal stranger (`REVIEW_SEEDS`). The pilot failed to hand the warrant
over on 3 of its 20 (88109, 56433, 72271), before this change, so 37 flights had it delivered.

| Flights with the warrant delivered | 22.45 less 45 s | 22.45 | 22.45 plus 20 s |
| --- | --- | --- | --- |
| Pilot (17): metres from the ferry | 1,308 | 1,279 to 1,326 | 1,164 to 1,171 |
| Pilot: how | all perched | all flying | 15 perched, 2 landing |
| Pilot: clear line to the ferry | 0 of 17 | 0 of 17 | 0 of 17 |
| Stranger (20): metres from the ferry | 1,212 to 1,348 | 1,316 to 1,491 | 1,183 to 1,381 |
| Stranger: how | 3 on foot, 1 perched, 16 flying or landing | 19 flying, 1 on foot | all flying |
| Stranger: clear line to the ferry | 10 of 20 | 0 of 20 | 0 of 20 |

- Mother's portrait fell due before 22.45 on all 37 flights and was **shown on none**. A print waited for "no alert", and
  File 6 stands at "searching" all night, so no print had ever come up in this file.
- On the ferry she stood inside the saloon, so nobody could have seen her. By their heights, the standing passengers' heads
  were through its roof.

## 2. What was decided

- **D171: a posed print, and nothing in the world.** With no line to the ferry at 22.45 on any flight, a lamp or a wave
  would be seen by nobody. The print is a picture of 22.45 taken at the Ready gate: the view stands the ferry and her
  people where they will be for that one draw, then puts them back. If the gate was too short, it is taken when due.
- **D172: the broadcast first, then the print.** If both fall due together the player reads the broadcast whole, then
  sees the print. A gull still flying gets the print on the minute and the broadcast when it lands. Neither is lost.
- **D173: no line under the print.** The brief wanted the skipper's line there. The radio says the same sentence in the
  same second, and the first picture showed it twice.

## 3. What changed

- `src/gull/game/photographs.ts`: `Moment`, `Staged`, `Print.stage`, `MOMENT_PRINTS`. The `Photographer` plans the
  moment, queues it when due, and adds it to `endPrints` as the 'reveal'.
- `src/gull/game/m6.ts`: `moment`, `momentDue`, `momentKept`. Mother boards last and stands at the stern on the town's
  side. The passengers and Borovsky sit in the saloon.
- `src/gull/game/mission.ts` (outside the brief's list, marked `handoff:`): the three hooks, and `turnReading()`.
- `src/gull/view/missionView.ts` `stage()`, `src/gull/view/figures.ts` `poseStill()` and `Cast.keep()`: the posing.
- `src/gull/view/m6props.ts`: a rail round the ferry's counter (drawing only).
- `src/gull/app/game.ts`: an alert holds a print back only above the file's own rung; a print waits out the climax, when
  the quiet HUD hides prints; the moment goes before waiting portraits, and is kept for the sheet, not taken again.
- `tools/farewell/mk.cjs`: the step files for the pictures.

Mother's figure was not changed: she already had the coat, hat and suitcase of the level brief, though not the
headscarf, mackintosh and file this brief describes.

**For the guide.** A file that wants a photograph of something at its hour overrides `moment()`, `momentDue()` and
`momentKept()` and gives its words in `MOMENT_PRINTS`. If its people stand elsewhere in play than in `moment()`, the
print is untrue: `tests/gull/farewell.test.ts` holds Mother's place on the ferry to the print's.

## 4. Every new line the player reads

- In play: "The last ferry, 22.45. Mrs Yeo aboard. One suitcase."
- On the debrief, file complete: "The last ferry, 22.45. Mrs Yeo aboard. Single ticket."
- On the debrief, warrant delivered but the file compromised: "The last ferry, 22.45. Mrs Yeo aboard. That part went to
  plan."

No existing line changed. The portraits of Mother, Mr Pinhay and Captain Chaikin, with their old captions and lines, can
now be seen in play for the first time.

## 5. Verification

- **After, the same forty starts.** The print was queued at 600.2 s on all 37 flights with the warrant delivered. By the
  screen's rule (applied in the probe, not in a browser) it came up at once and had its full 4 s on all 37. It was due on
  none of the 3 without the warrant. The files' end times are unchanged (652.5 s; 653.3 to 696.1 s).
- **In a browser**, at about 1 frame a second, the print was on the screen at 600.25 s. It had been taken at the gate in
  204 ms.
- **New test**, `tests/gull/farewell.test.ts` (8 tests, about 20 s): due on the minute on six seeds, never on three
  without the warrant, both orders with the broadcast, a clear eye, the picture true to the play, one whole flight.
- **Named tests:** `m6`, `m6pilot`, `m6end`, `turns`, `photographs`, `story`, `text`, `night6` and `farewell` pass (113
  tests); `openings`, `strangerFinishes6` and `farewell` pass (20 tests).
- **Type check, lint and build** pass. **Browser suites:** `budget`, `a11ylast`, `fold`, `missions` and `layout` pass.
  Not run: `campaign`, the other browser suites, and the whole of `npm test`.
- **Pictures**, `docs/screenshots/farewell/`: the print in play and the debrief, default and `?quality=low`, at 1280×720
  and 960×540, and in play under reduced motion. For these the warrant was given by script and the gull put in the air
  off the castle, so the orders plate in them is out of step with the story. No picture was taken of the compromised
  debrief; its caption is held by the test.

## 6. The last three minutes, as a stranger hears them

Two of the stranger's flights (seeds 1000 and 80190) through the radio's own queue. From 22.37 to the sheet, in order:

1. Old Nelson on the chain; Gristle: "Everything's on your left." (551 to 560 s)
2. Mr Pinhay, aloud, beside the gull: "Right you are." and "Key thirty-one. Give it here, bird. Gently." (562, 567)
3. Pte Kulik: "Madam. Ticket. …Go on." (580)
4. Mother: "That's that, then." (588), then Pinhay's or Chaikin's portrait
5. The skipper: "Good evening, Dorothy. Sit down. It's lumpy off the Castle." (600.0), and the print (600.2)
6. Pte Kulik: "Was I meant to stop the lady? …Oh." (604)
7. Mother on the ring: "Eleven pounds four." and "Thank you." (644, 650)
8. Mr Widger, aloud: "Chip?" (653); the Marshal: "There is nothing here to occupy." (654); the Colonel's opera (658)

Still told and not seen, or neither:

- **The Marshal's train** leaves at 22.48, told by radio only.
- **Voronova's last line**, "I have counted. There is one. Leave him alone.", is said aloud on the pontoon at 606 s with
  the gull 1.2 km away. It reached the stranger on neither flight.
- **Borovsky's crossing** is told on the debrief. He is in the saloon and is not in the print.
- **Mother says "Thank you" on the radio at 650 s**, 50 s after the player has now seen her on the ferry. The debrief
  has her wireless not handed in, which can be read as covering it.

## 7. Left, and for the owner

- Voronova's line could join the lines heard over Mother's open set (`OVERHEARD`, `m6.ts`), one word of code. I left
  it: it adds a fourth line to the ten seconds round the print.
- The pilot's three failed hand-overs are untouched.
- Nothing needs the owner's decision.
