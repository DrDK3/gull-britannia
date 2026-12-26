# Brief: the spotter's book, and badges for rare finds (agent badges)

Read `CLAUDE.md` in full, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand
back: all of it binds; its list of the owner's requests is history), then this brief and what it names.

- Branch: `agent/badges`. Preview port: 4365. Scratch: the path the lead gives you.
- Decisions you take for the owner: D408 to D412. Build what you recommend and record each as open.
- You bake nothing, and nothing here is scenery.

## Why

The owner, 26 December 2026, in their own words:

> Please maximise the graphic fidelity of all animals and wildlife in the game; please also add other geographically
> appropriate birds and animals (inclusing cats) - I also want spotter badges for rare finds.

Agent `fauna` is building the animals: a registry of species and a deterministic population
(`src/gull/game/wildlife.ts`: `SPECIES`, `Species` with `id`, `name`, `rarity` (`'common' | 'uncommon' | 'rare'`),
`note`, `kind`; `Creature` with `species`, `pos`, `yaw`, `state`, `size`, `seen`; `Wildlife.creatures`;
`Mission.wildlife`; its brief is `reports/agents/briefs/fauna.md`: read it). Yours is the last sentence: the player
who sees a creature gets it written in a book, a rare one earns a badge, and both are kept and shown.

The game already awards medals (the owner's request O-64): `src/gull/game/medals.ts` (the table, `earned`,
`MedalWatch` the observer, `MedalCase` kept between visits), `src/gull/app/progress.ts` (how the case is kept),
`src/gull/ui/MedalCase.tsx` and `MedalArt.tsx` (the case and its art, drawn in code), the toast in play, the end
sheet's "Honours and awards", `tests/gull/medals.test.ts`, `tests/e2e/medals.e2e.cjs`, `reports/agents/medals.md`.
**Read all of it first: the book is built the way the medal case was**, beside it and not inside it.

## Start

`fauna` works on `agent/fauna` at the same time as you. After your checkout, `git fetch origin agent/fauna` and merge
`FETCH_HEAD` (its registry commit says "the registry is in"; the lead tells you if it is not pushed yet), and merge
it again before your last run. **Everything of yours is driven by the registry's table**: a species `fauna` adds
later appears in the book, can be spotted and, if rare, has a badge, with no line of yours changed (a generic
silhouette by `kind` until it has its own). Never rename or remove anything in `wildlife.ts`; if you need a field
added there, add it with a default, mark it `// handoff:` and say so in your report, because `fauna` is editing the
same file.

## What to build

1. **Spotting, in the game** (`src/gull/game/fieldbook.ts`; not `spotter.ts`, which is the garrison's man with a
   glass). An observer of the mission, as `MedalWatch` is: it reads and changes nothing that is played. A creature is
   **spotted** when the gull has had it in view, near enough, for long enough:
   - in view: within the player's view as the game already asks it elsewhere (`GarrisonPlay.inView` is the tank's
     test of "the player has seen it": use the same test, or say why not), with a clear line through the world
     (`World.raycast`), and `seen !== false`;
   - near enough: a distance that goes with the creature's `size` (a sparrow from 10 m, a heron from 50 m, a
     porpoise or the cattle from 150 m): one rule from `size`, with its figures named;
   - long enough: about a second and a half, less for a thing that passes (a swift), so that it is seen and not
     brushed past. A gull tumbling or in the dark of a room sees nothing.
   Nothing is asked of the player but to look: no new action, no key, nothing that keyboard or trackpad cannot do.
   Deterministic, DOM-free, on the simulation's clock.
2. **The book** (`FieldBook`, kept between visits beside the medal case in `src/gull/app/progress.ts`, with its own
   key and version, read leniently, only ever added to): for each species the first sighting (which file or free
   flight, and where by the HUD's own place name), and how many times since. The player's own kind, the herring
   gull, is entered on the first page from the start ("Self.").
3. **The badges.** One cloth badge for each **rare** species, as a spotter's club would sew on an anorak: drawn in
   code as the medals are (a shape, a border, a silhouette, a name; no lettering smaller than the rules allow), and
   set badges for a list completed (the garden birds, the river, the shore, the hills, every cat, the whole book):
   the sets are computed from the table by `kind`, `rarity` and whatever grouping `fauna` gives (ask the table, do
   not copy a list). One medal joins `MEDALS` for the book as a whole, in classes by the number of species entered
   (Section G awards it grudgingly); `tests/gull/medals.test.ts` pins the count, so change it there with the reason.
4. **In play.** A sighting is a small plate for 4 s, in the place and manner of the award's toast: "Entered: Grey
   heron", with "First sighting" the first time ever and the badge's art when it is a rare one; a known species seen
   again says nothing. Mother may remark once on a rare find, dry, under 140 characters, **as colour**: through
   `Mission.say` with `flavour`, never over a lesson, never in a file's lessons, and at most one remark in three
   minutes (read CLAUDE.md, "The radio has a rule"). The plate obeys the HUD's rules: a solid plate, 4.5:1, 16 px at
   1080 lines, wholly on screen with every other plate at 960×540 (`tests/e2e/layout.e2e.cjs` holds the busiest
   state: no two boxes may meet), nothing while the jets' or a helicopter's warning is up, and under reduced motion
   it appears and goes without sliding. A sound only if an existing recipe fits (nobody building this can hear).
5. **The spotter's book on screen** (`src/gull/ui/FieldBook.tsx`): reached from the title beside the medal case,
   from the pause sheet as a page of its notebook, and from the end of a file ("Entered this file: …" on the end
   sheet, a line, with the badges earned). Pages by habitat; a species seen is its silhouette in ink with its name,
   the note in the registry's dry voice, where and when first seen and the count; one not yet seen is an outline
   and, for common and uncommon ones, a hint of the kind of place ("Mud, at low water."), and for a rare one only
   "Unconfirmed." until it is seen. The badges are a page of their own, earned ones in colour. It scrolls in
   `SheetBody` ("More below"), takes the focus as the other sheets do, opens, reads and closes by keyboard alone, by
   trackpad and by pad, and every figure has a text a screen reader is given.
6. **Free flight and the files.** Spotting works wherever wildlife is. It never changes a file: no objective, no
   incident, no score. The end sheet's line is the only place a file shows it.

## Rules

- British English, dry, deadpan; no exclamation marks; no key letters in any text for the player (write `{scout}`
  if you must name an action; you should not need to); under 140 characters a radio line. After any change to the
  player's text run `tests/gull/story.test.ts` and `tests/gull/text.test.ts`.
- No real person, club, firm or brand is named. No new font, no downloaded art: silhouettes are paths made here.
- Game logic deterministic and DOM-free in `src/gull/game/`.
- **No new shader program at the title and nothing drawn in the scene**: the book is React and SVG or canvas, as the
  medal case is. The `gate` suite (56 programs, 55 used) must pass unchanged.
- Nothing waits for the graphics card; nothing animates on the loading screen.

## Verify and hand back

- `tests/gull/fieldbook.test.ts`: the rule by distance, view, line and time for a small, a middling and a large
  creature; nothing spotted through a wall, in a tumble or while `seen` is false; the same from the same seed; the
  book read leniently from bad storage and only added to; every species of the table can be entered, every rare one
  has a badge and every set is computed from the table (add a made-up species in the test and see it appear); the
  medal's classes; a file's score, alert ladder and objectives untouched by a sighting; and a pilot that flies free
  flight to a rare find's haunt on a seed where it is there and gets the badge (after merging `fauna`'s haunts; if
  they are not in yet, to a creature the test puts there).
- `tests/gull/medals.test.ts`, `story`, `text`, `openings` (the radio's reading stays under 12 s), `turns`,
  `firststarts1`, `firststarts2`, and the files' pilots your observer rides on (`m1pilot`, `m3pilot`, `m6pilot`).
- Browser: a suite of your own, `tests/e2e/book.e2e.cjs`, under eight minutes on CI: the book from the title, the
  pause sheet and an end sheet; keyboard alone and trackpad; the plate in play at 1280×720 and 960×540 with the
  busiest HUD; an axe scan through `scanner()` (`tests/e2e/lib.cjs`). Add it to the CI list as its own job the way
  the other suites are named there (read `.github/workflows/` and `tests/e2e/run.cjs`), and run `layout`, `fold`,
  `medals` and `gate` after your last change.
- Pictures in `docs/screenshots/badges/`: every page of the book empty and part filled, the badges' page, each rare
  badge's art at the size it is shown, the plate in play, the end sheet's line, at 1280×720 and 960×540.
- `reports/agents/badges.md` as `dec14.md` sets out, with the rule's figures, the table of badges and sets, what is
  kept and under which key, every line of text for the player in one list for the lead to read, the paragraph for
  `CLAUDE.md` at its foot, and D408 to D412.

If time runs short: spotting, the book kept and shown, and the rare badges, verified and pushed, come before the
sets, the medal and Mother's remarks.
