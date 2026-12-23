# The garrison's patrol vessels, and the crabbers alongside them (agent `flotilla`, O-57)

The owner, 15 December 2026: "Please have fishing boats moored alongside historically accurate Soviet patrol vessels
in Kingswear and Dartmouth."

The game's plan is `src/gull/game/flotilla.ts`, the drawing `src/render/afloat/patrol1967.ts`, the test
`tests/gull/flotilla.test.ts`. Confidence: **E** seen in a source (the date and page are given), **A** inferred or
from memory, said plainly.

## The sources read (15 December 2026)

English Wikipedia only, one request at a time. Pages read: *Kronshtadt-class submarine chaser*, *P 6-class torpedo
boat*, *Komar-class missile boat*, *Osa-class missile boat*, *Poti-class corvette*, *Stenka-class patrol boat*,
*Muravey-class patrol boat*, *List of ships of Russia by project number*. Two guessed titles were refused (a page for
the SO-1 class under two names) and were not chased: the list by project number confirms that Project 201 is the
SO-1 class and that English Wikipedia has no page for it. Nothing was copied: read for what each thing is.

## The small craft that could lie in a harbour this size in June 1967

| Type (project, Western name) | Length × beam × draught (m) | Built | In June 1967? | Outline | Source |
| --- | --- | --- | --- | --- | --- |
| Large submarine chaser, Project 122bis (Kronshtadt) | 52.24 × 6.55 × 2.2 | 1945–1955, 227 (175 navy, the rest border guard) | Yes: most paid off 1958–1970 | raised forecastle, one 85 mm gun, two single 37 mm, heavy machine guns, RBU rocket launchers on the later ships, depth-charge rails, a funnel | E (Wikipedia, the class's page); layout A |
| Small submarine chaser, Project 201 (SO-1) | about 42 × 6 × 2 (A, from memory) | late 1950s (A) | Yes (A) | low steel hull, no funnel, two twin 25 mm, four RBU-1200 forward | A: no page; the list confirms the project only |
| Torpedo boat, Project 183 (P 6) | 25.5 × 6.18 × 1.24, wooden | 1949–1960, about 421 | Yes (most retired by the 1980s) | flush deck, two twin 25 mm, two 533 mm tubes, eight depth charges, a radar mast, no funnel | E (the class's page); layout A |
| Missile boat on a P 6 type hull, Project 183R (Komar) | 25.4 × 6.24 | 1952 (commissions from)–1960 | Yes | the same boat with two hangars for missiles aft | E |
| Missile boat, Project 205 (Osa) | 38.6 × 7.64 × 1.73 | 1960–1973 | Yes | steel, four big missile boxes, two twin 30 mm | E |
| Small anti-submarine ship, Project 204 (Poti) | 59.4 × 7.9 × 2.0 | 1960–1968 | Yes | gas turbines exhausting at the transom, twin 57 mm, RBU-6000 or 2500 | E |
| Border patrol boat, Project 205P (Stenka) | 39.98 × 7.91 × 1.96 | 1967–1989 | **Too late**: the first of a long run in 1967; in June not a type a garrison abroad would have | twin 30 mm fore and aft, torpedo tubes | E |
| Patrol boat, Project 133 (Muravey) | 40 | 1976 onwards | **Too late** | hydrofoil | E |

The missile boats are left out on purpose: a missile in a harbour full of pleasure craft is not what the brief asks
for, and the Komar is a P 6 with hangars. The Poti is 59 m and a ship of the open sea.

## The two types chosen, and why

1. **Project 122bis, the large submarine chaser** (E for her figures). She looks like a small warship from any
   distance: a long hull with a raised forecastle, a gun in a shield, a bridge, a mast and **a funnel**. Many were in
   service in 1967 and the border guard had them too: the occupation's harbour patrol would. She is the big one, for
   the berth with the deeper water.
2. **Project 183, the P 6 torpedo boat** (E for her figures). Half the length, wooden, low and wide, **no funnel**,
   two torpedo tubes on her side decks. Built in hundreds and in every fleet in 1967. Beside the first she is plainly a
   different thing, and at 1.24 m draught she is the one that can lie at the Embankment.

The two differ in length (52 against 25.5 m), in having a funnel or not, in a raised forecastle against a flush deck,
and in a gun in a shield against open twin mounts and tubes.

### What is drawn, and how sure

Project 122bis (`p122`): length, beam and draught **E**. Everything else **A**, from the published armament and from
memory of the type's profile: the forecastle to abaft the funnel, 1.05 m over the main deck; the 85 mm gun in a shield
15 m abaft the stem; two rocket launchers abaft it; the bridge in two tiers with an open bridge and its canvas; a
tripod mast with the radar on a platform, its top 16.5 m over the water; one oval raked funnel; a boat on chocks; the
after deckhouse with one 37 mm on it and one on the quarterdeck; the depth-charge rails and throwers at the stern. The
grey (a light blue-grey), the black boot topping and red bottom are the period's Soviet naval paint (A).

Project 183 (`p183`): length, beam, draught, the guns and the tubes **E**; their places, the bridge, the open conning
position, the tripod with the radar's dome (her navigation radar is named on the page; its look is A), the stovepipe
and the depth charges at the stern **A**. Her forward twin mount is under its canvas.

**Near to (agent `airnavy`, 23 December 2026, O-86).** Read again for what each fitting is: the articles on the
Kronshtadt class, the P 6, the 52-K gun (the 85 mm), the 61-K (the 37 mm) and the RBU-1200 rocket launcher. From them:
which guns stood where, single or twin, in a shield or open; five barrels to a launcher (**E**). From memory of small
warships of the 1940s and 1950s (**A**): the forecastle running whole to the stem, the flat-faced shield, scuttles and
not a band of glass in the lower bridge, the pilot house's round clear-view panes, the wind deflector over the open
bridge, signal lamps, hawse pipes and anchors, the capstan, the charges' racks, floats, lockers, ventilators, the
aerials' wires, draught marks. The page for the 2M-3 twin 25 mm was not there to be read: that mount is from memory. The
picket boat is a type of nobody's: a requisitioned harbour launch, all **A**.

Numbers: the small craft carried numbers, not names (A). Theirs are invented: 41 on the torpedo boat, 138 on the submarine chaser, 14 on the picket boat (the garrison's launch is 07). No real ship's.

The ensign is the occupation's naval ensign (`src/render/occupationEnsigns.ts`), flown from a staff aft in the wind
where she lies (a pivot named `ensign`, as the cruiser's), larger than a small boat's.

### The crabbers

The town's crabbers are the moored fleet's own (`crabber` in `src/render/afloat/fleet1967.ts`, after
`docs/1967/afloat.md`): wheelhouse aft, a short mizzen with its steadying sail, a pot-hauler, pots. Alongside, one has
more pots stacked three high and one a heap of net. No name is drawn on them, as on the fleet's.

## Where they lie

**Dartmouth: the Embankment's wall north of the Boat Float's bridge** (the piece of wall at bearing 6° from
(−265.0, 417.0) to (−261.5, 449.8)), beside the garrison's post at Dartmouth station. The Embankment's wall has only
shallow water at its foot in the game's ground: the bake has its bed at −1.4 to −3.3 m ODN within 6 m of the wall all
the way from the Boat Float to Coronation Park, and the 8 m survey still less. A spring tide's low water is about
−2.4 m ODN, so no patrol vessel can lie against the wall and stay afloat. A scan of every straight piece of the wall
(a probe, not kept) found the deepest water for her 12 to 13 m out from this piece. So the group lies as crabbers did
at a wall that dries: **two crabbers abreast against the wall, the torpedo boat outside them**, 12.4 m from the wall
to her middle line, her bow down-river. At low water the crabbers sit on the mud, upright against each other (the
inner one from −1.0 m ODN on the tide, the outer one from −1.65 m); the torpedo boat floats, with about 0.4 m under her
keel at −2.4 m. Her gangway goes onto the outer crabber's deck: the garrison's sailors cross two crab boats to go
ashore, and that is the board's joke.

The group is 25 m north of the Boat Float's bridge (its mouth stays open), 65 m from the station pontoon and its
jetty, 100 m from the helicopters' station off the Embankment, clear of every mooring (none lies within 30 m of this
wall) and of every ferry's and river boat's track on a summer's day (`tests/gull/afloat.test.ts`).

**Kingswear: the outer face of the railway jetty's T-head** (`WHARF_JETTY`, `src/render/layout67/plan.ts`, kept as
it was at the lead's word; the head is 32 m along its face, centred on (30.6, 170.9), its outer face looking 318°).
The water off the head is the deepest along that shore in the game's ground: the bake's bed is −7.7 to −8.4 m ODN
within 15 m of it, so the submarine chaser (2.2 m) floats at every tide with more than 3 m under her keel. She lies
against the head, 3.8 m from its face to her middle line, her bow at 228° (down-river along the face); **two crabbers
lie outside her**, one abreast of her, the next outside that, both afloat. Here the crabbers have come to her: the
garrison's sailors step straight onto the jetty, and the crab boats need a form to land their catch across her deck
(the board says so). There is no brow drawn: she lies against the head's timber, which is her gangway (A).

The group is more than 120 m from every mooring's swing, clear of the trains' roads, the jetty's own root and the
ferries' routes, and 39 m and more from the helicopters' station off Kingswear station (`tests/gull/flotilla.test.ts`,
`afloat.test.ts`, `kingswear3.test.ts`). Read against the track plan of 1967 (`kingswearRoads67.ts` on the lead's branch `lead/track67`, read and not
merged): the nearest of its roads, the wharf's setts and the `wharf` line along the river wall, is about 52 m from any
hull, and every hull is afloat, so the trains' rule (2.5 m from a centre line) and the new one for trees (4 m,
`RAIL_TREES_M`) do not reach it. The free water along the wharf wall itself was not used: nobody has measured it
against that plan, and the jetty's head is the one place with water enough that is not in doubt.

## Not done, and why

- A rating on the quarterdeck: a figure would be one of the street's people (`LOOKOUTS` pattern), solid and part of
  the townsfolk's counts on both presets; the washing, the galley's stovepipe and the board carry the life instead.
