# Gull Britannia: the third fresh-eyes review (critic3, 10 December 2026)

The second review is also dated 10 December 2026 (`fresh-eyes-2026-12-10.md`), so this one is filed as
`fresh-eyes-2026-12-10-third.md`. Its pictures are in `docs/screenshots/review-3/` (JPEG, quality 88, named in the
order looked at: `t` for the second review's views retaken, `k` the owner's lists, `m` the survey's stations, `n` the
gull's eye beside things, `o` File 6 by its clock, `h` the balanced preset). The step files that take them are in
`tools/review3/` (`node tools/review3/mk.cjs`, then `tools/review3/run.sh <url> <piece>…`).

Built from `origin/lead/oldtown` at 85f6e96, served by `vite preview`, headless Chromium on SwiftShader, 960×540,
the default preset unless the name starts with `h` (`?quality=high`).

## First impressions (written before reading the earlier reviews)

Written after the first forty pictures (the load, File 1's first minute, the cards, every Ready gate, a moment of each
file, free flight by the named places), one line each as a stranger would say it:

- **The load and title** (t01, t02): a typed Section G dossier, an honest wait message and a static bar. It looks
  deliberate and confident. The title's town panorama behind the card is pleasant but the far town is white boxes.
- **The briefing** (t03): the writing is the best thing on the screen. Borovsky, "punctual, homesick and devoted to
  his tea", sells the game in one sentence.
- **The Ready gate and the first second** (t04, t05): the first thing you see of the world is a huge flat grey roof
  filling the lower half, with the gull tucked into the bottom-right corner, half under the prompt plate. The view over
  the river beyond is lovely; the thing in front of you is a grey slab.
- **The first lesson** (t06, t07): as soon as the gull is up the town opens out and it is genuinely beautiful: the Boat
  Float, the Embankment busy with people and cars, the station pontoon, the ferries, the moorings, Kingswear's hill.
  This is the moment a stranger decides to stay. But Mother is still saying "You're on the nest" while you fly, and the
  yellow marker sits behind the gull's own body on the approach.
- **Landing** (t08 to t10): the HUD goes from two plates to five the instant you land (beak, height, place, the
  courier's clock, three orders, a toast, a prompt, Mother with key hints). In my run the orders still read "New
  order: Land on the station roof" and Mother still said "follow the marker and land on it" for the ten seconds after
  landing on it (to be checked by state, see T-5).
- **The end sheets** (t14 to t17): the intercepted carbon copy, Voronova's handwritten minute, the debrief and Form 7G
  are the funniest, best-made things in the game. But the photograph pinned to both sheets said DEVELOPING for the
  whole minute I looked at it.
- **Every Ready gate** (t20 to t25): File 2's gate is the best picture in the game: the parade on the Embankment, red
  banners and bunting, the crowd behind ropes, the timber-framed hotel. File 6's dusk over the Boat Float from the
  Royal Castle's battlements is the most atmospheric. Files 3 and 4 open on the same big flat roof as File 1, with the
  thing the file is about (the mud, S-197) a speck in the distance.
- **Play** (t26 to t31): the parade reads at once as an occupied town. At the gull's eye (t27) the people are paper
  dolls: square heads, painted faces, stiff limbs; the kerbs are oversized white blocks. The boat names in File 3 sit
  on the hulls now (SEAFLOWER DH 24). S-197 alongside her jetty is readable from the air; close to, her hull number
  read as a tiled "44-44-46-48".
- **Free flight** (t32 to t41): the old town from 15 m is the game at its best: the Royal Castle's gold lettering, the
  Butterwalk's black-and-white gables, the bandstand and its flower beds, Bayard's Cove's colour-washed terraces, the
  Royal Dart's clock tower. Further out it falls away: the College is a flat red slab, the trees on the hills are big
  angular cones, the moorings are rows of identical white sloops, the Sandquay car park is full of white modern-looking
  cars in rows. And one prompt, "Wind enough to kite. Turn to face it, over a wall or a ridge if you can.", sits on
  the screen over every one of the ten places.
- **The red-star flag** (t20, t26, t35): the occupation's invented banner, a plain red field with one yellow star,
  reads at a glance as the flag of Vietnam.

My one-line verdict before the rest: a beautiful, funny game that a stranger will like from 15 m up and from the end
sheets, and that still loses them in three places: the first grey roof, the HUD that floods on landing, and anything
seen at the gull's own eye (people, kerbs, the ground).

Corrections after checking by state (piece v): the photograph on the end sheets does develop, a minute late on this
machine (v03); and the stale orders and radio after File 1's landing are the frame clock in my runs (one frame every
3 to 10 s), not something I can call a fault. Both are kept above as I first wrote them.

## How the pictures were taken, and what that means for them

- 108 pictures in sixteen pieces (`tools/review3/<piece>.json`; the logs with every state read are in
  `tools/review3/logs/`): a to g retake the second review's views under the same names (`t` for its `r`); k the owner's
  lists of 9 December; m the survey's stations; n and x the gull's eye beside things and follow-ups; o File 6 by its own
  clock; p each file's first two minutes with held keys (read from state, no pictures); v checks by state; w walking;
  h the balanced preset (`?quality=high`); phone the landing page at 390×844.
- One picture took 30 to 60 s here (software rendering, a machine shared with other agents). The game drew one frame
  every 3 to 10 s in these runs (counted with `requestAnimationFrame` in piece v). **Everything that runs on the frame
  clock (toasts, radio lines, a prompt's eight seconds, the end sheets' photographs developing) barely moves in my
  runs**, so I do not count a stale line or a lingering prompt as a fault unless the game's own state says so.
- The poses use the test hook (`S.air`, `S.stand`, `S.at`, `S.station` in `tools/review3/mk.cjs`) and then let the game
  run; File 1's first minute (piece a), walking (w) and the lamp post (x) use held keys or the gull's own flight.

## The findings, ranked

Ranked by how much each would put a stranger off, or (where it is a missed delight) how much it would add. Sizes: S
under a day, M a few days, L a week or more.

### T-1. Three files still open on a big flat grey roof

Pictures: t04_ready_m1, t05_first_second, t21_ready_m3, t22_ready_m4; against t20_ready_m2 and t24_ready_m6.

- File 1's gate and first second (t04, t05): the lower half of the frame is the station's flat roof, a plain grey
  plane; the gull sits in the bottom-right corner, half under the prompt plate. The river beyond is lovely and the
  first lesson (t06) is the best view in the game, but the first thing in front of a stranger is a slab.
- File 3's gate (t21) now looks over the houses towards the Float, but the nest is still a speck on a large grey roof
  and the beached boats are far off. File 4's (t22) is a dark flat roof with S-197, the file's star, a grey bar in the
  distance.
- Files 2 and 6 show what a gate can be: the parade with its banners (t20); the Royal Castle's battlements over the lit
  Boat Float at dusk (t24).
- Where: the nest at (−330, 298) (Files 1 and 3); the Sandquay hotel wing (File 4).
- Reproduce: start the file and stop at the Ready slip (`tools/review3/c.json`, `a.json`).
- Good: the gull large in the lower middle, the roof under it a strip of slates or a parapet rather than half the
  frame, and the file's subject (the station roof and the Float, the mud and the Dorothy May, S-197 at the jetty) in
  the upper two thirds. Size S–M.

### T-2. The HUD floods at the moments that matter

Pictures: t08_landed, t48_hud_quiet, t29_m4_boat, t49_hud_busiest, o02_m6_2230, o03_m6_2245.

- File 1 opens quiet (two plates, t05: right). The moment the gull lands on the station roof it is five plates and a
  toast (t08). The quietest cruising state after the lessons is four plates with a seven-line bill of orders, about a
  third of the screen (t48).
- The busiest state (t49, staged as the layout suite stages it) is about twelve boxes: the gull and Borovsky, the two
  things the player watches, cannot be found.
- File 6's climax (o02, o03): two wind toasts stacked under the orders, the third cut off by the prompt, a hint plate
  with a double frame, COMPROMISED, the alert and the clock. Each is legible; together they are a wall of paper at the
  moment the story pays off.
- Reproduce: File 1, take off and land on the station roof; `tools/review3/g.json`; `o.json`.
- Good: one line of orders in flight (the current one), the bill on a key and for a few seconds when it changes; wind
  toasts replace one another rather than stack; at the climax only the clock, the alert and Mother. Size M.

### T-3. At the gull's eye the ground is blank and the people are paper dolls

Pictures: t27_m2_strike, t42_eye_quay, k03_cherub_street, k04_shops_duke_street, x09_kingswear_platform_eye,
m04_kingswear_station, m06_goods_yard, t10_after_ten_seconds; h07_shops_duke_street on the balanced preset.

- Every street, quay and forecourt at the gull's eye is one flat grey with a painted line (t42, k03, k04, x09, h07).
  The shopfronts above them are now rich; the ground under them is the plainest thing on screen. From the air the
  yards at Kingswear and Sandquay are large plain grey or dark speckled aprons (m04, m06, t39). This is the owner's
  "streets are low detail", still there.
- The kerbs at the parade are oversized white blocks (t27); the Embankment railings are chunky square posts (t10).
- People within about 4 m (t27) are flat-faced, square-headed and stiff; at 8 to 15 m (t42, x09, n05) they read well:
  1967 clothes (a red coat, a trilby, summer dresses), spread in twos and threes, not in rows.
- Good: setts, flags and granite kerbs in the old streets, tar with patches and drain covers on the Embankment, oil
  stains and puddles on the quays, ballast and sleepers in the yards; people at 2 to 4 m with a rounded head, a
  nose and a moving arm. Size M–L.

### T-4. The camera in tight places: wings across the screen, a wall that vanishes

Pictures: k05_shops_lower_street_low, x01_seven_stars_front_east, x02_seven_stars_front_north, t44_eye_pavement_duke.

- Flying low (5 to 7 m) along the old streets, the chase camera comes in so close that the gull's wing covers the lower
  half of the screen (k05) or its head and beak a third (x02). In Smith Street (x01) a whole wall turned see-through,
  showing the sky where a house should be. Whether that is the camera's near plane or a gap in the wall I could not
  tell from one picture; a stranger would call it a hole in the town (the owner's "gaps in walls").
- Standing on a roof's edge over Duke Street (t44), the gull is hidden under the prompt plate.
- Where: (−371, 324) at 7 m looking west; (−389, 336) at 7 m looking south; (−340, 300) at 6 m looking north.
- Good: in narrow streets the camera rises and draws back above the eaves rather than into the gull; the gull never
  under a plate; a wall the camera passes through fades rather than vanishing. Size M.

### T-5. Hills and woods are low-poly and toy-like

Pictures: t41_free_castle, m07_castle_st_petrox, k06_flag_royal_dart, t40_free_college, k11_college_banner,
m08_duke_of_devonshire.

- The wooded hills that frame every view are big angular cones and blobs on faceted slopes (t41, m08); the umbrella
  pines above Kingswear are flat green mushrooms on orange sticks (k06); the College's grounds are scattered trees on
  a flat dark lawn (t40, k11).
- The water and the town are now good enough that the hills are the thing that says "game".
- Good: canopy masses of oak and beech on the Dart's slopes, darker in the folds, with the odd conifer; parkland
  trees in groups; pines with layered heads. Size M–L.

### T-6. Named landmarks away from the waterfront are boxes

Pictures: m07_castle_st_petrox, m02_guildhall, m03_pannier_market, t40_free_college, k11_college_banner,
m08_duke_of_devonshire; against t33_free_butterwalk_duke, k02_cherub_air, m04_kingswear_station.

- Dartmouth Castle (m07) is a grey crenellated box on a lawn: no round tower, no St Petrox a stranger can pick out. It
  is the last station on Form 27G and the harbour mouth's landmark.
- The Guildhall's pin (m02) stands on a generic pitched block; the Pannier Market (m03) is a plain courtyard with no
  arcades.
- The College (t40, k11) is a flat red slab with two cupolas; the premier's 7 × 10 m banner on it is a red-and-gold
  patch from 40 m (k11).
- PS Duke of Devonshire (m08) from astern reads as a modern motor yacht; no paddle box or funnel shows from that side.
- The Royal Castle (gold lettering, battlements), the Butterwalk (granite piers, jetties), the Cherub, St Saviour's
  and Kingswear's station all read at once (t33, k02, k04, m01, m04). The rest should be held to them.
- Good: the castle's round tower and St Petrox beside it; the Guildhall's front; the market's granite arcades; the
  College's stone dressings and the banner legible from the river; the Duke's paddle boxes. Size L.

### T-7. On the Boat Float's survey station the gull stands on air

Pictures: n02_eye_boat_float_rail, x09c_boat_float_station_side.

- Form 27G's Boat Float station (−290, 389) puts the gull 5.5 m up (water at 1.2 m), on top of a tree between the
  Float's rail and the road (x09c, a fixed camera from the side; `World.footAt` there is 5.53 m). From the chase camera
  (n02) the camera sits inside the tree's crown, which is not drawn from inside, so the gull appears to stand in
  mid-air over the Float. This is the owner's "when the gull lands ... it seems to be floating in midair", at one of
  the first places a stranger lands.
- Reproduce: free flight, land on the Boat Float station; `S.station('boat-float', 270)` (`tools/review3/x.json`).
- Good: the station on the Float's rail or its steps; and a camera that leaves a crown it enters. Size S.

### T-8. The default flight never comes down

Numbers from `tools/review3/logs/p.log` and `v.log` (game state, real steps):

- Let go at 30 m over the harbour in calm air, the default "steady" gull holds 30 m and 11.5 m/s until it meets the
  shore (20 s, 248 m). With three seconds of {flap} and then hands off, File 2's gull flew straight on for two minutes,
  off the town to (−109, −400); File 3's flew 700 m up the river.
- The "natural" style (Settings) glides at about 10.8 to 1 in calm air (157 m for 14.6 m, sinking 0.7 m/s at 7.2 m/s),
  about right for a herring gull.
- So the owner's "the gull seems able to glide a bit longer than seems logical" is put right for the natural style and
  still true of what a stranger flies: the default bird, hands off, cruises level for ever.
- Good: the steady gull holds its height while the player steers, and after a few seconds with no input at all eases
  into a shallow glide (and visibly flaps while it holds height). Size S.

### T-9. The moorings and the Sandquay car park look modern

Pictures: t38_free_higher_ferry, t06_lesson_steer, t39_free_sandquay.

- The river moorings are rows of identical white sloops with tall pale masts (t38): today's GRP fleet. The moorings of
  1967 were a mix of varnished and painted wooden yachts, motor launches, gaff rigs and naval craft. This is the
  owner's "boats in the marina are inappropriate", still there.
- Sandquay (t39) has about twenty-five pale cars in neat rows on a large plain apron: it reads as a modern car park.
- Good: moorings in mixed colours, rigs and sizes, mostly wooden and darker; Sandquay with the yard's sheds, slipways
  and a few cars. Size M.

### T-10. The Seven Stars is named but not itself

Pictures: x02_seven_stars_front_north, k01_seven_stars_air, h06_seven_stars_air; against k02_cherub_air and
k03_cherub_street.

- The Cherub (k02, k03) is unmistakable: jettied, black and white, over Higher Street. Put right.
- The Seven Stars has its board, SEVEN STARS, on a plain white rendered front beside a TEA ROOMS (x02). From the air
  (k01) it is one white three-storey block among many. A Dartmothian looking for the town's oldest inn will not find
  it without the board.
- Good: the front `docs/1967/oldtown.md` describes (plastered timber framing, three storeys, the inn's door and a
  hanging sign), so it reads from the street's end. Size S–M.

### T-11. Kingswear: the railway now reads; the ground around it does not

Pictures: m04_kingswear_station, m05_kingswear_line_north, m06_goods_yard, x09_kingswear_platform_eye,
h09_kingswear_station, t37_free_kingswear_station_wharf.

- Put right: the island platform with a green diesel unit and passengers in 1960s coats (x09), several roads of track
  along the river wall with lamps (m05), the signal box with its brick base, the turntable ring and the signals (m06),
  the Royal Dart's clock tower next door (m04, t37).
- Still there: the yard and the station forecourt are a vast flat grey or dark speckled ground (m04, m06); the train
  shed looks glazed and new beside the timber shed the research describes (`docs/1967/kingswear.md`, section 2); a long
  pale block with rows of windows above the goods yard (m06) reads as modern flats.
- Good: ballast and cinders between the roads, wagons in the sidings, the shed in dark timber, and the village's
  houses in Kingswear's colours. Size M.

### T-12. The parade's banner reads as the flag of Vietnam

Pictures: t20_ready_m2, t26_m2_parade, t35_free_bayards_cove.

- The red banners along the parade route and by Bayard's Cove show, at the size a stranger sees them, a red field
  with one yellow star (the gold bar is lost at that size). At a glance that is a real state's flag. The occupier's
  flags are meant to be invented, and the satire is aimed at bureaucracy, not at a nation.
- Where: the parade's banners (`src/gull/view/paradeDressing.ts`). The ensigns (`src/render/occupationEnsigns.ts`,
  x05) are fine.
- Good: the bar or the lozenge large enough to read at 30 m, or the garrison's teal in the cloth, so that no reading
  of it is a real flag. Size S.

### T-13. The Boat Float's wall melts at the waterline

Pictures: t45_eye_swimming_boatfloat; against n03_eye_parked_cars_embankment.

- Swimming by the Boat Float's wall (−290, 395) the stones are stretched and wavy like melted crazy paving, with a dark
  U-shape on them (t45). The Embankment's wall at (−270, 296) is proper coursed stone (n03), so it is one wall's
  texture mapping.
- Good: the Float's wall coursed like the Embankment's. Size S.

### T-14. File 6: the sun hardly moves, and a stranger is "searching" at the first climb

Pictures: o01_m6_2215, o02_m6_2230, o03_m6_2245, t31_m6_ferry, t47_night_m6_town.

- At 22.15, 22.30 and 22.45 by the file's clock (o01 to o03) the sky over the College is nearly the same gold; at the
  last ferry it is still light. The file's note says the sun sets at about 22.24; the change on screen is small. The
  lit windows and lamps are lovely throughout (t47, o01).
- In every File 6 picture with the gull above about 16 m the alert is already SEARCHING (t31, t47, o01). The status
  plate says why (ODD: flying after dark) and the prompt says fly low: a good rule, but a stranger who takes off from
  the gate in the usual way meets an alert before anything has happened.
- Good: the sky visibly darker at 22.30 and blue-dark at 22.45, the lamps brighter as it goes; the after-dark lesson
  said before the first alert, or the first climb above the roofs forgiven once. Size S.

### T-15. The end sheets' photograph can say DEVELOPING for a minute

Pictures: t14_intercept, t15_debrief; against v03_intercept_after_sixty_seconds.

- On this slow machine the photograph pinned to the intercept and the debrief read DEVELOPING for over a minute (t14,
  t15). It does arrive (v03: the empty table at Bayard's Cove, a good picture). On a laptop it will be quicker, but a
  stranger on a weak machine sees a grey square on the payoff screen.
- Good: the photograph taken in the last frames of play, before the sheet goes up. Size S.

### Smaller things seen in passing

- Pale rings lie under the gull and on perches (t45, n04, m06, x08); "A drop lands here" explains one kind of ring but
  not the others.
- The Duke of Devonshire's deck at the gull's eye (n08) is plain white planes, and the distance tag sits on the gull.
- The place line still cuts ("The Boat Float · Dartmo…", n02, x09c).
- The title card's licence lines run off its foot at 540 lines (t02, t18).
- Hands off after a take-off, the steady gull flies straight out of the town with nothing to turn it (T-8): File 2's
  went two minutes south past the castle with no word from Mother.
- On the ground the distance tag of the pin often sits on the gull itself (w01, n08, t43).

## The second review's findings (S-1 to S-15), as a stranger would see them now

Read after my own list was written and committed. Verdicts from my pictures only.

| # | Second review | Verdict | From these pictures |
| --- | --- | --- | --- |
| S-1 | The game does not show itself until the third screen; the first second is a roof | **Half done** | The title now shows the town to the right of the card (t18) and the phone page has a picture (t50): right. File 1's gate and first second are still the grey roof with the gull in a corner (t04, t05): T-1 |
| S-2 | The HUD is never quiet | **Half done** | The first second is quiet (t05). Landing (t08), cruising (t48), the busiest state (t49) and File 6's climax (o03) are still crowded: T-2 |
| S-3 | The characters are not on screen | **Put right, mostly** | Borovsky's thought on screen over S-197 ("Dear Mama, today I guard a boat that goes under the water. I am on the part that does not.", x10); Mrs Wimbush's photograph and her line pinned at the side (t31b, t31c); the dachshund's master in uniform on the ferry (t30, t31c). Close to, people are still flat (T-3) |
| S-4 | Files 4 and 5 open on a crawling speckle | **Half done** | File 4's roof is calm (t22). File 5's gate (t23) still shows a fine noise on the Floating Bridge's shelter roof and a speckled ground |
| S-5 | Townspeople close to are blocks, standing in rows | **Half done** | The rows are gone: people in twos and threes, on benches, by the cart (t42, n05, x09). Within 4 m they are still stiff, square-headed and flat-faced (t27) |
| S-6 | The land away from the waterfront is blank; the castle in a blurred square | **Half done** | The blurred square is gone (m07, t41). The castle is a plain box (T-6), the hills are low-poly cones (T-5), the College's grounds and the yards are blank (t40, m04, t39) |
| S-7 | File 6's gate is a night that looks like day | **Put right** | Dusk, lit windows, the Float's lamps (t24, t47) |
| S-8 | File 3's first sight is a roof, not the mud | **Half done** | The gate looks over the houses towards the Float (t21), but the nest's roof fills the foreground and the mud is far off: T-1 |
| S-9 | Seams and glows on the water | **Put right, mostly** | Open water is clean to the far shore (t36, t38, k07); no band at the Embankment's wall (n03). The Boat Float's wall at the waterline is a smeared texture (T-13) |
| S-10 | The hero is small on the ground and the water | **Put right, mostly** | On the ground the camera comes in close (t42, k03, k04, x09b, w01). In narrow streets it now comes in too close (k05, x02: T-4) |
| S-11 | S-197 looks like a toy barge | **Put right** | A rounded hull with rust streaks, a planked casing, bollards, her lines (x10); from the air a boat at a jetty (t29) |
| S-12 | Free flight shows one lesson for ever | **Could not judge** | The kite prompt is in nearly every free-flight still (t32 to t41, k06, h02, m01 to m08) and was there 30 and 60 s after a pose (v.log), but only 6 to 9 frames were drawn in that minute here; the fix (said for 8 s) runs on the frame clock |
| S-13 | Small layout faults at 960×540 | **Half done** | The cards fit (t11 to t17). The place line still cuts ("The Boat Float · Dartmo…", n02); the title's licence lines still run off its foot (t02, t18) |
| S-14 | The story is told, not seen | **Put right** | The intercept carries a photograph of the empty table at Bayard's Cove (v03); on a slow machine it develops late (T-15) |
| S-15 | The phone page has no picture of the game | **Put right** | A picture of the town from the river under the title (t50) |

**First-review findings that have come back:** none outright. R-3's flat grey quays and forecourts were never fully
put right and are still the plainest thing at the gull's eye (T-3); R-13's crude props at the gull's eye now apply to
the people within 4 m rather than to the props (the hand cart, benches and lamps are good: w01, n05).

## The owner's sentences, one by one

### On the graphics (the earlier list)

| Sentence | Verdict | Picture |
| --- | --- | --- |
| "boats are merged in pontoons" | **Put right** | The Boat Float's boats lie apart, each on its own water (n02, x06, t32) |
| "houses are below street level" | **Put right, as far as seen** | Every street at the gull's eye has its houses standing on it (k03, k04, t44, x09b) |
| "streets are low detail" | **Still there** | Plain grey ground at the gull's eye (t42, k03, k04, h07): T-3 |
| "the entirety of Dartmouth and Kingswear lack 1967 detail" | **Half done** | The waterfront and the old town now carry 1967 in cars, clothes, shopfronts, posters, kiosks and the cinema (x09b, t34, k04, x03, k09); the hills, the moorings, the outer landmarks and the yards do not (T-5, T-6, T-9, T-11) |
| "boats in the marina are inappropriate" | **Still there** | Rows of white modern sloops (t38): T-9 |
| "ferries are too modern" | **Put right, mostly** | The Floating Bridge with its cabin tower (t23, t38), the car float and its tug (t36, t37), the passenger ferries at the pontoon (t20, n06). The Duke of Devonshire reads as a motor yacht from astern (m08) |
| "authentic 1967 layouts and car types" | **Put right (cars); not judged (layouts)** | A wood-framed estate and a dark saloon beside the gull (x09b), saloons in the bays (t34, t48). I could not check the street plan against 1967 maps |
| "it is critical that this is identified as 1967 Dartmouth" | **Half done** | From 15 m over the Boat Float, the Royal Castle and the Butterwalk (t32, t33) a Dartmothian knows it at once, and the cars and clothes say the sixties. From the hills, the College or the castle it could be any harbour town (t40, t41, m07) |

### The lists of 9 December

| Sentence | Verdict | Picture |
| --- | --- | --- |
| "two of the oldest pubs in Dartmouth are not represented (Seven Stars and Cherub)" | **Half done** | The Cherub is itself (k02, k03). The Seven Stars has its board on a plain front (x02, k01): T-10 |
| "Kingswear needs much greater accuracy, including the station and railway lines" | **Half done** | The station, the island platform, the roads, the box, the signals and the turntable read (m04, m05, m06, x09). The yard's ground, the shed's look and the blocks above it do not (T-11) |
| "All shop windows look the same ... blank slabs of grey" | **Put right** | BUTCHER, BANK, HAIRDRESSER, TOBACCONIST, ANTIQUES, TEA ROOMS, each with goods in the window (t44, k04, k05, x02, k03) |
| "flags hang and fly correctly, aligned with the flagpoles" | **Put right, as far as seen** | The Yacht Club's flag on its yard (x05), the parade's flags all flying one way (t26). I saw no flag apart from its pole |
| "Some boat names don't bond to the hull; they seem to float" | **Put right** | SEAFLOWER DH 24 and DOROTHY MAY painted on the hulls (t28) |
| "the gull seems able to glide a bit longer than seems logical" | **Half done** | The natural style glides at about 10.8 to 1; the default steady style never comes down hands off (T-8) |
| "windows do not line up with walls ... half windows on the corners ... gaps in walls" | **Put right, as far as seen; one doubt** | No half window or misaligned row in my pictures (k03, k04, t35, m02). One wall in Smith Street vanished as the camera came near (x01): a gap or the camera, T-4 |
| "all ensigns, including royal ensigns, should be replaced by an invented russian version" | **Put right** | The Yacht Club flies an invented ensign (x05). The parade's banner reads as a real flag at a glance (T-12) |
| "when the gull lands on the edge of a roof, it seems to be floating in midair" | **Still there in one place** | On the Boat Float's station the gull stands on a tree the camera hides (n02, x09c): T-7. On the Royal Castle's roof and the pontoon it stands on what is drawn (n01, n06) |
| "The gull should be able to walk on the ground" | **Put right** | Holding {forward} for two seconds on the Quay walked the gull 5 m (w01, `logs/w.log`) |
| "Cars seem to have tyres embedded in parking spaces" | **Put right** | Round tyres on the tarmac of a bay on the South Embankment (x09b) |
| "The gulls can fly through solid objects, for example, light poles" | **Put right** | Flown straight at the double lamp by the Boat Float (−342.1, 391) at 4.2 m, the gull stopped 0.37 m from its centre and stayed (`logs/x.log`); 154 posts are solid |
| "posters of the Russian premier ... newsstands with Russian Newspapers ... a Russian parody of 'You Only Live Twice'" | **Put right** | THE CINEMA with YOU ONLY QUEUE TWICE ("He stamps. He files. He waits. In Sepiacolour. Certificate A", x03); the ГАЗЕТЫ · ЖУРНАЛЫ kiosks with the day's papers (k09, k08); the premier's board on the gardens (k10). The College's banner of him is not legible from across the river (k11) |

## What is best about the game today (do not break these)

- **The writing.** The briefing (t03), the intercepted carbon copy with Voronova's minute (t14, v03), Form 7G (t17),
  Borovsky's letter home over S-197 (x10), Mother on the survey ("The battlements came with the front.", n01). It is
  the best thing in the game and it is now on screen in play, not only on paper.
- **The waterfront from 10 to 20 m.** The Boat Float, the Embankment's cars and people, the station and pontoon, the
  ferries (t06, t32, t34, h02). This is the shot to sell the game.
- **File 2's gate and parade** (t20, t26): an occupied town in one picture.
- **Dusk and night** in Files 4 and 6 (t24, t46, t47, o01): lit windows, lamps, the sun behind the College.
- **The old town's shopfronts and landmarks at the gull's eye** (k04, k03, x03, t44): the Butterwalk's piers, the
  Cherub's jetties, the cinema's poster, a BUTCHER and a BANK.
- **Kingswear's railway** (m04, m06, x09): a green diesel at the island platform with passengers in hats.
- **The survey** (n01, n02, n06, n08): STATION FIXED, a true line from Mother, the next pin. It gives free flight a
  purpose and teaches the town.
- **Collision that now holds:** lamp posts are solid, parked cars stand on their tyres, the gull walks.
- **The paper look of every card and plate**: one typewriter face and one paper (t03, t11, t17, t19).

## What I could not look at

- **The flight's feel.** Stills and state readings cannot show it. The scripted take-off and landing in File 1 passed
  in seconds (a.log); the glide figures are in T-8.
- **Anything on the frame clock.** The game drew one frame every 3 to 10 s in my runs, so I could not judge how long
  toasts, radio lines and lessons stay up (S-12), or whether Mother's first line lags the take-off ("You're on the
  nest" while airborne, t06, t48).
- **The payoffs in play**: File 2's column breaking under the Wing, File 4 inside the boat, File 5's exchange, File 6's
  searchlight and boom. My poses did not reach them; File 6's 22.45 found my idle gull on a hill with one order failed.
- **The dachshund close to.** My pose in File 5 put the gull in the water beside the ferry (t31c); I saw his master,
  not the dog's face.
- **A moored boat close to** (x07 missed: no boat at that spot) and **an ensign on a vessel** close to (x08: none in
  frame). I judged ensigns from the Yacht Club's flag only.
- **The premier's board close to** (x04 missed it); k10 shows it at 6 m.
- **Sound, a controller, a real GPU, and sizes other than 960×540 and the phone page.**
- **The 1967 street plan** against period maps.
