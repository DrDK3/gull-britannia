import { rubbleGlsl, stonesGlsl } from './ground67/grain'; // Gull Britannia: (groundeye)
import * as THREE from 'three';
// Gull Britannia: details of the 1967 landmarks that keep the building shader (docs/1967/landmarks.md).
import { customHouseDetails, newcomenDetails, oldCustomHouseDetails, royalCastleDetails } from './landmarks67/details';
import { SANDQUAY_BUILDINGS } from './sandquay67/plan'; // Gull Britannia: (sandquay)
import { OLDTOWN_LANDMARKS } from './landmarks67/oldtownPlan'; // Gull Britannia: (oldtown)
import { KINGSWEAR_LANDMARKS } from './landmarks67/kingswearPlan'; // Gull Britannia: (kingswear2)
// Gull Britannia: (churches) the churches and chapels as themselves (docs/1967/churches.md).
import { CHURCH_LANDMARKS } from './landmarks67/churchPlan';
import { addChurchPost } from './landmarks67/churchPosts';
import { batteryDetails } from './landmarks67/castle'; // Gull Britannia: (landmarks3)
import { MARKET_LANDMARKS } from './landmarks67/market'; // Gull Britannia: (landmarks3)
import { WARFLEET_LANDMARKS } from './landmarks67/warfleet'; // Gull Britannia: (landmarks4)
import { PETROX_EAVES, PETROX_FLOOR } from './layout67/petroxYard'; // Gull Britannia: (castleway)
import { guildhallGables, guildhallWalls } from './landmarks67/guildhall'; // Gull Britannia: (landmarks3)
import { churchDetails, multiGable, multiGableWindows, stairTurret, towerButtresses, towerFlag, towerWest, weathervane, type ChurchOpts } from './landmarks67/churches';
import { Front } from './landmarks67/front'; // Gull Britannia: (kingswear7)
import { ROW, YORK_HOUSE } from './landmarks67/embankmentPlan'; // Gull Britannia: (fronts)
import { closeBayFace, cottageHospitalFront } from './landmarks67/fronts';
import { fourEmbankmentFront, oneTheQuayFront, raleighFront, threeEmbankmentFront, twoEmbankmentFront, yorkHouseFront } from './landmarks67/embankment'; // Gull Britannia: (fronts)
import { COPING_ENDS_X, DRESS, DRESS_GLSL, DRESS_PARS, DRESSED, KIT_NIGHT, copingColour, isPane, leadFlatColour, paneColour, panelColour } from './landmarks67/surfaces'; // Gull Britannia: (fronts)
import { flatRelief } from './fabric/leadFlat'; // Gull Britannia: (leads)
import { BUMP_GLSL } from './bump';
import { GOODS_SHEET, goodsPlace } from './fabric/goods'; // Gull Britannia: (vitrine)
import { PATINA_PARS_GLSL, patinaUniforms } from './patina'; // Gull Britannia: (patina)

/**
 * Landmarks drawn as themselves rather than as plain blocks. Each is matched to its OSM footprint by a point
 * inside it; its materials, windows, roof and additions (towers, battlements, a cupola, a flagstaff, a balcony)
 * follow what published descriptions say of it (docs/SOURCES.md L1–L8). Where a description says what is there
 * but not its size, the proportions are estimates (E): the footprints and heights are the data's.
 */

/**
 * Window styles, carried in the integer part of the wall attribute's w (the building shader in src/render/dart.ts).
 * 7 is sash windows on a front hung with slate above the ground floor, as many Dartmouth and Kingswear houses are;
 * 8 is sash windows in navy-painted surrounds over a ground floor of wide windows under a navy fascia, as the Royal
 * Castle Hotel's front is (the owner's photographs; Geograph pictures, docs/SOURCES.md V1–V7); 9 and 10 are
 * half-timbered fronts above shops, dark timbers on white (York House) and white timbers on a coloured front (the
 * pink terrace on the South Embankment), from the owner's photographs of 12 Nov 2026.
 */
export const WIN = { none: 0, sash: 1, tall: 2, slit: 3, brickAndStone: 4, glazed: 5, shopfront: 6, slateHung: 7, navySash: 8, timberDark: 9, timberLight: 10 } as const;

export type Extra =
  /** A square tower on plan (w by d m, faces along `bearingDeg`), from `fromM` to `toM` (m ODN), with a top. */
  | { kind: 'tower'; at: [number, number]; w: number; d: number; bearingDeg: number; fromM: number; toM: number; top: 'battlements' | 'clock-cupola' | 'pinnacles' | 'embattled' | 'keep'; walls: number; dressing: number; /** Gull Britannia (churches): round-headed belfry lights under one hood mould. */ belfry?: 'round'; /** Gull Britannia: (the lead, D169) its shaft in the churches' rubble (KIT_FACE.rubble), as its list entry has it. */ masonry?: boolean }
  /** A many-sided turret (radius m), from `fromM` to `toM` (m ODN), embattled. */
  | { kind: 'turret'; at: [number, number]; radius: number; sides: number; fromM: number; toM: number; walls: number }
  /** A flagstaff with a yard, foot at `fromM` (m ODN). */
  | { kind: 'flagstaff'; at: [number, number]; fromM: number; height: number }
  /** A first-floor balcony with a tented canopy on thin columns along the wall from a to b (outward to the right of a→b). */
  | { kind: 'veranda'; a: [number, number]; b: [number, number]; floorM: number; topM: number; depth: number; canopy: number }
  /** Balconies with glass fronts along a wall a→b at these floor levels (m ODN). */
  | { kind: 'balconies'; a: [number, number]; b: [number, number]; floorsM: number[]; depth: number; rail?: number }
  /** Gables standing out of the roof along the wall a→b (`count` of them side by side, facing out), from the eaves (m ODN). */
  | { kind: 'gables'; a: [number, number]; b: [number, number]; count: number; eavesM: number; rise: number; depth: number; wall: number; roof: number; board: number; timber?: number }
  /** A canted (three-sided) bay on the wall a→b at `f` (0…1) along it, `width` wide, from `fromM` to `toM` (m ODN), topped flat or with a lead dome. */
  | { kind: 'bay'; a: [number, number]; b: [number, number]; f: number; width: number; depth: number; fromM: number; toM: number; walls: number; frame: number; dome?: number }
  /** A chimney stack (brick, E) with pots, from `fromM` to `toM` (m ODN). */
  | { kind: 'stack'; at: [number, number]; w: number; d: number; bearingDeg: number; fromM: number; toM: number; colour: number }
  /** A paved terrace at `floorM` (m ODN) out from the wall a→b, with a rail along its edge and tables with parasols. */
  | { kind: 'terrace'; a: [number, number]; b: [number, number]; floorM: number; depth: number; tables: number }
  /** A clock face (radius m) centred at `at`, `y` (m ODN), facing the bearing `facingDeg`: dark dial, gilt ring and hands. */
  | { kind: 'clock'; at: [number, number]; y: number; radius: number; facingDeg: number }
  /** Gull Britannia: anything else, built straight into the kit (src/render/landmarks67/details.ts). */
  | { kind: 'kit'; build: (kit: Kit) => void };

export interface Look {
  /** sRGB colours. */
  walls: number;
  roof: number;
  win: number;
  /** Roof override: 'p' perimeter slopes round a flat top (large complex ranges), 'g' gable on the long axis, 'f' flat. */
  // Gull Britannia: (the lead, O-11) and 'h', hipped at both ends from the eaves its heights give (the Mansion House).
  shape?: 'p' | 'g' | 'f' | 'h';
  /** Gull Britannia: (the lead, O-11) for 'g': the ridge's bearing, where the outline's long axis is not the roof's (a nearly square plan). */
  ridgeDeg?: number;
  /** Gull Britannia: (hall) for 'g' on a four-sided plan a little out of square: both eaves level, the slopes a hair twisted. */
  levelEaves?: boolean;
  /** For 'p' and 'g': eaves below the data's top (m). */
  roofDrop?: number;
  parapet?: 'battlements' | 'corbelled-battlements' | 'cornice-balustrade';
  /** Gull Britannia (agent landmarks2): a coping in this colour on the battlements (battlements()). */
  parapetCoping?: number;
  /** Gull Britannia (churches): stone to the eaves, with no painted board along them (FLAG.noBoard). */
  stone?: boolean;
  /** Gull Britannia: (blocks) a shed's roof in corrugated sheet (fabric/roofs.ts ROOF), its tone by its number; slates unless it says. Drawing only. */
  sheeted?: 'asbestos' | 'iron';
  /** Gull Britannia: (groundeye) its walls in the churches' rubble (fabric/facade.ts FINISH.masonry), stone by stone. */
  masonry?: boolean;
  /** Gull Britannia: (fronts) what its walls are finished in, by the houses' own names (fabric/facade.ts FINISH): plain paint unless it says. */
  finish?: 'brick' | 'rubble' | 'roughcast' | 'stucco';
}

export interface LandmarkSpec extends Look {
  id: string;
  /** A point inside the footprint (local e, n). */
  at: [number, number];
  /** Heights (m ODN) to use instead of the data's, where photographs show the data is wrong (E). */
  // Gull Britannia: (the lead, O-11) and, for a house on a hillside street, the street's level at its front and the
  // storeys its entry counts from there to the eaves (Tudor House's and the Shambles' floors were counted from their
  // backs, two storeys down the hill).
  heights?: { base: number; eaves: number; top: number; datum?: number; storeys?: number };
  /** Extras, given the footprint's base and top (m ODN) and its ring (counter-clockwise). */
  extras?: (base: number, top: number, ring: [number, number][]) => Extra[];
  source: string;
}

const BRICK = 0x9a4d3c;
/** Gull Britannia: (blocks) a working yard's brick, seventy years in coal smoke: the College's cleaned red read as salmon paint on a shed (A). */
const SOOTY_BRICK = 0x74473a;
const PORTLAND = 0xe6e0d0;
// Slate as it reads in the owner's photographs: mid grey (a bluer or darker slate turns navy under the sky).
const SLATE = 0x4a4743;
// Grey-buff rubble, as the castles and St Petrox look in the photographs.
const RUBBLE = 0x777168;
const LEAD = 0x6f7d78;

/** Gull Britannia: (fronts) the cottage hospital's stone dressings, drawing only. */
const cottage = (ring: [number, number][], i: number): Extra => ({ kind: 'kit', build: (kit) => cottageHospitalFront(kit, ring, i) });

/** The bespoke landmarks (positions in the OSM footprints; see SOURCES.md for each description). */
export const LANDMARKS: LandmarkSpec[] = [
  {
    id: 'brnc',
    at: [-640, 1000],
    walls: BRICK,
    roof: SLATE,
    finish: 'brick', // Gull Britannia: (fronts)
    win: WIN.brickAndStone,
    shape: 'p',
    roofDrop: 3.5,
    parapet: 'cornice-balustrade',
    // The central entrance block's tower in the middle of the 150 m river front (azimuth 141°), set in 7 m, and
    // the towers with cupolas on the pavilions at each end of the front (the owner's photographs from the river).
    extras: (base, top) => [
      { kind: 'tower', at: [-639.4, 1002.1], w: 9, d: 9, bearingDeg: 50.7, fromM: base, toM: top + 13, top: 'clock-cupola', walls: BRICK, dressing: PORTLAND },
      // Gull Britannia: (the lead, O-22) the pavilions have pitched roofs now (ridges at 78 m and 76.6 m): their towers
      // stand 4 m and more over them.
      { kind: 'tower', at: [-704, 926], w: 6, d: 6, bearingDeg: 50.7, fromM: base, toM: top + 9, top: 'clock-cupola', walls: BRICK, dressing: PORTLAND },
      { kind: 'tower', at: [-561, 1046], w: 6, d: 6, bearingDeg: 50.7, fromM: base, toM: top + 9, top: 'clock-cupola', walls: BRICK, dressing: PORTLAND },
    ],
    source: 'Britannia Royal Naval College (Aston Webb, 1899–1905): Flemish-bond brick with Portland stone dressings, slate roofs, a central entrance block with a balustraded parapet and a central clock tower (Historic England list entry 1208626, via search; photographs, including the owner\'s from the river). Tower and cupola proportions E.',
  },
  {
    id: 'dartmouth-castle',
    at: [529, -637],
    walls: RUBBLE,
    roof: RUBBLE,
    win: WIN.slit,
    shape: 'f',
    // Gull Britannia (landmarks3): in 1967 the gun tower is drawn as itself by ./landmarks67/castle.ts (the round tower,
    // the square tower and its stair turret, the gun platforms, the rock): its id is in MODELLED_67, so the town's
    // generator leaves this footprint out. Today's town still draws the block with battlements.
    parapet: 'battlements',
    parapetCoping: 0x9a9488,
    source: 'Dartmouth Castle and gun platforms to west and south (Grade I, list entry 1197563, read on British Listed Buildings): slatestone rubble with some local limestone and red sandstone detail, lead roof; a double tower, a small round tower and a square tower alongside it to the south-east, merging at a higher level; seven large rectangular ports near water level in the square tower\'s basement; a stair turret from its south side rising as a lookout; open batteries either side with thick crenellated parapets (docs/1967/castle.md). Heights E.',
  },
  {
    id: 'dartmouth-castle-battery',
    at: [544, -696],
    // Gull Britannia (landmarks3): snecked limestone with granite dressings (BLB 1297087), a little lighter than the
    // castle's rubble; its three casemates to the sea and the emplacement of 1940 (./landmarks67/castle.ts). The heights,
    // parapet and coping are unchanged: File 6's perch on it is where it was.
    walls: 0x847f75,
    roof: RUBBLE,
    masonry: true, // Gull Britannia: (fronts) snecked limestone (its entry)
    win: WIN.slit,
    shape: 'f',
    parapet: 'battlements',
    extras: (base, top, ring) => [{ kind: 'kit', build: (kit) => batteryDetails(kit, ring, base, top) }],
    parapetCoping: 0x9a9488,
    source: 'The Old Battery (Grade II*, list entry 1297087, read on British Listed Buildings): 1861, on the site of Lamberd\'s Bulwark; snecked limestone with granite ashlar dressings; square on plan; three casemates for 64-pounders facing south-east to the sea; on top, embrasures for two more guns, one taken by an octagonal painted brick emplacement of 1940 with a castellated parapet to disguise it as an antiquity. Sizes E.',
  },
  {
    id: 'st-saviours',
    masonry: true, // Gull Britannia: (groundeye) "Local stone rubble" (Historic England 1293197): it read as grey render
    stone: true, // Gull Britannia: (churches)
    at: [-396, 346],
    walls: 0x7d776d,
    roof: SLATE,
    // Gull Britannia (churches): its windows in stone (src/render/landmarks67/churches.ts), not the shader's office rows.
    win: WIN.none,
    shape: 'g',
    roofDrop: 0,
    // The tall west tower (21 m, E) in grey stone, embattled with pinnacles at its corners, and the clock on the face
    // that looks down the nave to the river.
    extras: (base, _top, ring) => {
      const brg = longAxisDeg(ring);
      const t = (brg * Math.PI) / 180;
      const along = ring.map(([e, n]) => e * Math.sin(t) + n * Math.cos(t));
      const across = ring.map(([e, n]) => e * Math.cos(t) - n * Math.sin(t));
      const westIsLo = Math.sin(t) > 0;
      const endAlong = westIsLo ? Math.min(...along) + 3.2 : Math.max(...along) - 3.2;
      const mid = across.reduce((a, x) => a + x, 0) / across.length;
      const pos = (al: number): [number, number] => [al * Math.sin(t) + mid * Math.cos(t), al * Math.cos(t) - mid * Math.sin(t)];
      const w = 5.5;
      const h = 21;
      const east = westIsLo ? 1 : -1;
      // Gull Britannia (agent landmarks2): the tower drawn to the listing (pinnacledTower): stages, belfry openings,
      // a corbel table under the embattled parapet, corner pinnacles and the clock faces. The clock that was on the
      // east face alone is now the tower's own; `east` says which way the nave runs.
      void east;
      // Gull Britannia (churches): the belfry's round-headed lights under a continuous hood (the listing); the body's
      // windows, doors, porch parapet, copings and crosses (src/render/landmarks67/churches.ts, docs/1967/churches.md).
      return [
        { kind: 'tower', at: pos(endAlong), w, d: w, bearingDeg: brg, fromM: base, toM: base + h, top: 'pinnacles', walls: 0x7d776d, dressing: 0x9a9486, belfry: 'round' },
        { kind: 'kit', build: (kit) => churchDetails(kit, ring, base, _top, { ...SAVIOURS, skip: [{ at: pos(endAlong), r: 3.6 }, ...SAVIOURS.skip!] }) },
        // Gull Britannia (the lead, for the owner, 11 December: "Add the parish notice"): the garrison's red flag on a
        // staff in the north-west corner of the tower's leads (the staff a post in the collision; the cloth drawing
        // only), clear of File 3's sergeant in the middle of the roof and of the survey's station on the east
        // battlement. The parish's board below says whose staff it is (src/render/dressing: 'parish-flagstaff').
        {
          kind: 'kit',
          build: (kit) => {
            const [ce, cn] = pos(endAlong);
            towerFlag(kit, ce + SAVIOURS_STAFF.de, cn + SAVIOURS_STAFF.dn, base + h, SAVIOURS_STAFF.height, "St Saviour's flagstaff");
          },
        },
      ];
    },
    source: "St Saviour's church, Dartmouth (Grade I, Historic England list entry 1293197): a tall unbuttressed west tower (Historic England's description, as quoted in search results; the full entry could not be read from here) and a plain embattled tower (GENUKI; docs/SOURCES.md V5). The picture of the South Embankment by Tom Jolliffe, 2016 (Geograph 5221398, CC BY-SA 2.0, docs/SOURCES.md V3) shows it from the river in grey stone with pinnacles at its corners and a clock under the belfry. The tower's height (21 m), size and the clock's size and height are estimates from the picture (E); the nave's walls and slate roof follow the data's footprint.",
  },
  {
    // Gull Britannia (agent grounds): the Guildhall as itself, where the data had a flat-topped block 9 m high.
    id: 'guildhall',
    at: [-644.9, 313.4],
    walls: 0x858075,
    roof: SLATE,
    masonry: true, // Gull Britannia: (fronts) stone rubble (its entry)
    win: WIN.none,
    shape: 'g',
    // Two tall storeys under a slate roof, its ridge along Victoria Road (E: the heights).
    heights: { base: 1.6, eaves: 10.4, top: 15.0 },
    // Gull Britannia: (landmarks3) its coped front and end gables, the date in the front one (./landmarks67/guildhall.ts).
    extras: (base, top, ring) => [{ kind: 'kit', build: (kit) => guildhallDetails(kit, ring, base, 10.4, top) }, { kind: 'kit', build: (kit) => void guildhallGables(kit, ring, 10.4, top) }],
    source:
      "The Guildhall, Victoria Road (Grade II, Historic England list entry 1218299, as quoted in research_notes/Dartmouth and the Dart in 1967/verification_town_everyday.md A4): \"Dated 1849. Local limestone rubble with Bathstone dressings; slate roof ... Restrained Tudor style. 2 storeys ... large central Tudor-arch doorway ... Balcony and steps both sides have ornate cast-iron railings ... 2 ventilators with small spires projecting through the ridge\"; exposed stone among rendered neighbours. Heights, window count and sizes E.",
  },
  {
    id: 'castle-tea-room',
    at: [535, -681],
    // Gull Britannia (landmarks3): the listing (BLB 1297085): a cottage of 1856 with a lookout tower on its south side,
    // two storeys of painted rubble under a flat roof with a castellated parapet on a corbel course, small casements.
    // It was drawn as a gabled stone cottage (landmarks2). Painted white in 1967 (A); heights E.
    walls: 0xe3ded3,
    roof: 0x77736b,
    finish: 'roughcast', // Gull Britannia: (fronts) painted rubble (its entry): the coat takes the stones' roughness
    win: WIN.sash,
    shape: 'f',
    parapet: 'corbelled-battlements',
    parapetCoping: 0xc9c3b6,
    heights: { base: 16.9, eaves: 22.2, top: 22.2 },
    extras: (base) => [{ kind: 'tower', at: [534.5, -684.6], w: 3.2, d: 3.2, bearingDeg: 139, fromM: base, toM: 25.6, top: 'keep', walls: 0xe3ded3, dressing: 0xb9b3a6 }],
    source: 'Castle Tearooms (Grade II, list entry 1297085, read on British Listed Buildings): dated 1856, mid-20th-century extension; originally a small cottage with a lookout tower; painted stone rubble, two storeys, flat roof with a castellated parapet on a corbel course, the lookout tower on the south side with its own embattled parapet; small casements. A tea room by the 1960s (Francis Frith lists a picture of 1967 titled "Castle and Tea Rooms", not seen). Heights E.',
  },
  {
    id: 'st-petrox',
    stone: true, // Gull Britannia: (churches)
    at: [509, -648],
    // Limewashed walls under slate, as the owner's aerial photograph shows (the tower in grey stone).
    walls: 0xd6d2c8,
    roof: SLATE,
    // Gull Britannia (agent landmarks2): no house windows (the shader's sashes made the nave a town house), and the
    // nave's walls are low (E: 4.8 m). Gull Britannia (churches): the footprint is drawn flat at the eaves and the nave
    // and aisle are roofed by ./landmarks67/churches.ts multiGable, twin gables side by side (the brief; E).
    finish: 'roughcast', // Gull Britannia: (fronts) limewash over rubble
    win: WIN.none,
    shape: 'f',
    // Gull Britannia: (castleway, E-28, D98) the base is the foot of the east end over the castle (the data's); the floor
    // is PETROX_FLOOR, at the doors, on the yard cut for it (src/render/layout67/petroxYard.ts), and the nave's walls stand
    // 4.4 m over it (E, low walls under big roofs, as before: they had stood 4.8 m over the base, and the yard's ground
    // came up to 0.8 m under the eaves).
    heights: { base: 7.6, eaves: PETROX_EAVES, top: PETROX_EAVES },
    // Nave and chancel low; the data's top is the tower (two-stage west tower, embattled).
    // Gull Britannia (agent landmarks2): the tower in two stages with its belfry openings and an embattled parapet
    // (pinnacledTower without pinnacles or clocks), and round-arched windows down the nave (arched windows, E: how many).
    // Gull Britannia (churches): the tower's top is 23.3 m as before (the data's top); the stair turret, the low offset
    // buttresses, the west window, the windows of the listing and the twin gables (BLB 1297086, docs/1967/churches.md).
    extras: (base, top, ring) => [
      { kind: 'tower', at: PETROX_TOWER.at, w: PETROX_TOWER.w, d: PETROX_TOWER.w, bearingDeg: PETROX_TOWER.bearingDeg, fromM: base, toM: PETROX_TOWER_TOP, top: 'embattled', walls: RUBBLE, dressing: 0x8b857a, masonry: true }, // Gull Britannia: (the lead, D169) "stone bare on the tower": the body stays roughcast
      { kind: 'kit', build: (kit) => petroxDetails(kit, ring, base, top) },
    ],
    source: 'St Petrox church (Grade I, list entry 1297086): rebuilt and enlarged 1641 (date plaque, only the "41" legible); local limestone and slatestone rubble, mostly roughcast, stone bare on the tower and the west end; nave and chancel with full-length aisles, a west tower of two stages with low offset buttresses and a stair tower on the south up to an embattled parapet; arch-headed mullioned and transomed three-light windows with Tudor-arched lights and no hoods, a four-light window at the east end of the north aisle, intersecting tracery in the chancel\'s east window; the main door Tudor-arched in the west end of the north aisle; slate roof. Twin gables E; sizes E.',
  },
  // Gull Britannia: (kingswear7, O-83) it was a house with sash windows, by the rule.
  {
    id: 'kingswear-torpedo-battery',
    at: [909, -604],
    walls: 0x837d71,
    roof: 0x7d7360,
    masonry: true, // Gull Britannia: (fronts) made to pass for a rubble boathouse (its entry)
    win: WIN.none,
    shape: 'g',
    extras: (base, _top, ring) => [
      {
        kind: 'kit',
        build: (kit) => {
          // Dark ways in, drawing only: a wide one to the sea under a stepped head, two unequal ones to the land.
          const face = (deg: number) => new Front(...facingDir(ring, deg));
          const dark = 0x15171a;
          const floor = base + 3.2;
          const sea = face(233);
          sea.box(kit.thin, sea.length / 2, floor, 0.02, 3.6, 2.0, 0.05, dark);
          sea.box(kit.thin, sea.length / 2, floor + 2.0, 0.02, 2.2, 0.5, 0.05, dark);
          const land = face(53);
          land.box(kit.thin, land.length * 0.32, floor + 0.4, 0.02, 1.4, 2.1, 0.05, dark);
          land.box(kit.thin, land.length * 0.68, floor + 0.4, 0.02, 2.4, 2.3, 0.05, dark);
        },
      },
    ],
    source: 'Kingswear Torpedo Battery, built in 1940 (Historic England list entry 1391688): a low shed made to pass for a rubble boat house under thatch, in concrete; one opening to the sea under a stepped lintel, two to the land. Colours, sizes and the level of its floor E.',
  },
  {
    id: 'kingswear-castle',
    at: [965, -668],
    walls: 0x56524d,
    roof: 0x56524d,
    masonry: true, // Gull Britannia: (fronts) slate rubble (its entry)
    win: WIN.slit,
    shape: 'f',
    parapet: 'corbelled-battlements',
    // The octagonal stair turret on the north-west corner (the round part of the footprint).
    extras: (base, top) => [{ kind: 'turret', at: [956, -657], radius: 3, sides: 8, fromM: base, toM: top + 3, walls: 0x56524d }],
    source: 'Kingswear Castle (1491–1502): square on plan, corbelled embattled parapet, octagonal stair turret on the north-west corner; slate rubble with red sandstone dressings (Historic England list entry 1108543, via search). Turret height E.',
  },
  {
    id: 'rdyc',
    at: [2, 1],
    // Matched here, drawn by src/render/rdyc.ts: red brick and white render under slate, from photographs.
    walls: 0x9b4a37,
    roof: SLATE,
    win: WIN.sash,
    source: 'Royal Dart Yacht Club clubhouse, Priory Street, Kingswear (1881): ground-floor bar and dining area opening onto a riverside terrace; upstairs a formal dining room, the Quarter Deck function room and a large balcony overlooking the harbour (Wikipedia, via search). Modelled from the owner\'s photographs of the river front (October 2026, src/render/rdyc.ts): a red-brick wing with its gable to the river (bay window, RDYC sign, porch), a round turret with a conical roof, a white balcony on posts over the terrace, a white-rendered south wing, the flagstaff, a stone sea wall. Proportions E.',
  },
  {
    id: 'bayards-fort',
    at: [-290, -13],
    // Drawn by src/render/bayards.ts (the wall round its yard, with the gunports and the two ways through); the
    // footprint is added in src/app/geoLoader.ts so that boats meet its wall.
    walls: 0x8a8170,
    roof: 0x5c6e3a,
    win: WIN.none,
    source: "Bayard's Cove Fort, Dartmouth: an artillery blockhouse of the early sixteenth century at the south end of the town quay; a platform cut out of the cliff, enclosed by a thick curving rubble wall standing into the estuary, never roofed; about 17.7 by 21.3 m outside, the river wall 1.8 m thick and 4.6 m high; eleven gunports close to the water, one made an entrance and one blocked; a doorway from the quay on the north under a two-centred arch; a wall-walk whose parapet has mostly fallen (the list entry, Grade I, 1208168; Wikipedia; read 12 Dec 2026). Laid out on the map's footpath through it, 16.5 m from the quay's lane to Castle Steps. The curve's line, the ports' places and the parapet's heights are estimates (E).",
  },
  {
    id: 'rdyc-north',
    at: [-3, 20],
    // North of the club, behind the hedge and the sea wall: cream render under slate, set back and lower than the
    // clubhouse (owner's photographs, 28 Oct 2026; re-read 4 Nov 2026: the earlier red brick and clay tile made
    // a block that dominated the club, which the photographs do not show).
    walls: 0xeee8d8,
    roof: SLATE,
    win: WIN.sash,
    shape: 'g',
    heights: { base: 3.0, eaves: 8.0, top: 11.0 },
    source: "The houses immediately north of the club on Priory Street: light render under slate, behind a hedge and the sea wall (the owner's photographs, October 2026). Heights, roof form and colours E.",
  },
  // Gull Britannia: (kingswear7, O-83) the two houses south and south-east of the club ('rdyc-south', 'rdyc-south-east')
  // were blocks after today's photographs: they are the Priory and the house on the sea wall now, by the sheets
  // (src/render/layout67/plan.ts KINGSWEAR_OLD_HOUSES, src/render/fabric/listed.ts).
  {
    id: 'royal-dart-hotel',
    at: [12, 54],
    // Matched here, drawn by src/render/royalDart.ts from the owner's photographs (5 Nov 2026, P8).
    walls: 0xf1e8d0,
    roof: 0x8c9399,
    win: WIN.sash,
    source: "The Royal Dart, Kingswear (c. 1850, Italianate, Grade II; the Royal Dart Hotel until it fell into disrepair, refurbished for Darthaven Marina as five apartments and a commercial unit, with a zinc-clad roof, Hydrock, Gillespie Yunnie Architects and Waterside Properties, via search): river front with a wide splayed two-storey bay and a cast-iron balcony with a tented roof on thin iron columns (Historic England list entry 1146644, via search). Modelled from the owner's photographs of 5 Nov 2026 (src/render/royalDart.ts): cream render, a low hipped roof on deep bracketed eaves, the bay with two balconies under a grey tented canopy, the ROYAL DART BARS sign, a navy base on a granite plinth at the water. Storey heights, the balconies and the canopy's profile E.",
  },
  {
    id: 'royal-dart-wing',
    at: [15, 62.2],
    walls: 0xf4f3ee,
    roof: SLATE,
    win: WIN.glazed,
    source: "The Royal Dart's north wing beside the passenger ferry's gangway: white, a first floor of large windows over an open loggia on white columns where the gangway lands, a slate roof and a small square lantern (the owner's photographs, 5 Nov 2026; drawn by src/render/royalDart.ts). Its heights and details E.",
  },
  {
    id: 'royal-castle-hotel',
    at: [-375, 390],
    walls: 0xf4f3ee,
    roof: SLATE,
    win: WIN.navySash,
    shape: 'p',
    roofDrop: 2.9,
    parapet: 'battlements',
    // Four storeys and a parapet over the Quay (the picture), where the data's top (9.4 m ODN) would give two.
    heights: { base: 2.3, eaves: 2.3 + 11.8, top: 2.3 + 11.8 + 2.9 },
    // The turrets at the front's corners, rising a little above the parapet, white like the front.
    extras: (base, top, ring) => {
      const [a, b] = facing(ring, 30, 130);
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const ue = (b[0] - a[0]) / len;
      const un = (b[1] - a[1]) / len;
      const brg = (Math.atan2(ue, un) * 180) / Math.PI;
      // 0.6 m along the front from each corner and 0.4 m in from its face (E).
      const at = (p: [number, number], s: number): [number, number] => [p[0] + ue * 0.6 * s - un * 0.4, p[1] + un * 0.6 * s + ue * 0.4];
      const eaves = top - 2.9;
      return [
        ...[at(a, 1), at(b, -1)].map((p): Extra => ({ kind: 'tower', at: p, w: 1.5, d: 1.5, bearingDeg: brg, fromM: base, toM: eaves + 0.3, top: 'battlements', walls: 0xf4f3ee, dressing: 0xeceae2 })),
        // Gull Britannia: the bows, machicolation, flagstaffs and stacks (src/render/landmarks67/details.ts).
        { kind: 'kit', build: (kit) => royalCastleDetails(kit, base, top, ring) },
      ];
    },
    source: "The Royal Castle Hotel, the Quay, Dartmouth, facing the Boatfloat: a white front of four storeys, its sash windows in navy-painted surrounds, ROYAL CASTLE HOTEL in gold letters between the upper floors, a castellated parapet with turrets at the corners, a slate roof with dormers and a chimney behind it, wide windows under a navy fascia on the ground floor (picture by Mike White, 2008, Geograph 940043, CC BY-SA 2.0, docs/SOURCES.md V2; the owner's photographs of the Quay). The lettering is drawn by src/render/royalCastle.ts. Heights, the turrets' size and the letter size E.",
  },
  // ---- The South Embankment and the Boatfloat, Dartmouth (the owner's photographs of 12 Nov 2026, docs/SOURCES.md
  // V8–V12). Which footprints these are is judged from their order along the Embankment in the photographs (E).
  // Gull Britannia: (fronts, R-1 to R-4) the row by its list entries, each house its own (landmarks67/embankment.ts): York
  // House had three equal gables and No. 2 a gable where their entries have two and a flat roof, and Nos 3 to 5 were one
  // pink front three times. Which outline is which house is their order along the Embankment (E); paint is D340.
  {
    id: 'york-house',
    at: YORK_HOUSE.at,
    walls: 0x857c6f,
    roof: SLATE,
    win: WIN.timberDark,
    shape: 'g',
    heights: { base: 2.6, eaves: ROW.york.eaves, top: ROW.york.top, datum: ROW.york.datum, storeys: 4 },
    extras: (_b, _t, ring) => [{ kind: 'kit', build: (kit) => yorkHouseFront(kit, ring, ROW.york) }],
    source: "York House, South Embankment, Dartmouth (list entry 1197512; dated 1893): four storeys and four windows to the Boat Float, the outer two in bays coming forward under gables, narrow panels hung with grey and purple slates, balconies on brackets; its gable end to the river, with the house's door in brick and stone; limestone rubble at the back; tall brick stacks. That this footprint is York House is judged from the owner's photographs of 12 Nov 2026 (E); every size E.",
  },
  {
    id: 'one-the-quay',
    at: [-311.3, 347.4],
    walls: 0x857c6f,
    roof: 0x6b6f73,
    win: WIN.none,
    shape: 'f',
    heights: { base: 2.6, eaves: ROW.one.eaves, top: ROW.one.top },
    extras: (_b, _t, ring) => [{ kind: 'kit', build: (kit) => oneTheQuayFront(kit, ring, ROW.one) }],
    source: "No. 1 the Quay, Dartmouth (list entry 1197585): the west end of York House, three storeys and one bay: red brick and a stone doorway below, two jettied storeys of slate panels, a slated parapet before a flat roof. Its width in York House's outline and every size E.",
  },
  {
    id: 'south-embankment-yellow',
    at: [-304, 339],
    walls: 0xdccb8e,
    roof: 0x6b6f73,
    win: WIN.timberLight,
    shape: 'f',
    heights: { base: 2.5, eaves: ROW.two.eaves, top: ROW.two.top, datum: ROW.two.datum, storeys: 3 },
    extras: (_b, _t, ring) => [{ kind: 'kit', build: (kit) => twoEmbankmentFront(kit, ring, ROW.two, 0xdccb8e) }],
    source: "No. 2 South Embankment, beside York House (list entry 1197574): three storeys under a flat roof and a moulded cornice, a shop below, bays through the first floor's balcony amid pargetting, a balcony of four bays over them, panels of grey and purple slate. The yellow is today's (the owner's photographs of 12 Nov 2026), kept on the plaster alone and paler (D340); sizes E.",
  },
  ...([
    [[-302, 331], ROW.three, WIN.timberLight, (kit: Kit, ring: [number, number][]) => threeEmbankmentFront(kit, ring, ROW.three, 0xd9aeb0), "No. 3, which has no list entry: the gable, the pale timbers and the balconies of the owner's photographs of 12 Nov 2026 on its plaster (E)."],
    [[-302, 325], ROW.four, WIN.none, (kit: Kit, ring: [number, number][]) => fourEmbankmentFront(kit, ring, ROW.four), 'No. 4 (list entry 1297054): a room wide and four storeys under one gable with a crested ridge; painted brick and Bath stone below, a wide low-arched opening and French windows behind two full balconies, casements in the gable; sizes and colours E.'],
    [[-302, 318], ROW.five, WIN.none, (kit: Kit, ring: [number, number][]) => raleighFront(kit, ring, ROW.five, 0xd9aeb0), 'No. 5, the Raleigh Hotel of 1888 to 1889 (list entry 1197575): three storeys and attics, two canted bays with square bays over them into two gables, pargetting, a painted brick ground floor with a stone doorway at each end, the left side in slate, a star-shaped brick stack; sizes and the pink E (D340).'],
  ] as const).map(
    ([at, lv, win, build, source], i): LandmarkSpec => ({
      id: `south-embankment-pink-${i + 1}`,
      at: [at[0], at[1]],
      walls: 0xd9aeb0,
      roof: SLATE,
      win,
      heights: { base: 2.5, eaves: lv.eaves, top: lv.top, ...(win === WIN.none ? {} : { datum: lv.datum, storeys: 3 }) },
      extras: (_b, _t, ring) => [{ kind: 'kit', build: (kit) => build(kit, ring) }],
      source,
    }),
  ),
  {
    id: 'dartmouth-yacht-club',
    at: [-300, 145],
    walls: 0xece0bd,
    roof: SLATE,
    win: WIN.sash,
    heights: { base: 2.5, eaves: 8.9, top: 13.4 },
    extras: (base, top, ring) => {
      const [ea, eb] = facingDir(ring, 90);
      return [
        { kind: 'gables', a: ea, b: eb, count: 1, eavesM: 8.8, rise: 3.6, depth: 5, wall: 0xece0bd, roof: SLATE, board: 0xf2f1ec },
        ...[0.27, 0.73].map((f): Extra => ({ kind: 'bay', a: ea, b: eb, f, width: 2.6, depth: 0.75, fromM: base + 2.9, toM: base + 5.4, walls: 0xece0bd, frame: 0xf2f1ec })),
      ];
    },
    source: "Dartmouth Yacht Club on the South Embankment (OSM names the footprint): cream render, a gable to the Embankment with a round-headed window, two canted bays on the first floor, DARTMOUTH YACHT CLUB in gold on a navy board over the ground floor (the owner's photograph at night, 12 Nov 2026; the sign drawn by src/render/signs.ts). Heights and the bays' size E.",
  },
  ...([[-309, 241], [-310, 247], [-307, 254]] as [number, number][]).map(
    (at, i): LandmarkSpec => ({
      id: `cottage-hospital-${i + 1}`,
      at,
      walls: 0xa04c38,
      roof: SLATE,
      stone: true, // Gull Britannia: (fronts) no painted board across the feet of its gables
      finish: 'brick', // Gull Britannia: (fronts) red brick (the photographs)
      win: WIN.sash,
      shape: 'g',
      heights: { base: 2.5, eaves: 8.1, top: 11.4 },
      extras: i === 1
        ? (base, _top, ring) => {
          const [ea, eb] = facingDir(ring, 90);
          return [cottage(ring, 1), { kind: 'bay', a: ea, b: eb, f: 0.5, width: 2.8, depth: 0.9, fromM: base + 2.8, toM: base + 5.4, walls: 0xe8e2d4, frame: 0xf2f1ec, dome: LEAD }];
        }
        : i === 2
          ? (base, _top, ring) => {
            const [ea, eb] = facingDir(ring, 90);
            return [cottage(ring, 2), { kind: 'balconies', a: ea, b: eb, floorsM: [base + 2.85], depth: 0.8, rail: 0x1b1d20 }];
          }
          : (_b, _t, ring) => [cottage(ring, 0)],
      source: "Dartmouth's old cottage hospital on the South Embankment (OSM: hospital): red brick with stone bands, gables to the river, a canted bay under a lead cap, a first-floor balcony with an iron railing, slate roofs (the owner's photographs of 12 Nov 2026). Its heights and details E. An architect's picture among the photographs shows the site redeveloped; it is not drawn, as it is not known to be built.",
    }),
  ),
  {
    id: 'cottage-hospital-annexe',
    at: [-310, 232],
    walls: 0xe6e2da,
    roof: 0x5d6b77,
    win: WIN.glazed,
    shape: 'f',
    source: "The later, flat-roofed building beside the old cottage hospital (the owner's aerial photograph, 12 Nov 2026): light panels and large windows, a flat roof. Colours E.",
  },
  {
    id: 'dartmouth-station',
    at: [-276, 371],
    // Drawn by src/render/station.ts.
    walls: 0xe8cf7a,
    roof: 0x4a4f55,
    win: WIN.glazed,
    source: "The former Dartmouth station on the South Embankment by the Boatfloat: the Great Western Railway's booking office for the trains across the river at Kingswear, which never had a railway; Grade II, now a restaurant (Historic England 'Former Dartmouth Station', Wikipedia and CAMRA, via search, docs/SOURCES.md V14). As the owner's photographs of 12 Nov 2026 show it: one storey of pale yellow boarding with maroon trim and big windows, a hipped slate roof with a raised lantern along its ridge and iron cresting, a canopy along the front and a gabled canopy on posts at its end. Its size is the footprint's; heights and details E.",
  },
  {
    // Gull Britannia (kingswear): St Thomas of Canterbury, Kingswear, as itself where the data had a flat-topped block
    // 10 m high (docs/1967/kingswear.md §3).
    id: 'st-thomas-kingswear',
    stone: true, // Gull Britannia: (churches)
    masonry: true, // Gull Britannia: (the lead, D169) "local limestone rubble with freestone dressings"; the tower slate rubble
    at: [72, 42],
    walls: 0x8c867a,
    roof: SLATE,
    win: WIN.none,
    shape: 'g',
    roofDrop: 0,
    // The nave and chancel of 1847 low under slate (E: eaves 5.5 m, ridge 9.5 m over the floor).
    heights: { base: 11.8, eaves: 17.3, top: 21.3 },
    extras: (base, _top, ring) => [
      // The short medieval tower of slate rubble at the west end (where the 25-inch sheet of about 1904 hatches it:
      // the north-west of the footprint), embattled (E: 13.5 m, 4.8 m square).
      { kind: 'tower', at: [65.6, 53.6], w: 4.8, d: 4.8, bearingDeg: 108, fromM: base, toM: base + 13.5, top: 'embattled', walls: 0x5f5c57, dressing: 0x8b857a, masonry: true },
      // Gull Britannia (churches): Decorated windows of 1847 in freestone (pointed, two lights, hood moulds) where the
      // round-arched ones were; buttresses, copings, crosses, the churchyard; a vane on the tower (docs/1967/churches.md).
      { kind: 'kit', build: (kit) => churchDetails(kit, ring, base, _top, { ...THOMAS, eaves: 17.3 }) },
      { kind: 'kit', build: (kit) => towerWest(kit, [65.6, 53.6], 4.8, 108, 288, base, { w: 1.3, lights: 2, arch: 'pointed', tracery: 'y', hood: true }, base + 4.2, base + 5.8, 0xb5ad98) },
      // In the north-west corner of the leads, so that the middle of the roof is left for a gull.
      { kind: 'kit', build: (kit) => weathervane(kit, 64.64, 55.49, base + 13.5 + 0.05, "St Thomas's vane") },
    ],
    source:
      'St Thomas of Canterbury, Kingswear (Grade II, Historic England list entry 1108544, via the verified research): the slate-rubble tower all that remains of the medieval church; the rest rebuilt in 1847 by J. Hayward of Exeter in local limestone rubble with freestone dressings, Decorated style. The tower at the west end where the 25-inch sheet of about 1904 shows it. Heights, the parapet and the windows E.',
  },
  // ---- The top of the Square, Kingswear, facing the river up the Lower Ferry's slipway (the owner's photographs,
  // 5 Nov 2026, P8: which footprints these are is judged from where they stand in the photographs, E).
  {
    id: 'kingswear-square-north',
    at: [41, 50.5],
    walls: 0xeee5cc,
    roof: SLATE,
    win: WIN.sash,
    source: "At the top of the Square, north: three storeys in cream render with round-headed windows and string courses, a slate roof (the owner's photographs, 5 Nov 2026). Which footprint it is, and its colours, E.",
  },
  {
    id: 'kingswear-square-stone',
    at: [40, 40.5],
    walls: 0x8f7e6c,
    roof: SLATE,
    finish: 'rubble', // Gull Britannia: (fronts) rubble stone (the photographs)
    win: WIN.sash,
    source: "At the top of the Square beside the slipway: three storeys of rubble stone with red-brick arches over white sashes, string courses, a shopfront and a slate roof with brick stacks (the owner's photograph from the river, 5 Nov 2026; painted pink in older photographs). Which footprint it is, and its colours, E.",
  },
  {
    id: 'dart-marina-hotel',
    at: [-289, 1033],
    // Gull Britannia: (sandquay) in 1967 not today's white hotel front with its balconies (the refurbishment of
    // 1994-97): a plain rendered building of the old yard by the ferry, sash windows, flat roof (docs/1967/sandquay.md).
    // (sandquay-o49) The hotel of 1961 itself, by the record (the hotel has run here since; the old offices at the north
    // end were pulled down in 2003-06 while it ran on): in the cream of the mid-1960s postcard, not the yard's grey.
    walls: 0xe9dfc0,
    roof: 0x585d63,
    win: WIN.sash,
    shape: 'f',
    source: 'Dart Marina Hotel, Sandquay (Overture place 50.35719, -3.57733; its building is the nearest footprint): rooms with river views, some with balconies (venue listing, via search). Gull Britannia: drawn as of 1967, without the balconies; the hotel of June 1961, made from the yard\'s offices and workshops (Devon Historic Coastal and Market Towns Survey; docs/1967/sandquay.md), cream as a postcard of the mid-1960s has it (A).',
  },
  // ---- Noss on Dart (the former Philip & Son shipyard): the owner's photographs of 5 Nov 2026 (P5).
  {
    id: 'noss-philip-hall',
    at: [-188, 2106],
    walls: SOOTY_BRICK,
    roof: 0x54585b,
    finish: 'brick', // Gull Britannia: (fronts)
    win: WIN.tall,
    shape: 'g',
    roofDrop: 3.2,
    source: "The former Philip & Son shipbuilding hall at Noss, kept in the 2023 redevelopment (NO1): red brick, a grey pitched roof, PHILIP & SON LTD · SHIPBUILDERS & ENGINEERS on its gable with three round windows above, glazed below (the owner's photographs, 5 Nov 2026; the lettering is drawn by src/render/noss.ts). That this footprint, the largest at the waterfront, is the hall is an estimate (E): the sheet of about 1960 has two parallel lines from the jetty along it, not a building (docs/1967/creek.md).",
  },
  // Gull Britannia: (noss2, D517) the shed at the hall's foot and the two outlines up the bank are not of 1967: LATER_AT
  // (src/gull/view/era1967.ts) takes them out, and the hall above with them (it is drawn in today's Dartmouth alone). The
  // works of June 1967 is NOSS_SHEDS (src/render/sandquay67/plan.ts).
  // ---- Old Mill Creek's head: the boatyard (the sheet of about 1960 letters it "Works"). The town's rule drew its
  // sheds as rows of cottages with chimneys (the lead, O-21; docs/1967/creek.md).
  ...(
    [
      ['boathouse', [-1799.0, 1106.0], 0x7e8282, 0x62676a],
      ['shed-1', [-1788.5, 1131.1], 0x4f4a44, 0x5f6466],
      ['shed-2', [-1786.2, 1149.4], 0x56504a, 0x6a5a50],
      ['shed-3', [-1770.0, 1144.0], 0x4a4641, 0x5f6466],
      ['shed-4', [-1724.0, 1187.9], 0x5a554e, 0x666a6b],
      ['slip-shed', [-1749.9, 1123.2], 0x4f4a44, 0x6a5a50],
    ] as [string, [number, number], number, number][]
  ).map(
    ([name, at, walls, roof]): LandmarkSpec => ({
      id: `creek-yard-${name}`,
      at,
      walls,
      roof,
      win: WIN.none,
      shape: 'g',
      stone: true, // no painted board along a shed's eaves
      source: "The boatyard at the head of Old Mill Creek: the OS six-inch sheet of about 1960 has a \"Works\" here, a long building along the north-west shore, one at the water and smaller ones behind (read through tools/kingswear/sheet.py; no plan copied); the site was a Coastal Forces base in the war and its boathouse stands over the water (search summaries only, docs/1967/creek.md). Which of today's outlines stood in 1967 is taken from the sheet (E); tarred timber and corrugated iron, and every colour, are assumed (A).",
    }),
  ),
  // ---- Sandquay (Britannia Royal Naval College's waterfront): the owner's photographs of 5 Nov 2026 (P6).
  ...([[-406, 1298], [-386, 1262]] as [number, number][]).map(
    (at, i): LandmarkSpec => ({
      id: `sandquay-boathouse-${i + 1}`,
      at,
      // Gull Britannia: (blocks, D373) the pale green sheeting is today's. In 1967 the Navy's boat sheds: the northern stands on
      // the sheet of about 1904 as a boat house of four bays ("H.M. Naval Establishment"), the long southern one is
      // there by the sheet of about 1960 (V for their standing: docs/1967/blocks.md). Brick gone sooty, and cement render
      // in the Navy's cream, under asbestos-cement sheets (A). Colours and stuffs only: no height moves.
      walls: i === 0 ? SOOTY_BRICK : 0xcfc6ac,
      roof: i === 0 ? 0x6b6e6c : 0x7b7d78,
      finish: i === 0 ? 'brick' : 'roughcast',
      sheeted: 'asbestos',
      win: WIN.sash,
      shape: 'g',
      roofDrop: 2.5,
      source: "BRNC's Sandquay boathouses behind the pier: white walls under pale green roofs in the owner's photographs of 5 Nov 2026; for 1967 the sheets of about 1904 and 1960. Which footprints they are is an estimate (E).",
    }),
  ),
  ...([[-448, 1363], [-435, 1363]] as [number, number][]).map(
    (at, i): LandmarkSpec => ({
      id: `sandquay-shed-${i + 1}`,
      at,
      walls: 0x2f4a3c,
      roof: 0x5a5f62,
      win: WIN.none,
      source: "Sandquay: the dark green timber sheds at the water's edge behind the Hindostan's berth (the owner's photograph, 5 Nov 2026). Colours E.",
    }),
  ),  // ---- Gull Britannia: the 1967 landmarks (docs/1967/landmarks.md). The Butterwalk, the bandstand and Kingswear's
  // booking office are drawn by src/render/landmarks67/ (MODELLED_67); these looks only match their footprints.
  ...([[-392.6, 422.5], [-386.0, 424.3], [-379.4, 422.5], [-374.9, 428.5]] as [number, number][]).map(
    (at, i): LandmarkSpec => ({
      id: `butterwalk-${i + 1}`,
      at,
      walls: 0xe7dcc0,
      roof: SLATE,
      win: WIN.none,
      source: "The Butterwalk, 6–12 Duke Street (1635 and 1640; Grade I, BLB 1197516): drawn by src/render/landmarks67/butterwalk.ts. That these four footprints are its four houses is judged from Duke Street's line and the listing's place (docs/1967/landmarks.md §1).",
    }),
  ),
  {
    id: 'bandstand',
    at: [-305.8, 451.8],
    walls: 0x2f4637,
    roof: LEAD,
    win: WIN.none,
    source: 'The bandstand, Royal Avenue Gardens (late C19; Grade II, BLB 1197506): drawn by src/render/landmarks67/bandstand.ts.',
  },
  {
    id: 'kingswear-booking-office',
    at: [36.9, 70.6],
    walls: 0xd9ccaa,
    roof: 0x8d8c86,
    win: WIN.none,
    source: 'Kingswear station (1864; BLB 1308783): the booking office, drawn by src/render/landmarks67/kingswear.ts.',
  },
  {
    id: 'kingswear-shed-roof',
    at: [30, 80],
    walls: 0x6e2b22,
    roof: 0x5d6166,
    win: WIN.none,
    source: "The data's flat roof over Kingswear's platform road: the train shed itself is drawn by src/render/railway.ts, so this is not drawn (it would fill the shed).",
  },
  {
    // Gull Britannia: (the lead, O-45) the data has a second flat roof, the canopy's: a strip 68 m by 7.6 m over the
    // platform north of the shed. The town's builder stood it on the platform as a block from the ground to 7.7 m,
    // under the canopy that is drawn ("part of the platform at the station is blocked off").
    id: 'kingswear-canopy-roof',
    at: [75, 101],
    walls: 0x6e2b22,
    roof: 0x5d6166,
    win: WIN.none,
    source: "The data's flat roof over Kingswear's platform north of the shed: the canopy is drawn by src/render/railway.ts, so this is not drawn (it would fill the platform under it).",
  },
  {
    id: 'old-custom-house',
    at: [-320.8, 49.5],
    // Painted Flemish-bond brick (A: cream), white sashes, a slate roof; three storeys in 1967 (a storey added c. 1930).
    walls: 0xe9dfc5,
    roof: SLATE,
    // (look3, review 4 U-18) Its windows are geometry (oldCustomHouseDetails): sills, reveals, arches, bars.
    win: WIN.none,
    extras: (base, top, ring) => [{ kind: 'kit', build: (kit) => oldCustomHouseDetails(kit, base, top, ring, 13.0) }],
    source: "The Old Custom House, 4 Bayard's Cove (built 1737–39, 'the date 1739 is painted below' the door hood; Grade II, BLB 1197571): painted Flemish-bond brick, a 1:3:1 front with a pediment over the centre, a segmental hood on shaped brackets, brick stacks. Footprint matched by the listing's place and its 12.5 m front (docs/1967/landmarks.md §7). Colour A.",
  },
  {
    id: 'custom-house',
    at: [-324.0, 57.8],
    walls: 0xd8cfbb,
    roof: SLATE,
    // (look3, review 4 U-18) Its windows are geometry (customHouseDetails).
    win: WIN.none,
    extras: (base, top, ring) => {
      const [a, b] = facingDir(ring, 90);
      return [
        { kind: 'bay', a, b, f: 0.55, width: 2.4, depth: 0.7, fromM: base + 2.9, toM: base + 8.2, walls: 0xd8cfbb, frame: 0xf2eee4 },
        { kind: 'kit', build: (kit) => customHouseDetails(kit, base, top, ring) },
      ];
    },
    source: `The Custom House, 3 Bayard's Cove (probably C18, front rebuilt c. 1930; Grade II, BLB 1208079): three storeys, a canted bay through the first and second floors, a wide door to the left, painted brick, the H.M. CUSTOMS AND EXCISE board (drawn by src/render/landmarks67/index.ts), a stack at the north end where File 1's chimney perch is (−325, 60). Colour A.`,
  },
  {
    id: 'newcomen-engine',
    at: [-360.9, 471.0],
    walls: 0x8a8378,
    roof: SLATE,
    // Gull Britannia: (shade, Z-20) its openings are geometry on the walls that had them (newcomenDetails): it faces no
    // street, so the painted ones never showed.
    win: WIN.none,
    shape: 'g',
    stone: true, // no deep painted board at the eaves
    masonry: true,
    extras: (base, _top, ring) => [{ kind: 'kit', build: (kit) => newcomenDetails(kit, base, base + 4.4, ring) }], // the data's eaves
    source: "The Newcomen memorial engine's house, Royal Avenue Gardens: a former electricity substation, given the engine in 1963 (Wikipedia, citing the town's museum). Its look is an assumption: grey rubble under slate, a glazed front to the gardens, doors to the avenue (docs/1967/landmarks.md §12).",
  },
  // Gull Britannia: (oldtown) Dartmouth's old town as itself (src/render/landmarks67/oldtownPlan.ts, docs/1967/oldtown.md).
  ...OLDTOWN_LANDMARKS,
  ...MARKET_LANDMARKS, // Gull Britannia: (landmarks3)
  ...WARFLEET_LANDMARKS, // Gull Britannia: (landmarks4, D86)
  // Gull Britannia: (kingswear2) Kingswear's chapel and school as themselves (src/render/landmarks67/kingswearPlan.ts).
  ...KINGSWEAR_LANDMARKS,
  // Gull Britannia: (churches) St Clement's at Townstal, St John the Baptist, St Barnabas, the Flavel and Foss Street
  // chapels as themselves (src/render/landmarks67/churchPlan.ts).
  ...CHURCH_LANDMARKS,
  // Gull Britannia: (sandquay) Sandquay in 1967: the hotel of 1961 and its wing, the sheds and the engine house, which
  // src/gull/view/era1967.ts adds from src/render/sandquay67/plan.ts (their sources and confidence are there).
  ...SANDQUAY_BUILDINGS.map(
    (b): LandmarkSpec => ({
      id: `sandquay67-${b.id}`,
      at: [b.r.reduce((a, p) => a + p[0], 0) / b.r.length, b.r.reduce((a, p) => a + p[1], 0) / b.r.length],
      walls: b.look.walls,
      roof: b.look.roof,
      win: WIN[b.look.win],
      source: b.source,
    }),
  ),
];

// ------------------------------------------------------------------ Gull Britannia (churches)

/**
 * St Saviour's body (BLB 1293197, docs/1967/churches.md): aisles with C17 windows of intersecting tracery, a big
 * Perpendicular east window, the south porch of about 1630 with its embattled parapet and, in its doorway, the door
 * with its ironwork of two lions across a tree; the gabled north porch's door; copings, apex crosses and the crested
 * ridge. Both porches are in the data's footprint already (the two small projections west of the transepts).
 */
/** Gull Britannia (the lead): the flagstaff on St Saviour's tower: from the tower's middle (m east, m north), and its height. */
export const SAVIOURS_STAFF = { de: -1.6, dn: 1.5, height: 7 } as const;

const SAVIOURS: ChurchOpts = {
  masonry: true, // Gull Britannia: (groundeye)
  stone: 0xb7ad96,
  walls: 0x7d776d,
  roof: SLATE,
  side: { w: 2.2, lights: 4, arch: 'drop', tracery: 'intersecting', sill: 1.3 },
  east: { w: 4.4, lights: 5, arch: 'drop', tracery: 'perp', transom: true, hood: true, sill: 1.6 },
  skip: [{ at: [-408.1, 335.0], r: 2.4 }, { at: [-408.35, 356.4], r: 2.4 }],
  doors: [{ at: [-408.1, 333.75], w: 1.5, h: 2.9, iron: true }, { at: [-408.35, 357.95], w: 1.3, h: 2.6 }],
  parapets: [{ line: [[-410.5, 336.3], [-410.4, 333.6], [-405.8, 333.9], [-405.7, 337]], y: 10.3 }],
  copings: true,
  crosses: true,
  crest: true,
};

/** St Thomas of Canterbury, Kingswear: the church of 1847 in the Decorated style (BLB 1108544). Sizes E. */
const THOMAS: ChurchOpts = {
  masonry: true, // Gull Britannia: (the lead, D169)
  stone: 0xb5ad98,
  walls: 0x8c867a,
  roof: SLATE,
  side: { w: 1.4, lights: 2, arch: 'pointed', tracery: 'y', hood: true, sill: 1.4 },
  east: { w: 2.4, lights: 3, arch: 'pointed', tracery: 'intersecting', hood: true, sill: 1.6 },
  buttress: true,
  copings: true,
  crosses: true,
  skip: [{ at: [65.6, 53.6], r: 3.6 }],
  yard: { count: 34, reach: 11 },
};

/** St Petrox's tower top (the data's top, m ODN): File 6's perch is on its parapet (src/gull/game/m6route.ts). */
export const PETROX_TOWER_TOP = 23.3;
/**
 * Gull Britannia: (the lead, O-11) St Petrox's west tower stands where the church's own outline puts it: the square
 * that stands out of the middle of its west end (5.6 m; the 1.5 m of outline south of it is the stair turret's). Until
 * 13 December it was drawn 5.6 m north-west of there, outside the outline, on the footpath and in front of the church's
 * own west door (docs/1967/landmarks-audit.md §17). `ground` is the yard at its west face, which its west window and its
 * buttress are set by: since castleway (E-28) the yard cut to the church's floor (src/render/layout67/petroxYard.ts); it
 * had been the hillside's turf, 13.5 m at the north corner and 15.4 m at the south. The church's base in the data
 * (7.6 m) is the ground at its east end. File 6's perch is on it: `M6.petrox`
 * (src/gull/game/m6route.ts) is this point, held by tests/gull/churches.test.ts.
 */
export const PETROX_TOWER = { at: [502.8, -648.9] as [number, number], w: 5.6, bearingDeg: 75, ground: { north: PETROX_FLOOR, south: PETROX_FLOOR } };

function petroxDetails(kit: Kit, ring: [number, number][], base: number, eaves: number): void {
  const stone = 0xb0a891;
  const walls = 0xd6d2c8;
  multiGable(kit, ring, eaves, 2, 38, walls, 0x67635d, stone);
  churchDetails(kit, ring, base, eaves, {
    eaves,
    stone,
    walls,
    roof: SLATE,
    floor: PETROX_FLOOR,
    side: { w: 1.8, lights: 3, arch: 'tudor', transom: true, sill: 1.2 },
    skip: [{ at: PETROX_TOWER.at, r: 4.3 }],
    doors: [{ at: [504.15, -643.45], w: 1.2, h: 2.4, arch: 'tudor', plaque: true }],
    gableWins: multiGableWindows(ring, 77, 2, 38, eaves, [
      { w: 1.6, lights: 3, arch: 'pointed', tracery: 'intersecting', sill: 1.6 },
      { w: 2.0, lights: 4, arch: 'drop', tracery: 'perp', sill: 1.6 },
    ]),
    yard: { count: 26, reach: 9 },
  });
  const T = PETROX_TOWER;
  stairTurret(kit, T.at, T.w, T.bearingDeg, 165, base, PETROX_TOWER_TOP + 0.9, RUBBLE, 0x8b857a, "St Petrox's vane");
  // One low buttress, at the west face's north corner: the footpath passes the south corner within a buttress's reach.
  towerButtresses(kit, T.at, T.w, T.bearingDeg, [255], T.ground.north, 3.2, RUBBLE, 0x8b857a, 'start');
  // The four-light west window, clear of the turf at the face's higher end.
  const sill = T.ground.south + 1.4;
  towerWest(kit, T.at, T.w, T.bearingDeg, 255, base, { w: 1.7, lights: 4, arch: 'drop', tracery: 'perp' }, sill, sill + 1.8, 0x8b857a, false);
}

/** Footprints in the building data that are not there (src/sim/env/notBuildings.ts): not drawn, not solid. */
export { NOT_BUILDINGS, notABuilding } from '../sim/env/notBuildings';

/**
 * The lesser buildings of the works at Noss, by their place: in 1967 brick shops and offices of the yard under grey
 * pitched roofs, as the old sheds kept there are (the owner's aerial photograph, 5 Nov 2026: red brick sheds with grey
 * roofs). Gull Britannia: (the lead, O-21) it was today's marina look, timber cladding and glazing under flat roofs.
 */
export const NOSS = { centre: [-230, 2100] as [number, number], radius: 110, look: { walls: SOOTY_BRICK, roof: 0x54585b, win: WIN.sash, finish: 'brick', shape: 'g' } as Look };

/** Outward unit normal (e, n) of a counter-clockwise ring's edge a→b: the right of travel. */
export function outward(a: readonly [number, number], b: readonly [number, number]): [number, number] {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
}

/** The longest edge of a counter-clockwise ring whose outward normal points between two bearings (deg). */
export function facing(ring: readonly [number, number][], fromDeg: number, toDeg: number): [[number, number], [number, number]] {
  let best: [[number, number], [number, number]] = [ring[0]!, ring[1]!];
  let bestLen = -1;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!;
    const b = ring[(i + 1) % ring.length]!;
    const [oe, on] = outward(a, b);
    const az = ((Math.atan2(oe, on) * 180) / Math.PI + 360) % 360;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (az >= fromDeg && az <= toDeg && len > bestLen) {
      best = [a, b];
      bestLen = len;
    }
  }
  return best;
}

/** The longest edge whose outward normal is within `tolDeg` of the bearing `deg` (wrapping round north). */
export function facingDir(ring: readonly [number, number][], deg: number, tolDeg = 45): [[number, number], [number, number]] {
  let best: [[number, number], [number, number]] = [ring[0]!, ring[1]!];
  let bestLen = -1;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!;
    const b = ring[(i + 1) % ring.length]!;
    const [oe, on] = outward(a, b);
    const az = (Math.atan2(oe, on) * 180) / Math.PI;
    const off = Math.abs(((az - deg + 540) % 360) - 180);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (off <= tolDeg && len > bestLen) {
      best = [a, b];
      bestLen = len;
    }
  }
  return best;
}

/** Is (e, n) inside the ring? */
export function insideRing(ring: readonly (readonly [number, number])[], e: number, n: number): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const ri = ring[i]!;
    const rj = ring[j]!;
    const xi = ri[0], yi = ri[1], xj = rj[0], yj = rj[1];
    if (yi > n !== yj > n && e < ((xj - xi) * (n - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** The landmark whose footprint this is, if any. */
export function landmarkFor(ring: readonly (readonly [number, number])[]): LandmarkSpec | undefined {
  // (loadtime) The outline's box first: a hundred landmarks, asked of every building several times.
  let e0 = Infinity, e1 = -Infinity, n0 = Infinity, n1 = -Infinity;
  for (const [e, n] of ring) {
    if (e < e0) e0 = e;
    if (e > e1) e1 = e;
    if (n < n0) n0 = n;
    if (n > n1) n1 = n;
  }
  return LANDMARKS.find(({ at: [e, n] }) => e >= e0 && e <= e1 && n >= n0 && n <= n1 && insideRing(ring, e, n));
}

/**
 * handoff: (roads) Gull Britannia: an outline whose ground floor is an open arcade over the pavement (the Butterwalk's four
 * houses on Duke Street, on granite columns): the street's pavement runs under it, so a road is not narrowed for it
 * (`RoadNetwork.fitToBuildings`, src/render/roads.ts).
 */
export function overThePavement(ring: readonly (readonly [number, number])[]): boolean {
  return landmarkFor(ring)?.id.startsWith('butterwalk-') ?? false;
}

/** Bearing (deg, clockwise from north) of a footprint's long axis (principal axis of its vertices). */
export function longAxisDeg(ring: readonly (readonly [number, number])[]): number {
  const n = ring.length;
  const ce = ring.reduce((a, p) => a + p[0], 0) / n;
  const cn = ring.reduce((a, p) => a + p[1], 0) / n;
  let see = 0;
  let snn = 0;
  let sen = 0;
  for (const [e, nn] of ring) {
    see += (e - ce) ** 2;
    snn += (nn - cn) ** 2;
    sen += (e - ce) * (nn - cn);
  }
  // Angle of the principal axis from east, then as a bearing from north.
  const th = 0.5 * Math.atan2(2 * sen, see - snn);
  return ((90 - (th * 180) / Math.PI) % 180 + 180) % 180;
}

/**
 * A ring without its near-straight corners (turns under `minTurnDeg`) and its very short jogs (edges under
 * `minLen` m), for roofs: the walls keep the full footprint.
 */
export function simplifyRing(ring: readonly (readonly [number, number])[], minLen = 1.5, minTurnDeg = 10): [number, number][] {
  let pts = ring.map((p) => [p[0], p[1]] as [number, number]);
  for (let pass = 0; pass < 4; pass++) {
    const out: [number, number][] = [];
    for (let i = 0; i < pts.length; i++) {
      const p0 = out.length ? out[out.length - 1]! : pts[(i + pts.length - 1) % pts.length]!;
      const p1 = pts[i]!;
      const p2 = pts[(i + 1) % pts.length]!;
      const a1 = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
      const a2 = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]);
      const turn = Math.abs(Math.atan2(Math.sin(a2 - a1), Math.cos(a2 - a1))) * (180 / Math.PI);
      const short = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) < minLen;
      if (turn < minTurnDeg || (short && pts.length - (i - out.length) > 4)) continue;
      out.push(p1);
    }
    if (out.length < 3 || out.length === pts.length) break;
    pts = out;
  }
  return pts;
}

/** The ring moved in by `dist[i]` at each corner (along its bisector), and where the result folds. */
function insetTrial(ring: readonly (readonly [number, number])[], dist: readonly number[]): { pts: [number, number][]; bad: Set<number>; area: number } {
  const n = ring.length;
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const p0 = ring[(i + n - 1) % n]!;
    const p1 = ring[i]!;
    const p2 = ring[(i + 1) % n]!;
    const l1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
    const l2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1;
    // Inward normals of the two edges (left of travel for a counter-clockwise ring).
    const n1 = [-(p1[1] - p0[1]) / l1, (p1[0] - p0[0]) / l1];
    const n2 = [-(p2[1] - p1[1]) / l2, (p2[0] - p1[0]) / l2];
    let bx = n1[0]! + n2[0]!;
    let by = n1[1]! + n2[1]!;
    const bl = Math.hypot(bx, by) || 1;
    bx /= bl;
    by /= bl;
    const k = dist[i]! / Math.max(0.35, bx * n1[0]! + by * n1[1]!);
    pts.push([p1[0] + bx * k, p1[1] + by * k]);
  }
  const bad = new Set<number>();
  // An edge reversed or shrunk to under a fifth of its length (inset past a notch's middle).
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const dot = (pts[j]![0] - pts[i]![0]) * (ring[j]![0] - ring[i]![0]) + (pts[j]![1] - pts[i]![1]) * (ring[j]![1] - ring[i]![1]);
    const len2 = (ring[j]![0] - ring[i]![0]) ** 2 + (ring[j]![1] - ring[i]![1]) ** 2;
    if (dot < 0.2 * len2) bad.add(i).add(j);
  }
  // Two non-adjacent edges crossing.
  const cross = (a: [number, number], b: [number, number], c: [number, number]) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let i = 0; i < n; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % n]!;
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const c = pts[j]!;
      const e = pts[(j + 1) % n]!;
      if (cross(a, b, c) * cross(a, b, e) < 0 && cross(c, e, a) * cross(c, e, b) < 0) {
        bad.add(i).add((i + 1) % n).add(j).add((j + 1) % n);
      }
    }
  }
  let area = 0;
  for (let i = 0; i < n; i++) area += pts[i]![0] * pts[(i + 1) % n]![1] - pts[(i + 1) % n]![0] * pts[i]![1];
  return { pts, bad, area };
}

/**
 * The ring moved inwards by d (m), each vertex along its corner's bisector; undefined when the result folds
 * over itself (a part of the footprint narrower than 2d). The ring must be counter-clockwise.
 */
export function insetRing(ring: readonly (readonly [number, number])[], d: number): [number, number][] | undefined {
  const t = insetTrial(ring, ring.map(() => d));
  return t.bad.size || t.area <= 0 ? undefined : t.pts;
}

/**
 * As insetRing, but where the inset would fold (a notch narrower than twice the inset) it is reduced at the
 * corners concerned, as often as needed: the roof is steeper there, like a hip. Undefined if it still folds.
 */
export function insetRingAdaptive(ring: readonly (readonly [number, number])[], d: number): [number, number][] | undefined {
  const dist = ring.map(() => d);
  for (let pass = 0; pass < 16; pass++) {
    const t = insetTrial(ring, dist);
    if (!t.bad.size) return t.area > 0 ? t.pts : undefined;
    for (const i of t.bad) dist[i] = dist[i]! * 0.6;
  }
  return undefined;
}

// ------------------------------------------------------------------ geometry

/**
 * A closed prism between two triangles (local space): the ends and the three sides. `kind` only names it. Used for
 * gables (the wall triangle and its roof) and anything else shaped like a ridge.
 */
export function prism(front: [number, number, number][], back: [number, number, number][], kind: 'wall' | 'roof'): THREE.BufferGeometry {
  void kind;
  const v = (p: [number, number, number]) => p;
  const tris: [number, number, number][][] = [
    [v(front[0]!), v(front[1]!), v(front[2]!)],
    [v(back[0]!), v(back[2]!), v(back[1]!)],
  ];
  for (let i = 0; i < 3; i++) {
    const j = (i + 1) % 3;
    tris.push([front[i]!, back[i]!, back[j]!], [front[i]!, back[j]!, front[j]!]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(2), 3));
  return g;
}

/** Accumulates coloured, flat-shaded geometry in Three.js space (x = e, y = up, z = -n). */
/** Gull Britannia: (groundeye) what a kit's face is made of: plain paint, a church's rubble, or a platform's paving. */
export const KIT_FACE = { plain: 0, rubble: 1, paving: 2, /** Gull Britannia: (kingswear7) a garden wall's old brick. */ brick: 3, /** Gull Britannia: (ground10) a retaining wall's squared stone: the rubble at 2.2 times its size, which reads twice as far off. */ block: 4, /** Gull Britannia: (houses2) slate, on a roof or hung on a wall, in courses. */ slate: 5 } as const;
/** Gull Britannia: (houses2) the colours a landmark's kit draws slate in: they take its courses whatever surface the builder has named for its walls. */
const SLATE_HEX: ReadonlySet<number> = new Set([0x4a4743, 0x41454b, 0x5d6268]);

/** Gull Britannia: (groundeye) the kit's named surfaces, drawn in its colours by place (ground67/grain.ts). Drawing only. */
function kitFaces(mat: THREE.MeshStandardMaterial, close = false): void {
  if (close) mat.defines = { ...(mat.defines ?? {}), KIT_CLOSE: '' };
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aFace;\nvarying float vFaceK;\nvarying vec3 vKitP;\nvarying vec3 vKitN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFaceK = aFace;\nvKitP = transformed;\nvKitN = objectNormal;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
        varying float vFaceK;
        varying vec3 vKitP;
        varying vec3 vKitN;
        float kHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float kNoise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(mix(kHash(i), kHash(i + vec2(1.0, 0.0)), u.x), mix(kHash(i + vec2(0.0, 1.0)), kHash(i + vec2(1.0, 1.0)), u.x), u.y);
        }
        ${stonesGlsl('kHash')}
        ${rubbleGlsl('kHash', 'kNoise')}
        ${PATINA_PARS_GLSL}
        ${DRESS_PARS}
        uniform vec4 uRoofLine;
        uniform vec4 uRoofEdge;
        vec2 kGx;
        vec2 kGy;
        ${BUMP_GLSL}
        #ifdef KIT_CLOSE
        uniform vec4 uCloseEye;
        #endif`,
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
        #ifdef KIT_CLOSE
          // Gull Britannia: (fronts) the near level's last metres dissolve (landmarks67/close.ts).
          // (On Smooth, the preset without cascades, the range can end ten metres off, where a wide band is a patch of dots.)
          #if defined( USE_CSM )
            float kBand = 4.0;
          #else
            float kBand = 0.8;
          #endif
          if (smoothstep(uCloseEye.w - kBand, uCloseEye.w, distance(vKitP, uCloseEye.xyz)) > 0.02 + 0.98 * fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))))) discard;
        #endif
        {
          vec3 kn = normalize(vKitN);
          vec2 kt = length(kn.xz) > 0.04 ? normalize(vec2(-kn.z, kn.x)) : vec2(1.0, 0.0);
          vec2 kp = vec2(dot(vKitP.xz, kt), vKitP.y);
          // Gull Britannia: (blocks) round a drum (a radius after the point in its face's code) the way along the wall is the
          // arc. The dot above turns with the wall about the game's origin, 800 m off, and drew the castle's round tower in
          // upright streaks. Where the arc begins and ends (east-south-east) the square tower stands against it.
          float kRound = vFaceK > 1.0004 && vFaceK < 1.1 && length(kn.xz) > 0.04 ? (vFaceK - 1.0) * 1000.0 : 0.0;
          if (kRound > 0.0) kp.x = kRound * atan(dot(kn.xz, vec2(-0.352, 0.936)), -dot(kn.xz, vec2(0.936, 0.352)));
          vec2 kfw = max(fwidth(kp), vec2(1e-4));
          float kmpp = length(fwidth(vKitP.xz));
          // Gull Britannia: (patina) read outside every branch: a level face by its place, a wall by its own metres.
          vec2 kq = abs(kn.y) > 0.7 ? vKitP.xz : kp;
          kA = texture2D(uTile, kq * 0.19);
          kB = texture2D(uTile, kq * vec2(0.27, 0.019) + 0.17);
          kC = texture2D(uTile, kq * 0.037 + 0.31);
          float kNear = 1.0 - smoothstep(16.0, 26.0, length(vViewPosition));
          kGx = dFdx(vColor.xy); // Gull Britannia: (vitrine) a display's footprint (DRESS.goods), taken outside every branch
          kGy = dFdy(vColor.xy);
          ${DRESS_GLSL} if (vFaceK > 0.5 && vFaceK < 1.5) {
            float kh;
            if (abs(kn.y) < 0.7) diffuseColor.rgb = rubbleWall(kp, kfw, diffuseColor.rgb, kh);
          } else if (vFaceK > 4.5) {
            // Gull Britannia: (houses2) slates in courses, as the town's roofs have them (fabric/roofs.ts): each course's
            // tail throws a line of shade on the next, each slate its own tone, rain-streaks down the slope, all fading to
            // their means by the pixel. A level face (a lead flat, a slab's top) keeps its colour.
            float sinS = length(kn.xz);
            if (sinS > 0.2) {
              vec2 sp = vec2(kp.x, kp.y / sinS);
              vec2 sf = vec2(kfw.x, kfw.y / sinS);
              float sr = sp.y / 0.2;
              float srow = floor(sr);
              float sx = sp.x / 0.27 + 0.5 * mod(srow, 2.0) + 0.12 * (kHash(vec2(srow, 5.0)) - 0.5);
              float kX = 1.0 - smoothstep(0.25, 0.6, sf.x / 0.27);
              float kY = 1.0 - smoothstep(0.3, 0.7, sf.y / 0.2);
              float t = mix(0.5, kHash(vec2(floor(sx), srow)), kX * kY);
              float worn = kNoise(sp * vec2(0.45, 0.2) + 5.0);
              vec3 sl = diffuseColor.rgb * (0.8 + 0.34 * t) * (0.84 + 0.32 * worn);
              sl = mix(sl, sl * vec3(1.08, 0.97, 1.06), step(0.86, t));
              float tail = 1.0 - smoothstep(0.0, 0.1 + sf.y / 0.2, fract(sr));
              float side = 1.0 - smoothstep(0.0, 0.025 + sf.x / 0.27, min(fract(sx), 1.0 - fract(sx)));
              sl *= 1.0 - 0.42 * mix(0.1, tail, kY);
              sl *= 1.0 - 0.3 * mix(0.05, side, kX * kY);
              diffuseColor.rgb = mix(sl, sl * vec3(0.92, 1.02, 0.8), 0.6 * smoothstep(0.6, 0.85, kNoise(sp * 0.8 + 21.0)));
            }
          } else if (vFaceK > 3.5) {
            float kh;
            if (abs(kn.y) < 0.7) diffuseColor.rgb = rubbleWall(kp / 2.2, kfw / 2.2, diffuseColor.rgb, kh);
          } else if (vFaceK > 2.5) {
            // Gull Britannia: (kingswear7) old garden brick in Flemish bond, a stretcher and a header to 0.3375 m and
            // courses of 0.075 m: each brick its own fire, from orange to plum, a few burnt dark, in lime joints; soot,
            // damp and lichen over it in patches. Joints and bricks fade to their means by the pixel's footprint.
            if (abs(kn.y) < 0.7) {
              float bw = 0.3375;
              float ry = kp.y / 0.075;
              float row = floor(ry);
              float bx = kp.x / bw + 0.5 * mod(row, 2.0) + 0.02 * (kHash(vec2(row, 1.0)) - 0.5);
              float cell = floor(bx);
              float fx = fract(bx);
              float hd = step(0.6667, fx);
              vec2 id = vec2(cell * 2.0 + hd, row);
              float kX = 1.0 - smoothstep(0.25, 0.6, kfw.x / 0.1125);
              float kY = 1.0 - smoothstep(0.35, 0.8, kfw.y / 0.075);
              float t = mix(0.5, kHash(id), kX * kY);
              float burnt = step(0.9, kHash(id + 17.0)) * kX * kY;
              vec3 old = diffuseColor.rgb * mix(vec3(0.74, 0.66, 0.66), vec3(1.24, 1.32, 1.3), t);
              old = mix(old, diffuseColor.rgb * vec3(0.5, 0.52, 0.62), burnt);
              float dx = min(min(fx, abs(fx - 0.6667)), 1.0 - fx) * bw;
              float dy = min(fract(ry), 1.0 - fract(ry)) * 0.075;
              float jx = 1.0 - smoothstep(0.004, 0.006 + kfw.x, dx);
              float jy = 1.0 - smoothstep(0.004, 0.006 + kfw.y, dy);
              float joint = max(mix(0.045, jx, kX), mix(0.13, jy, kY));
              old = mix(old, vec3(0.36, 0.33, 0.27), joint * 0.6);
              float stain = kNoise(kp * vec2(0.55, 0.9) + 3.0);
              old *= 0.8 + 0.34 * stain;
              old = mix(old, vec3(0.2, 0.21, 0.13), 0.3 * smoothstep(0.62, 0.86, kNoise(kp * vec2(1.4, 2.2) + 11.0)));
              diffuseColor.rgb = old;
            }
          } else if (vFaceK > 1.5 && kn.y > 0.7) {
            // Paving: grit, stains and drips, and a paler line where people walk up and down it.
            float kb = kNoise(vKitP.xz * 0.5);
            diffuseColor.rgb *= 0.88 + 0.24 * kb;
            // Gull Britannia: (limewash) sixty years of boots: grey bloom in drifts, and damp green where nobody walks.
            diffuseColor.rgb *= 0.86 + 0.28 * kC.r;
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.075, 0.085, 0.045), 0.3 * smoothstep(0.58, 0.9, 0.6 * kC.g + 0.4 * kA.r));
            if (kNear > 0.0) {
              diffuseColor.rgb *= gGrain(vKitP.xz * 90.0, 0.12, kNear * (1.0 - smoothstep(0.35, 0.9, kmpp * 90.0)));
              float kf = kNear * (1.0 - smoothstep(0.05, 0.2, kmpp));
              diffuseColor.rgb *= 1.0 + (0.2 * (kNoise(vKitP.xz * 5.1) - 0.5) + 0.12 * (kNoise(vKitP.xz * 17.0) - 0.5)) * kf;
              diffuseColor.rgb *= 1.0 - 0.3 * smoothstep(0.78, 0.84, kNoise(vKitP.xz * 1.3 + 8.0)) * kf;
            }
          }
          // Gull Britannia: (patina) every stone and brick of the landmarks ages by one rule (patina.ts stoneAge); plaster and lead by
          // their own few lines.
          float kpix = max(max(kfw.x, kfw.y), kmpp);
          bool kStone = vFaceK > 0.5 && vFaceK < 1.5 || vFaceK > 2.5 && vFaceK < 4.5 || vFaceK > 8.5 && vFaceK < 10.5 || vFaceK > 11.5 && vFaceK < 12.5;
          if (kStone) {
            vec3 aged = stoneAge(diffuseColor.rgb, kA, kB, kC, vKitP, kn, kpix);
            // (A dressed sill or a string is cleaner than the rubble round it, and brick grows less than stone.)
            diffuseColor.rgb = mix(diffuseColor.rgb, aged, vFaceK > 8.5 ? 0.7 : vFaceK > 2.5 && vFaceK < 3.5 ? 0.6 : 1.0);
            kitRough = 0.85 - 0.25 * uWet;
          } else if (vFaceK > 10.5 && vFaceK < 11.5) {
            float kTea = smoothstep(0.42, 0.95, kC.g);
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.95, 0.87, 0.74), 0.5 * kTea);
            float kGone = 0.62 * kA.g + 0.38 * kC.r;
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.66, 0.63, 0.58), 0.6 * smoothstep(0.8, 0.84 + kpix, kGone));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.105, 0.118, 0.052), 0.3 * smoothstep(-0.1, 0.8, -kn.z) * smoothstep(0.6, 0.95, 0.5 * kB.r + 0.5 * kA.g));
          } else if (vFaceK > 12.5 && vFaceK < 13.5 || vFaceK > 4.5 && vFaceK < 5.5) {
            // Lead's brown skin and slate's lichen, wet or dry.
            bool kLead = vFaceK > 12.5;
            float kf2 = 1.0 - smoothstep(0.03, 0.12, kpix);
            diffuseColor.rgb *= 1.0 + 0.3 * (kC.g - 0.5) + 0.2 * (kA.r - 0.5);
            if (kLead) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.092, 0.088, 0.08), 0.45 * smoothstep(0.35, 0.9, 0.6 * kA.r + 0.4 * kC.g));
            else diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.255, 0.26, 0.232), 0.5 * mix(0.17, patSpots(kA.b, 0.79, 0.0), kf2) * smoothstep(0.35, 0.8, kC.b));
            if (kn.y > 0.7) {
              // Gull Britannia: (leads) droppings of a gull's size: cut from the tile they were white pools half a metre long.
              vec2 kg = flDropped(vKitP.xz, vec2(kmpp + 1e-4), 9.0, 0.1);
              diffuseColor.rgb = mix(mix(diffuseColor.rgb, vec3(0.42, 0.42, 0.4), 0.75 * kg.x), vec3(0.085, 0.08, 0.055), 0.7 * kg.y);
            }
            diffuseColor.rgb *= 1.0 - 0.36 * uWet;
            kitRough = mix(0.85, 0.46, uWet * step(0.3, kn.y));
          } else if (vFaceK < 0.5 || vFaceK > 13.5 && vFaceK < 14.5 || vFaceK > 15.5 && vFaceK < 16.5) {
            // Painted timber and iron: dulled and streaked, the paint gone in flakes to grey wood on boards, to rust on a sheet.
            bool kSheet = vFaceK > 13.5 && vFaceK < 14.5;
            bool kBoards = vFaceK > 15.5;
            float kf3 = 1.0 - smoothstep(0.03, 0.12, kpix);
            diffuseColor.rgb *= 0.9 + 0.2 * mix(kC.r, kA.r, 0.5);
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.7, 0.66, 0.58), 0.55 * smoothstep(0.55, 0.95, 0.6 * kB.r + 0.4 * kC.g) * (1.0 - abs(kn.y)));
            if (kSheet || kBoards) {
              float kOff = mix(0.12, smoothstep(0.8, 0.83, 0.6 * kA.g + 0.4 * kC.r), kf3);
              diffuseColor.rgb = mix(diffuseColor.rgb, kSheet ? vec3(0.17, 0.075, 0.035) : vec3(0.17, 0.16, 0.145), 0.7 * kOff);
            }
            diffuseColor.rgb *= 1.0 - 0.16 * uWet;
          }
        }`,
      )
      // Gull Britannia: (leads) a roll of lead has a lit side and a shaded one (fabric/leadFlat.ts); every other surface is as it was.
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        vec2 kitD = ${flatRelief('kitH', 'kitHK')};
        kitD += vec2(dot(kitTilt, kGx), dot(kitTilt, kGy)) / vec2(max(length(dFdx(vViewPosition)), 1e-5), max(length(dFdy(vViewPosition)), 1e-5));
        if (kitHK > 0.0) normal = bumpTilt(-vViewPosition, normal, kitD * bumpFade(10.0, 40.0), faceDirection);`,
      )
      // Gull Britannia: (fronts) a landmark's window glass is smooth where there is a sky to mirror, and lit at dusk.
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = mix(min(roughnessFactor, kitRough), 0.13, kitGloss);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += kitLit * 1.5 * uKitNight + kitPane;')
      // Gull Britannia: (patina) a pane has its own image (paneLight), so not the sky's blurred one over it.
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n\treflectedLight.indirectSpecular *= 1.0 - kitPaned;')
      .replace('#include <lights_fragment_begin>', ROOF_SHADE_GLSL); // Gull Britannia: (oddments)
    shader.uniforms.uRoofLine = ROOF_PLAN.line;
    shader.uniforms.uRoofEdge = ROOF_PLAN.edge;
    shader.uniforms.uKitNight = KIT_NIGHT;
    shader.uniforms.uGoods = GOODS_SHEET; // Gull Britannia: (vitrine)
    patinaUniforms(shader);
    if (close) shader.uniforms.uCloseEye = KIT_CLOSE_EYE;
  };
  // Every kit with named surfaces is one program.
  mat.customProgramCacheKey = () => (close ? 'kit-faces-close' : 'kit-faces');
}

/**
 * Gull Britannia: (oddments, item 18) a surface under Kingswear's canopy or its train shed is its own face and this much more. On
 * Smooth the one shadow map reaches some 12 m, and beyond it the platform's slabs lay in full sun under a roof: so there, and
 * on these faces alone, the shader asks whether the roof's plan stands between the place and the sun (`roofShade` is the same sum).
 */
export const UNDER_ROOF = 0.25;
/** The roof's plan (landmarks67/kingswearPlatform.ts sets it): its line's start (e, n) and way, then the far edge's distance from the line at the shed's end and at the canopy's, the edge's level (m ODN), and which side of the line it lies. */
export const ROOF_PLAN = { line: { value: new THREE.Vector4(1e6, 1e6, 1, 0) }, edge: { value: new THREE.Vector4(0, 0, 0, 1) } };
/** Where along its line the shed ends and the canopy does, and the canopy's near edge (m): railway.ts SHED, CANOPY, CANOPY_FORM (held by tests/gull/oddments.test.ts). */
export const ROOF_ENDS = { shed: 31, canopy: 100, near: 1.2 } as const;
/** What is left of the sun at (e, n, h), 0 or 1, `sun` the way to it (east, up, north). */
export function roofShade(at: readonly [number, number, number], sun: readonly [number, number, number]): number {
  const { line: { value: a }, edge: { value: b } } = ROOF_PLAN;
  const t = (b.z - at[2]) / Math.max(sun[1], 0.02);
  const e = at[0] + sun[0] * t - a.x;
  const n = at[1] + sun[2] * t - a.y;
  const s = e * a.z + n * a.w;
  const w = (e * a.w - n * a.z) * b.w;
  const far = b.x + ((b.y - b.x) * (s - ROOF_ENDS.shed)) / (ROOF_ENDS.canopy - ROOF_ENDS.shed);
  return s > -1 && s < ROOF_ENDS.canopy && w < far && (w > ROOF_ENDS.near || s < ROOF_ENDS.shed) ? 0 : 1;
}
const ROOF_SHADE_GLSL = /* glsl */ `#include <lights_fragment_begin>
	#if !defined( USE_CSM ) && NUM_DIR_LIGHTS > 0
	if ( abs( fract( vFaceK ) - ${UNDER_ROOF} ) < 0.05 ) {
		vec3 rSun = inverseTransformDirection( directionalLights[ 0 ].direction, viewMatrix );
		vec2 rq = vec2( vKitP.x, - vKitP.z ) + vec2( rSun.x, - rSun.z ) * ( uRoofEdge.z - vKitP.y ) / max( rSun.y, 0.02 ) - uRoofLine.xy;
		float rs = dot( rq, uRoofLine.zw );
		float rw = ( rq.x * uRoofLine.w - rq.y * uRoofLine.z ) * uRoofEdge.w;
		float rf = mix( uRoofEdge.x, uRoofEdge.y, ( rs - ${ROOF_ENDS.shed}.0 ) / ${ROOF_ENDS.canopy - ROOF_ENDS.shed}.0 );
		float under = smoothstep( -1.1, -0.9, rs ) * ( 1.0 - smoothstep( ${ROOF_ENDS.canopy}.0 - 0.1, ${ROOF_ENDS.canopy}.0 + 0.1, rs ) ) * ( 1.0 - smoothstep( rf - 0.08, rf + 0.08, rw ) )
			* max( smoothstep( ${ROOF_ENDS.near} - 0.08, ${ROOF_ENDS.near} + 0.08, rw ), 1.0 - smoothstep( ${ROOF_ENDS.shed}.0 - 0.1, ${ROOF_ENDS.shed}.0 + 0.1, rs ) );
		reflectedLight.directDiffuse *= 1.0 - under;
		reflectedLight.directSpecular *= 1.0 - under;
	}
	#endif`;

/** Gull Britannia: (fronts) where the near level is drawn from, and in w how far (landmarks67/close.ts). */
export const KIT_CLOSE_EYE = { value: new THREE.Vector4(0, 0, 0, 0) };

/** Gull Britannia: (fronts) a kit's material; `close` for the near level, whose far edge dissolves. */
export function kitMaterial(close = false): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, envMapIntensity: 0.4 });
  kitFaces(mat, close);
  return mat;
}

export class Kit {
  readonly pos: number[] = [];
  readonly nor: number[] = [];
  readonly col: number[] = [];
  /** Gull Britannia: (groundeye) a vertex's surface (KIT_FACE), for the mesh's shader. */
  readonly face: number[] = [];
  /** Gull Britannia: (groundeye) the surface of what is added from now on (KIT_FACE): plain unless a builder says. */
  surface = 0;
  /** Gull Britannia: (houses2) surfaces by colour, where a builder draws one stone in many places (the Pannier Market). */
  named?: ReadonlyMap<number, number>;

  /** Gull Britannia: (fronts) a landmark's kit: its colours name what they are (landmarks67/surfaces.ts DRESSED). */
  dressed = false;
  /** Gull Britannia: (fronts) drawing only: a box fixed to a wall is drawn without its back (landmarks67/front.ts). */
  onWall = false;
  /**
   * Gull Britannia: (fronts) where a front's mouldings go: drawn only about the camera (landmarks67/close.ts). A kit
   * without one (the studio page, most tests) draws its front as it is seen from afar.
   */
  close?: Kit;
  /** Gull Britannia: (fronts) this kit and its fine one, as a landmark's: named stuffs, and the near level if given. */
  dress(close?: Kit): this {
    for (const k of [this, this.fine, close]) if (k) k.dressed = true;
    this.close = close;
    if (this.fine) this.fine.close = close;
    if (this.fine) this.fine.onWall = true;
    return this;
  }

  private rgb(hex: number): [number, number, number] {
    const c = new THREE.Color().setHex(hex, THREE.SRGBColorSpace);
    return [c.r * 0.72, c.g * 0.72, c.b * 0.72];
  }

  /**
   * Gull Britannia (agent landmarks2): where drawing-only detail goes (a finial, a weathervane, a pinnacle's spike):
   * thin things that would otherwise bake into the collision grid as posts a gull snags on. The town's kit sets it to
   * a second kit drawn as `landmark-fine`, which the bake leaves out (src/gull/view/heightCapture.ts); a kit without one
   * keeps such detail itself (the studio page).
   */
  fine?: Kit;

  /**
   * Gull Britannia (the lead, O-62): the ground as drawn under a point (m ODN), where the builder knows it: the town's
   * builder sets it on its kit and on the fine kit (src/render/dart.ts), so that a garden's walls and steps can follow
   * a bank (`frontGarden`, src/render/fabric/listed.ts). A kit without one (the studio page, a test) has no ground.
   */
  ground?: (e: number, n: number) => number;

  /** The kit for drawing-only detail (see `fine`). */
  get thin(): Kit {
    return this.fine ?? this;
  }

  /**
   * Gull Britannia: (the lead, C-16) lets the lists go once the kit's mesh is made. They are plain numbers, eight bytes
   * each, and a kit outlives its builder wherever one closure of the builder's is kept (a material's, a callback's):
   * the town's three kits held about 100 MB for as long as the page was open. Called by the scene's builder only
   * (src/render/dart.ts): a test's kit keeps its lists.
   */
  release(): void {
    this.pos.length = this.nor.length = this.col.length = this.face.length = 0;
  }

  /** Add a geometry (local space) transformed by m, in one colour. `smooth` keeps its own normals (a dome, a drum). */
  add(geo: THREE.BufferGeometry, m: THREE.Matrix4, hex: number, smooth = false): void {
    const own = SLATE_HEX.has(hex) ? KIT_FACE.slate : this.surface || (this.named?.get(hex) ?? KIT_FACE.plain); // Gull Britannia: (houses2)
    // Gull Britannia: (fronts) a pane's vertices say where on it they are; any other face has the builder's colour.
    const face = this.dressed && own === KIT_FACE.plain ? (DRESSED.get(hex) ?? own) : own;
    const pane = isPane(face) ? paneColour(geo.getAttribute('position'), m, geo.index) : face === DRESS.panels ? panelColour(geo.getAttribute('position'), geo.index) : face === DRESS.coping ? copingColour(geo.getAttribute('position'), geo.index) : face === DRESS.leadFlat ? leadFlatColour(geo.getAttribute('position'), geo.index) : undefined;
    const g = (geo.index ? geo.toNonIndexed() : geo).applyMatrix4(m);
    if (!smooth || !g.getAttribute('normal')) g.computeVertexNormals();
    const p = g.getAttribute('position');
    const nn = g.getAttribute('normal');
    const c = this.rgb(hex);
    for (let i = 0; i < p.count; i++) {
      this.pos.push(p.getX(i), p.getY(i), p.getZ(i));
      this.nor.push(nn.getX(i), nn.getY(i), nn.getZ(i));
      this.col.push(...(pane ? pane(i) : c));
      this.face.push(face);
    }
  }

  /**
   * Gull Britannia: (vitrine) a shop's display (fabric/goods.ts) in a real window: a sheet w across and h up, its foot's middle at
   * m, showing the display's tile from `at` metres along it; `lit` when a lamp is left on over it.
   */
  display(m: THREE.Matrix4, w: number, h: number, tile: number, at: number, lit: boolean): void {
    const g = new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0).toNonIndexed().applyMatrix4(m);
    const [p, n, uv] = [g.getAttribute('position'), g.getAttribute('normal'), g.getAttribute('uv')];
    for (let i = 0; i < p.count; i++) {
      this.pos.push(p.getX(i), p.getY(i), p.getZ(i));
      this.nor.push(n.getX(i), n.getY(i), n.getZ(i));
      this.col.push(...goodsPlace(tile, at + uv.getX(i) * w, uv.getY(i)), lit ? 1 : 0);
      this.face.push(DRESS.goods);
    }
  }

  /** A box w (across) × h × l (along), its base centre at (e, y, n), its length along bearing (deg). */
  box(e: number, y: number, n: number, w: number, h: number, l: number, bearingDeg: number, hex: number): void {
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(e, y + h / 2, -n),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (-bearingDeg * Math.PI) / 180),
      new THREE.Vector3(1, 1, 1),
    );
    this.add(new THREE.BoxGeometry(w, h, l), m, hex);
  }

  mesh(name: string): THREE.Mesh {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeBoundingSphere();
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, envMapIntensity: 0.4 });
    // Gull Britannia: (groundeye) rubble and paving, where a builder has named them; every other kit's program is plain.
    if (this.face.some((f) => f > 0)) {
      g.setAttribute('aFace', new THREE.Float32BufferAttribute(this.face, 1));
      kitFaces(mat);
    }
    const mesh = new THREE.Mesh(g, mat);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}

/** Battlements along each edge of a ring at height `top`: a parapet wall and merlons (sizes E). */
/** Gull Britannia (agent landmarks2): a colour a little lighter or darker (k > 1 lighter), in sRGB. */
function tint(hex: number, k: number): number {
  const c = (sh: number) => Math.max(0, Math.min(255, Math.round(((hex >> sh) & 255) * k)));
  return (c(16) << 16) | (c(8) << 8) | c(0);
}

// handoff: (passages) `edgeKit` gives an edge's boxes to another kit (the Old Battery's seaward edge, over its
// embrasures, goes to the fine kit and is solid by a plan); without it nothing changes.
export function battlements(kit0: Kit, ring: readonly (readonly [number, number])[], top: number, hex: number, corbelled = false, coping?: number, edgeKit?: (i: number) => Kit, cement = false): void {
  const out = corbelled ? 0.3 : 0;
  for (let i = 0; i < ring.length; i++) {
    const kit = edgeKit ? edgeKit(i) : kit0;
    const a = ring[i]!;
    const b = ring[(i + 1) % ring.length]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 0.8) continue;
    const brg = (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI;
    // Outward offset (right of a→b for a counter-clockwise ring) for the corbelled parapet.
    const ox = ((b[1] - a[1]) / len) * (out - 0.25);
    const oy = (-(b[0] - a[0]) / len) * (out - 0.25);
    const me = (a[0] + b[0]) / 2 + ox;
    const mn = (a[1] + b[1]) / 2 + oy;
    if (corbelled) kit.box(me, top - 0.45, mn, 0.7, 0.45, len + 0.6, brg, hex);
    // Gull Britannia (agent landmarks2): with `coping`, the wall and each merlon carry a stone coping a little proud,
    // in the same height (the parapet's top is unchanged), and each merlon its own tone: dressed stone, not blocks.
    const cap = coping === undefined ? 0 : 0.1;
    kit.box(me, top, mn, 0.5, 0.9 - cap, len + 0.5, brg, hex);
    if (cap) kit.box(me, top + 0.9 - cap, mn, 0.62, cap, len + 0.56, brg, coping!);
    const count = Math.max(1, Math.floor(len / 1.6));
    for (let k = 0; k < count; k++) {
      const f = (k + 0.5) / count;
      const pe = a[0] + (b[0] - a[0]) * f + ox;
      const pn = a[1] + (b[1] - a[1]) * f + oy;
      const tone = cap ? tint(hex, 0.94 + 0.12 * (((k * 7 + i * 3) % 5) / 4)) : hex;
      // Gull Britannia: (oddments, item 14) the merlons in bare cement (`cement`), each its own: in plain white paint they were the brightest things in File 6's first frame.
      const was = kit.surface;
      const from = kit.col.length;
      if (cement) kit.surface = DRESS.coping;
      kit.box(pe, top + 0.9, pn, 0.5, 0.65 - cap, 0.8, brg, tone);
      if (cement) for (let c = from; c < kit.col.length; c += 3) kit.col[c]! += COPING_ENDS_X + 1.8 * (k + 31 * i);
      kit.surface = was;
      if (cap) kit.box(pe, top + 1.55 - cap, pn, 0.6, cap, 0.9, brg, coping!);
    }
  }
}

/** A stone cornice and a balustrade (rail on balusters) along each edge at the eaves (sizes E). */
export function corniceBalustrade(kit: Kit, ring: readonly (readonly [number, number])[], eaves: number, hex: number): void {
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!;
    const b = ring[(i + 1) % ring.length]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 0.8) continue;
    const brg = (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI;
    const me = (a[0] + b[0]) / 2;
    const mn = (a[1] + b[1]) / 2;
    kit.box(me, eaves - 0.45, mn, 0.7, 0.45, len + 0.5, brg, hex);
    kit.box(me, eaves + 0.75, mn, 0.32, 0.12, len, brg, hex);
    const count = Math.floor(len / 0.5);
    for (let k = 1; k < count; k++) {
      const f = k / count;
      kit.box(a[0] + (b[0] - a[0]) * f, eaves, a[1] + (b[1] - a[1]) * f, 0.16, 0.75, 0.16, brg, hex);
    }
  }
}

function ringAround(c: [number, number], w: number, d: number, bearingDeg: number): [number, number][] {
  const t = (bearingDeg * Math.PI) / 180;
  const u = [Math.sin(t), Math.cos(t)];
  const v = [Math.cos(t), -Math.sin(t)];
  const pts: [number, number][] = [];
  for (const [su, sv] of [[-1, -1], [-1, 1], [1, 1], [1, -1]] as const) pts.push([c[0] + (u[0]! * su * d) / 2 + (v[0]! * sv * w) / 2, c[1] + (u[1]! * su * d) / 2 + (v[1]! * sv * w) / 2]);
  // Counter-clockwise in (e, n).
  let area = 0;
  for (let i = 0; i < 4; i++) area += pts[i]![0] * pts[(i + 1) % 4]![1] - pts[(i + 1) % 4]![0] * pts[i]![1];
  return area >= 0 ? pts : pts.reverse();
}

/** Build the extras of one landmark into the kit. */
export function buildExtra(kit: Kit, x: Extra): void {
  if (x.kind === 'kit') {
    x.build(kit);
    return;
  }
  if (x.kind === 'tower') {
    const h = x.toM - x.fromM;
    if (x.top === 'battlements') {
      kit.box(x.at[0], x.fromM, x.at[1], x.w, h, x.d, x.bearingDeg, x.walls);
      // A string course between the two stages.
      kit.box(x.at[0], x.fromM + h * 0.55, x.at[1], x.w + 0.3, 0.35, x.d + 0.3, x.bearingDeg, x.dressing);
      battlements(kit, ringAround(x.at, x.w, x.d, x.bearingDeg), x.toM, x.walls);
      // Pinnacles at the corners.
      for (const p of ringAround(x.at, x.w - 0.4, x.d - 0.4, x.bearingDeg)) kit.box(p[0], x.toM + 0.9, p[1], 0.45, 1.6, 0.45, x.bearingDeg, x.dressing);
      return;
    }
    if (x.top === 'pinnacles' || x.top === 'embattled' || x.top === 'keep') {
      pinnacledTower(kit, x, x.top === 'pinnacles', x.top === 'keep');
      return;
    }
    clockCupola(kit, x);
    return;
  }
  if (x.kind === 'turret') {
    const geo = new THREE.CylinderGeometry(x.radius, x.radius * 1.04, x.toM - x.fromM, x.sides);
    kit.add(geo, new THREE.Matrix4().makeTranslation(x.at[0], (x.fromM + x.toM) / 2, -x.at[1]), x.walls);
    const ring: [number, number][] = [];
    for (let k = 0; k < x.sides; k++) {
      const a = (k / x.sides) * Math.PI * 2;
      ring.push([x.at[0] + Math.cos(a) * x.radius, x.at[1] + Math.sin(a) * x.radius]);
    }
    battlements(kit, ring, x.toM, x.walls);
    return;
  }
  if (x.kind === 'clock') {
    const a = (x.facingDeg * Math.PI) / 180;
    const m = (dz: number) => new THREE.Matrix4().compose(new THREE.Vector3(x.at[0] + Math.sin(a) * dz, x.y, -(x.at[1] + Math.cos(a) * dz)), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI - a, 0)), new THREE.Vector3(1, 1, 1));
    kit.add(new THREE.RingGeometry(x.radius * 0.86, x.radius, 32), m(0.02), 0xc9a646);
    kit.add(new THREE.CircleGeometry(x.radius * 0.86, 32), m(0.01), 0x1c2633);
    // The hands at ten past ten, gilt like the ring.
    for (const [len, ang] of [[0.55, -0.9], [0.8, 0.55]] as const) {
      const hand = new THREE.PlaneGeometry(0.08 * x.radius, len * x.radius).translate(0, (len * x.radius) / 2, 0.03);
      kit.add(hand, new THREE.Matrix4().compose(new THREE.Vector3(x.at[0], x.y, -x.at[1]), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI - a, ang)), new THREE.Vector3(1, 1, 1)), 0xc9a646);
    }
    return;
  }
  if (x.kind === 'flagstaff') {
    kit.add(new THREE.CylinderGeometry(0.07, 0.13, x.height, 8), new THREE.Matrix4().makeTranslation(x.at[0], x.fromM + x.height / 2, -x.at[1]), 0xf5f5f2);
    // Yard across, and a gaff aft, two-thirds up; a truck on top.
    kit.box(x.at[0], x.fromM + x.height * 0.66, x.at[1], 4.2, 0.1, 0.1, 0, 0xf5f5f2);
    kit.add(new THREE.CylinderGeometry(0.04, 0.05, 2.6, 6).rotateX(Math.PI / 2.6), new THREE.Matrix4().makeTranslation(x.at[0], x.fromM + x.height * 0.7, -(x.at[1] - 1.1)), 0xf5f5f2);
    kit.add(new THREE.SphereGeometry(0.16, 8, 6), new THREE.Matrix4().makeTranslation(x.at[0], x.fromM + x.height + 0.1, -x.at[1]), 0xe9e4d6);
    return;
  }
  if (x.kind === 'stack') {
    kit.box(x.at[0], x.fromM, x.at[1], x.w, x.toM - x.fromM, x.d, x.bearingDeg, x.colour);
    kit.box(x.at[0], x.toM, x.at[1], x.w + 0.12, 0.14, x.d + 0.12, x.bearingDeg, 0x3a3633);
    const t = (x.bearingDeg * Math.PI) / 180;
    for (const f of [-0.3, 0, 0.3]) kit.box(x.at[0] + Math.sin(t) * x.d * f, x.toM + 0.14, x.at[1] + Math.cos(t) * x.d * f, 0.22, 0.45, 0.22, 0, 0xa45a3c);
    return;
  }
  const dx = x.b[0] - x.a[0];
  const dn = x.b[1] - x.a[1];
  const len = Math.hypot(dx, dn) || 1;
  const brg = (Math.atan2(dx, dn) * 180) / Math.PI;
  // Outward: the right of a→b.
  const oe = dn / len;
  const on = -dx / len;
  // Turn local +z (out of the wall) to face outward; local +x runs along the wall a→b.
  const faceY = Math.atan2(oe, -on);
  if (x.kind === 'gables') {
    const w = len / x.count;
    for (let k = 0; k < x.count; k++) {
      const f = (k + 0.5) / x.count;
      const pe = x.a[0] + dx * f;
      const pn = x.a[1] + dn * f;
      const m = new THREE.Matrix4().compose(new THREE.Vector3(pe, x.eavesM, -pn), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, faceY, 0)), new THREE.Vector3(1, 1, 1));
      const hw = w / 2 - 0.15;
      // The gable's wall (a triangle a little proud of the front) and its two roof slopes running back into the roof.
      kit.add(prism([[-hw, 0, 0.12], [hw, 0, 0.12], [0, x.rise, 0.12]], [[-hw, 0, -x.depth], [hw, 0, -x.depth], [0, x.rise, -x.depth]], 'wall'), m, x.wall);
      // Gull Britannia: (the lead, O-11) the roof's own end stops just behind the gable's face, and its verge is carried
      // out over the face as two slabs: as one closed prism to 0.4 m out, its end hid the wall on every gable and dormer
      // in the town (a white gable was drawn as a triangle of slate inside its bargeboards).
      // Gull Britannia: (blocks) slates in courses, whatever tone its house's roof is (a red one is tile and stays plain).
      const was = kit.surface;
      if (((x.roof >> 16) & 255) < 1.25 * (x.roof & 255)) kit.surface = KIT_FACE.slate;
      kit.add(prism([[-hw - 0.25, -0.05, 0.1], [hw + 0.25, -0.05, 0.1], [0, x.rise + 0.12, 0.1]], [[-hw - 0.25, -0.05, -x.depth], [hw + 0.25, -0.05, -x.depth], [0, x.rise + 0.12, -x.depth]], 'roof'), m, x.roof);
      kit.surface = was;
      // Bargeboards up both slopes, a finial at the apex.
      const slope = Math.hypot(hw + 0.25, x.rise + 0.17);
      const ang = Math.atan2(x.rise + 0.17, hw + 0.25);
      for (const sd of [-1, 1]) {
        const bm = new THREE.Matrix4().compose(new THREE.Vector3(sd * (hw + 0.25) / 2, x.rise / 2 - 0.02, 0.42), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -sd * ang)), new THREE.Vector3(1, 1, 1));
        kit.add(new THREE.BoxGeometry(slope, 0.28, 0.06), m.clone().multiply(bm), x.board);
        const vm = new THREE.Matrix4().compose(new THREE.Vector3(sd * (hw + 0.25) / 2, x.rise / 2 - 0.02, 0.25), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -sd * ang)), new THREE.Vector3(1, 1, 1));
        kit.add(new THREE.BoxGeometry(slope, 0.1, 0.32), m.clone().multiply(vm), x.roof);
      }
      kit.add(new THREE.BoxGeometry(0.1, 0.9, 0.1), m.clone().multiply(new THREE.Matrix4().makeTranslation(0, x.rise + 0.5, 0.42)), x.board);
      if (x.timber !== undefined) {
        // The gable's framing: a king post, a collar and two braces.
        kit.add(new THREE.BoxGeometry(0.16, x.rise * 0.9, 0.04), m.clone().multiply(new THREE.Matrix4().makeTranslation(0, x.rise * 0.45, 0.15)), x.timber);
        kit.add(new THREE.BoxGeometry(hw * 1.1, 0.14, 0.04), m.clone().multiply(new THREE.Matrix4().makeTranslation(0, x.rise * 0.42, 0.15)), x.timber);
        for (const sd of [-1, 1]) {
          const bm = new THREE.Matrix4().compose(new THREE.Vector3(sd * hw * 0.3, x.rise * 0.2, 0.15), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, sd * 0.7)), new THREE.Vector3(1, 1, 1));
          kit.add(new THREE.BoxGeometry(0.13, x.rise * 0.5, 0.04), m.clone().multiply(bm), x.timber);
        }
      }
    }
    return;
  }
  if (x.kind === 'bay') {
    const pe = x.a[0] + dx * x.f;
    const pn = x.a[1] + dn * x.f;
    const m = new THREE.Matrix4().compose(new THREE.Vector3(pe, x.fromM, -pn), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, faceY, 0)), new THREE.Vector3(1, 1, 1));
    const h = x.toM - x.fromM;
    const hw = x.width / 2;
    const fw = hw - x.depth * 0.6;
    // Three faces: the front and two splayed sides, each with a window (glass on a frame).
    const faces: [[number, number], [number, number]][] = [[[-hw, 0], [-fw, x.depth]], [[-fw, x.depth], [fw, x.depth]], [[fw, x.depth], [hw, 0]]];
    for (const [p0, p1] of faces) {
      const l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      const a = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
      const c = new THREE.Matrix4().compose(new THREE.Vector3((p0[0] + p1[0]) / 2, h / 2, (p0[1] + p1[1]) / 2), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a, 0)), new THREE.Vector3(1, 1, 1));
      kit.add(new THREE.BoxGeometry(l, h, 0.14), m.clone().multiply(c), x.walls);
      const g = new THREE.Matrix4().compose(new THREE.Vector3((p0[0] + p1[0]) / 2, h * 0.55, (p0[1] + p1[1]) / 2), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a, 0)), new THREE.Vector3(1, 1, 1));
      const out = new THREE.Matrix4().makeTranslation(0, 0, 0.08);
      kit.add(new THREE.BoxGeometry(l * 0.78, h * 0.62, 0.03), m.clone().multiply(g).multiply(out), x.frame);
      kit.add(new THREE.BoxGeometry(l * 0.66, h * 0.52, 0.04), m.clone().multiply(g).multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.1)), 0x1d2731);
      closeBayFace(kit.close ?? kit.thin.close, m.clone().multiply(c), l, h, x.walls, x.frame); // Gull Britannia: (fronts) its sashes and mouldings, near
    }
    const capShape = new THREE.Shape([new THREE.Vector2(-hw - 0.1, 0), new THREE.Vector2(-fw - 0.1, x.depth + 0.12), new THREE.Vector2(fw + 0.1, x.depth + 0.12), new THREE.Vector2(hw + 0.1, 0)]);
    const cap = new THREE.ExtrudeGeometry(capShape, { depth: 0.18, bevelEnabled: false }).rotateX(Math.PI / 2);
    kit.add(cap, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, h + 0.18, 0)), x.frame);
    if (x.dome !== undefined) {
      // A lead cap rising to a point (an ogee dome, E), over the bay's middle.
      const dome = new THREE.SphereGeometry(Math.min(hw, x.depth + 0.4), 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.3, 0.8);
      kit.add(dome, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, h + 0.18, x.depth * 0.45)), x.dome);
      kit.add(new THREE.ConeGeometry(0.12, 0.8, 6), m.clone().multiply(new THREE.Matrix4().makeTranslation(0, h + 0.18 + Math.min(hw, x.depth + 0.4) * 1.3 + 0.3, x.depth * 0.45)), x.dome);
    }
    return;
  }
  if (x.kind === 'veranda') {
    const ce = (x.a[0] + x.b[0]) / 2 + oe * (x.depth / 2);
    const cn = (x.a[1] + x.b[1]) / 2 + on * (x.depth / 2);
    kit.box(ce, x.floorM, cn, x.depth, 0.18, len, brg, 0x2d3236);
    // Cast-iron railing, thin columns, and the tented canopy (a shallow ridge, striped by the colours).
    kit.box((x.a[0] + x.b[0]) / 2 + oe * x.depth, x.floorM + 0.18, (x.a[1] + x.b[1]) / 2 + on * x.depth, 0.06, 0.95, len, brg, 0x2d3236);
    const cols = Math.max(2, Math.round(len / 2.2) + 1);
    for (let k = 0; k < cols; k++) {
      const f = k / (cols - 1);
      kit.box(x.a[0] + dx * f + oe * x.depth, x.floorM, x.a[1] + dn * f + on * x.depth, 0.12, x.topM - x.floorM, 0.12, brg, 0x2d3236);
    }
    const stripes = Math.max(4, Math.round(len / 0.9));
    for (let k = 0; k < stripes; k++) {
      const f = (k + 0.5) / stripes;
      const pe = x.a[0] + dx * f + oe * (x.depth / 2);
      const pn = x.a[1] + dn * f + on * (x.depth / 2);
      const roof = new THREE.BoxGeometry(len / stripes, 0.08, x.depth + 0.5);
      const tilt = Math.atan2(x.canopy, x.depth);
      const m = new THREE.Matrix4().compose(
        new THREE.Vector3(pe, x.topM + x.canopy / 2, -pn),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(-tilt, (-brg * Math.PI) / 180 + Math.PI / 2, 0, 'YXZ')),
        new THREE.Vector3(1, 1, 1),
      );
      kit.add(roof, m, k % 2 ? 0xe8e4da : 0x2f4f6e);
    }
    return;
  }
  if (x.kind === 'terrace') {
    const ce = (x.a[0] + x.b[0]) / 2 + oe * (x.depth / 2);
    const cn = (x.a[1] + x.b[1]) / 2 + on * (x.depth / 2);
    // The slab, down to the ground below it; a white rail (posts and a top rail) along the outer edge.
    kit.box(ce, x.floorM - 1.2, cn, x.depth, 1.2, len, brg, 0xb9b3a6);
    const ee = (x.a[0] + x.b[0]) / 2 + oe * (x.depth - 0.1);
    const en = (x.a[1] + x.b[1]) / 2 + on * (x.depth - 0.1);
    kit.box(ee, x.floorM + 0.95, en, 0.07, 0.07, len, brg, 0xf2f2ee);
    const posts = Math.max(2, Math.round(len / 1.8) + 1);
    for (let k = 0; k < posts; k++) {
      const f = k / (posts - 1);
      kit.box(x.a[0] + dx * f + oe * (x.depth - 0.1), x.floorM, x.a[1] + dn * f + on * (x.depth - 0.1), 0.06, 0.95, 0.06, brg, 0xf2f2ee);
    }
    // Tables with parasols (navy and white), set back from the rail.
    for (let k = 0; k < x.tables; k++) {
      const f = (k + 0.5) / x.tables;
      const te = x.a[0] + dx * f + oe * (x.depth * 0.55);
      const tn = x.a[1] + dn * f + on * (x.depth * 0.55);
      kit.add(new THREE.CylinderGeometry(0.45, 0.45, 0.05, 10), new THREE.Matrix4().makeTranslation(te, x.floorM + 0.74, -tn), 0xe8e6e0);
      kit.add(new THREE.CylinderGeometry(0.03, 0.03, 2.3, 5), new THREE.Matrix4().makeTranslation(te, x.floorM + 1.15, -tn), 0xd8d8d4);
      kit.add(new THREE.ConeGeometry(1.25, 0.45, 8, 1, true), new THREE.Matrix4().makeTranslation(te, x.floorM + 2.2, -tn), k % 2 ? 0x24364e : 0xf1efe8);
    }
    return;
  }
  for (const y of x.floorsM) {
    const ce = (x.a[0] + x.b[0]) / 2 + oe * (x.depth / 2);
    const cn = (x.a[1] + x.b[1]) / 2 + on * (x.depth / 2);
    kit.box(ce, y, cn, x.depth, 0.2, len - 1, brg, x.rail ?? 0xe9e9e6);
    if (x.rail === undefined) {
      kit.box((x.a[0] + x.b[0]) / 2 + oe * x.depth, y + 0.2, (x.a[1] + x.b[1]) / 2 + on * x.depth, 0.04, 1.0, len - 1, brg, 0x8fb1bf);
      continue;
    }
    // An open railing: a top rail, a bottom rail and balusters, all in the rail's colour.
    const fe = (x.a[0] + x.b[0]) / 2 + oe * (x.depth - 0.04);
    const fn = (x.a[1] + x.b[1]) / 2 + on * (x.depth - 0.04);
    kit.box(fe, y + 1.0, fn, 0.08, 0.08, len - 1, brg, x.rail);
    kit.box(fe, y + 0.28, fn, 0.06, 0.06, len - 1, brg, x.rail);
    const n = Math.max(4, Math.round((len - 1) / 0.16));
    for (let k = 0; k <= n; k++) {
      const f = 0.5 / len + ((len - 1) / len) * (k / n);
      kit.box(x.a[0] + dx * f + oe * (x.depth - 0.04), y + 0.2, x.a[1] + dn * f + on * (x.depth - 0.04), 0.04, 0.82, 0.04, brg, x.rail);
    }
    for (const s of [0, 1]) {
      const f = s ? (len - 0.5) / len : 0.5 / len;
      kit.box(x.a[0] + dx * f + oe * (x.depth / 2), y + 0.2, x.a[1] + dn * f + on * (x.depth / 2), x.depth, 0.06, 0.06, brg, x.rail);
      kit.box(x.a[0] + dx * f + oe * (x.depth / 2), y + 1.0, x.a[1] + dn * f + on * (x.depth / 2), x.depth, 0.06, 0.06, brg, x.rail);
    }
  }
}

// ------------------------------------------------------------------ Gull Britannia (agent landmarks2): towers

/** Weathered lead, grey with a little green (not the blue of new lead under a blue sky). */
const OLD_LEAD = 0x5b625c;
const DIAL = 0xf0ebdc;
const IRON = 0x1d1f21;

/** A point of a tower's plan: `along` its bearing and `across` it (m) from its centre, in (e, n). */
function towerAt(x: { at: [number, number]; bearingDeg: number }, along: number, across: number): [number, number] {
  const t = (x.bearingDeg * Math.PI) / 180;
  return [x.at[0] + Math.sin(t) * along + Math.cos(t) * across, x.at[1] + Math.cos(t) * along - Math.sin(t) * across];
}

/** A clock face of radius r on a wall, its centre at (e, y, n), facing the bearing `a` (rad): dial, ring, ticks, hands. */
function clockFace(kit: Kit, e: number, y: number, n: number, a: number, r: number, dial = DIAL, ink = IRON): void {
  const m = (dz: number, roll = 0) =>
    new THREE.Matrix4().compose(new THREE.Vector3(e + Math.sin(a) * dz, y, -(n + Math.cos(a) * dz)), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI - a, roll)), new THREE.Vector3(1, 1, 1));
  kit.add(new THREE.CircleGeometry(r, 28), m(0.02), dial);
  kit.add(new THREE.RingGeometry(r * 0.9, r, 28), m(0.035), ink);
  // The hour marks: twelve short bars round the ring.
  for (let k = 0; k < 12; k++) {
    const g = new THREE.PlaneGeometry(r * (k % 3 ? 0.05 : 0.09), r * 0.16).translate(0, r * 0.76, 0);
    kit.add(g, m(0.04, (k * Math.PI) / 6), ink);
  }
  // The hands at ten past ten.
  for (const [len, ang, wd] of [[0.55, 1.05, 0.08], [0.82, -0.52, 0.05]] as const) kit.add(new THREE.PlaneGeometry(r * wd, r * len).translate(0, (r * len) / 2 - r * 0.08, 0), m(0.05, ang), ink);
}

/**
 * The College's towers (BLB 1208626: Flemish-bond brick with Portland stone dressings, a central clock tower and
 * cupola; towers with cupolas on the end pavilions): a brick shaft with long-and-short stone quoins, stone bands and a
 * tall window on each face; a Portland stone clock stage with corner pilasters and a clock on each face; a cornice and a
 * balustrade; an open octagonal stone lantern on piers; a lead dome; a small flat-topped lantern (the survey's station
 * on the central tower); a ball and a vane, drawing only. The proportions are estimates (E, docs/1967/landmarks2.md).
 */
function clockCupola(kit: Kit, x: Extract<Extra, { kind: 'tower' }>): void {
  const s = x.w / 9;
  const h = x.toM - x.fromM;
  const stage = x.fromM + h * 0.6;
  const S = x.dressing;
  // The shaft: brick, the quoins in long and short blocks, a stone band every ~4.5 m.
  kit.box(x.at[0], x.fromM, x.at[1], x.w, stage - x.fromM, x.d, x.bearingDeg, x.walls);
  const q = 0.75 * s;
  for (const [su, sv] of [[-1, -1], [-1, 1], [1, 1], [1, -1]] as const) {
    let y = x.fromM;
    let k = 0;
    while (y < stage - 0.3) {
      const hb = Math.min(0.62, stage - y);
      const long = k % 2 === 0;
      const p = towerAt(x, su * (x.d / 2 - (long ? q * 0.6 : q * 0.4)), sv * (x.w / 2 - (long ? q * 0.4 : q * 0.6)));
      kit.box(p[0], y, p[1], (long ? q * 0.8 : q * 1.2) + 0.08, hb - 0.06, (long ? q * 1.2 : q * 0.8) + 0.08, x.bearingDeg, S);
      y += hb;
      k++;
    }
  }
  for (let y = x.fromM + 4.5; y < stage - 1; y += 4.5) kit.box(x.at[0], y, x.at[1], x.w + 0.12, 0.32, x.d + 0.12, x.bearingDeg, S);
  // A tall round-headed window on each face of the upper shaft: dark glass in a stone surround.
  const winH = Math.min(4.2 * s, (stage - x.fromM) * 0.3);
  const winY = stage - winH - 1.2 * s;
  for (let k = 0; k < 4; k++) {
    const a = (x.bearingDeg * Math.PI) / 180 + (k * Math.PI) / 2;
    const half = (k % 2 === 0 ? x.d : x.w) / 2;
    const c = towerAt(x, k % 2 === 0 ? (k === 0 ? half : -half) : 0, k % 2 === 1 ? (k === 1 ? half : -half) : 0);
    const face = (dz: number) => new THREE.Matrix4().compose(new THREE.Vector3(c[0] + Math.sin(a) * dz, 0, -(c[1] + Math.cos(a) * dz)), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI - a, 0)), new THREE.Vector3(1, 1, 1));
    const ww = 1.5 * s;
    kit.add(new THREE.PlaneGeometry(ww + 0.5 * s, winH + 0.4 * s).translate(0, winY + winH / 2, 0), face(0.03), S);
    kit.add(new THREE.CircleGeometry((ww + 0.5 * s) / 2, 12, 0, Math.PI).translate(0, winY + winH + 0.2 * s, 0), face(0.03), S);
    kit.add(new THREE.PlaneGeometry(ww, winH).translate(0, winY + winH / 2, 0), face(0.05), 0x1c2228);
    kit.add(new THREE.CircleGeometry(ww / 2, 12, 0, Math.PI).translate(0, winY + winH, 0), face(0.05), 0x1c2228);
  }
  // The clock stage: Portland stone, a plinth band, corner pilasters, a clock in a square stone panel on each face.
  const cw = x.w - 0.3;
  const cd = x.d - 0.3;
  const clockH = 5.2 * s;
  kit.box(x.at[0], stage - 0.45, x.at[1], x.w + 0.4, 0.5, x.d + 0.4, x.bearingDeg, S);
  kit.box(x.at[0], stage, x.at[1], cw, clockH, cd, x.bearingDeg, S);
  for (const [su, sv] of [[-1, -1], [-1, 1], [1, 1], [1, -1]] as const) {
    const p = towerAt(x, su * (cd / 2 - 0.25 * s), sv * (cw / 2 - 0.25 * s));
    kit.box(p[0], stage, p[1], 1.0 * s, clockH, 1.0 * s, x.bearingDeg, 0xd9d2c0);
  }
  const r = Math.min(1.75 * s, clockH * 0.36);
  for (let k = 0; k < 4; k++) {
    const a = (x.bearingDeg * Math.PI) / 180 + (k * Math.PI) / 2;
    const half = (k % 2 === 0 ? cd : cw) / 2;
    const c = towerAt(x, k % 2 === 0 ? (k === 0 ? half : -half) : 0, k % 2 === 1 ? (k === 1 ? half : -half) : 0);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(c[0] + Math.sin(a) * 0.06, stage + clockH * 0.52, -(c[1] + Math.cos(a) * 0.06)), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI - a, 0)), new THREE.Vector3(1, 1, 1));
    kit.add(new THREE.BoxGeometry(r * 2.5, r * 2.5, 0.12), m, 0xd9d2c0);
    clockFace(kit, c[0] + Math.sin(a) * 0.13, stage + clockH * 0.52, c[1] + Math.cos(a) * 0.13, a, r);
  }
  // The cornice, and a balustrade round the top of the clock stage.
  const corn = stage + clockH;
  kit.box(x.at[0], corn, x.at[1], x.w + 0.5, 0.55, x.d + 0.5, x.bearingDeg, S);
  corniceBalustrade(kit, ringAround(x.at, x.w + 0.1, x.d + 0.1, x.bearingDeg), corn + 0.55 + 0.45, S);
  // The lantern: an octagon of stone piers round a dark core, on a plinth, under an entablature.
  const rl = Math.min(x.w, x.d) * 0.34;
  const ly = corn + 0.55;
  const hl = 3.8 * s;
  const rot = (x.bearingDeg * Math.PI) / 180 + Math.PI / 8;
  const oct = (radius: number, y0: number, hh: number, hex: number, sides = 8) => kit.add(new THREE.CylinderGeometry(radius, radius, hh, sides).rotateY(rot), new THREE.Matrix4().makeTranslation(x.at[0], y0 + hh / 2, -x.at[1]), hex);
  oct(rl + 0.25, ly, 0.6 * s, S);
  oct(rl * 0.74, ly, hl + 0.6 * s, 0x2a2e30);
  for (let k = 0; k < 8; k++) {
    const a = rot + (k * Math.PI) / 4 - Math.PI / 8;
    const pe = x.at[0] + Math.sin(a) * rl * 0.93;
    const pn = x.at[1] + Math.cos(a) * rl * 0.93;
    kit.box(pe, ly + 0.6 * s, pn, 0.62 * s, hl, 0.62 * s, (a * 180) / Math.PI, S);
    // The arch's springing: a stone block over each opening's top, between the piers.
    const b = a + Math.PI / 8;
    const be = x.at[0] + Math.sin(b) * rl * 0.86;
    const bn = x.at[1] + Math.cos(b) * rl * 0.86;
    kit.add(new THREE.CircleGeometry(rl * 0.38, 10, Math.PI, Math.PI).rotateX(Math.PI), new THREE.Matrix4().compose(new THREE.Vector3(be, ly + 0.6 * s + hl, -bn), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, b, 0)), new THREE.Vector3(1, 0.55, 1)), S);
  }
  const ey = ly + 0.6 * s + hl;
  oct(rl + 0.2, ey, 0.65 * s, S);
  oct(rl + 0.32, ey + 0.65 * s, 0.22 * s, 0xd9d2c0);
  // The dome: lead, a little taller than a hemisphere (a lathe, smooth), with eight stone ribs.
  const dy = ey + 0.87 * s;
  const hd = rl * 1.12;
  const prof: THREE.Vector2[] = [];
  for (let k = 0; k <= 10; k++) {
    const t = k / 10;
    prof.push(new THREE.Vector2(rl * Math.pow(Math.cos((t * Math.PI) / 2), 0.85) + 0.001, hd * Math.sin((t * Math.PI) / 2)));
  }
  kit.add(new THREE.LatheGeometry(prof, 24), new THREE.Matrix4().makeTranslation(x.at[0], dy, -x.at[1]), OLD_LEAD, true);
  for (let k = 0; k < 8; k++) {
    const a = rot + (k * Math.PI) / 4 - Math.PI / 8;
    for (let j = 0; j < 4; j++) {
      const t0 = j / 4.4;
      const t1 = (j + 1) / 4.4;
      const p0 = prof[Math.round(t0 * 10)]!;
      const p1 = prof[Math.round(t1 * 10)]!;
      const len = Math.hypot(p1.x - p0.x, p1.y - p0.y);
      const mid = new THREE.Vector3(x.at[0] + Math.sin(a) * ((p0.x + p1.x) / 2 + 0.03), dy + (p0.y + p1.y) / 2, -(x.at[1] + Math.cos(a) * ((p0.x + p1.x) / 2 + 0.03)));
      const tilt = Math.atan2(p0.x - p1.x, p1.y - p0.y);
      kit.add(new THREE.BoxGeometry(0.22 * s, len + 0.05, 0.14 * s), new THREE.Matrix4().compose(mid, new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, a + Math.PI, 0, 'YXZ')), new THREE.Vector3(1, 1, 1)), 0xcfc8b6);
    }
  }
  // The little lantern on the dome, flat-topped (a gull stands on it), then a ball and a vane (drawing only).
  const ty = dy + hd * 0.93;
  const rt = Math.max(0.7, rl * 0.3);
  oct(rt, ty, 1.0 * s, S);
  oct(rt * 0.75, ty + 0.15, 0.7 * s, 0x2a2e30, 8);
  oct(rt + 0.12, ty + 1.0 * s, 0.18, OLD_LEAD);
  const top = ty + 1.0 * s + 0.18;
  const fine = kit.thin;
  fine.add(new THREE.CylinderGeometry(0.05, 0.07, 2.2 * s, 6), new THREE.Matrix4().makeTranslation(x.at[0], top + 1.1 * s, -x.at[1]), IRON);
  fine.add(new THREE.SphereGeometry(0.22 * s, 10, 6), new THREE.Matrix4().makeTranslation(x.at[0], top + 0.55 * s, -x.at[1]), 0xb58f3a, true);
  fine.box(x.at[0], top + 1.6 * s, x.at[1], 0.04, 0.3, 1.3 * s, x.bearingDeg + 30, 0xb58f3a);
}

/**
 * St Saviour's tower (BLB 1293197: a tall unbuttressed west tower, its upper stage of the C17 with an embattled parapet
 * and corner pinnacles; large C19 clock faces). Three stages marked by string courses; a pair of pointed belfry
 * openings with louvres on each face of the top stage; a corbel table under the parapet; the parapet and its merlons in
 * a paler dressed stone; at each corner a pinnacle (its square shaft solid, as the old block was; its spirelet and
 * finial drawing only); a clock face on three faces, in the middle stage (E: which faces, and the sizes;
 * docs/1967/landmarks2.md). The parapet's height and its merlons are the old ones, so the survey's station on it stands
 * where it stood.
 */
function pinnacledTower(kit: Kit, x: Extract<Extra, { kind: 'tower' }>, pinnacles = true, keep = false): void {
  const h = x.toM - x.fromM;
  const D = x.dressing;
  // Gull Britannia: (groundeye) St Saviour's tower is the rubble of its walls.
  if (x.belfry === 'round' || x.masonry) kit.surface = KIT_FACE.rubble; // (the lead, D169) and any tower whose entry says bare rubble
  kit.box(x.at[0], x.fromM, x.at[1], x.w, h, x.d, x.bearingDeg, x.walls);
  kit.surface = KIT_FACE.plain;
  // A plinth, and the string courses between the stages.
  kit.box(x.at[0], x.fromM, x.at[1], x.w + 0.3, 1.2, x.d + 0.3, x.bearingDeg, D);
  for (const f of [0.36, 0.66]) kit.box(x.at[0], x.fromM + h * f, x.at[1], x.w + 0.24, 0.3, x.d + 0.24, x.bearingDeg, D);
  // The corbel table: a moulded course under the parapet, a little proud, on small corbels.
  kit.box(x.at[0], x.toM - 0.55, x.at[1], x.w + 0.36, 0.55, x.d + 0.36, x.bearingDeg, D);
  const faces = [0, 1, 2, 3].map((k) => {
    const a = (x.bearingDeg * Math.PI) / 180 + (k * Math.PI) / 2;
    const half = (k % 2 === 0 ? x.d : x.w) / 2;
    const c = towerAt(x, k % 2 === 0 ? (k === 0 ? half : -half) : 0, k % 2 === 1 ? (k === 1 ? half : -half) : 0);
    const width = k % 2 === 0 ? x.w : x.d;
    const at = (dz: number, y: number, along = 0) =>
      new THREE.Matrix4().compose(
        new THREE.Vector3(c[0] + Math.sin(a) * dz + Math.cos(a) * along, y, -(c[1] + Math.cos(a) * dz - Math.sin(a) * along)),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI - a, 0)),
        new THREE.Vector3(1, 1, 1),
      );
    return { a, c, width, at };
  });
  for (const f of faces) {
    for (let j = 0; j < 6; j++) kit.add(new THREE.BoxGeometry(0.28, 0.3, 0.2), f.at(0.1, x.toM - 0.72, (j / 5 - 0.5) * (f.width - 0.6)), D);
    if (keep) {
      // A castle's tower: a narrow loop in each stage, in a dressed surround, and no belfry.
      for (const fy of [0.2, 0.5, 0.78]) {
        kit.add(new THREE.PlaneGeometry(0.5, 1.5).translate(0, x.fromM + h * fy, 0), f.at(0.03, 0), D);
        kit.add(new THREE.PlaneGeometry(0.16, 1.2).translate(0, x.fromM + h * fy, 0), f.at(0.05, 0), 0x1c1a17);
      }
      continue;
    }
    // Two pointed belfry openings: a dressed surround, dark louvres.
    const by = x.fromM + h * 0.7;
    const bh = h * 0.2;
    for (const sd of [-1, 1]) {
      const ow = Math.min(0.9, f.width * 0.17);
      const off = sd * f.width * 0.2;
      // Gull Britannia (churches): St Saviour's belfry lights are round-headed (the listing); pointed elsewhere.
      const arch = (r: number) => new THREE.CircleGeometry(r, 8, 0, Math.PI).scale(1, x.belfry === 'round' ? 1 : 1.5, 1);
      kit.add(new THREE.PlaneGeometry(ow + 0.3, bh).translate(0, by + bh / 2, 0), f.at(0.03, 0, off), D);
      kit.add(arch((ow + 0.3) / 2).translate(0, by + bh, 0), f.at(0.03, 0, off), D);
      kit.add(new THREE.PlaneGeometry(ow, bh).translate(0, by + bh / 2, 0), f.at(0.05, 0, off), 0x23262a);
      kit.add(arch(ow / 2).translate(0, by + bh, 0), f.at(0.05, 0, off), 0x23262a);
      for (let k = 1; k < 7; k++) kit.add(new THREE.PlaneGeometry(ow, 0.07).translate(0, by + (bh * k) / 7, 0), f.at(0.07, 0, off), 0x5d5a55);
    }
    // Gull Britannia (churches): one hood mould over both lights, returned at its ends (St Saviour's, the listing).
    if (x.belfry === 'round') {
      const hy = by + bh + Math.min(0.9, f.width * 0.17) / 2 + 0.32;
      kit.add(new THREE.BoxGeometry(f.width * 0.62, 0.14, 0.16), f.at(0.08, hy), D);
      for (const sd of [-1, 1]) kit.add(new THREE.BoxGeometry(0.14, 0.42, 0.16).translate(sd * f.width * 0.31, -0.14, 0), f.at(0.08, hy), D);
    }
  }
  // The clock faces, large, in the middle stage, on the three faces that look over the town (E: which).
  const r = Math.min(1.45, x.w * 0.27);
  for (const k of pinnacles ? [0, 1, 3] : []) {
    const f = faces[k]!;
    const y = x.fromM + h * 0.36 + (h * 0.3) / 2 + 0.5;
    kit.add(new THREE.CircleGeometry(r + 0.18, 24), f.at(0.02, y), D);
    clockFace(kit, f.c[0] + Math.sin(f.a) * 0.03, y, f.c[1] + Math.cos(f.a) * 0.03, f.a, r, 0x1c2633, 0xc9a646);
  }
  // The parapet and its merlons, as before (the station stands on them), in the dressed stone with a paler coping.
  battlements(kit, ringAround(x.at, x.w, x.d, x.bearingDeg), x.toM, D, false, tint(D, 1.18));
  // The pinnacles: a solid square shaft at each corner (the old block's size), a spirelet with crockets and a finial.
  for (const p of pinnacles ? ringAround(x.at, x.w - 0.4, x.d - 0.4, x.bearingDeg) : []) {
    kit.box(p[0], x.toM + 0.9, p[1], 0.5, 1.6, 0.5, x.bearingDeg, D);
    kit.box(p[0], x.toM + 2.45, p[1], 0.62, 0.12, 0.62, x.bearingDeg, D);
    const spire = new THREE.ConeGeometry(0.36, 1.9, 4).rotateY(Math.PI / 4 - (x.bearingDeg * Math.PI) / 180);
    kit.thin.add(spire, new THREE.Matrix4().makeTranslation(p[0], x.toM + 2.57 + 0.95, -p[1]), D);
    for (const yy of [0.5, 1.0]) kit.thin.box(p[0], x.toM + 2.57 + yy, p[1], 0.62 - yy * 0.28, 0.08, 0.62 - yy * 0.28, x.bearingDeg + 45, D);
    kit.thin.add(new THREE.SphereGeometry(0.11, 6, 4), new THREE.Matrix4().makeTranslation(p[0], x.toM + 4.55, -p[1]), D);
    // Gull Britannia (churches): the spirelet is drawing only, so the collision has it as a post ("Mind the pinnacles").
    addChurchPost({ what: 'pinnacle spirelet', e: p[0], n: p[1], ground: x.toM + 2.57, height: 2.05, radius: 0.24 });
  }
}

// Gull Britannia (landmarks3): castleGunports (landmarks2) is gone: the castle and the battery draw their own openings
// (./landmarks67/castle.ts).

/**
 * Gull Britannia (agent grounds): the Guildhall's ridge ventilators (along the ridge from the middle, m) and the stack
 * on its east gable (E: the listing names no stacks; a hall of 1849 had its fires). The survey's station
 * (src/gull/game/survey.ts) stands on the stack's flat top, at `station` m along: on the roof itself it would be on a
 * slope, and the rule that keeps the banner on the front 15 m from any perch (tests/dressing/plan.test.ts) rules out
 * the ventilators. Tested in tests/gull/guildhall.test.ts.
 */
export const GUILDHALL_VENTS = { along: [-7.5, 7.5], w: 2.2, l: 2.6, up: 1.3 } as const;
export const GUILDHALL_STACK = { along: 15.0, across: 2.6, l: 1.5, up: 1.3, station: 15.35 } as const;

/**
 * Gull Britannia (agent grounds): the Guildhall (1849) in restrained Tudor: Bath stone quoins and dressings on the
 * limestone rubble, two storeys of mullioned windows under hood moulds, a large central Tudor-arch doorway reached by a
 * landing with steps both sides and black iron railings, and two ventilators on the ridge with small lead spires (the
 * spires drawing only). The windows sit clear of the occupation's banner along the front (src/render/dressing/plan.ts,
 * 5.4 to 7.2 m), which hangs between the storeys like a string course. Sizes E.
 */
function guildhallDetails(kit: Kit, ring: readonly [number, number][], base: number, eaves: number, ridge: number): void {
  const BATH = 0xd9ccab;
  const brg = longAxisDeg(ring);
  const ce = ring.reduce((a, p) => a + p[0], 0) / ring.length;
  const cn = ring.reduce((a, p) => a + p[1], 0) / ring.length;
  // Quoins: Bath stone blocks up each corner, alternately long and short.
  for (let i = 0; i < ring.length; i++) {
    const [pe, pn] = ring[i]!;
    for (let y = base + 0.4, k = 0; y < eaves - 0.3; y += 0.62, k++) kit.box(pe, y, pn, k % 2 ? 0.9 : 0.6, 0.5, k % 2 ? 0.6 : 0.9, brg, BATH);
  }
  // Gull Britannia: (fronts, R-48) its walls after the list entry: ./landmarks67/guildhall.ts.
  guildhallWalls(kit, ring, base, eaves, ridge);
  // The ridge's ventilators: louvred lead boxes with a flat leaded top (solid: the survey's station is on the east one),
  // each with a small lead spire and a ball (drawing only).
  const t = (brg * Math.PI) / 180;
  for (const a of GUILDHALL_VENTS.along) {
    const ve = ce + Math.sin(t) * a;
    const vn = cn + Math.cos(t) * a;
    kit.box(ve, ridge - 0.6, vn, GUILDHALL_VENTS.w, GUILDHALL_VENTS.up + 0.6, GUILDHALL_VENTS.l, brg, 0x5f6763);
    for (let k = 0; k < 4; k++) kit.box(ve, ridge + 0.1 + k * 0.26, vn, GUILDHALL_VENTS.w + 0.04, 0.06, GUILDHALL_VENTS.l + 0.04, brg, 0x3c4240);
    kit.box(ve, ridge + GUILDHALL_VENTS.up, vn, GUILDHALL_VENTS.w + 0.3, 0.12, GUILDHALL_VENTS.l + 0.3, brg, 0x6f7d78);
    const se = ve + Math.sin(t) * (GUILDHALL_VENTS.l / 2 - 0.25) * Math.sign(a);
    const sn = vn + Math.cos(t) * (GUILDHALL_VENTS.l / 2 - 0.25) * Math.sign(a);
    const top = ridge + GUILDHALL_VENTS.up + 0.12;
    kit.thin.add(new THREE.ConeGeometry(0.16, 1.7, 6).translate(se, top + 0.85, -sn), new THREE.Matrix4(), 0x6f7d78);
    kit.thin.add(new THREE.SphereGeometry(0.1, 6, 4).translate(se, top + 1.75, -sn), new THREE.Matrix4(), 0xc9a640);
  }
  // The east gable's stack: dressed stone, astride the ridge, a cap; its pots on its inner half (drawing only), so its
  // outer half is a flat top to stand on.
  const S = GUILDHALL_STACK;
  const ke = ce + Math.sin(t) * S.along;
  const kn = cn + Math.cos(t) * S.along;
  kit.box(ke, ridge - 3.2, kn, S.across, S.up + 3.2, S.l, brg, BATH);
  kit.box(ke, ridge + S.up, kn, S.across + 0.2, 0.14, S.l + 0.2, brg, 0xc7ba98);
  for (const s of [-0.6, 0.6]) {
    const pe = ke - Math.sin(t) * 0.35 + Math.cos(t) * s;
    const pn = kn - Math.cos(t) * 0.35 - Math.sin(t) * s;
    kit.thin.add(new THREE.CylinderGeometry(0.16, 0.2, 0.7, 8).translate(pe, ridge + S.up + 0.49, -pn), new THREE.Matrix4(), 0x9a4d3c);
  }
}
