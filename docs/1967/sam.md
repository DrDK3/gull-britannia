# The garrison's missile batteries (agent battery, O-54)

The owner, 15 December 2026: "Install historically accurate Russian surface to air missile batteries in strategic
locations." What the Soviet air defence forces fielded in June 1967, how they laid it out, and what the game draws.
The plan is `src/gull/game/battery.ts`; the drawing `src/render/battery/index.ts`; the test `tests/gull/battery.test.ts`.

Confidence: **E** is read in a source of about the date or in a reference that cites one; **A** is inferred or from
memory of published figures and photographs, not checked here. The sources read were the English Wikipedia's articles
"S-75 Dvina" and "S-125 Neva/Pechora" (read 15 December 2026). Five more articles (the P-12 and P-15 radars, the 2K11,
the 2K12 and the ZSU-23-4) were asked for once and refused by the site's rate limit; they were not asked for again, and
what this page says of them is from memory (**A**).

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
| The P-12 early-warning radar: a van with a mast and an array of Yagi aerials | mast to 9.5 m; an array of 6 × 3 Yagis, 8.4 m wide | E that it is the P-12; A for its look and size |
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

## Paint

Garrison green (`GARRISON_GREEN`) on every vehicle, cabin and launcher, as the garrison's motors are: no number and no
emblem, since the brief asks for none beyond what the game already paints. The missiles are a pale grey with dark
noses and the booster's joint dark (A: photographs of the period show them light). Everything is matt.

## Words

The board at each gate, in the garrison's voice (`order-battery`, `src/render/dressing/texts.ts`): ЗАПРЕТНАЯ ЗОНА,
"Prohibited zone", the usual words on a military site's fence (fairly sure: a standard phrase), over "A MISSILE
BATTERY · THE AIR DEFENCE TROOP" and four rules, the first "Engages bombers. Lesser aircraft: Form 9-PVO." Mother says
one line the first time a free flight comes near each site (`BATTERY_LINES`, `src/gull/game/battery.ts`).
