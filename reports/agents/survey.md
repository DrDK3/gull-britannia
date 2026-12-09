# Survey (Form 27G): free flight with a purpose

Agent: survey. Branch `agent/survey`.

## What a stranger meets

Free flight now carries a standing order. Three seconds in, Mother says that Section G's only map of Dartmouth is older than
the occupation and that the gull is the survey: land on each survey station and stand still a moment; the pin shows the nearest.
A plate under the score reads "Survey 0 of 22 · The station pontoon · 90 m" and the existing pin points the way. Landing on a
station and standing for 1.2 s fixes it: the objective sound, a stamp ("Station fixed: Dartmouth Station · 1 of 22") and one or
two lines from Mother about the place. At 8, 15 and 22 stations a memorandum arrives (the game pauses on a card), with a rank:
Chainman, Leveller, Surveyor of the Town, Second Class. The full survey adds a line to the title screen and a "Surveyor" stamp and
line to the Form 7G dossier. No timers, no failure. The logbook (Form 27G) opens from the title screen and from the pause sheet's
Survey tab in free flight: particulars, each district with its stations ticked or ringed, Mother's notes on the fixed ones, and
the memoranda on file. It is saved in the browser beside progress; old saves load as an empty survey.

## Stations (22, in `src/gull/game/survey.ts`)

| District | Station | Where (e, n) | Notes |
| --- | --- | --- | --- |
| South Embankment, Bayard's Cove | The station pontoon | −257.5, 350 | nearest the start |
| | Dartmouth Station | −277, 372 | "It has never had a train." |
| | The Lower Ferry slip | −298.75, 105 | |
| | The Old Custom House | −320.6, 59 | "The Crown likes to be sure." |
| | Bayard's Cove Fort | −291.75, −8.5 | |
| The old town | The Boat Float | −290, 389 | |
| | The Royal Castle Hotel | −375, 390.5 | |
| | The Butterwalk | −389.5, 422 | museum upstairs |
| | St Saviour's tower | −411.25, 346 | skill: the parapet |
| | The Pannier Market | −473.75, 395.5 | |
| | The Guildhall | −655, 305 | |
| | The bandstand | −306, 451.5 | |
| | The Memorial Engine | −361.75, 470.5 | 1963; "The garrison has asked." |
| North Embankment, Sandquay, College | The North Embankment | −253.5, 600 | |
| | The Higher Ferry slip | −272, 955.75 | |
| | Sandquay | −307.5, 1150 | marina since 1965 |
| | The College cupola | −640, 1001 | skill: highest station |
| Kingswear | Kingswear Station | 45.25, 86.5 | |
| | The Royal Dart Hotel | 15, 56.5 | |
| | The goods yard | 235, 249 | idle since 1965 |
| River and mouth | PS Duke of Devonshire | afloat (prop `duke`, deck +3.9 m) | skill: rides the tide |
| | Dartmouth Castle | 542, −688 | |

Every line is in `STATIONS` (under 140 characters, no exclamation marks, nothing after June 1967; the text test now covers the file).

## Interfaces

- `src/gull/game/survey.ts`: `STATIONS`, `DISTRICTS`, `REACH` (3.2 m in plan, 2.2 m up/down), `HOLD` (1.2 s), `thresholds(total)`,
  `rankFor(fixed, total)`, `RANK_NONE`, `FORM_27G` (all logbook text), `SurveyRecord {fixed, memos}`, `EMPTY_SURVEY`,
  `cleanSurvey(raw)`, class `Survey` (`step(dt, {pos, standing})` returns fixed/threshold events, each once; `load`, `record`,
  `nearestOpen`, `distance`, `stationAt`, `at(station)`).
- `FreeFlight` (`free.ts`): `survey`, `pin`, `loadSurvey(record)`, `takeMemo()`, `nextStation()`; `currentTarget()` is the nearest
  open station (nothing when the pin is off). Perches `survey:<id>`; the Duke is a floating prop `duke` with perch `duke:survey`.
- `progress.ts`: `loadSurvey()`, `saveSurvey(record)`, key `gull-britannia.survey.v1`.
- `game.ts`: `GameState.survey`, `GameState.surveyMemo`, `HudState.survey {fixed,total,next?,distance?}`, `closeMemo('fly'|'logbook')`,
  pause tab `'survey'`.
- UI: `Logbook.tsx` (`LogbookBody`, `Logbook`, `MemoCard`); `Sheet` is now exported from `EndOfFile.tsx`.

Handoffs (outside the brief's files, marked `// handoff: (survey)`): `settings.ts` gains `surveyPin` (default on; Settings,
Display); free flight hides the scenery's PS Duke of Devonshire (`hiddenVessels`) and floats its own copy so a perch can follow the tide.

## Verification

On the tree merged with origin/main (694352d): `npm run typecheck` 0, `npm run lint` 0, `npm test` 0 (88 files, 850 tests),
`npm run build` 0. Screenshots s01 to s11 looked at: the plate "Survey 0 of 22 · The station pontoon · 90 m" with the pin on the
pontoon and Mother's standing order; on Dartmouth Station's roof the stamp "Station fixed: Dartmouth Station · 1 of 22", the plate
moved on to the Boat Float and Mother's line on the station; the logbook empty, part filled (pause sheet) and complete; the
memorandum at a third; the closing card; the title line and "22 of 22". Tests added: `tests/gull/survey.test.ts` (list well formed,
every station landable on the real town from a 1.2 m drop and fixed, each seen from the chase camera on at least 4 of 8 headings,
fixed once, thresholds once, memos not resent, progress round trip with a localStorage stand-in, and a pilot flight with the
player's inputs only, steady flight, from spawn to the pontoon and Dartmouth Station). E2E: `padmenus` (logbook with a pad) and
`settings` (logbook open, focus, axe scan, Escape). Screenshots in `docs/screenshots/survey/` (960×540).

## Left to do

- Sightings (priority 5) not done.
- A station on the moving Lower Ferry float, and Kingswear Castle (outside the collision bounds), were left out.
- The station list now constrains set-dressing: the dressing plan test keeps dressing 4 m (banners 15 m) from any perch.

## For the owner

- A memorandum pauses the game on a card. It is three times in the whole survey, but it interrupts flight; a radio-only version is easy.
- Names and ranks ("Form 27G", Chainman, Leveller, Surveyor of the Town, Second Class) are open to taste.
- Coronation Park was left off in favour of the North Embankment.
