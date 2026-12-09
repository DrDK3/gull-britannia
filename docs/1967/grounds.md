# The grounds in 1967: the College, the woods, the yards and the Guildhall

Agent grounds, review item S-6. What each change rests on, and what is estimated. **E** marks an estimate: a size,
a place or a look chosen because nothing found gives it.

Positions are metres east (e) and north (n) of the Royal Dart Yacht Club.

## The College's grounds (`src/render/green/grounds.ts`)

**Known.**
- The College's listing (Historic England 1208626, quoted in search results; the entry itself returned 403 here)
  puts the parade ground in front of and below the main range. An imperial stair leads up to the entrance block, and
  curving drives run up either side.
- The naval histories of the College say the level ground above the harbour slopes was leased for playing fields
  soon after it opened (1905).
- A naval college of the period kept a mast with a yard on its parade ground, with a saluting base for Divisions and
  passing-out. That much is general practice, not a source for Dartmouth's own.

**Read from the map.**
- The parade ground is the flat inside the service road's loop in front of the range (`public/geo/roads.json`):
  118 m by 40 m, along the range's bearing (50.7°). Its exact edge is **E**. It is tarred in `ground67/areas.ts`
  (`college-parade-ground`, confidence medium).
- The drive is Prince of Wales Drive, up from College Way. Flagstaff Road runs below the parade ground.
- The playing fields are the level ground inside Raleigh Road, to the west.

**Estimated (E).**
- The mast's place: the parade's river side, 24 m high, white, with a yard, a gaff and shrouds.
- The saluting base's place, size and rails: at the stair's foot, 5 m by 3.2 m.
- One cricket field, centred at (-955, 955), with a 58 m boundary. It has a square, a straw-coloured pitch with
  creases, a rope and sight screens (shader: `green/ground.ts`; screens: `green/townGreen.ts`).
- The lawns' outlines and their 9 m mowing stripes.
- The avenues: pairs of trees 13 to 14 m apart along the two drives. The clumps: eight, of 3 to 6 trees. Tree sizes
  are 9 to 16 m crowns. Devon Gardens Trust's account of the grounds could not be reached from here, so the planting
  is a general Edwardian parkland pattern, not a survey.
- Inside the estate the woodland plants no garden or hedgerow trees. The photograph's own woods stay as they are.

## The woods on the hills (`src/render/trees.ts`, `src/render/green/ground.ts`)

These are not new facts, only a better drawing of the woods the aerial picture already shows: the castle's hill,
Gallants Bower, the Kingswear side, the valley.

- Tried and taken out: sinking a wood's trees into a slope by up to 4.5 m, so the crowns closed over the bank as one
  canopy. Tree crowns are solid in the collision bake, and the lower crowns opened sight lines across the harbour.
  File 6's searchlight then found Mrs Wimbush on the Wing's route. It waits until the missions' sight lines can be
  re-tuned with it.
- Where the picture is dark green outside the towns, the ground under the trees is drawn as a wood's floor in shade.
  The blotches are about a crown wide.

## Kingswear's goods yard and wharf (`src/render/layout67/`)

**Known.** `docs/1967/layout.md` and `docs/1967/ground.md` give:
- the wharf closed to freight on 4 May 1964, and goods traffic ended on 14 June 1965, so the yard was idle in 1967;
- the sidings and the turntable;
- the coal merchants on the wharf;
- the rails in the wharf road's setts;
- that no source shows a crane on the wharf, so none is drawn.

**Estimated (E).**
- The rakes:
  - 21 wagons, in rakes on the yard road, the wharf siding, the carriage sidings and the wharf road;
  - stored and empty, as two years after the last goods train: wooden opens (some sheeted), vans, and a brake van at
    the end of each rake. None carries coal, since none came by rail after the wharf closed to freight in 1964;
  - their mix and places are **E**.
- Three coal bays on the wharf, for a merchant assumed to have stayed on, supplied by road (**E**). They are solid,
  so a gull can stand on them.
- Drums, crates, fish boxes, a barrow and stacked sleepers. These are drawing only (mesh `layout67-fine`, left out of
  the bake).
- The turntable is drawn as one piece: a pale coping, a dark pit, a pivot, and a bridge with handrails.

## Cars in rows (`src/render/layout67/carparks.ts`)

**Known.** The Dart Marina at Sandquay opened in 1958, and its hotel in 1961 (`docs/1967/sandquay.md`).

**Estimated (E).**
- That guests and berth-holders parked on the forecourt between the hotel and the river.
- Two rows of nine places, about one place in six empty.

The cars are drawing only (`parked-cars`, left out of the bake). Their list is not read by the people's plan, so no
bench moves.

**Not done: cars on the Quay.** Nothing found shows cars parked in rows on the Quay in 1967. The people's standing
plan, which this agent may not change, could also put people where the cars would go.

## The Guildhall (`src/render/landmarks.ts`, look `guildhall`)

**Known.** The listing is Grade II, Historic England 1218299, as quoted in `research_notes/Dartmouth and the Dart in
1967/verification_town_everyday.md` A4:
- dated 1849;
- local limestone rubble with Bath stone dressings, under a slate roof;
- restrained Tudor, two storeys;
- a large central Tudor-arch doorway;
- a balcony and steps both sides, with cast-iron railings;
- two ventilators with small spires through the ridge.

**Estimated (E).**
- The heights: plinth 1.6 m, eaves 10.4 m, ridge 15 m ODN.
- The ridge runs along Victoria Road.
- Five bays of mullioned windows with hood moulds.
- The window sizes. The upper sills are kept above the parade's banner.
- The east gable's stack.

**The survey station moved.** The Guildhall's survey station (`src/gull/game/survey.ts`) is now on the east gable
stack, at (-630.4, 318.5). It used to be on the old block's flat roof, and the roof is now pitched. On the stack it
stays more than 15 m from the parade banner. Its id, name and lines are unchanged.
