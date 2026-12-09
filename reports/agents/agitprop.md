# Agent agitprop: the premier's posters, the garrison's kiosks, the Cinema's spy film

Branch `agent/agitprop`. Every word, with its Russian and meaning, is in `docs/1967/dressing.md`.

## What changed

- **The premier, K. K. KIPYATKOV**, is invented: *kipyatok* is the boiling water of the samovar. A web search found no
  Soviet or Russian politician of that name, and I checked it against the lists of Soviet premiers, general secretaries,
  heads of state and the 1967 Politburo. "Bulochkin", the first idea, was dropped because it sounds like Bulganin. He
  is drawn in code on the dressing atlas (`premierArt` in `src/render/dressing/atlas.ts`) in two or three flat inks: a
  round face, round spectacles, a hat and a glass of tea in its metal holder. No real likeness.
  - Seven posters, no two laid out alike: `premier-labour`, `-peace`, `-gossip`, `-vigilant`, `-plan`, `-overtake`
    and `-ready`. Each has a standard Soviet slogan in Russian and an English joke.
  - A 7 × 10 m portrait, `premier-banner`, hangs on the College west of the tower among the garrison's banners.
- **Three news kiosks** stand in Dartmouth (none in Kingswear). They are solid, with flat roofs at 2.65 m. Each has:
  - the ГАЗЕТЫ · ЖУРНАЛЫ fascia and a plate over the hatch;
  - windows of 1967 dailies and magazines, as plain words only;
  - two invented occupation papers (ВЕСТНИК КОМЕНДАТУРЫ, БРАТСКАЯ ПОМОЩЬ);
  - a LATEST NEWS placard, each kiosk with its own.

  The three headlines also join `HEADLINES` in `src/render/period/furniture.ts`.
- **Two poster columns** stand in Dartmouth. They are solid, 1.3 m across and 3 m high, with a conical cap. Each
  carries six bills: the premier, Order No. 118, and YOU ONLY QUEUE TWICE with a NOW SHOWING slip.
- **The Cinema** shows ЖДЁШЬ ТОЛЬКО ДВАЖДЫ / YOU ONLY QUEUE TWICE, the Film Section's own spy picture. The title is the
  only nod to the original; everything else is invented.
  - A 6.4 × 2.6 m hoarding over the entrance, readable in low flight.
  - A bill by the door with the jokes in its small print: INSPECTOR V. V. SHTAMPOV, THE THERMOS as itself,
    SEPIACOLOUR, 3 hrs 10 mins with an interval for tea.
  - The same bill on the columns.
  - THE THIRD CARBON is now the supporting programme, and NIGHT FERRY stays as next week. TEA FOR FORTY is gone.
- **The atlas packer** now tries a skyline packer and a MaxRects packer over four sort orders and keeps the shortest
  result.
- **Files changed:**
  - `src/render/dressing/{texts,atlas,plan,build}.ts`, `src/render/period/furniture.ts`;
  - `tests/dressing/{texts,plan}.test.ts`, `tests/gull/townsfolk.test.ts`;
  - `docs/1967/dressing.md`, `docs/screenshots/agitprop/`.

## Where things stand (e, n)

| Thing | Where |
| --- | --- |
| Kiosk 0 | (-296, 471), yaw 90: North Embankment, by Royal Avenue Gardens |
| Kiosk 1 | (-490.5, 417), yaw 180: the Market square |
| Kiosk 2 | (-424, 508), yaw 45: Zion Place, by The Cinema |
| Column 0 | (-414, 520): Zion Place, across from The Cinema |
| Column 1 | (-297, 440): Royal Avenue Gardens, by the North Embankment |
| Boards on posts | premier-labour (-293.0, 520.0); premier-peace (-282.8, 198.5); premier-gossip (-262.0, 560.0); premier-ready (-421.2, 498.4); premier-plan (-600.0, 348.0) |
| Wall posters | premier-vigilant at the Lower Ferry (-311.3, 101.8), in the slot that held a `poster-feed` bill; film-twice by the Cinema door (-433.8, 514.3) |
| Large pieces | The cinema hoarding (-433.6, 514.6), 7.8 m up; the portrait on the College (-620.5, 1008.3), top at 69.2 m |

## Interfaces

- `KIOSKS`, `COLUMNS`, `KIOSK_W/D/ROOF/EAVE`, `COLUMN_R`, `COLUMN_CORNICE_R` (`plan.ts`); `KIOSK_HEADLINES`,
  `PREMIER`, `INSPECTOR` (`texts.ts`).
- Kiosks and columns are built into `dressing-solid`, which the bake keeps.
- A face can now carry `art` (drawn pictures), `pad`, and `papers` (the new `window` style).

## Handoff

`src/render/population.ts` `standAt` keeps the crowd 2.0 m from a kiosk and 1.2 m from a column, marked
`// handoff: (agitprop)`. Benches did not move: 12 before and 12 after, all in the same places.

## Bake needed (not run, as the brief said)

These are the 20 m squares (e from–to, n from–to) where the solid pieces stand. The two columns cross a square's edge.

| Piece | Squares |
| --- | --- |
| Kiosk 0 | e -300 to -280, n 460 to 480 |
| Kiosk 1 | e -500 to -480, n 400 to 420 |
| Kiosk 2 | e -440 to -420, n 500 to 520 |
| Column 0 | e -420 to -400, n 500 to 520 and n 520 to 540 |
| Column 1 | e -300 to -280, n 420 to 440 and n 440 to 460 |

After the bake, run `npm run bake:diff` (expect changes only in these squares), then `npm test` again.

## Verified

- **Checks:** type check, lint and `npm test` all pass (96 files, 918 tests); the build passes. CI was green on
  06b7e00, the last code commit (all browser suites, budget included).
- **New tests:**
  - no real leader's name, paper's masthead or film-series name;
  - the placard headlines are 40 characters or fewer;
  - kiosks and columns stand on level ground, off roads, paths and buildings, 12 m from guards and their routes and
    4 m from perches, items and drop points;
  - the solid meshes are identical on both presets;
  - kiosks, columns and boards are clear of parked cars, benches, furniture and people on both presets.
- **Trial merge with `origin/agent/facades`:** a clean tree; the dressing and townsfolk tests pass and nothing goes
  unplaced.
- **Atlas:** 2048 × 2048 before and after. 1859 px of its height were used before; 1940 px are used now, with every
  new face on it.
- **Budget** (draw calls / triangles, before → after):

  | Preset | View | Before | After | Cap |
  | --- | --- | --- | --- | --- |
  | balanced | s05 | 937 / 7.91M | 937 / 7.92M | 1000 / 8.8M |
  | balanced | s01 | 1109 / 6.61M | 1109 / 6.62M | not capped |
  | performance | s05 | not measured | 399 / 3.36M | 435 / 3.65M |
  | performance | s01 | not measured | 550 / 3.26M | not capped |

  - The dressing group stays at 9 draw calls on balanced: 110.3k triangles before, 111.5k after.
  - Texture memory went from 68.9 to 70.4 MB.
- **Load to the title screen** (3 runs each, median): 29.1 s before and 30.1 s after. The runs spread from 24.9 to
  32.6 s on a shared machine, so the difference is within the noise.
- **Pictures** in `docs/screenshots/agitprop/`, at 640 × 360 scaled to 960 × 540:
  - high preset, HUD hidden: `kiosk_air`, `kiosk_front`, `kiosk_window`, `kiosk_market`, `column_cinema`,
    `cinema_low_flight`, `cinema_door`, `portrait_air`, `poster_labour`, `poster_gossip`, `poster_plan`;
  - lower preset: the files ending `_low`;
  - with the HUD showing: the files ending `_hud`.

  All the Cyrillic renders, nothing overflows, and the hoarding sits on the blank gable above the door, covering no
  window.

## Left, and for the owner

- **To decide:**
  - the premier's name;
  - the parody title (YOU ONLY QUEUE TWICE; the tests forbid the original's words);
  - running the bake on the squares above;
  - the Lower Ferry `poster-feed` slot, now given to premier-vigilant;
  - the orders' density, cut from 300 to 260 px a metre to fit the atlas;
  - the `population.ts` handoff.
- **Could be better:**
  - The bills on the columns cover only the lower metre or so of the drum; a fuller wrap would read better from the
    air.
  - From across the river the portrait is small. `portrait_air` shows it well; at river level it is hard to make out.
  - Perching on the kiosk roofs and column caps needs checking from the chase camera after the bake.
