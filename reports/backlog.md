# Backlog

Bugs and gaps found while working on something else, with steps to reproduce. Each is outside the package in which it was found. Sizes: S is under a day, M is a few days, L is a week or more.

## The fresh-eyes review of 4 December 2026

`reports/reviews/fresh-eyes-2026-12-04.md` (agent critic; 43 pictures in `docs/screenshots/review-1204/`) ranks what a stranger meets, in order. It is the plan for the rounds that follow. R-n is its rank.

| # | What | Size | State |
| --- | --- | --- | --- |
| R-1 | The first minute: seven plates at the first second, the courier's clock running through the flying lessons, a 10 px marker with no distance, a pale gull on pale walls | S–M | **Put right 8 December** (agent firstminute, `reports/agents/firstminute.md`): two plates at the first second, the clock from the end of the lessons, a pin with its distance, a wider rim and a contact shadow. Left: the gull on a pale quay is better, not solved (try a fill light on the hero gull); Bayard's Cove is not in the first sight (the old town hides it from the nest). The review's time and its par count from the end of the lessons (`Mission.timedFrom`) |
| R-2 | The town is nearly empty: about three townspeople in twenty town views | M | |
| R-3 | Flat grey quays and mud; roofs that crawl with a fine check and carry round pale blotches; plain box chimneys | M | Put right 8 December (`reports/agents/surfaces.md`): slates square to each ridge that fade to their mean with distance, stacks with pots and flashing, quays in setts with wheel lanes, mud with rills and stones. Still open: File 3's mud drawn whenever the Boat Float is dry in the free game |
| R-4 | Flight is hard work for a stranger: hands off the gull settles just above the stall and sinks; two flap keys; a 180° turn in 2.2 s | M | **Put right 8 December** (agent steadywing, `reports/agents/steadywing.md`): the default flight, "Standard issue", holds 11.5 m/s and its height hands off, turns half round in 1.5 s and cannot be stalled short of the brake; the old flight stays as "As nature intended" (Settings, Assists). Left: a real player in the seat (the cruise, the turn and the height hold are tuned by script); the chase camera lags a sharp climb (with R-5) |
| R-5 | Perches and openings face away from their subject; the chase camera can lose the gull | S each | File 1's Ready gate put right 8 December (`Mission.gateView`: the river and Kingswear over the gull on its nest). The other files' gates and the perches open |
| R-6 | File 1's marker leads to lunch while the dispatch is in the bill | S | **Put right 8 December**: `Mission.carriedOrder()`, in every file |
| R-7 | Terrain through the North Embankment beside the Boat Float's arch, about (−255, 420); pale blotches through the water along quay walls; dark triangles on the road at Kingswear (60, 70); a van in a roof's eaves by St Saviour's | S | Put right 8 December with R-3: the ground meets every wall at its foot, quay feet stand behind their faces, the arch is clean from the river; the van is out of the eaves. Still open: a half-metre sliver left of the arch at low water. The Kingswear road's darker tar is not one bad polygon: see R-11 |
| R-8 | The water: no reflection in open water, no contact at hulls or walls, a grey smear at a swimming gull's eye | M | |
| R-9 | Story payoffs not on screen (the hand and the mackerel, sugar, samovar, banner); bubbles with no speaker in view; the coach and Mother saying the same thing at once | M | Bubbles put right 8 December (within 60 m, on screen, in sight of the camera). The four payoffs built and on screen 8 December (`reports/agents/payoffs.md`): only `m2.tagged_grushkov` and `m2.compromised` are still unplayed. The coach no longer borrows Mother's words (File 6's night lesson reworded and kept quiet above 40 m, where she speaks; `tests/gull/coachvoice.test.ts` holds every lesson to it) |
| R-10 | The parade is thin: twelve men on an empty road, no band, crowd or flags | M | The proposal for a band is in `reports/agents/parade.md` |
| R-11 | Today's road paint in 1967: lane arrows and hatching at the Higher Ferry, a centre line in the lane at Bayard's Cove | M–L | Add to it the carriageway's tone. The lead's probe at Kingswear (60, 70) found the "dark rectangle" there is an ordinary carriageway: every road is drawn at `ASPHALT` 0x36342f (0.037 linear, `src/render/roads.ts`), today's black asphalt, against the terrain's painted tar at 0.275 (`src/render/ground67/paint.ts`). In shade beside tarred made ground it reads as a navy slab. In 1967 a town road was tar and chippings, weathered grey: bring the carriageway to about 0.10 to 0.14, with pictures before and after on both presets, by day and at dusk |
| R-12 | File 3 opens on File 1's roof, where the low tide cannot be seen; File 4's dusk has no evening light | S each | |
| R-13 | Crude props at the gull's eye: ten-sided bicycle wheels, flat-leaf trees, the first-person bill | M | |
| R-14 | Two visual languages: typewriter paper menus against a dark sans-serif HUD; smooth figures against a textured town | M | |
| R-15 | The title card and end sheets at 960×540; the debrief's two buttons that do the same thing | S | **Put right 8 December**: two columns on short screens, locked files a line each at 7.2:1, one button forward, the score clear of the foot |

## Needs the owner's decision

| # | What | Detail | Size |
| --- | --- | --- | --- |
| D1 | ~~Mission 2's hour does not suit its tide~~ | **Resolved, 1 December 2026.** File 2 now plays at 18.30 on Wednesday 7 June, near a spring high water. The story has the garrison on parade since 10.55, waiting for the tide to bring the Marshal's launch alongside (`M2_CONDITIONS`, `docs/story/bible.md`). The tide's time and height are plausible, not from a 1967 table. To go back to the morning, restore the two times in `M2_CONDITIONS` and the dateline in `src/gull/game/story/m2.ts`. | Done |
| D2 | **The `godot-v1` tag is not on GitHub** | Tag pushes are refused from the cloud session (HTTP 403). The Godot version is preserved as the branch `godot-v1-archive`. To add the tag: GitHub → Releases → Draft a new release → tag `godot-v1`, target `godot-v1-archive`. | 2 minutes |

## Mission 2

| # | What | Reproduce | Size |
| --- | --- | --- | --- |
| M2-1 | ~~The Wing's footprint is not drawn.~~ **Done, 4 December 2026 (agent parade, `reports/agents/parade.md`).** While the Wing is out, each of its eight drops is a square mark on the ground where it would land if the leader released now: hollow white for road, filled red for a man. Real drops land within 0.23 m of their marks. | File 2 → signal the Wing → fly along the column. | Done |
| M2-2 | ~~A failed pass is expensive.~~ **Done.** After a pass that leaves the formation standing the Wing circles for 2.5 s and re-forms on the leader with a fresh load; after the first signal from the hotel roof the call carries from anywhere. From a wasted pass to the formation broken, flown by the scripted player: 80 s before, 13 s now (`tests/gull/m2miss.test.ts` fails at 15). | File 2 → signal → release away from the column. | Done |
| M2-3 | ~~The pass only counts in front of the stand, and nothing on screen says when.~~ **Done.** The stretch is marked: whitewashed kerb stones, a white line and a string of red and white pennants across the road at each end. The watch plate counts down to the column's arrival and says so in bold while a strike counts (the column's middle between the lines, about 31 s in every 75, and 2.5 s of grace for drops already falling); a whistle sounds as it arrives. | File 2 → strike when the column is at either end of the Embankment. | Done |
| M2-4 | ~~Marchers step in fits.~~ **Done.** Each man walks at the column's pace with a limited correction (never below 0.55 of it while marching), his walk cycle timed to his speed; the column halts and turns about where it stands at each end of its beat (it used to march through itself). | Watch one soldier's feet closely in File 2. | Done |
| M2-5 | **Mission 2 is a single route.** Scout, signal, strike, steal, deliver, with no second way in (design review F3.2). A proposal is written and waits for the owner: "The Band" (`reports/agents/parade.md`, at the end): swap the Bandmaster's march list so the band plays a slow march as the column passes the stand at quick time; the formation tangles with no gull in sight. | Play File 2 twice. | M each |

## Mission 1 and the framework

| # | What | Reproduce | Size |
| --- | --- | --- | --- |
| F-1 | **The Ready gate's card covers the gull.** At the gate the card sits over the bottom third of the screen, where the gull stands. | File 1 → Begin operation. | S (package 3 rebuilds this screen) |
| F-2 | ~~Altitude reads 0 m on a rooftop.~~ **Fixed.** The readout is height above the water: 12 m on the Custom House gutter, 9 m on the hotel roof at Sandquay (seen 3 December 2026). | File 1, before taking off. | Done |
| F-3 | ~~Mission text names keys.~~ **Fixed.** Player-facing text carries action tokens (`{flap}`, `{scout}`) and the interface fills in the binding for the device in use (CLAUDE.md, rule 6; `tests/gull/text.test.ts`). | Any objective. | Done |
| F-4 | **The controls panel is 14 lines long** and shows on first play. | File 1, first run. | Package 3 |
| F-5 | **Losing the graphics context is handled but untested.** The game pauses and rebuilds the sky and water when the browser takes the context away. No automated test forces a loss. | In Chrome DevTools: `canvas.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()`. | S |
| F-6 | **Pre-compiling shaders during the briefing is unmeasured.** It was added to remove the hitch at the first frame of a mission; no before-and-after timing was taken on real hardware. | Profile File 1's first second on a laptop with integrated graphics. | S |
| F-7 | **The setup script of the cloud environment is unproven.** It runs `npm ci` when a session starts; it has not yet been through a fresh session. | Start a new cloud session on the `gull-britannia` environment. | — |
| F-8 | ~~The intercept's handwritten minute does not always match the report above it.~~ **Fixed in `611710e` (agent/qa).** An alternative intercept may carry its own minute; File 1's unseen and seen reports have their own. The same fault was in File 4 Compromised (a deck log of a stolen wheel with the wheel still aboard: it has its own log now) and File 5 Compromised (Krull's note). | File 1, unseen route, the intercept screen. | Done |
| F-9 | ~~A box floats in the air above the field-kitchen lane in File 1.~~ **Fixed in `f0236c1` (agent/qa).** It was the crate the courier sits on at his lunch, placed once when the view was built with the scene's water level of the last frame drawn: after a file at another tide (File 3) it stood 3.6 m up. It is placed each frame now, and the scene takes a day's water level as soon as the day is set (`c050d7f`). | File 3, then File 1, look up the lane from the Custom House towards the field kitchen. | Done |
| F-10 | ~~For about the first ten seconds of File 3 the river's water is drawn over the dry Boat Float.~~ **Fixed in `c050d7f` (agent/qa).** Not the vendored water: the first frame of a file placed the mission's mud, boats and people with the previous file's water level, 3.6 m low, under the water plane (a first frame lasts about ten seconds on a software renderer). The scene's water level is now set before anything is placed each frame. | File 3, at the start, from the Boat Float steps. | Done |
| F-11 | ~~File 4 opens on a black roof under a pale sky.~~ **Put right at File 4's opening, 3 December 2026 (`fa9eb57`).** The gull now stands on the hotel wing's mid-grey flat roof with a cream parapet (Sandquay as in 1967): the roof under the gull averages 60 of 255, where the old slate roof gave 7. Slate roofs elsewhere are still very dark at dusk; a twilight fill on the hemisphere light was tried on 2 December and is not the lever (+0.22 gave 9 of 255, +0.7 gave 15). If it matters in File 6, look at the roofs' own material, the exposure at dusk (`toneMappingExposure` falls to about 0.77) and the environment map. | File 4 → Begin operation. `tools/sandquayshots.json`, shot `m1_opening_chase`. | Done at File 4; S–M for slate at dusk |
| F-12 | **Left over from the menus by controller (4 December 2026, `reports/agents/padmenus.md`).** Not tried with a real controller (only a fake one in the `padmenus` suite; only the standard mapping is read). The Controls pages on the title and in the pause menu list keyboard bindings only. Clearing one binding needs the keyboard (reset works by controller). At 640×360 the cards are cramped once the prompts' plate is up, and the focus ring can be cut by a pixel or two at a scrolling edge. | Connect a controller; title → Controls; Settings → Controls. | S each |

## Dartmouth in 1967

Sources: `reports/Dartmouth and the Dart in 1967.md`, and the notes each agent kept in `docs/1967/`. What each agent
built, with its own list of what is still wrong, is in `reports/agents/` (fabric, afloat, wheels, layout, landmarks,
light, cast, green, ground, water, dressing, budget). Pictures from sixteen fixed viewpoints, before and after, are in
`docs/screenshots/1967/`.

### Put right in December 2026

| # | What was drawn | What is drawn now |
| --- | --- | --- |
| E-1 | The 2009 Higher Ferry | Floating bridge No. 7 of 1960, paddle wheels turning, in every file |
| E-2 | A modern passenger launch and a dark blue river boat | British Railways' *Adrian Gilbert* and *Humphrey Gilbert*; the white river boats, *Cardiff Castle* running to Totnes; the Lower Ferry as a float with the tugs *Hauley IV* and *V* |
| E-3 | No paddle steamers | *Kingswear Castle* laid up in Old Mill Creek, *Totnes Castle* with the sailing school's shed, *Duke of Devonshire* off Kingswear |
| E-4 | The river boats' modern pontoon | A covered timber station pontoon at Dartmouth and a smaller one at Kingswear, each on a plate-girder bridge; no mid-river pontoon |
| E-5 | No train at Kingswear | A green three-car Class 116 unit at the platform; the terminus, signal box and goods yard |
| E-6 | College Way and the Mount Boone estate | Removed; the ground is fields with hedgebanks. The road's cutting is still in the terrain model |
| E-8 | Darthaven's ground, cleared | British Railways' goods yard: sidings, a turntable pit, wagons, yard lamps, the railway wharf and its wall |
| E-10 | Sandquay as today, reduced to its front walkway | The marina's yard (`src/render/sandquay67/`, `docs/1967/sandquay.md`): today's terrace gone; a cream three-storey hotel with a red hipped roof and a flat-roofed wing (File 4's roof), long grey and cream sheds, pink and yellow gabled sheds, the engine house and its chimney, two slipways, the hard with yachts laid up, a gangway to the walkway. The hotel's place and the wing are inferred and guessed; the Boatel behind the North Embankment is still a guess |
| E-11 | The Dartmouth Clinic | The Cinema, on its footprint |
| E-12 | Bare ground on the Marks & Spencer plot | Western National's bus park with green buses and a coach |
| E-13 | Greenway Halt in the railway data | Left out |
| E-14 | Modern cars, yachts, street furniture and pedestrians | 27 period vehicles, a wooden moored fleet, K6 kiosks, pillar boxes, street lamps and poles, old and new road signs, townspeople and the garrison in 1967 dress |
| E-24 | Houses on steep streets drawn as slabs of six to nine storeys: a house's wall is carried down to the lowest ground round it, and it had windows on every floor all the way down (a house above Crowthers Hill stood 21 m tall over the street below) | More than two floors below the ground floor, the wall is a retaining wall of local rubble with no windows (`src/render/fabric/facade.ts`). Before and after: `docs/screenshots/1967/walls/` |
| E-25 | A terrace mapped as one long outline on a hill drawn as one flat-topped block, its roof at the highest house's height from end to end (the block above Crowthers Hill was 100 m long on a street that falls 17 m) | **Put right, 4 December 2026 (agent terraces, `reports/agents/terraces.md`).** 202 such outlines are drawn as 1,015 houses that step down with their streets (`src/render/fabric/terrace.ts`): each stands on its own piece of pavement, with its own gable, the ridge along the terrace and a stack on each party wall; the houses of one terrace share its walling and roof and differ only in paint. Steps between neighbours: 697 of 813 under 1 m, none of 2.8 m or more. Rebaked: 19,100 grid cells changed, all the scripted flights still pass. Pictures in `docs/screenshots/1967/terraces/` |
| — | Houses sunk below their streets; flat, modern fronts | Houses stand on their streets; sashes, panelled doors, period shopfronts and lettering, slate and chimneys; the Butterwalk, the bandstand, the Custom Houses, the hotels |
| — | Today's quays and open ground | Quays in setts and tar, ferry slips, flags along house fronts, clean path edges |
| — | Nothing said which year or whose town it was | Kommandatura orders, banners and checkpoints; borough, harbour, parish and railway notices; old-money prices; the regatta's dates |

### Still wrong

| # | What is drawn | What stood there in June 1967 | Size |
| --- | --- | --- | --- |
| E-7 | Today's Embankment | Up to 6 m narrower and lower. Not attempted | L |
| E-9 | Noss as a yard from the river (`src/render/sandquay67/`): two corrugated sheds, a building slip with a hull in red lead, sheerlegs, two cranes, the jetty. Places mostly guessed; not solid (outside the fine grids) | Philip & Son's working shipyard: the sheds' and slips' real places and heights, the southern slips, a ship alongside for repair (belongs with the boats afloat, as it follows the tide) | S |
| E-15 | Unverified: the real tide for each file; every buoy and light; the old Kingswear lighthouse | Needs a 1967 tide table, a chart and the 1960s Ordnance Survey sheets (the National Library of Scotland's viewer sits behind a CAPTCHA) | Owner or a library visit |
| E-16 | The Townstal industrial estate, the Milton Lane schools, Archway Drive and other estates with no date (listed in `docs/1967/layout.md` §5) | Mostly fields; each needs a date before it is removed | M |
| E-17 | Forms taken on trust: the Boatel, the Cinema's front, the goods yard's sidings, the garage on Townstal Road, No. 7's colours (white over green; one card of the mid-1960s suggests grey over red oxide), the Gilberts' livery | A check against dated photographs | Owner or a library visit |
| E-18 | Partly done (agent trees, `reports/agents/trees.md`): trees within 60 m get a close form with leaf sprays, near crowns get leaf break-up and a worn rim, hedgebanks are sheared to the ground with no steps. Still: hedges follow today's field edges; the close form switches off in dense wood past 400 trees; the after pictures on the higher preset, at dusk and at night are in `docs/screenshots/1967/trees/after-high/` (lead, 4 December: no fault seen) | 1967's hedges traced from the Ordnance Survey; a check of the close form on a real graphics card | S |
| E-26 | Left after E-25: a terrace on a street that is level along it and falls away behind (the white terrace over Kingswear's goods yard) keeps its tall back wall (E-24's retaining wall); 14 terraces whose street jumps 2.8 m or more between neighbours and 279 outlines that bend too sharply are left whole; an outline within 25 m of a notice or banner on a wall is left whole (the 73 m row at Kingswear, about (92, 85)), because the dressing hangs on whole outlines | Split the rest: houses along a level street with their gardens stepping down behind; the dressing to follow the houses | M |
| E-19 | Lettering on buses and number plates is too small to read in play; the Lower Ferry's flag is a line when seen edge on; deckchairs read as stripes from 20 to 30 m | — | S each |
| E-20 | Setts and flags are laid running north on the Dartmouth side and north-east at Kingswear | Courses along each quay | S |
| E-21 | The barrier arms and gateway poles outside the town's fine collision grid are not solid | — | S |
| E-22 | *Duke of Devonshire* is File 5's simple model: no bridge, boats or davits | Built up like the other two paddlers | S |
| E-23 | **Nothing has been seen on a real graphics card.** Every picture was taken on a software renderer. Frame rate, shadow quality and whether the surface shaders band on a card with weak `sin` precision are unknown | Open the live game with `?debug`, fly to the Boat Float, note the frame rate | Owner |

## Performance

| # | What | Measure | Size |
| --- | --- | --- | --- |
| P-1 | **Loading is still nine to ten seconds on a software renderer**: about 4.6 s building the scene and 3.5 s compiling shaders. Baking the collision grids took about two seconds off. Anything that animates during the load costs dearly there: a moving loading bar took the load from 9 s to 17 s. | `node tools/measure-load.cjs <url> 3` | M |
| P-3 | **Load time has no cap in CI.** Draw calls and triangles now do: the `budget` browser suite fails when a fixed view costs about a tenth more than it did (`docs/perf/budget-after.md`). Load time is still read by hand; the `gate` suite prints it in its log (about 12 s on the CI machine, 7 to 21 s between runs). A check that fails above, say, twice the usual time would catch a regression of several seconds. | `node tools/measure-load.cjs <url> 3` | S |
| P-2 | **Characters cost about 2,000 draw calls** in Mission 2: each figure is many small meshes (engine review R1). | `?debug` in File 2 | M |
| P-4 | ~~The `a11yfiles` browser suite takes 7 to 14 minutes on CI.~~ **Split, 3 December 2026.** File 6's checks are their own suite, `a11ylast`; `a11yfiles` keeps Files 3 to 5. Each builds one file. First run after the split: `a11yfiles` 10.6 min, `a11ylast` 5.7. The machine matters more than the suite: on the run beside it, unsplit, `a11yfiles` took 6.9 and `a11yends` 14.1. | The job times on GitHub | Done |
