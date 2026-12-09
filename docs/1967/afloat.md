# The river afloat, June 1967: a visual reference

What lay on the Dart from the harbour mouth to Noss in June 1967, written so that someone can model it. It covers the vessels, the structures they lay against and the moorings. Distances are in metres, colours in hex. Each entry gives its sources and a confidence: **high** means a full page states it; **medium** means a photograph, a postcard or one memoir supports it; **low** means it is inferred or general knowledge of the period. Anything assumed is marked *Assumption*.

The main source is the project's own research, `reports/Dartmouth and the Dart in 1967.md` (cited below as **R67**), which read most of the pages listed. This pass added the pages fetched on 2 December 2026, listed at the end. Simplon Postcards, kingswearcastle.org and Wikipedia were read as text. Francis Frith refused the automated reader (HTTP 403), so it was not retried. No picture is stored in the repository.

## How the river looked, in one paragraph

The river was a working harbour. In 1975, 75% of the activity on it was commercial (Dart Harbour, via R67). Picture a coaster or two on the buoys, and a small tanker alongside at Sandquay with fuel for the College. There were crabbers and launches, a few dozen wooden yachts on the trots, white river boats against the Embankment by the station, and two dark wooden passenger launches running from a roofed timber pontoon. The Lower Ferry was a black tug lashed to a low float carrying six cars, and the Higher Ferry was a paddle-driven floating bridge on chains. Three dead paddle steamers lay at moorings. There were no marinas with finger berths, apart from the small new one at Sandquay. Nothing was glass-fibre, nothing was grey plastic, and no ramps had chevrons.

## Vessels

### Higher Ferry: floating bridge No. 7 (1960)
- **What**: a flat steel pontoon hauled across on guide chains or cables and driven by a paddle wheel on each side, with diesel-electric drive. She carried 18 cars. Built by Philip & Son, who owned her.
- **Size**: about 42 m by 12 m. This is worked out from the 2009 ferry, which is "about 10 m longer and 6 m wider". Freeboard is about 1.0 m. *Assumption*: the freeboard.
- **Shape**: a rectangular pontoon with a hinged steel prow at each end, each hung on chains from a tall gallows frame. Plain curved paddle boxes sit amidships. A narrow two-storey control tower with a glazed wheelhouse stands on one side, with lattice gates at each end and pipe rails along the sides.
- **Colours**: on a mid-1960s card she is pale grey (`#c9ccc8`) over red oxide (`#6e3023`). By 1967–68 she is white (`#eeece4`) over mid-green (`#3f6b4a`). The game already draws her in white over green (File 5, `src/gull/view/m5props.ts`), and this pass keeps that one model. The grey would suit June a little better (R67); that choice is for the owner.
- **Where**: route (−224, 975) to (−7, 1292), all day.
- **Sources**: [Simplon, Dart car ferries](https://simplonpc.co.uk/DartCarFerries.html); [Wikipedia, Dartmouth Higher Ferry](https://en.wikipedia.org/wiki/Dartmouth_Higher_Ferry); R67.
- **Confidence**: high for identity and layout; medium for size and colour.

### Lower Ferry: tugs *Hauley IV* (1965) and *Hauley V* (1966) and numbered floats
- **Tug**: a diesel workboat, "from Philips". About 9.5 m by 3.6 m, freeboard about 1.0 m. *Assumption*: the size, kept from SailSim's tug. Black hull (`#18191b`), red boot-topping (`#7a2a20`), buff gunwale strake (`#c9a96e`). The small wheelhouse is red-brown (`#6b3a26`) on an early-1960s card and buff-yellow (`#d8b56a`) on a later one; this pass uses buff. Car tyres hang as fenders. She has **no radar**, no mast-head radar dome, no D-section rubber fendering and no hi-vis crew. Medium confidence.
- **Float**: a low steel pontoon with a timber deck (`#7a6a52`) and black sides. Each end has a ramp hung on chains from **four white posts**. There are white tubular rails (`#eeece4`), lattice gates, and tyres along the sides. Cars stand two abreast, **about six aboard** (three rows). She is lettered "DARTMOUTH FERRY FLOAT II" and the like. *Assumption*: about 25 m by 10 m, scaled from six cars. Low confidence for which floats were in use.
- **Wrong for 1967**: today's *Tom Casey* (1989) and *Tom Avis* (1994), eight-car decks, yellow-and-black hazard chevrons on the ramps, "DO NOT / BOARD" boards, hi-vis vests, and the tug *Hauley VI*.
- **Where**: (−295, 103) to (16, 41). Two units run in the day.
- **Sources**: [Simplon](https://simplonpc.co.uk/DartCarFerries.html) ("Hauley IV and V (from Philips, 1965 and 1966)"; postcards with Austin A40 and Ford Anglia aboard); R67.

### Passenger ferry: British Railways' *Adrian Gilbert* and *Humphrey Gilbert* (1957)
- **What**: "two purpose-built 55′ wooden motor boats", built by Blackmore & Sons of Bideford and run by British Railways from 1957 to 1972.
- **Size**: 17.6 m overall, 4.1 m beam, 1.5 m draught, 35 tons, 128 passengers. Freeboard about 1.1 m. *Assumption*: the freeboard.
- **Shape**: a long, low launch with an open well at the bow. A low saloon runs about two-thirds of her length with about ten square windows a side. A small raised wheelhouse sits at its fore end with a lifebuoy each side. A short, broad funnel stands behind the wheelhouse, and there is an open cockpit aft. She has no upper passenger deck.
- **Colours** (*Assumption*): black hull (`#1c1d1f`), varnished or white saloon (`#e9e4d6`), buff funnel with a black top (`#c9a96e` / `#1a1a1a`). This follows BR's ship livery before 1965; the only dated colour, "Rail Blue" in 1977, is too late. Undated monochrome photographs show a dark hull and a pale funnel with a dark top.
- **Where**: the covered station pontoon at Dartmouth to Kingswear station, every 15 minutes or so.
- **Sources**: [Wikipedia, MV Humphrey Gilbert](https://en.wikipedia.org/wiki/MV_Humphrey_Gilbert); [Simplon, BR Devon](https://simplonpc.co.uk/BR_Devon.html); R67 (Smart, *Harbour Papers IV*).
- **Confidence**: high for identity and size; low for colours.

### River Dart Steamboat Co.: five white motor vessels
| Vessel | Built | L × B (m) | Notes |
| --- | --- | --- | --- |
| *Cardiff Castle* | 1964 | 30.5 × 6.4 | Open main deck, wooden wheelhouse on a flying bridge; **no big deckhouse (that is from 1977)** |
| *Conway Castle* | 1963 | about 30 × 6.4 | Sister; long open promenade deck under an awning frame |
| *Dartmouth Castle* | 1948 | 26.5 × 6.1 | Wheelhouse from the 1907 paddler forward; tall ventilators; no funnel |
| *Berry Castle* | 1949 | 20 × 5.0 | Near-twin of *Dartmouth Castle*, smaller |
| *Seymour Castle* | 1938 | about 18 × 4.5 | Wooden |
- **Livery** (high: "the motor vessels had their hulls and cabin sides painted white", Wikipedia via R67): white hull (`#f2f1ec`), black rubbing band (`#1a1a1a`), red boot-topping (`#8a2a1f`), varnished teak wheelhouse (`#8a5a32`), white awning on a pipe frame (`#efeee8`), no funnel. Each flies a red swallow-tailed pennant lettered "R·D·S" in white (`#c8102e`) and, in the real 1967, a Red Ensign aft (in the game, the harbour ensign: see Ensign below).
- **Where**: by day, alongside the Embankment wall next to the station, starboard side to and bows up-river. At night, on moorings on the Kingswear side, heads up-river. One makes a tidal trip to Totnes.
- **Sources**: R67; [Wikipedia, River Dart Steamboat Co](https://en.wikipedia.org/wiki/River_Dart_Steamboat_Co); [Simplon, River Dart Steamboat Co](https://www.simplonpc.co.uk/RiverDartSBCo.html); [kingswearcastle.org, early 1960s](https://www.kingswearcastle.org/potm/october-2004-kingswear-castle-on-the-river-dart-in-the-early-1960s/) ("a large quantity of rubber tyres" along the side for landing at the quay).

### Three idle paddle steamers
- ***Kingswear Castle*** (1924): 34.7 m long, 5.3 m in the hull, 8.5 m over the paddle boxes. **Laid up in Old Mill Creek** from September 1965 and towed away on 28 August 1967. Black hull and saloon sides, a white band at the deck edge, white paddle-box faces with black slots, a buff funnel (`#d2ae62`) with a black top. Shabby: rust, bare varnish, no people, no smoke. High confidence. **She does not sail in 1967.**
- ***Totnes Castle*** (1923): a sister, about the same size. She was an accommodation ship for a sailing school: black hull, white paddle-box faces, a big pale two-storey timber shed (`#ddd6c2`) over her midships and after deck, a short funnel stump and no wheelhouse. On a river mooring; a photograph of about 1965 shows her mid-river off the town. *Assumption*: the exact mooring. High that she was there; low for where.
- ***Duke of Devonshire*** (ex-*Consul*, 1896): larger and sea-going, about 50 m by 6.1 m in the hull. *Assumption*: the size. Dark hull with a pale upper strake and paddle boxes, a tall pale funnel (`#d9cfa8`) with a dark top, a raised bridge over a deckhouse, one tall mast, boats in davits. A sailing-school ship **moored on the Kingswear side just below the Higher Ferry**. High confidence.
- **Sources**: R67, [kingswearcastle.org, October 1965](https://www.kingswearcastle.org/potm/october-2015-uk-paddle-steamers-october-1965/), [kingswearcastle.org, Consul](https://www.kingswearcastle.org/musings/4th-february-1965-consul/).

### Working craft
- **Coaster on the buoys**: German or Dutch, "around 160 ft" (49 m); *assume* a beam of 8 m and a loaded freeboard of 1.2 m. A raised forecastle, a long well deck with two hatches and derricks on a mast, and the bridge and engine room aft with a short funnel. Black hull (`#1e1f21`), red bottom, white bridge (`#efeee8`), buff or black funnel. Bound up-river for Totnes with timber. Medium confidence (one pilot's memoir of 1967, DHRG *River Dart Pilotage*, via R67).
- **Small coastal tanker at Sandquay**: "constantly tankers bringing fuel to Sandquay for the boilers" of the College. *Assume* about 40 m by 7.5 m. A low hull with the deck trunk and pipework forward, bridge and funnel aft, black hull and white bridge. Medium confidence that she belongs; low for her look. She must lie clear of File 4's submarine at (−222, 1170).
- **Crabbers and inshore boats**: wooden, carvel-built, about 9–12 m by 3.3–4 m. A deep forefoot, a high sheer forward, a small wheelhouse aft or amidships, a short mizzen with a steadying sail, and pot-haulers. Dark blue, green or red hulls (`#2f4a6b`, `#3b5d3a`, `#7a2424`) with a white or buff wheelhouse. *Assumption*: their numbers on the river; there is no source for the 1967 fleet. File 3's twelve in the Boat Float are the game's own.
- **Pilot launch *Sturdy***: an 18 ft (5.5 m) launch with an old petrol engine. Medium confidence.
- **Clinker dinghies and launches**: 3–5 m, varnished or white-painted, lying astern of the yachts and at the steps. *Assumption*: their number; general knowledge.
- **College boats**: midshipmen sailed dinghies on the river (early-1960s account), and picket boats raced at the College in 1962. The blue-and-white GRP picket boats date from 1975 and must not appear. Low confidence for what lay at Sandquay.

### The moored yachts of the 1960s
*Confidence: low for numbers and types on the Dart, which no source covers; medium for the general character of English cruising yachts of the period (general knowledge, labelled).* Build four to six types:

| Type | L × B (m) | Freeboard | Shape | Colours |
| --- | --- | --- | --- | --- |
| Gaff or Bermudian cutter, pre-war | 9–12 × 2.8–3.1 | 0.7–0.8 | Long keel, straight stem or spoon bow, a counter stern, low sheer that rises forward, a small doghouse, a bowsprit on the gaff boats | White (`#eeece4`), black (`#1c1d1f`) or dark blue (`#1f3550`) topsides, a red (`#7a2a20`) or green bottom, a varnished mahogany coachroof (`#7a4a2a`), a buff deck |
| Bermudian sloop, 1950s | 7.5–10 × 2.4–2.8 | 0.7 | Long keel, a spoon bow, a short counter or transom with an outboard rudder, a low coachroof | White or pale grey hull, red bottom, varnished trim |
| Motor-sailer | 9–11 × 3.2 | 1.0 | Deeper hull, a wheelhouse amidships, a short mast | White with a varnished wheelhouse |
| Motor launch or cabin cruiser (wooden) | 7–10 × 2.6–3 | 0.9 | Round-bilge, a vertical stem, a varnished forward cabin with round-cornered windows, an open cockpit aft | White or varnished hull |
| Clinker dinghy (tender) | 2.5–3.5 × 1.3 | 0.4 | Lapstrake planking, a wineglass transom | Varnished (`#8a5a32`) or white |

- **Rig at rest**: varnished wooden spars (`#b08a55`). The mainsail is furled on the boom under a **buff or tan canvas cover** (`#c9b98f`), sometimes a dark green one (`#3b4a3a`). The headsail is unbent and stowed below, so there is no furled genoa on the forestay. Shrouds run to chainplates and there is a burgee at the masthead. Cotton sails (cream) and early Terylene (white).
- **Lying**: fore and aft on the trots between buoys or piles, bow up-river (as `src/sim/env/trots.ts` already lays them), and on swinging moorings above. They were fewer than today; the game keeps about 40% of the mapped moorings, a judgement (R67).
- **Ensign**: in the real June 1967, a Red Ensign at the stern on a staff (high: merchant and private British vessels wore it). **In the game no British ensign flies** (the owner, 9 December 2026: "all ensigns, including royal ensigns, should be replaced by an invented russian version"). Every vessel wears one of two invented flags of the occupation (`src/render/occupationEnsigns.ts`), drawn in the garrison's colours with its badge, the brass lozenge with a teal pip; neither is a real state's flag and neither carries a real emblem. The **harbour ensign** (ferries, river boats, the coaster, the tanker, yachts, the Higher Ferry): red, with the naval ensign in the upper hoist. The **naval ensign** (the garrison's own craft): white, a teal band along the foot, a red star and the lozenge. The Yacht Club keeps its golden arrow in the fly of the harbour ensign; its crown is replaced by a star of the same size, on the ensign and on the burgee.

## Structures

### Dartmouth: the station pontoon and jetty (1928 bridge)
- **What**: a fixed jetty, then a steel bridge, then a roofed timber pontoon, at the station. This is where the passenger ferry landed.
- **Size**: the jetty is 4.1 m by 23.8 m and the covered pontoon is 21.3 m by 9.1 m. The 1928 steel bridges by John Lysaght & Co. were wide enough for a vehicle and had low walkways along the sides. The station building stood partly on oak piles over the water. High confidence.
- **Shape and colour** (*Assumption*: no colours are found): a timber deck (`#6b5a44`) on dark tarred piles (`#2e2a25`). The pontoon has a pitched corrugated-iron or slate-grey roof (`#55595a`) on timber posts, a white-painted valance and rails (`#e6e0d0`), black-tarred sides (`#1f1e1c`) and rope or tyre fenders. The bridge is a pair of plate-girder sides painted dark green or grey (`#3d4a40`).
- **Where**: off the station at about (−254, 345), the passenger ferry's Dartmouth end being (−243, 349). It replaces today's floating "Riverboat Pontoon" stage.
- **Sources**: [Wikipedia, Dartmouth railway station](https://en.wikipedia.org/wiki/Dartmouth_railway_station); R67 (Smart).

### Kingswear: the station landing
- The railway's Kingswear pontoon had a 1928 Lysaght steel bridge like Dartmouth's (high). *Assumption*: a smaller roofed timber pontoon on the same pattern beside the station, about 18 m by 7 m, which replaces today's open pontoon and aluminium truss gangway.

### Embankment wall and steps
- The river boats lay against the quay wall with tyres for fenders. There were iron ladders, mooring rings and bollards at the wall, and steps down at the Harbour Office and the Castle Ferry. These stay as they are. Medium confidence.

### Sandquay (Dart Marina, 1965)
- A modest marina, opened as one in 1965 on Philip & Son's old yard, with a hotel (1961). The 110 serviced berths date from 1994–97, so the 1967 marina was smaller. Its size is not given. **Model**: timber walkways on piles, no steel railings, a few yachts alongside. Keep the walkway File 4's Marshal walks: (−282, 1168) to (−246, 1187) to (−236, 1166). Low confidence for the layout.

### What goes
- Today's floating pontoons, which the 1967 filter already removes: Darthaven, Noss, the visitors' pontoons, the Kingswear K pontoons, the Deep Water Pontoons, the lettered Embankment pontoons and the college's pontoons.
- The "Riverboat Pontoon" stage in mid-river at (−154, 677): the boats lay at the quay wall in 1967.
- The Low Water Landing walkway on legs.
- Kingswear's floating T-head at (202, 359), between Darthaven and Hoodown, and its little fixed approach (214, 358).
- The lifeboat pontoon.

### Moorings and marks
- **Mooring buoys**: steel or wooden, round, about 0.6 m across. *Assumption*: painted black, red or white, with a pick-up buoy. Trots lie between pairs of buoys, and inshore on timber piles (dark, weedy at the foot: `#2e2a25` with green-brown weed, `#4a5a3a`).
- **Buoyage before 1977** (low; label it as an assumption): the UK used its own lateral system. Starboard-hand buoys were conical and painted black (or black and white chequered), port-hand buoys were can-shaped and red (or red and white chequered). A 1960s edition of Admiralty chart 2253 would settle it; it was not seen. Castle Ledge buoy and Checkstone buoy are named by the 1967 pilot.

## What would be wrong for 1967
- GRP (glass-fibre) hulls with moulded decks, sugar-scoop sterns and bathing platforms.
- Roller-furling headsails on the forestay; sprayhoods and biminis; stainless pulpits and guard-wire stanchions on small cruisers.
- RIBs, inflatables, jet-skis, outboard-driven plastic tenders.
- Radar arches, radar domes on small craft, satellite domes, aerial thickets.
- Aluminium truss gangways, steel safety railings, plastic or foam pontoon floats, finger berths outside Sandquay.
- Yellow-and-black hazard chevrons, hi-vis vests, printed safety boards.
- The 2009 cable ferry, *Dartmouth Princess*, *Hauley VI*, *Tom Casey* and *Tom Avis*, a navy-blue river fleet, and *Cardiff Castle*'s 1977 deckhouse.
- The *Kingswear Castle* steaming (she was laid up), the *Hindostan*, the lifeboat and the blue-and-white picket boats.
- Today's red and green IALA lateral buoys and yellow ship buoys (label as modern if kept).

## Sources read for this pass (2 December 2026)
- [Simplon Postcards, Dart car ferries](https://simplonpc.co.uk/DartCarFerries.html): *Hauley IV* and *V* from Philips, 1965 and 1966; the old Higher Ferry carried 18 cars; she was painted grey, green, red, then blue, as dated from the cars aboard.
- [Simplon Postcards, BR Devon](https://simplonpc.co.uk/BR_Devon.html): the *Gilberts* were run by BR from 1957 to 1972. No colours.
- [Wikipedia, MV Humphrey Gilbert](https://en.wikipedia.org/wiki/MV_Humphrey_Gilbert): 17.6 m by 4.1 m by 1.5 m, 34.65 t, 128 passengers; Rail Blue in June 1977.
- [Simplon Postcards, River Dart Steamboat Co](https://www.simplonpc.co.uk/RiverDartSBCo.html): fleet and dates. No colours in the text.
- [kingswearcastle.org, early 1960s](https://www.kingswearcastle.org/potm/october-2004-kingswear-castle-on-the-river-dart-in-the-early-1960s/): river boats starboard side to at the quay, tyres for fenders, night moorings on the Kingswear side heading up-river, "not a lot of room between the moorings".
- Francis Frith (*Dartmouth, Inner Harbour 1959*): refused the automated reader (HTTP 403). Not retried.
- A search for Dart crabbers of the 1960s found nothing specific to the Dart, so the crabbers above are general knowledge.
