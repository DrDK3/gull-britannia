import { facingDir, type LandmarkSpec } from '../landmarks';
import { agincourtFront, mansionHouseFront, oldPostOfficeFront, shamblesFront, tudorHouseFront } from './oldHouses';

/**
 * Gull Britannia (oldtown): Dartmouth's old town as a Dartmothian would look for it in June 1967 (docs/1967/oldtown.md).
 * Which of the data's footprints are which buildings, and what kind of building each is (the re-typed houses' fronts
 * are drawn after their list entries by ./oldHouses.ts, called here only when a footprint is drawn). Two kinds of entry:
 *
 *  - **Built as themselves** (`OLDTOWN_MODELLED`): the generic house generator leaves the footprint out and
 *    ./oldtown.ts draws the building (the Seven Stars, the Cherub). Their looks here only match their footprints.
 *  - **Re-typed**: a look the generic generator draws on the footprint (walling, roof, windows, a gable along the long
 *    axis), so that a chapel is a chapel and a timber-framed merchant's house is not a rendered Victorian box.
 *
 * Window styles are the numbers of `WIN` in src/render/landmarks.ts (not imported as values at load: that module
 * imports this one; `facingDir` is only called later, when a footprint is drawn).
 */

const W = { none: 0, sash: 1, tall: 2, brickAndStone: 4, slateHung: 7, timberDark: 9, timberLight: 10 } as const;
const SLATE = 0x4a4743;
// Gull Britannia: (the lead, O-11) the levels the re-typed houses' fronts are drawn at: the street at the front, a
// storey, the eaves and the ridge (m above datum). Estimates, from the storeys their entries count.
const TUDOR = { datum: 7.0, storey: 2.8, eaves: 15.4, top: 18.2 } as const;
const SHAMBLES = { datum: 6.6, storey: 2.8, eaves: 15.0, top: 17.4 } as const;
const AGINCOURT = { datum: 3.4, storey: 2.8, eaves: 11.8, top: 15.0 } as const;
const MANSION = { datum: 3.0, storey: 3.0, eaves: 12.0, top: 14.4 } as const;
export const POST_OFFICE = { datum: 2.9, storey: 3.0, eaves: 11.9, top: 14.9 } as const;

/** The Seven Stars, 8 Smith Street: the data's footprint (counter-clockwise from the south-east corner). */
export const SEVEN_STARS = {
  id: 'seven-stars',
  at: [-387.4, 321.2] as [number, number],
};

/** The Cherub, 13 Higher Street, at the corner of Hornhill Steps. */
export const CHERUB = {
  id: 'cherub',
  at: [-376.4, 264.5] as [number, number],
};

/** Landmark ids drawn by ./oldtown.ts, so the town's building loop leaves their footprints out. */
export const OLDTOWN_MODELLED: readonly string[] = [SEVEN_STARS.id, CHERUB.id];

/** The old town's entries for src/render/landmarks.ts LANDMARKS. */
export const OLDTOWN_LANDMARKS: LandmarkSpec[] = [
  {
    id: SEVEN_STARS.id,
    at: SEVEN_STARS.at,
    walls: 0xe9e1cc,
    roof: SLATE,
    win: W.none,
    source:
      'The Seven Stars, 8 Smith Street (late C16/early C17, two houses back to back, an inn since the mid-C18; Grade II, Historic England 1293160 as reproduced on British Listed Buildings): drawn by src/render/landmarks67/oldtown.ts (docs/1967/oldtown.md).',
  },
  {
    id: CHERUB.id,
    at: CHERUB.at,
    walls: 0xe8dfc6,
    roof: SLATE,
    win: W.none,
    source:
      'The Cherub, 13 Higher Street (probably second half of the C15, restored c. 1958; Grade II*, Historic England 1209644 as reproduced on British Listed Buildings): drawn by src/render/landmarks67/oldtown.ts (docs/1967/oldtown.md).',
  },
  // ---- Re-typed: the generic generator draws these with the right walling, windows and roof (docs/1967/oldtown.md).
  {
    id: 'tudor-house',
    at: [-369.5, 287.3],
    walls: 0xe6dcc4,
    roof: SLATE,
    win: W.timberDark,
    shape: 'g',
    // Gull Britannia: (the lead, O-11) three storeys and an attic on Higher Street by its entry. The data's eaves (7.6 m)
    // were half a metre over the pavement there: its front was a wall a metre high under a gable. Estimates.
    heights: { base: 4.0, eaves: TUDOR.eaves, top: TUDOR.top, datum: TUDOR.datum, storeys: 3 },
    // (the lead, O-11) Its front by its entry (./oldHouses.ts): the attic is hung with slate, so its gable has no
    // framing of its own; the bargeboards are the old carved ones.
    extras: (_base, top, ring) => {
      const [a, b] = facingDir(ring, 270, 60);
      return [
        { kind: 'gables', a, b, count: 1, eavesM: top - 2.8, rise: 2.6, depth: 1.2, wall: 0x5d6268, roof: SLATE, board: 0x2a1f17 },
        { kind: 'kit', build: (kit) => tudorHouseFront(kit, ring, TUDOR) },
      ];
    },
    source:
      "Tudor House, 5 Higher Street (about 1635, repaired about 1960; Grade II*, BLB 1209616): a one-bay timber front, jettied, with oriels and a slate-hung attic under a gable on carved brackets; a C20 shopfront. Its front is drawn after the entry by ./oldHouses.ts: a wide first-floor oriel of ten lights on brackets with a light either side, two oriels on the second floor under a slate lean-to, a three-light casement in the slate-hung attic. The entry's middle part is two storeys and its rear one; the outline is drawn three storeys throughout. The footprint is matched by the listing's NGR alone (E).",
  },
  {
    id: 'the-shambles',
    at: [-373.1, 296.8],
    walls: 0xe6dcc4,
    roof: SLATE,
    win: W.timberDark,
    // Gull Britannia: (the lead, O-11) three storeys on Higher Street by its entry; the data's eaves stood 2.3 m over
    // the pavement. Estimates.
    heights: { base: 4.8, eaves: SHAMBLES.eaves, top: SHAMBLES.top, datum: SHAMBLES.datum, storeys: 3 },
    extras: (_base, _top, ring) => [{ kind: 'kit', build: (kit) => shamblesFront(kit, ring, SHAMBLES) }],
    source:
      "The Shambles, 1 Higher Street (early/mid C17, repaired about 1955; Grade II, BLB 1292572): a jettied shopfront between corbelled side walls, a six-light oriel, close studding on the second floor, a hipped roof. Its front is drawn after the entry by ./oldHouses.ts over a shop by rule; its roof is the data's gable, not the entry's hip. The house is two outlines: the back part on Smith Street is a listed line (src/render/fabric/listed.ts). The footprint is matched by the NGR (E).",
  },
  {
    id: 'agincourt-house',
    at: [-335.3, 95.7],
    walls: 0xe3dac6,
    roof: SLATE,
    win: W.timberDark,
    // Gull Britannia: (the lead, O-11) three storeys and attics by its entry; the data's eaves stand 4.9 m over the street.
    heights: { base: 3.3, eaves: AGINCOURT.eaves, top: AGINCOURT.top, datum: AGINCOURT.datum, storeys: 3 },
    extras: (_base, _top, ring) => [{ kind: 'kit', build: (kit) => agincourtFront(kit, ring, AGINCOURT) }],
    source:
      "Agincourt House, 27 Lower Street (medieval, rebuilt mid-C17, restored 1930–40; Grade II, BLB 1209713): a timber-framed front jettied on corbelled stone side walls, slate-hung second floor with oriels, small shops below; today's Bayards Cove Inn. Its front is drawn after the entry by ./oldHouses.ts over shops by rule (the data names the footprint). Three storeys and attics by the entry: the heights are estimated from that (E).",
  },
  {
    id: 'mansion-house',
    at: [-335.8, 247.2],
    walls: 0xe8e1d0,
    roof: SLATE,
    // Gull Britannia: (the lead, O-11) three storeys under a hipped roof by its entry, where the data's eaves (8.8 m)
    // gave two under a gable, and its front in geometry (./oldHouses.ts), so its walls carry no painted windows.
    win: W.none,
    shape: 'h',
    heights: { base: 2.5, eaves: MANSION.eaves, top: MANSION.top, datum: MANSION.datum, storeys: 3 },
    extras: (_base, _top, ring) => [{ kind: 'kit', build: (kit) => mansionHouseFront(kit, ring, MANSION) }],
    source:
      'The Mansion House, Mansion House Street (1736, for Captain Edward Ashe; renovated 1979; Grade II*, BLB 1197496): three storeys, a symmetrical five-window plastered front lined out as ashlar, a round-headed doorway between side lights and round-headed ground-floor sashes with triple keystones, a plat band at the first floor, a roof hipped at both ends. The 12.6 m plot is matched by the NGR and the five-window front (E); the heights are estimated from the three storeys (E).',
  },
  {
    id: 'old-post-office',
    at: [-301.7, 271.9],
    walls: 0xa0523e,
    roof: SLATE,
    // Gull Britannia: (the lead, O-11) three storeys by its entry under a roof that runs with the street, where the
    // data gave two and a half under a gable to the Embankment; its front in geometry (./oldHouses.ts).
    win: W.none,
    shape: 'g',
    ridgeDeg: 0,
    heights: { base: 2.4, eaves: POST_OFFICE.eaves, top: POST_OFFICE.top, datum: POST_OFFICE.datum, storeys: 3 },
    extras: (_base, _top, ring) => [{ kind: 'kit', build: (kit) => oldPostOfficeFront(kit, ring, POST_OFFICE) }],
    source:
      'The Old Post Office, 9 South Embankment (about 1890 by the list, 1908 by E. H. Back by another source: a conflict; Grade II, BLB 1197576): a three-storey Italianate front of four windows in red brick on a limestone base with Bath stone dressings, round heads on the ground and second floors, a deep cornice and a low parapet, a slate roof along the street between gable ends; the south side rendered. The footprint is matched by the NGR (E); the heights are estimated from the three storeys (E).',
  },
];

/**
 * The inns' names of June 1967 on plain boards flat on their street walls (docs/1967/oldtown.md): a point inside the
 * footprint, the bearing the street wall faces, the name. No brewery, no "free house" (CLAUDE.md rule 3).
 */
export const INN_BOARDS: readonly { at: [number, number]; face: number; text: string }[] = [
  { at: [-459.3, 402.1], face: 250, text: 'MARKET INN' }, // today's Market House Inn (R67 audit)
  // Gull Britannia: (the lead, O-69, D120) the Royal Union Inn of the research (R67 audit). In this June its licence
  // came back with "Union" struck out, a new board is up over the old and the house is the Dolphin (./inns.ts).
  { at: [-473, 444], face: 250, text: 'THE DOLPHIN' },
  { at: [-543, 380], face: 160, text: 'SEALE ARMS' },
  { at: [-505, 362], face: 340, text: 'COMMERCIAL HOTEL' }, // today's Windjammer (R67 audit, medium)
  // Gull Britannia: (the lead) its narrow east end on Bayard's Cove is its front. Given 60, not 90, so that the 3.8 m
  // end is taken and not the chamfered corner beside it, which is a hand's breadth longer and faces south-east.
  { at: [-333, 89], face: 60, text: 'DARTMOUTH ARMS' },
  // Gull Britannia: (the lead) Ridge Hill's side, the north wall. It was given 90, but the footprint's east end is a
  // rounded corner of pieces under 3 m and the board went on the south wall, against the house behind.
  { at: [-303, 709], face: 0, text: 'SHIP IN DOCK' },
  { at: [-269, 957], face: 90, text: 'FLOATING BRIDGE INN' }, // "Floating Bridge Inn, Sand Quay" in 1923
  // Gull Britannia: (market, O-66) Mayor's Avenue: the board on the front to the avenue (./george.ts GEORGE).
  { at: [-393.5, 536.8], face: 145, text: 'GEORGE & DRAGON' },
];

export { W as OLDTOWN_WIN, SLATE as OLDTOWN_SLATE };
