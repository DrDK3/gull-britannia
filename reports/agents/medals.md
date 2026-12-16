# Agent `medals`: honours and awards (O-64)

The owner, 15 December 2026: "Please develop a medal award system and display method for in-game and free flight achievements." Brief: `reports/agents/briefs/medals.md`. Branch `agent/medals`.

No scenery changed and nothing solid: no trial bake, nothing under `public/geo/`.

## What changed

- **The rules** (`src/gull/game/medals.ts`, DOM-free, deterministic). `MEDALS` is one table of 27 awards: 20 medals of Section G and 7 forms of the garrison; 4 are secret (one medal, three forms) ("Classified" until held). Each has an id, name, issuer, classes (if any), a ribbon as stripes of colour, a shape and an emblem for its drawing, a citation, a hint (or `null`: secret), where it can be earned, and a `rule` from a `Tally` to a class (0 for none). `earned(tally)` is the pure function from a play-through to what it earned.
- **The watch.** `MedalWatch` is one of the mission's `watchers` (as the narrator is): it fills the tally from counters the game already keeps and from where the gull stands or rides, and changes nothing that is played. No rule of play changed; the scripted flights do not attach it.
- **The case as kept** (`progress.ts`: `loadMedals`, `saveMedals`, key `gull-britannia.medals.v1`): each medal's class and the file it was first earned in (and raised in). Read leniently: a bad entry, an unknown id, a class out of range or a broken document is ignored, never thrown on. Only added to (`enterAwards`): given once, the class can rise, never lost. An old save is back-filled once (`backfill`): each closed file's medal at its lowest class, the Closed Folder if Files 1 to 6 are closed, the survey's medal by stations fixed.
- **In play** (`stepMedals`, `src/gull/app/game.ts`; `MedalToast`, `src/gull/ui/MedalCase.tsx`; `Hud.tsx`): an award comes up on its own solid plate (the ribbon, "Awarded" or, for a form, "Issued", and the name) for `MEDAL_S` = 4.5 s, one at a time, queued. Not on the radio. It waits while a lesson is on (`inLessons`, a lesson's prompt), the jets' or a helicopter's warning is up, a story's turn waits, a print or a stamp is up; one on show when such a thing arrives is taken down and comes back first. A synthesised sound (`medal`, `recipes.ts`: two bells and a brass chord). It fades in, and under reduced motion it does not move. A screen reader hears "Awarded: <name>." from a live region.
- **The end sheet** (`EndOfFile.tsx`, inside `SheetBody`): "Honours and awards", every award this run earned, the new ones marked "(new)", and "Open the medal case".
- **The medal case** (`MedalCaseSheet`, `MedalCaseBody`; drawings in `src/gull/ui/MedalArt.tsx`, all SVG drawn in code): from the title ("Medal case — N of 27 held", beside Controls; Credits is now beside Settings, so the title has no row more at 960×540), from the pause sheet's Medals page (between Orders' pages and Settings), and from the end sheet. Held medals in bronze, silver or gilt by class with a bar or rosette on the ribbon; open ones as dashed outlines with their hint; secret ones as "Classified". A count ("9 of 27 held"). The garrison's forms are a section of their own, each with ФОРМА and its number and a violet stamp when held. The title now gives the focus back to the button that opened a page (it went to File 1).

## The table

| Issuer | Name (classes) | Citation | Hint | How it is earned |
| --- | --- | --- | --- | --- |
| Section G | **The Bayard’s Cove Medal** (Third Class / Second Class / First Class) | For the removal of a dispatch from under a sentry’s teacup, during his lunch. | Close File 1. Unseen, the Second Class; with no question raised, the First. | Close File 1. Second Class: not once spotted. First: no question raised and no watcher hit (the review's Ghost). |
| Section G | **The Embankment Ribbon** (Third Class / Second Class / First Class) | For attending an inspection in a capacity the Adjutant had not foreseen. | Close File 2. Unseen, the Second Class; with no question raised, the First. | The same, File 2. |
| Section G | **The Boat Float Mud Medal** (Third Class / Second Class / First Class) | For work on the mud at low water, in conditions the Committee declined to inspect. | Close File 3. Unseen, the Second Class; with no question raised, the First. | The same, File 3. |
| Section G | **The Sandquay Wheel** (Third Class / Second Class / First Class) | For the removal of a steering wheel from a vessel not on Section G’s inventory. | Close File 4. Unseen, the Second Class; with no question raised, the First. | The same, File 4. |
| Section G | **The Mid-River Medal** (Third Class / Second Class / First Class) | For an exchange in mid-river, effected with a dog and without a receipt. | Close File 5. Unseen, the Second Class; with no question raised, the First. | The same, File 5. |
| Section G | **The Last Ferry Medal** (Third Class / Second Class / First Class) | For a warrant delivered into the correct hand before the ferry left, which it then did. | Close File 6. Unseen, the Second Class; with no question raised, the First. | The same, File 6. |
| Section G | **The Elevenses Medal** (Third Class / Second Class / First Class) | For services to a samovar aboard a foreign cruiser, at the customary hour. | Close File 7. Unseen, the Second Class; with no question raised, the First. | The same, File 7 (the postscript). |
| Section G | **The Closed Folder** | For six files closed and none of them lost in the post. The folder is closed. It may be reopened. | Close Files 1 to 6. | Close the last of Files 1 to 6 with all six on file. |
| Section G | **The Theodolite Medal** (Chainman / Leveller / Surveyor) | For the survey of an occupied town by standing still on it, repeatedly. | Free flight: fix the survey’s stations for Form 27G. 8 for the first class. | Free flight: 8, 15 and all 22 of Form 27G's stations fixed (all visits together). |
| Section G | **The Cupola Clasp** | For a landing on the College cupola without damage to the clock, or to the College. | Stand on the cupola of the College above the river. It is higher than it looks. | On its feet within 3.2 m of the College cupola's survey station and not more than 1 m under its top. Any file. |
| Section G | **The Forecastle Clasp** | For standing on a foreign cruiser’s forecastle, uninvited, and not being asked to leave. | Stand on the forecastle of the cruiser in the Range, ahead of her guns. | On its feet on the cruiser's forecastle deck ahead of A turret (her z < −73). Any file. |
| Section G | **The Map Correction** | For marking on the map two installations the garrison maintains are not on it. | Free flight: the garrison keeps missiles in two places. See both in one flight. | Free flight: within each missile battery's radius in one flight (180 m of the hill site, 80 m of the park troop). |
| Section G | **The Tunnel Clasp** | For leaving the roof of a moving train before the tunnel, unassisted and without a ticket. | Ride the roof of a train out of Kingswear, and get off by yourself before the tunnel. | Rode a moving train's roof 5 s, then took off while it still ran, away from the tunnel and the file's edge (where the mission puts her off). |
| Section G | **The Season Ticket** (Single / Return / Season) | For travel on public and other conveyances while they were under way, standing. | Ride, on your feet, something that is going somewhere. Then something else. | Ride, standing, 5 s under way: ferry, paddle steamer, road vehicle, train, tank, submarine. 2, 3 and 5 kinds. |
| Section G | **The Long Sortie** (Two Minutes / Five Minutes / Ten Minutes) | For a long time on the wing without sitting down, which the Committee has also attempted. | Stay in the air without touching anything. Two minutes will do to begin with. | On the wing without touching anything: 2, 5 and 10 minutes (mission clock). |
| Section G | **The Plumb Line** | For a drop of not less than forty metres that arrived where it was meant to. | Hit something from forty metres up. | One of the gull's drops hits something after falling 40 m or more (stats.longestFall). |
| Section G | **The Charitable Crumb** | For accepting food from a member of the public, within the ration. | Let somebody in the town feed you. | A townsperson gives food (people.stats.fed). |
| Section G | **The Shoe Leather Ribbon** | For being kicked at by a member of the public and declining to take it personally. | Walk among the townspeople. Not all of them are fond of gulls. | A townsperson kicks at the gull (people.stats.kicked). |
| Section G | **The Colleague’s Share** | For lunch removed by another gull. The other gull has not been traced. | Leave food lying in the town for a moment too long. | Another gull takes food left lying (people.stats.stolen). |
| Section G | **The Hat Stand** | For standing briefly on a member of the public, who was not consulted and said so. | *Classified* (secret) | Swatted off a townsperson's head (people.stats.swatted). |
| Garrison (Form 217/4) | **Certificate of Chalking** | Tank 217 certifies one gull chalked with a practice round. The chalk is to be returned. | Fly where Tank 217’s commander can see you, and do not take cover. | Chalked by Tank 217's practice round (garrison.stats.chalked). |
| Garrison (Form 2/11) | **Notice of Damage to a Parade** | The Adjutant records the parade broken by gulls and asks who authorised them. | File 2: break the formation. | File 2: the formation broken (brokenCount). |
| Garrison (Form 217/9) | **Unauthorised Passenger, Armoured** | Tank 217 reports a gull riding on its hull and charges it the usual fare, which is none. | Stand on Tank 217 while it drives. | Ride Tank 217, standing, 5 s under way. |
| Garrison (Form 9) | **Bird Strike, Acknowledged** | The Air Regiment acknowledges one gull struck at low level, and asks that it not recur. | Be high over the river when the Air Regiment passes. It is not recommended. | Struck by a low pass (jets.stats.strikes). |
| Garrison (Form 9/2) | **Rotor Return** | The Air Regiment notes a gull among the blades and a helicopter sent home. Both are under repair. | *Classified* (secret) | Struck by a helicopter's blades (helis.stats.strikes). |
| Garrison (Form 10/15) | **Excess Fare Notice** | The railway carried one gull away without a ticket and has written to Section G for the fare. | *Classified* (secret) | Carried off inside the train (Mission.carriedOff; the file is lost). |
| Garrison (Form 3/9) | **Census Return** | Pte Osipov counted the gulls aloud, twice, and enters the operative as “several”. | *Classified* (secret) | File 3: Pte Osipov counts the gulls (M3Watch.counts). |

Classes for the files: Third Class for closing it, Second for closing it never spotted, First for closing it as the review's Ghost (no question raised, no watcher hit). Rides count a kind once, standing, after 5 s under way at 1 m/s or more (ferry, paddle steamer, road vehicle, train, tank, submarine).

## How a new medal is added

1. One entry in `MEDALS` (`src/gull/game/medals.ts`): a new id, an invented name, the issuer, a ribbon from the colours there, a shape and emblem (a new emblem is one path in `EMBLEMS`, `src/gull/ui/MedalArt.tsx`), a citation under 110 characters ending in a full stop, a hint under 100 or `null` for a secret, `where` if it is one file's or free flight's, and the `rule`.
2. If the game does not yet count what it needs: one field of `Tally` (and of `emptyTally`), filled in `MedalWatch.read` from what the game keeps, only looking.
3. One line in `CASES` (`tests/gull/medals.test.ts`) with a tally that earns it and one or more that fall just short; the table's tests then hold its text, uniqueness and storage. A rule read from the world (a place, a ride) wants a watch test of its own, as the cupola's, the forecastle's and the batteries' have.

## Verification

- `npm run typecheck`: clean. `npx eslint .` on the changed files: clean.
- `tests/gull/medals.test.ts`: 17 tests (every medal earned and not earned; classes; text rules: names unique, no key letters, no exclamation marks, lengths; the case's round trip, an old save, a bad value; back-fill; the watch on File 1: counters, the sortie's clock, the cupola and the forecastle, the batteries in free flight only, rides and the train's roof; and File 1 flown by the unseen route to its sheet, earning the Bayard's Cove Medal at Second Class or better, marked new). With `text.test.ts`: 23 of 23.
- Full `npm test` before the merge of main: 1,710 of 1,711; the one failure was `keptcolour.test.ts` › File 5 timing out at 60 s under load (two other agents' Vitest runs on the machine); run alone it passed, 8 of 8 in 96 s.
- The browser suite `tests/e2e/medals.e2e.cjs` (builds File 1 and free flight, 960×540): 15 of 15. The case from the title by Tab and Enter, 27 listed, 4 classified, focus in it; axe through `scanner()` with no serious or critical violation (35 rules passed); Escape returns the focus to its button. In free flight a townsperson's food brings up "Awarded The Charitable Crumb" on the plate (rgba(29, 28, 25, 0.94)), said for a screen reader, up 18.7 to 23 s on the software renderer (at least 4.5 s of play), and kept in the case and in `localStorage`. Paused by keyboard, the Medals page holds it (axe: 37 rules passed). File 1 closed: the review's honours list the file's medal marked new; Enter on its button opens the case and Escape comes back. No page errors.
- The `fold` suite (the briefing and every end sheet scroll, with "More below", at 1280×720 and 960×540): 22 of 22.
- Pictures in `docs/screenshots/medals/` (`perf-` the performance preset, `bal-` Balanced, at 960 and 1280 wide): the case's top, middle and the garrison's forms (some held, some open, one Classified), the toast in free flight, the pause sheet's Medals page, and the end sheet's honours with the file's medal raised and marked new. Seen: everything reads on its plate at both sizes; the "More below" plate shows on the case; the title has no row more at 960×540. One fault was found in them and fixed: an open medal's drawing took the item's dashed border (a shared class name) and was framed in a heavy dashed box.

## `// handoff:`

None. The brief gave me the shared files I touched (`game.ts`, `progress.ts`, `App.tsx`, `Hud.tsx`, `EndOfFile.tsx`, `gull.css`, `recipes.ts`), and one line of `tests/gull/text.test.ts` (`medals.ts` among the strict files).

## What is left

- The toast's text is 14 px at 960×540: it is the HUD's own size there (the HUD's clamp, 16 px at 1080 lines as the rule asks). Larger would be larger than the rest of the HUD.
- The ribbons' colours are drawing colours, not the CSS tokens: they are the medals' own and are never text.
- Nothing in the game clears the case but clearing the site's data, as with progress.

## The lead's pass (15 December)

- **Merged** on `lead/medals` on top of the patrol vessels (`lead/flotilla`), the garrison's matt paint and the Boat Float bridge's one mesh a face. One conflict, in the backlog: both agents had taken D80, so the medals' decision is **D81**.
- **Checks on the merged branch:** `npm run typecheck` exit 0; `npm run lint` exit 0; `tests/gull/medals.test.ts`, `text.test.ts` and `flotilla.test.ts` 42 of 42; `npm run build` exit 0; `tests/e2e/medals.e2e.cjs` 15 of 15 against the merged build.
- **Read:** every name, citation and hint in the table, the case's standing line and the garrison's heading. Dry, no exclamation mark, no key letter, nothing that imitates a real honour. `ФОРМА` is right. Left as written.
- **Pictures, mine** (960×540, both presets): the title with its new button, the case's top, middle and forms with seven awards entered, a toast in free flight (the plate 236 × 49 px at the top centre, rgba(29, 28, 25, 0.94), text 14 px there as the rest of the HUD is), the pause sheet's Medals page. Both presets agree; everything reads on its plate. At 960 wide the title's button says "Medal case" alone (the count is fine print, hidden there like the two forms' fine print) and "Radio log" takes two lines on the pause sheet's tabs.
- **Two things the branch's own CI run found** (49664584480), put right here:
  1. `padmenus`: Credits stands beside Settings now, so D-pad down alone no longer comes to it. The check takes the route the logbook's check already takes (down to Settings, then right). The menu itself is as the agent built it.
  2. `keptcolour.test.ts`, File 5's whole flight: 64 s against the default 60 s on a slow CI machine (45 and 51 s on the two runs before, the whole part 571 s against 405 and 452 s). No watcher is attached in a unit test (`Mission.watchers` is empty there), so this is the machine and not the medals; that test and File 4's beside it (43 to 50 s) now have 120 s.
- **The pad's suite here:** stopped at 20 of 99 with none failed, the way to Credits among them (the machine was loaded by two agents and the pad's taps repeated); on CI (run 49668535171) it passed whole.
- **The combined branch's first CI run** (49668535171): 20 of 21 jobs passed; `tankPatrol.test.ts`, half an hour of free flight's town, took 309 s against its 300 s on a machine where the whole part took 748 s (380 to 486 s before). It printed the same figures as every run before (two rounds, the tank held 8.6 s at most, a car 13 s), and the movers' step measured here costs the same on `main` and on this branch (6.47 s and 6.60 s of processor a minute of play, six minutes each): the machine, not the vessels. The two half-hour tests have 600 s now.

## For the owner (D81; the agent wrote D80, which the patrol vessels took first)

1. Nothing rewards hurting anyone. The garrison's forms record what was done to the gull (chalked by the tank, struck by a jet or rotor, carried off, counted by Osipov) or to the garrison's property (the parade, riding the tank). The Hat Stand (Section G's, secret) is for being swatted off a townsperson's head: say if it should go.
2. An old save is back-filled with each closed file's medal at its lowest class, the Closed Folder and the survey's medal; nothing else is guessed.
3. Every name, ribbon and citation is new writing; say which to change.
