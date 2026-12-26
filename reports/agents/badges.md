# The field book and its badges (agent `badges`, O-114)

The owner asked for "spotter badges for rare finds". Every creature the player has a proper look at is now entered in a
field book, kept between visits; each rare find earns a cloth badge, and so does each list completed.

## What was built

| Part of the brief | State |
| --- | --- |
| Spotting, deterministic and DOM-free | Done: `src/gull/game/fieldbook.ts` (`FieldWatch`, a mission's observer beside `MedalWatch`) |
| The book, kept, read leniently, only added to | Done: `readBook`, `enter`; `loadBook`, `saveBook` in `src/gull/app/progress.ts` |
| Badges, drawn in code | Done: 13 rare finds and 7 lists; `src/gull/ui/BookArt.tsx`, figures in `src/gull/ui/silhouettes.ts` (all 50 species, and a general one a kind) |
| One medal for the book | Done: The Field Glasses, three classes |
| The plate in play | Done: `SightingPlate`, `stepSightings` in `src/gull/app/game.ts` |
| Mother on a rare find | Done: five lines, colour, one in three minutes at most |
| The book on screen | Done: `src/gull/ui/FieldBook.tsx`, from the title, the pause sheet and the end of a file |

## The rule of a sighting

A creature is entered when all of these hold, looked over ten times a second:

- **About**: `seen` is not false.
- **Near enough**, by its size: 10 m at 0.15 m (a sparrow), 50 m at 0.95 m (a heron), 150 m at 1.5 m and over (a porpoise, a
  cow), in proportion between and below (`REACH_AT`). A shy thing, one that leaves when the gull is within six tenths of
  that, is spotted from 12 m outside the distance it keeps (`SHY`, `BEYOND_FLIGHT_M`): a kingfisher from 24 m, not 11,
  because it goes at 12.
- **In the picture**: within 44 degrees across and 33 up or down of the line of view, from 5 m behind the gull, where the
  camera is (`inPicture`). This is not the tank's test (`GarrisonPlay.inView`: 65 degrees off the gull's own nose, and
  anything within 25 m whichever way it faces). A tank is heard; a plate that names a wren behind the bird names something
  that is not on the screen.
- **In a clear line** from the gull's eye (`World.lineOfSight`, as the tank's).
- **For long enough**: 1.5 s, or 0.7 s for a thing on the wing. Glimpses add up while no more than 6 s apart: a porpoise is up
  for 1.4 s and down for four.

Nothing is seen in a tumble, in a room, in a file's lessons or for 10 s after them (the plates are coming in). A species
seen again is counted again once it has been out of view for a minute. No key, no action, no new control.

**Tried** (throwaway scripted flights, four seeds of free flight, not kept as tests): flown at with the view on it, every one of
the 50 species was entered at least once (the bat in File 4, whose light it keeps), most within fifteen seconds. Not from every
side: a clumsy flight never got a line on some cats in walled yards, on rabbits behind trees or on a fox under a hedge. A seal
goes down for up to 40 s when a gull comes within 14 m; watched from farther off it was entered in about half a minute on three
seeds of four. Bitters is seen from Market Street or from above, not over the houses behind. A straight flight round the town
that looks at nothing enters about seven species in ten minutes. The look over costs 0.02 ms a step on this machine.

## Badges and lists

Rare finds, one badge each: Fares, Bitters, Starshina Vaska, kingfisher, peregrine, grey seal, harbour porpoise, otter, cirl
bunting, barn owl, fox, hedgehog, greater horseshoe bat. The cloth and its shape are the page's, the border is by the name.

| List | What is on it (asked of the registry) | Today |
| --- | --- | --- |
| Colleagues | the gulls, less any rare | 4 |
| The Garden Birds | birds of the town's page, less the rare | 9 |
| The River List | the river's page, less the rare | 7 |
| The Shore List | the castle and the Range, less the rare | 4 |
| The Hill List | the hills, less the rare | 8 |
| Every Cat | every cat, the rare ones too | 8 |
| The Whole Book | every species | 50 |

A species' page is worked out from where the plan puts it (`pageOf`: `HAUNTS` and `RARE`, weighted by number), so no field was
needed in `wildlife.ts`. A badge once sewn on stays, even if its list grows. The medal's classes are a fifth, a half and four
fifths of the registry (10, 25, 40).

**An added species needs no line changed**: `tests/gull/fieldbookAdded.test.ts` puts a made-up rare bird in the registry, has it
spotted, entered and given its badge, and draws its page and the badges' page with it on.

## What is kept

`gull-britannia.fieldbook.v1` in the browser's storage: `{ version: 1, seen: { <species>: { first: <file or 'free'>, at: <the
HUD's place>, n: <times since> } }, sets: { <list>: <file> } }`. Bad entries are left out; a species the game does not know is
kept as it is. The herring gull is there from the start (`first: 'self'`).

## A file is not changed by it

`tests/gull/fieldbook.test.ts` flies File 1 to its sheet with the watch on and off: the same position, clock, results, alert
ladder, objectives and wildlife to the last figure. The one thing the book may add to a file is Mother's remark: colour, into a
quiet radio, never in lessons, over a story's turn or to a hunted gull, and dropped after 20 s.

## Every line of the player's text

- Plate: "First sighting", "First sightings", "Rare find", "List completed"; "Entered: Grey Heron", "Entered: Town Pigeon and 3
  others"; a list by its name. Said for a screen reader, with "A badge is awarded."
- Mother (`common.fieldbook_rare`; `%what%` is the name):
  - "%what%. Confirmed, and entered. The Committee reminds you that the garrison is also about."
  - "%what%. That is a rare one. There is a badge for it. There is nothing to sew it on."
  - "%what%. Two of the Committee will not believe it. I have written it down."
  - "%what%, entered. The badge is being sewn by whoever does the maps. Mind the edges."
  - "%what%. The Section has wanted one of those since 1964. Nobody recalls why. Carry on."
- The book: "Section G · Observations", "The field book", "1 of 50 entered · 0 of 20 badges", "To enter a creature, look at it. The
  small ones want you closer. The Committee does not count garrison.", "Page 1 of 7 · 1 of 4 entered"; pages Gulls, The town, The
  river, The hills, The castle and the Range, Cats, Badges; "Self.", "On file from the start.", "Colleagues seen twice.", "First
  seen: Free flight, Kingswear. Seen again 3 times.", "Not seen since.", "Unconfirmed."; "Rare finds", "Lists completed", "Earned:
  File 1: A Chip Off the Old Block.", "3 of 9 entered."; "Close the book", "Open the field book". Screen reader only: "Not yet
  seen.", "The outline of a bird. Not yet seen.", "Badge held.", "Badge not yet earned.", "Previous page:", "Next page:".
- The lists:
  - Colleagues: "Every gull on the river. Two of them were surprised to be asked."
  - The Garden Birds: "Every bird of the two towns, less the rare ones, who do not garden."
  - The River List: "Everything of the river and its mud that may be seen on an ordinary day."
  - The Shore List: "Everything off the castle that is not the garrison’s."
  - The Hill List: "Everything of the fields and the sky over them. Most of it was eating."
  - Every Cat: "Every cat, the three with names included. None of them was looking for a badge."
  - The Whole Book: "Every line of it. The Committee has asked for the book back, to check."
- The end sheet: "The field book", "Entered this file: Fox, Mute Swan.", "Badge earned: Fox.", "nothing new.", "nothing. The
  operative was looking at the garrison."
- The medal: The Field Glasses (Pencil, Ink, Indelible Ink): "For looking at things that were not the garrison, in the Section’s
  time, and writing them down." Hint: "Fill the field book by looking. 10 kinds of creature for the first class."
- The title’s button: "Field book"; the pause sheet’s page: "Book".

The species' names, notes and haunts are `fauna`'s.

## Changes to shared files

- `src/gull/game/wildlife.ts`: none, and no handoff in it.
- `src/gull/ui/App.tsx`, `gull.css`: the title has "Field book" beside "Medal case", and Controls, Settings and Credits are three to
  a row under them, so the folder is no taller at 960×540. Credits' small words are for a screen reader only now.
- `src/gull/game/medals.ts`: one medal, one tally figure (`species`), one emblem. `tests/gull/medals.test.ts` allows 33 where it
  allowed 32: a collection of its own asks for one medal in the case.
- `src/gull/game/story/common.ts`: one beat.
- Nothing in the scene, no shader, nothing solid: no bake.

## For the owner to decide (each open, built as recommended)

- **D408 The names of the three named cats.** They are in the book as rare finds with the hints withheld ("Unconfirmed."), though
  each sits at one known place. Recommended: leave them rare; a named cat is the find a player will tell somebody about.
- **D409 What an unseen rare find shows.** Its outline and "Unconfirmed.", with no name and no hint. The outline gives a sharp
  player something to go on. Recommended: keep the outline.
- **D410 The rare ones and the lists.** Only Every Cat and The Whole Book wait for rare species; the other lists are for an
  ordinary day's looking. Recommended: as built, or no list would be finished without luck.
- **D411 The reach.** Ten metres for a sparrow is close; the player has to mean it. Recommended: keep it, and look at how full
  testers' books are before widening it.
- **D412 Mother's remarks.** One in three minutes, on a rare find's first entry only. Recommended: keep; no remark on common finds.

## For `CLAUDE.md`

- **What the player sees is entered in a field book, and the book asks the registry for everything.** `FieldWatch`
  (`src/gull/game/fieldbook.ts`), an observer in `Mission.watchers` beside `MedalWatch`, enters a species of
  `wildlife.ts` when one is near enough for its size (`REACH_AT`; a shy one from outside the distance it keeps), in the picture
  (`inPicture`: the chase camera's cone, not the tank's), in a clear line and for 1.5 s, or 0.7 s on the wing; nothing in lessons, a
  tumble or a room. It changes nothing played (`tests/gull/fieldbook.test.ts` flies File 1 with it and without); all it may add
  is Mother's remark, colour, once in three minutes. The pages, the 13 rare badges, the seven lists and the medal's classes are
  computed from `SPECIES` and the plan of haunts: a species added there appears with no line changed
  (`fieldbookAdded.test.ts`), with its kind's general figure until it is given one in `src/gull/ui/silhouettes.ts`. The book is kept
  under `gull-britannia.fieldbook.v1`, read leniently and only ever added to: never rename a species' id. A sighting's plate
  (`stepSightings`, `src/gull/app/game.ts`) waits for whatever an award waits for, and for the award. The `book` browser suite
  covers it.

## Pictures

`docs/screenshots/badges/`, each at 1280×720 (`-720`) and 960×540 (`-540`): the title; every page of the book empty (`empty-*`) and
part filled (`filled-*`, a staged book: its lists are shown as completed so that their badges can be seen, whatever their
counts say); `badges-all.jpg`, every badge at its shown size; the plate in play (`play-grey-heron`, `play-kingfisher`, staged over
the river: the birds are not in the picture); the pause sheet; the end sheet's line. Nothing of this is in the scene, so
Balanced, Smooth, Ultra and night were not compared.

## Checks

Type check, lint and build clean. Unit files, each run alone, all passing: `fieldbook` 18, `fieldbookAdded` 1, `medals` 17, `text` 6,
`story` 16, `padMenu` 24, `wildlife` 16, `openings` 10, `turns` 7, `m1pilot` 6, `m3pilot` 9, `m6pilot` 6, `firststarts1` 1, `firststarts2` 2. `book` is new, 39 checks, all passing here in under four minutes. It
holds the plate's four seconds on the plate's own clock: a frame counts for at most 0.25 s, so on a slow renderer the plate stays far
longer by the wall (18 s here, over a minute on CI).
The controller's suite (`padmenus`) had its routes changed in three places: Controls, Settings and Credits are one row of three on the
title, so Settings, the middle one, is reached with right from Controls; and the pause sheet's notebook has six pages, not five.
The unit tests' job on CI is close to its 20-minute limit (part 2 took 18 min 46 s on `agent/crew`, and was cut at 20 on this
branch's first full run, as part 5 was on its second, each with one file still to finish: `strangerFinds8` and `firststarts1`, which
pass alone here on the merged branch).
