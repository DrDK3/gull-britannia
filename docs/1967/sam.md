# The garrison's missile batteries (agent battery, O-54)

The owner, 15 December 2026: "Install historically accurate Russian surface to air missile batteries in strategic
locations." What the Soviet air defence forces fielded in June 1967, how they laid it out, and what the game draws.
The plan is `src/gull/game/battery.ts`; the drawing `src/render/battery/` (redrawn piece by piece on 25 December, O-102:
"The drawing" below); the tests `tests/gull/battery.test.ts` and `tests/gull/batteryLook.test.ts`.

Confidence: **E** is read in a source of about the date or in a reference that cites one; **A** is inferred or from
memory of published figures and photographs, not checked here. The sources read were the English Wikipedia's articles
"S-75 Dvina" and "S-125 Neva/Pechora" (read 15 December 2026). Five more articles (the P-12 and P-15 radars, the 2K11,
the 2K12 and the ZSU-23-4) were asked for once and refused by the site's rate limit; they were not asked for again, and
what this page says of them is from memory (**A**). (On 25 December the P-15's, the P-12's, the S-75's and the S-125's were
read; what they added is in "The drawing". Nobody has read an article on the SNR-125, the launchers or the vehicles.)

## What was in service in June 1967

| System | In service | June 1967 | Confidence |
| --- | --- | --- | --- |
| S-75 (SA-2): Dvina, then Desna and Volkhov | deployed from 1957; Soviet deployment ended by the mid-1960s with perhaps 1,000 sites | the standard strategic system: drawn | E (Wikipedia: "Wide-scale deployment started in 1957"; "By the mid-1960s ... perhaps 1,000 operational sites") |
| S-125 (SA-3): Neva | first deployed 1961 to 1964 around Moscow and elsewhere | new, low-level: drawn | E (Wikipedia: "first deployed between 1961 and 1964") |
| S-125M Neva-M with the four-rail launcher | the article gives 1964 for the upgrade's development and 1970 for the S-125M system with the 5V27 missile | doubtful for June 1967: the park's launchers carry two | E for the dates the article gives; A that the four-rail launcher came with it |
| 2K11 Krug (SA-4), tracked | army air defence, entering service about 1965 | marginal: an army system on tracks, not the air defence forces' fixed site, and not what would hold a harbour: not drawn | A |
| 2K12 Kub (SA-6), tracked | trials in the late 1960s, service about 1970 | too late | A |
| ZSU-23-4 Shilka, tracked guns | about 1965 | a gun, not a missile; the garrison already has its tank: not drawn | A |
| 9K32 Strela-2 (SA-7), shoulder-fired | about 1968 | too late | A |

## The S-75 site (the hill)

What the record has (Wikipedia, "Site layout", **E**): six semi-fixed single-rail launchers "approximately 60 to 100 m
apart from each other in a hexagonal 'flower' pattern, with radars and guidance systems placed in the center"; the
missiles "spaced out every 60 degrees on launcher platforms that could be rotated to point in the same general
direction", because the early guidance radar saw only about 20 degrees; "another six missiles are stored on
tractor-trailers near the center"; "the flower-like road arrangement was used to allow the trailers to access the six
launchers without having to negotiate tight corners", and it was easily seen from the air. The fire-control radar
(SNR-75) has its aerials on top of "a large operator's cabin, and the entire system rotated": a parabolic command
antenna on the left, two trough-shaped Lewis scanners (one scanning horizontally, one vertically), and, from the Desna
and Volkhov on, two more narrow-beam parabolic dishes "above and in front of" the horizontal one. The battalion's
early-warning radar is the P-12 (**E**: the article names it).

What is drawn, and how sure:

| Thing | Drawn | Confidence |
| --- | --- | --- |
| Six launchers on a ring, all trained one way (bearing 150, to the sea) | ring radius 52 m: launchers 52 m apart, against the record's 60 to 100. **Drawn tighter than life by about a seventh** (the field between the coast road and a ring of trees holds no more) | E for the pattern; the tightening is the game's |
| The launcher: a cruciform base on four outriggers with jacks, a turntable, the trunnion on two cheeks, a launch beam under the missile, the elevating ram | base 3 m square, 0.9 m high; outriggers 7.6 m across; trunnion 2.1 m up; missile at 22 degrees | A (from photographs remembered) |
| The missile (V-750 family): booster with four big cropped-delta fins; sustainer with mid fins and small nose fins | 10.6 m long; booster 3.4 m long and 0.654 m across; sustainer 0.5 m; fin spans 2.2, 1.7, 0.6 m | E for the fins' arrangement (Wikipedia, "Missile"); A for the sizes |
| Earth revetments round each launcher, open towards the middle | 7.5 m inside, 12 m outside at the foot, 2.4 m high, turfed, an 80-degree mouth | A |
| The flower track: a ring about the middle and a loop out to each revetment's mouth, the way in from the gate | gravel, 3.5 m wide | E for the pattern; A for the sizes |
| The fire-control radar's antenna cabin with its aerials on a turntable | cabin 2.7 × 6.2 × 3.3 m; a horizontal trough 4.8 m wide, a vertical 4.4 m tall, the command dish and two narrow-beam dishes | E for the arrangement; A for the sizes |
| Three control and equipment cabins, two generators | trailers 2.5 × 7 × 3.3 m; generators 2.3 × 5.4 × 2.7 m | A |
| The P-12 early-warning radar: a van with a mast and an array of Yagi aerials | mast to 9.5 m; twelve Yagis, six over six, 8.4 m wide (it was three rows of six until 25 December) | E that it is the P-12, and for the twelve in two sets of six, one above the other (Wikipedia, "P-12 radar"); A for its size and the lattice mast |
| Two transloaders with a missile each, near the middle; the lorry that draws them and a box body (the motors' `zil6` and `zilbox`, `GARRISON_MOTORS`) | trailers 11 m long, unhitched on their landing legs | E for the transloaders near the middle; A for the rest |
| The cables from the middle to each launcher, along the ground | drawing | A |
| A wire round it all, concrete posts, three strands, a gate with a pole barrier, the board | 74 m from the middle | A |
| A samovar on the generator | brass | the game's |

Where (the brief's "strategic"): the open field on the top of the hill south-west of the town, centre (-1215, -350),
161 m over the sea. It looks down on the harbour's mouth and the sea beyond, which is the way a bomber comes; it is
86 m from the coast road, 84 m from the ring of trees east of it, and on no file's ground. It is in the hill box of
the flight area (`HILL_BOX`), on the `hill` and `harbour` grids' join; no ground is levelled.

## The S-125 site (Coronation Park)

What the record has (Wikipedia, **E**): the S-125 is "somewhat mobile"; "the missiles are typically deployed on fixed
turrets containing two or four"; the launchers are "accompanied by a command building or truck and three primary radar
systems": the P-15 ("Flat Face") target acquisition radar "mounted on a van", the SNR-125 ("Low Blow") tracking and
guidance radar "on a trailer" with its narrow-beam transmitter and receiver, two wide-beam receiving troughs, a command
transmitter aerial and a camera, and a height finder. The two-stage missile has a solid booster and a solid sustainer.

| Thing | Drawn | Confidence |
| --- | --- | --- |
| Four launchers with two missiles each, side by side, all trained one way (bearing 165, down the river to the sea) | ring radius 22 m | E for two (or four) to a launcher; A that June 1967 had two; A that the pair is side by side |
| The missile (V-600 family) | 5.9 m; booster 2.3 m long and 0.55 m across; sustainer 0.375 m | E for the 5V27's 6.09 m and 0.375 m (a later missile); A for the V-600's |
| Sandbag revetments round each launcher | 4.6 to 6.2 m out, 1.3 m high | A |
| The SNR-125 antenna trailer with its aerials on a turntable | deck 2.5 × 6 × 2 m; the big transmitter dish, two troughs at an angle, the command aerial over them, a camera's box | E for the parts; A for the look and sizes |
| The control cabin, the P-15 van with its two elliptical dishes, a generator | as on the hill | E that the P-15 is on a van; A for the rest |

Where: Coronation Park, on the North Embankment, centre (-292, 812), 2.9 m over the sea, on the park's open lawn. It
covers the river's reach from the harbour to the College and Sandquay, where S-197 lies. **Its ring of 22 m is the
park's size, not the record's**, which was not read here. The patrol's path on the park's west side and the North
Embankment's footway on the east are 14 and 13 m from its wire.

## Practice firings (the lead, O-74)

The owner, 16 December 2026: "Please enable random testing of SAM missiles against gulls." The driver is
`src/gull/game/samPractice.ts`, the mission's part `src/gull/game/samPlay.ts`, the drawing
`src/gull/view/samView.ts` and `buildLaunchers` in `src/render/battery/launcher.ts`; the test is
`tests/gull/samPractice.test.ts`. The English Wikipedia's "S-75 Dvina" was read once more for this section
(16 December 2026); nothing else was.

**What the record has.**

| | The record | Confidence |
| --- | --- | --- |
| Guidance | Radio command: the site's guidance radar follows both the target and the missile, and the missile is steered from the ground | E (Wikipedia, "S-75 Dvina": "Radio control command guidance") |
| The round's flight | The booster burns four to five seconds, the main engine about twenty-two, to about Mach 3 (the article's table gives Mach 3.5 as the greatest) | E (the same article) |
| How near it can engage | The first Dvina: no nearer than 8 km, and nothing under 450 m of height | E (the same article: "a minimum range of 8 km", "between 450 and 25,000 m") |
| Target missiles | Rounds of the family were made as targets for practice (the article lists RM-75 target missiles for low and for high altitude) | E (the same article's list of variants) |
| A round that finds nothing | Destroys itself | E in part (the same article tells of the wreck of a "self-destructed missile" in 1965); that every round did so at the end of its flight is A |
| The S-125's figures | A solid booster and sustainer, a shorter least range and a lower floor than the S-75's (it was built for low flyers) | A (from memory; its article was not read again) |
| Live practice | Soviet air defence units fired live rounds on ranges in the steppe, not from their own sites over a town | A |

**What the game does, and why it is not the record.** A real round could not be fired at anything in this harbour:
the nearest thing it could engage is further off than the game's whole map, and no radar of 1967 would hold a gull.
The game's practice round is a slapstick of the real thing, at the game's own scale, with the record's order of
events kept: a warning, the launcher laid, a boost in which the round goes where the rail pointed, then steering by
command while the radar holds its target, and a round that destroys itself rather than come down. Every figure below
is the game's (`SAM_FIGURES`, `samPractice.ts`).

| | S-125, Coronation Park | S-75, the hill |
| --- | --- | --- |
| Holds a flying gull within | 360 m | 520 m |
| Not nearer than | 60 m | 90 m |
| Not lower than, over its own horizon | 3° | 3° |
| The round's speed | 75 m/s | 90 m/s |
| Unguided for (its boost) | 0.9 s | 1.3 s |
| Turns at most | 0.55 rad/s | 0.4 rad/s |
| Destroys itself after | 6.5 s | 8 s |

- **When.** By a seeded schedule (`SAM_POLICY`): free flight, a practice every three to five minutes at the site nearer
  the gull; Files 1, 3 and 4, the park's, twice at most (the files the aircraft fly in). None in a file's lessons, for a
  while after them, or while an aircraft's, a helicopter's or the tank's warning is on the plate.
- **The warning.** The radar must hold the gull for a second and a half; then a hand siren at the site, the plate
  ("Battery tracking you · get behind a roof · 7 s"), Mother once a file, and the practice launcher seen coming round
  and lifting. Never fewer than seven seconds from the siren to the round.
- **The answer the player is told: get behind a roof.** The radar holds only a flying gull it can see, three degrees
  and more over its own horizon: behind a roof or a hill, low over the water, or on its feet, the gull is lost, and
  after two and a half seconds the battery stands down and says so. It also stands down for a gull inside its least
  range, over what the launcher can lift to (58°), with something drawn in the rail's line, or sitting on the
  launcher. A gull with a thing of the file in its beak is never taken up at all.
- **The round.** Painted with three red bands (the game's own mark of a practice round; A). It bursts in chalk on
  whatever it meets, and by itself when its motor is spent, so it never comes down anywhere. Within 2.2 m of a flying
  gull the gull is marked: a tumble, the beak emptied, the breath gone and one rung of the alert ladder, which stops
  short of the top, exactly as an aircraft's strike. Within 9 m it is a shove. A gull on its feet is never touched.
- **With no gull in its beam** the practice finds an echo over the water after eight to twenty seconds and fires at
  that: the town sees what the battery is, and Mother says so once.
- **Afterwards** the rail is empty for two and a half minutes, and then a new round is on it. The practice launcher's
  missiles are the driver's own solids (a mover each, tipped with the launcher), so an empty rail leaves nothing solid
  that cannot be seen; every other missile is in the bake's list as before.

Open, for the owner: D118 (how often, and in which files) and D119 (whether a marked gull should cost more than a
tumble and a rung): `reports/backlog.md`.

## The battery stands to (agent launchers, O-79)

The owner, 22 December 2026: "I want SAM modules to come to life as the gull passes - with random test firing". The
driver is `src/gull/game/samPractice.ts` (the sites' waking, every launcher's lay), the mission's part
`src/gull/game/samPlay.ts` (the radar's eye, each launcher's free lays), the drawing `src/render/battery/index.ts` and
`src/gull/view/samView.ts`; the test is `tests/gull/samWake.test.ts`. Nothing new was read for this section: all of it
is assumed (A), in the game's scale and for its comedy.

| | What the game does | Confidence |
| --- | --- | --- |
| A site at readiness follows what its radar holds | A site wakes for a flying gull its radar holds for half a second within 330 m (the park) or 420 m (the hill), with the practice's rules of sight: flying, three degrees over its horizon, nothing in the way | A |
| The guidance radar | Its aerials turn and nod to the gull (1.1 rad/s round, 0.7 up); the turntable stands | A (a real SNR turned its whole cabin's aerial post; the game turns the aerials only) |
| The search radars | The hill's P-12 and the park's P-15 turn always, by the clock (still under reduced motion) | A |
| Every launcher follows | Each comes round to the gull at the practice launcher's rates, from its own start (0.15 to 1.4 s after the waking) and a beat behind it (0.3 to 0.9 s), inside its stops (the hill's SM-63, 8 to 48°: past 48° its long missile's tail met the outriggers and the turf; the park's 8 to 58°) | A |
| Stand-down | Five seconds after the gull is lost the launchers go home one by one, a second or so apart, and the aerial with them | A |
| The klaxon | Twice, quick and lower than the practice's siren, when a site wakes after half a minute or more asleep | A |
| The lamp | A red lamp on the control cabin's roof while the site is awake; it swells and fades over 2.4 s, steady under reduced motion | A |
| A practice by waking | A waking is a practice, by a seeded draw, about one in two in free flight and one in four in Files 1, 3 and 4 (within their two), never within 75 s of the site's last, never with the rail empty | A |
| A crew that stands by | A launcher whose revetment a gull stands in does not move until it has gone | A |

**Where each launcher may go.** No launcher swings where its missiles or its beam would meet anything drawn: the
mission works out, on the world, where each may be laid (72 bearings by 6° of lift) as the gull nears the site, and a
launcher that would pass through a fouled lay goes the other way round, lifts first, or stays. On the real town every
launcher's pose at rest is free and most of its sky is open; the hill's 48° row is fouled behind most of them (its
tails in the turf).

**How high a nose goes.** At full lift on any bearing the highest missile's nose is 8.6 m over datum in the park
(5.6 m over its launcher's ground) and 169.4 m on the hill (8.1 m over its ground of 161.2 m). The jets' line is 44 m
over datum at the harbour, and its nearest point of `RIVER_PATH` is 289 m from the park and 1,138 m from the hill; the helicopters' stations are open water
more than 250 m from either site, at 84 m.

Open, for the owner: D154 (how often a waking is a practice, and the gap), D155 (which files wake and fire), D156
(only the practice launcher fires): `reports/backlog.md`.

## The drawing (agent sams, O-102)

The owner, 25 December 2026: "please improve graphic fidelity of SAM sights". Every piece is drawn again where it
stood; no figure of the plan changed, so nothing solid did. Read for it, once each: the English Wikipedia's "S-75
Dvina", "P-15 radar", "P-12 radar" and "S-125 Neva/Pechora" (nothing copied). Everything else is from memory (A).

| Piece | What it has now | Confidence |
| --- | --- | --- |
| V-750 | an ogive nose behind a probe, the fuze's dark bands, four strip aerials between the nose fins and the wings, cable ducts, the control fins at the sustainer's very rear, a conical joint, the booster with small control surfaces in its fins' trailing edges and an open nozzle | E for the fins' four sets, the control surfaces in the booster's fins and the strip aerials' place (the article's "Missile"); A for every size, and for the probe |
| V-600 | moving fins at the nose, wings with ailerons, broad booster fins | A |
| The SM-63's and the 5P71's works | base with hatches and tread, I-section outriggers on screw jacks, ring, cheeks on a trunnion, traversing gear, oil tank, hand wheel, a beam with lightening holes, its rail, shoes and stop, a ram of a barrel and a bright rod; behind the SM-63 a small blast plate that turns with it | A |
| SNR-75 | seen from the front: the command dish at the left, the lying trough over the cabin, the narrow-beam dishes above and before it, the standing trough at the right (they were the other way about until 25 December) | E for which is on which side and for the two dishes (the S-75 article); A for ribs, stays and scanner boxes |
| P-15 | two open-frame elliptical reflectors, one over the other, a horn on a boom to each | E ("P-15 radar": two such aerials, each with its own feed); A for sizes and the bars' number |
| SNR-125 | a deep dish, two troughs as the strokes of a V, the command aerial over them, a camera | E for the parts; A for the look |
| Cabins, vans, generators, trailers | two-axle trailers on legs and chocks, doors with steps, ladders, louvres, cable panels, a radiator, drums | A |
| Markings | an invented number on each booster (3067, 6112) and nothing else; no unit's mark | the game's |
| Ground | banks worn at the mouth, sandbags in bond, ruts, cables under boards, duckboards, a fire point, a net on poles over two of the hill's cabins, the wire with cranked posts and a coil, a counterweighted pole, a striped sentry's box | A |

The bank has a step half way up it because the solid under it is two boxes, and a gull must stand where it looks to
stand (0.15 m, held by the test). The net, the wire, the drums, the sentry's box and the fire point are drawing only.

## Paint

Garrison green (`GARRISON_GREEN`) on every vehicle, cabin and launcher, as the garrison's motors are: no number and no
emblem on them (the missiles carry an invented stock number: "The drawing"). The missiles are a pale grey with dark
noses and the booster's joint dark (A: photographs of the period show them light). Everything is matt but
glass, a ram's rod and the samovar.

## Words

The board at each gate, in the garrison's voice (`order-battery`, `src/render/dressing/texts.ts`): ЗАПРЕТНАЯ ЗОНА,
"Prohibited zone", the usual words on a military site's fence (fairly sure: a standard phrase), over "A MISSILE
BATTERY · THE AIR DEFENCE TROOP" and four rules, the first "Engages bombers. Lesser aircraft: Form 9-PVO." Mother says
one line the first time a free flight comes near each site (`BATTERY_LINES`, `src/gull/game/battery.ts`).
