/**
 * The people: the garrison, its officers, and the town's civilians, as characters.
 *
 * Every person is one merged, vertex-coloured geometry on a twenty-bone rig (rig.ts), and all the people of a mission
 * are one skinned mesh: one draw call in every pass, however many march. Natural adult proportions (a reference
 * figure of 1.75 m, scaled to each person's height), with hands, and a face drawn to read at ten metres: heavy brows,
 * eyes, a moustache where there is one.
 *
 * The uniform is a summer uniform of before the 1969 reform with nothing real on it (docs/1967/cast.md has the
 * research): for the ranks a khaki pullover field shirt with a stand collar and its white collar liner, worn outside
 * the breeches under a leather belt, tall boots and a side cap; for officers in 1967 the open-collar tunic with shirt
 * and tie, a peaked cap with a coloured band, plain coloured shoulder boards. The navy wears dark blue: the officers
 * double-breasted, with white summer cap covers; the sailors the square blue collar, the striped vest and the round
 * cap with ribbons. The badge is invented: a brass lozenge with a teal pip. The town dresses for June 1967: tweed and
 * flat caps, a trilby, a raincoat, a polo neck, below-the-knee skirts and headscarves, a guernsey and sea boots.
 *
 * Model frame: forward −z, up +y, right +x; the feet are at the origin.
 */
import * as THREE from 'three';
import { PAL } from './palette';
import { RigBatch, RigBuilder, RigDef, RigPose, castMaterial, type BatchSlot, type RigGeometry, type Skin, type SkinOut } from './rig';
import { ball, box, flip, mirrorX, place, post, tube, type Ring } from './shapes';
import { paint } from './skin';
import { FACE, FACE_COLUMNS, FACE_ROWS, HAIR_COLUMNS, SCARF, SET, SHORT, angleOf, bothSides, closed, drape, ear, ease, evenly, fitted, hairOver, hand as handShape, hatter, headAt, headSurface, laid, limb, mirror, outside, pad, pinch, ribbon, rifle, setThick, shoe, shortThick, skinOver, through, wrap, type Hair, type Head, type LimbRing, type P3 } from '../../render/bodyShape';
import { CLOTH } from '../../render/closeDetail';
import { flagMotionReduced } from '../../render/flagMotion';
import { Footwork, footOf, stepped, type Stepping } from '../../render/footwork';
import { G, GAIT_FLOATS, LEG as STREET_LEG } from '../../render/gait';
import { EVEN, mannerOf, walkInto, type Manner } from '../../render/manner';
import { castWholeOnlyInto } from '../../render/shadowCull';

export type FigBone =
  | 'pelvis' | 'spine' | 'chest' | 'neck' | 'head' | 'hat'
  | 'armL' | 'foreL' | 'handL' | 'propL'
  | 'armR' | 'foreR' | 'handR' | 'propR'
  | 'legL' | 'shinL' | 'footL'
  | 'legR' | 'shinR' | 'footR';

/** The reference figure's height (m): a look's `height` scales the whole model from this. */
const REF = 1.75;
const SHOULDER = [0.2, 1.44, 0.005] as const;
const ELBOW = [0.216, 1.165, 0.01] as const;
const WRIST = [0.222, 0.915, 0] as const;
const GRIP = [0.222, 0.84, -0.02] as const;
const HIP = [0.095, 0.93, 0] as const;
const KNEE = [0.097, 0.5, 0.005] as const;
const ANKLE = [0.097, 0.085, 0.01] as const;
const mirrored = (p: readonly [number, number, number]): [number, number, number] => [-p[0], p[1], p[2]];

export const FIG_RIG = new RigDef<FigBone>([
  { name: 'pelvis', at: [0, 0.96, 0] },
  { name: 'spine', parent: 'pelvis', at: [0, 1.08, 0.01] },
  { name: 'chest', parent: 'spine', at: [0, 1.27, 0.01] },
  { name: 'neck', parent: 'chest', at: [0, 1.49, 0.005] },
  { name: 'head', parent: 'neck', at: [0, 1.555, 0] },
  { name: 'hat', parent: 'head', at: [0, 1.7, 0] },
  { name: 'armL', parent: 'chest', at: mirrored(SHOULDER) },
  { name: 'foreL', parent: 'armL', at: mirrored(ELBOW) },
  { name: 'handL', parent: 'foreL', at: mirrored(WRIST) },
  { name: 'propL', parent: 'handL', at: mirrored(GRIP) },
  { name: 'armR', parent: 'chest', at: [...SHOULDER] },
  { name: 'foreR', parent: 'armR', at: [...ELBOW] },
  { name: 'handR', parent: 'foreR', at: [...WRIST] },
  { name: 'propR', parent: 'handR', at: [...GRIP] },
  { name: 'legL', parent: 'pelvis', at: mirrored(HIP) },
  { name: 'shinL', parent: 'legL', at: mirrored(KNEE) },
  { name: 'footL', parent: 'shinL', at: mirrored(ANKLE) },
  { name: 'legR', parent: 'pelvis', at: [...HIP] },
  { name: 'shinR', parent: 'legR', at: [...KNEE] },
  { name: 'footR', parent: 'shinR', at: [...ANKLE] },
]);

// ------------------------------------------------------------------ what a person looks like

/**
 * tunic: the ranks' field shirt (stand collar); kitel: an officer's open-collar tunic over shirt and tie; reefer: a naval
 * officer's double-breasted jacket; greatcoat: military, to the calf; overcoat: a civilian coat or raincoat (`hem`);
 * jacket: a civilian's; whites: a cook's or steward's white jacket; blouse: a shirt or vest; jersey: a fisherman's
 * guernsey; flanelka: a sailor's jumper with the square collar; smock: a fisherman's canvas smock.
 */
export type Coat = 'tunic' | 'kitel' | 'reefer' | 'greatcoat' | 'overcoat' | 'jacket' | 'whites' | 'blouse' | 'jersey' | 'flanelka' | 'smock';
export type Legs = 'breeches' | 'trousers' | 'skirt' | 'longskirt';
/** helmet: a despatch rider's leather helmet; felt: a woman's small felt hat; bescap: a sailor's round cap with
 * ribbons; skipcap: a fisherman's soft peaked cap; toque: a cook's white cap; beret: a servicewoman's, in the `crown`
 * colour, pulled down to the right. */
export type Hat = 'sidecap' | 'peaked' | 'flat' | 'toque' | 'scarf' | 'none' | 'helmet' | 'trilby' | 'felt' | 'bescap' | 'skipcap' | 'beret';

export interface FigureLook {
  id: string;
  /** Height (m), and build: girth and shoulders as multiples of the reference, belly 0 (flat) to 1 (over the belt). */
  height: number;
  girth: number;
  shoulders: number;
  belly: number;
  coat: Coat;
  legs: Legs;
  hat: Hat;
  coatColour: number;
  coatDark: number;
  legColour: number;
  /** Shoulder boards and collar tabs (uniforms). */
  boards?: number;
  band?: number;
  skin: number;
  hair: number;
  /** The face: brows from −1 (raised, mild) to 1 (drawn down, fierce); a moustache, 0 none, 1 clipped, 2 grand. */
  brows: number;
  moustache: 0 | 1 | 2;
  /** How wide the head is (1 as the reference; a round face is wider). */
  face?: number;
  glasses?: boolean;
  bun?: boolean;
  /** Rolled to the elbow. */
  rolledSleeves?: boolean;
  /** Kit and things carried. */
  rifle?: boolean;
  crossStrap?: boolean;
  /** Rows of plain coloured ribbon bars on the chest. */
  ribbons?: number;
  /** A chain of office over the shoulders (File 2's mayor). handoff: (parade2). */
  chain?: boolean;
  chevron?: boolean;
  satchel?: boolean;
  goggles?: boolean;
  apron?: boolean;
  /** In the right hand (shown when asked, the mug; the others always). */
  right?: 'mug' | 'towel' | 'ladle' | 'flask' | 'net' | 'teapot';
  /** In the left hand. */
  left?: 'clipboard' | 'newspaper' | 'binoculars' | 'camera' | 'suitcase' | 'basket' | 'boxfile' | 'handset';
  // ---- 1967 (docs/1967/cast.md)
  /** Where an overcoat, smock or dust coat ends (m above the ground). */
  hem?: number;
  /** Where a skirt ends (m above the ground). */
  hemline?: number;
  /** A shirt front and a tie between lapels (jacket, kitel, reefer, overcoat): the tie's colour; none, no tie. */
  tie?: number;
  shirt?: number;
  /** A polo neck of this colour instead of shirt and tie. */
  polo?: number;
  /** The crown of a peaked cap, if it is not the coat's colour (a white summer cover). */
  crown?: number;
  /** The cap pushed back on the head (rad). */
  capBack?: number;
  /** A stripe down the outer seam of the breeches or trousers. */
  piping?: number;
  /** Shoes of this colour (else brown, or boots). */
  shoe?: number;
  /** Knee-high rubber sea boots over the trousers. */
  seaBoots?: boolean;
  /** A striped vest: the whole shirt (blouse), or the patch at the neck (flanelka, a sailor's work dress). */
  stripes?: boolean;
  /** An officer's map case on its strap. */
  mapCase?: boolean;
  pipe?: boolean;
  /** A wireless operator's headphones, round his neck. */
  headphones?: boolean;
  /** The band: what he plays (the bandmaster carries a mace and beats time with it). */
  instrument?: 'sidedrum' | 'bassdrum' | 'cornet' | 'tuba' | 'mace';
  /** A bass drum's size, if not the column's (File 2's band has a big one, to be seen from the air). */
  drum?: number;
  // ---- so that two men in one uniform are two men (reviews 6 and 7: "the garrison's men are still one man")
  /** The nose's size and how far the ears stand out (1 as the reference). */
  nose?: number;
  ears?: number;
  /** The jaw: under 1 a narrow chin, over 1 a square one. */
  jaw?: number;
  /** A second chin; a day's beard; red cheeks. */
  jowl?: boolean;
  stubble?: boolean;
  cheeks?: boolean;
  /** Hair cropped to the skull, as a recruit's is. */
  cropped?: boolean;
  /** A band of this colour on the left arm: the man on duty. */
  armband?: number;
  /** His greatcoat rolled and worn across the body, left shoulder to right hip: a man who expects weather. */
  roll?: boolean;
}

const SOLDIER: FigureLook = {
  id: 'soldier',
  height: 1.74,
  girth: 1,
  shoulders: 1,
  belly: 0,
  coat: 'tunic',
  legs: 'breeches',
  hat: 'sidecap',
  coatColour: PAL.khaki,
  coatDark: PAL.khakiDark,
  legColour: PAL.breeches,
  boards: PAL.boardPrivate,
  skin: PAL.skin,
  hair: PAL.hairBrown,
  brows: 0,
  moustache: 0,
  right: 'mug',
};
const OFFICER: FigureLook = { ...SOLDIER, id: 'officer', hat: 'peaked', legColour: PAL.breechesBlue, piping: PAL.facing, boards: PAL.boardOfficer, band: PAL.red, crossStrap: true, hair: PAL.hairDark, brows: 0.4, right: undefined };
/** An officer in the open-collar tunic of 1958 with shirt and tie, trousers and shoes: the garrison's offices in 1967. */
const STAFF: FigureLook = { ...OFFICER, id: 'staff', coat: 'kitel', legs: 'trousers', legColour: PAL.khakiDark, piping: PAL.facing, shoe: PAL.boot, tie: 0x1c1c1e, shirt: PAL.khakiLight, crossStrap: false };
/** A naval officer: navy double-breasted jacket, white shirt and black tie, a white summer cover on the cap. */
const NAVAL: FigureLook = { ...STAFF, id: 'naval', coat: 'reefer', coatColour: PAL.navy, coatDark: PAL.navyDark, legColour: PAL.navyDark, piping: undefined, shirt: PAL.shirt, tie: 0x141416, crown: PAL.whites, band: PAL.navyDark, boards: PAL.boardOfficer };
/** A sailor of S-197: the blue work dress with the square collar, the striped vest at the neck, the round cap. */
const RATING: FigureLook = {
  id: 'rating',
  height: 1.74,
  girth: 0.96,
  shoulders: 1,
  belly: 0,
  coat: 'flanelka',
  legs: 'trousers',
  hat: 'bescap',
  coatColour: PAL.navy,
  coatDark: PAL.navyDark,
  legColour: PAL.navyDark,
  shoe: PAL.boot,
  stripes: true,
  skin: PAL.skin,
  hair: PAL.hairBrown,
  brows: 0,
  moustache: 0,
};
const CIVILIAN: FigureLook = {
  id: 'civilian',
  height: 1.7,
  girth: 0.94,
  shoulders: 0.95,
  belly: 0.15,
  coat: 'jacket',
  legs: 'trousers',
  hat: 'flat',
  coatColour: PAL.tweed,
  coatDark: 0x55472f,
  legColour: PAL.suit,
  skin: PAL.skinPale,
  hair: PAL.hairGrey,
  brows: -0.4,
  moustache: 1,
  tie: PAL.tie,
};
/** A woman of the town in 1967: a coat to the knee over a skirt just below it, and a headscarf. */
const TOWNSWOMAN: FigureLook = {
  ...CIVILIAN,
  id: 'townswoman',
  height: 1.62,
  girth: 0.92,
  shoulders: 0.9,
  belly: 0.1,
  coat: 'overcoat',
  hem: 0.52,
  legs: 'longskirt',
  hemline: 0.44,
  hat: 'scarf',
  tie: undefined,
  moustache: 0,
  brows: 0.2,
  skin: PAL.skinPale,
};

/** The cast. Anyone not named here is drawn by their style. */
export const LOOKS: Record<string, FigureLook> = {
  // ---- the ranks: field shirt, side cap, breeches and boots; the parade with slung rifles
  soldier: SOLDIER,
  soldier2: { ...SOLDIER, id: 'soldier2', height: 1.84, girth: 0.92, hair: PAL.hairFair, skin: PAL.skinPale, brows: -0.2, nose: 1.25, jaw: 0.86, ears: 1.25 },
  soldier3: { ...SOLDIER, id: 'soldier3', height: 1.69, girth: 1.06, hair: PAL.hairDark, skin: PAL.skinRuddy, brows: 0.3, moustache: 1, rolledSleeves: true, jaw: 1.16, cheeks: true, cropped: true },
  marcher: { ...SOLDIER, id: 'marcher', rifle: true, right: undefined },
  marcher2: { ...SOLDIER, id: 'marcher2', height: 1.79, girth: 0.94, hair: PAL.hairFair, skin: PAL.skinPale, nose: 1.2, jaw: 0.9, rifle: true, right: undefined },
  marcher3: { ...SOLDIER, id: 'marcher3', height: 1.7, girth: 1.05, hair: PAL.hairDark, skin: PAL.skinRuddy, moustache: 1, jaw: 1.14, cropped: true, rifle: true, right: undefined },
  // The band at the head of the column: a side drum, a cornet, a bass drum. Bandsmen wear the ranks' uniform.
  drummer: { ...SOLDIER, id: 'drummer', height: 1.72, girth: 0.95, hair: PAL.hairBrown, brows: -0.1, instrument: 'sidedrum', right: undefined },
  bugler: { ...SOLDIER, id: 'bugler', height: 1.76, girth: 0.9, hair: PAL.hairFair, skin: PAL.skinPale, brows: 0.2, instrument: 'cornet', right: undefined },
  bassdrum: { ...SOLDIER, id: 'bassdrum', height: 1.83, girth: 1.12, shoulders: 1.08, hair: PAL.hairDark, skin: PAL.skinRuddy, brows: -0.3, moustache: 1, instrument: 'bassdrum', right: undefined },
  // File 2's regimental band (agent parade2), opposite the stand: peaked caps (a band dresses up), cornets, two tubas,
  // side drums, the big drum, and the bandmaster with his mace. Heights and faces vary: no two alike in a rank.
  band_cornet: { ...SOLDIER, id: 'band_cornet', hat: 'peaked', band: PAL.red, height: 1.74, girth: 0.96, hair: PAL.hairBrown, brows: 0.1, instrument: 'cornet', right: undefined },
  band_cornet2: { ...SOLDIER, id: 'band_cornet2', hat: 'peaked', band: PAL.red, height: 1.68, girth: 1.08, hair: PAL.hairDark, skin: PAL.skinRuddy, moustache: 1, brows: -0.2, instrument: 'cornet', right: undefined },
  band_cornet3: { ...SOLDIER, id: 'band_cornet3', hat: 'peaked', band: PAL.red, height: 1.8, girth: 0.9, hair: PAL.hairFair, skin: PAL.skinPale, brows: 0.4, instrument: 'cornet', right: undefined },
  band_tuba: { ...SOLDIER, id: 'band_tuba', hat: 'peaked', band: PAL.red, height: 1.85, girth: 1.18, shoulders: 1.1, belly: 0.4, hair: PAL.hairDark, skin: PAL.skinRuddy, moustache: 2, brows: 0.5, face: 1.06, instrument: 'tuba', right: undefined },
  band_tuba2: { ...SOLDIER, id: 'band_tuba2', hat: 'peaked', band: PAL.red, height: 1.77, girth: 1.1, shoulders: 1.04, hair: PAL.hairFair, brows: -0.4, instrument: 'tuba', right: undefined },
  band_drum: { ...SOLDIER, id: 'band_drum', hat: 'peaked', band: PAL.red, height: 1.7, girth: 0.92, hair: PAL.hairBrown, skin: PAL.skinPale, brows: 0.2, instrument: 'sidedrum', right: undefined },
  band_drum2: { ...SOLDIER, id: 'band_drum2', hat: 'peaked', band: PAL.red, height: 1.66, girth: 1.0, hair: PAL.hairDark, brows: -0.1, face: 0.96, instrument: 'sidedrum', right: undefined },
  band_bigdrum: { ...SOLDIER, id: 'band_bigdrum', hat: 'peaked', band: PAL.red, height: 1.88, girth: 1.22, shoulders: 1.12, belly: 0.5, hair: PAL.hairGrey, skin: PAL.skinRuddy, moustache: 2, brows: 0.6, face: 1.1, instrument: 'bassdrum', drum: 1.45, right: undefined },
  bandmaster: { ...OFFICER, id: 'bandmaster', height: 1.73, girth: 1.05, belly: 0.3, hair: PAL.hairGrey, skin: PAL.skin, brows: 0.9, moustache: 2, face: 1.02, ribbons: 2, instrument: 'mace', right: undefined },
  // The companies lining the road: two more faces among the column's three.
  marcher4: { ...SOLDIER, id: 'marcher4', height: 1.83, girth: 1.0, shoulders: 1.05, hair: PAL.hairBrown, skin: PAL.skin, brows: 0.5, jaw: 1.1, nose: 1.15, stubble: true, rifle: true, right: undefined },
  marcher5: { ...SOLDIER, id: 'marcher5', height: 1.66, girth: 0.92, hair: PAL.hairFair, skin: PAL.skinRuddy, brows: -0.5, face: 0.95, ears: 1.45, nose: 0.9, rifle: true, right: undefined },
  officer: OFFICER,
  staff: STAFF,
  civilian: CIVILIAN,
  // A fisherman in his canvas smock and sea boots (the last ferry's queue).
  sailor: { ...CIVILIAN, id: 'sailor', coat: 'smock', hem: 0.7, tie: undefined, coatColour: PAL.smock, coatDark: PAL.smockDark, legColour: 0x2a3140, seaBoots: true, hair: PAL.hairDark, moustache: 0, brows: 0.2, skin: PAL.skinRuddy },
  // Pte Borovsky: stout, mild, cap pushed back, collar undone, and never far from his enamel mug.
  borovsky: { ...SOLDIER, id: 'borovsky', height: 1.69, girth: 1.3, shoulders: 1.08, belly: 1, skin: PAL.skinRuddy, hair: PAL.hairDark, brows: -0.7, moustache: 1, face: 1.1, capBack: 0.32, jowl: true, cheeks: true, nose: 1.15, jaw: 1.12 },
  // Cpl. Dunayev: long, lean and unimpressed; a rifle on his back, his checklist in a map case, stripes on his boards.
  corporal: { ...SOLDIER, id: 'corporal', height: 1.86, girth: 0.9, shoulders: 0.98, hair: PAL.hairDark, skin: PAL.skin, brows: 0.6, moustache: 0, face: 0.94, nose: 1.3, jaw: 0.84, armband: PAL.facing, rifle: true, chevron: true, mapCase: true, right: undefined },
  // Lt Voronova: tall, straight-backed, in the open-collar tunic and skirt, her map case at her hip, the clipboard.
  voronova: { ...STAFF, id: 'voronova', height: 1.8, girth: 0.84, shoulders: 0.9, legs: 'skirt', hemline: 0.5, legColour: PAL.breechesBlue, piping: undefined, hat: 'beret', crown: PAL.breechesBlue, hair: PAL.hairFair, skin: PAL.skinPale, brows: 0.7, bun: true, face: 0.95, nose: 0.85, jaw: 0.88, left: 'clipboard', mapCase: true },
  // Col Grushkov: a barrel of a man behind a moustache, in his parade best: white shirt, too many ribbons, a cap a size too grand.
  grushkov: { ...STAFF, id: 'grushkov', height: 1.71, girth: 1.24, shoulders: 1.1, belly: 0.75, shirt: PAL.shirt, skin: PAL.skinRuddy, hair: PAL.hairDark, brows: 1, moustache: 2, face: 1.08, jowl: true, jaw: 1.1, ribbons: 6 },
  // The visiting Marshal: a greatcoat, even in June, and gold on the peak of his cap.
  general: { ...OFFICER, id: 'general', height: 1.7, girth: 1.3, shoulders: 1.12, belly: 0.6, coat: 'greatcoat', coatColour: PAL.greatcoat, coatDark: PAL.greatcoatDark, crown: PAL.greatcoat, skin: PAL.skinPale, hair: PAL.hairGrey, brows: 0.8, moustache: 2, face: 1.06, jowl: true, nose: 1.2, ribbons: 3, crossStrap: false },
  // The Clerk: a grey suit, a narrow tie, spectacles and a trilby, at his lunch behind a newspaper.
  clerk: { ...CIVILIAN, id: 'clerk', coatColour: PAL.suit, coatDark: PAL.suitDark, legColour: PAL.suitDark, hat: 'trilby', glasses: true, left: 'newspaper', shoe: PAL.boot },
  // The cook: whites, apron, the white cap, a ladle, a moustache.
  cook: { ...CIVILIAN, id: 'cook', height: 1.72, girth: 1.22, shoulders: 1.05, belly: 0.8, coat: 'whites', hat: 'toque', coatColour: PAL.whites, coatDark: 0xdad7cc, legColour: 0x3c3d45, skin: PAL.skinRuddy, hair: PAL.hairDark, brows: 0.2, moustache: 2, apron: true, rolledSleeves: true, right: 'ladle', tie: undefined },
  // The courier: a despatch rider in a leather helmet, goggles pushed up, gauntlets, the case the dispatch lives in.
  courier: { ...SOLDIER, id: 'courier', height: 1.77, girth: 0.97, hair: PAL.hairFair, brows: 0.1, hat: 'helmet', satchel: true, goggles: true, right: undefined },
  // File 3. The skipper of the Dorothy May: a navy guernsey, sea boots, a soft peaked cap, his pipe and his flask.
  skipper: { ...CIVILIAN, id: 'skipper', height: 1.71, girth: 1.06, shoulders: 1.04, belly: 0.35, coat: 'jersey', tie: undefined, hat: 'skipcap', coatColour: PAL.jersey, coatDark: 0x1b2438, legColour: 0x3a3a3e, seaBoots: true, hair: PAL.hairGrey, skin: PAL.skinRuddy, brows: -0.5, moustache: 0, face: 1.05, rolledSleeves: true, pipe: true, right: 'flask' },
  // Sgt Sorokin on St Saviour's tower: a clipped moustache, his binoculars, his map case.
  sorokin: { ...SOLDIER, id: 'sorokin', height: 1.78, girth: 0.95, hair: PAL.hairBrown, skin: PAL.skinPale, brows: 0.5, moustache: 1, nose: 1.1, jaw: 1.06, roll: true, chevron: true, mapCase: true, right: undefined, left: 'binoculars' },
  // File 8. Jr Sgt Pichugin, the archivist: thin, pale from the casemates, spectacles, sleeves rolled, his tea at hand.
  archivist: { ...SOLDIER, id: 'archivist', height: 1.74, girth: 0.86, shoulders: 0.95, hair: PAL.hairBrown, skin: PAL.skinPale, brows: 0.4, moustache: 0, face: 0.96, nose: 1.05, jaw: 0.9, glasses: true, chevron: true, rolledSleeves: true, right: 'mug', left: 'boxfile' },
  // (castlefolk, O-96) Free flight's people at the castle. The gunner with his rag, the man with the tea, the signaller; the
  // sentry on the battery and the lookout on the tower; two on patrol; and a couple up from the ferry, in their Sunday things.
  castle_gunner: { ...SOLDIER, id: 'castle_gunner', height: 1.76, girth: 1.18, shoulders: 1.06, belly: 0.55, hair: PAL.hairDark, skin: PAL.skinRuddy, brows: -0.2, moustache: 1, face: 1.08, jaw: 1.12, rolledSleeves: true, capBack: 0.3, right: 'towel' },
  castle_tea: { ...SOLDIER, id: 'castle_tea', height: 1.67, girth: 0.9, coat: 'whites', coatColour: 0xe6e2d4, coatDark: 0xcfcab9, hair: PAL.hairFair, skin: PAL.skin, brows: -0.5, moustache: 0, ears: 1.35, nose: 0.9, cropped: true, right: 'teapot' },
  castle_signals: { ...SOLDIER, id: 'castle_signals', height: 1.82, girth: 0.88, hair: PAL.hairGinger, skin: PAL.skinPale, brows: 0.2, moustache: 0, nose: 1.15, jaw: 0.92, ears: 1.1, headphones: true, armband: PAL.facing, right: undefined, left: 'handset' },
  castle_sentry: { ...SOLDIER, id: 'castle_sentry', height: 1.79, girth: 1.02, hair: PAL.hairBrown, skin: PAL.skin, brows: 0.4, jaw: 1.1, nose: 1.1, stubble: true, roll: true, rifle: true, right: undefined },
  castle_lookout: { ...SOLDIER, id: 'castle_lookout', height: 1.72, girth: 1.08, hair: PAL.hairDark, skin: PAL.skin, brows: 0, moustache: 1, mapCase: true, right: undefined, left: 'binoculars' },
  castle_patrol0: { ...SOLDIER, id: 'castle_patrol0', height: 1.84, girth: 0.94, hair: PAL.hairFair, skin: PAL.skinPale, brows: 0.1, nose: 1.2, jaw: 0.95, armband: PAL.facing, rifle: true, right: undefined },
  castle_patrol1: { ...SOLDIER, id: 'castle_patrol1', height: 1.68, girth: 1.12, belly: 0.3, hair: PAL.hairDark, skin: PAL.skinRuddy, brows: -0.4, moustache: 1, face: 1.05, capBack: 0.28, rifle: true, right: undefined },
  castle_visitor0: { ...CIVILIAN, id: 'castle_visitor0', height: 1.76, coatColour: 0x4f5d6b, coatDark: 0x3c4753, legColour: 0x5a5448, hat: 'trilby', hair: PAL.hairGrey, moustache: 1, glasses: true, left: 'camera' },
  castle_visitor1: { ...TOWNSWOMAN, id: 'castle_visitor1', height: 1.6, hem: 0.52, coatColour: 0x9a4b3c, coatDark: 0x7c3a2e, legColour: 0x3a3330, band: 0xd9c9a0, hair: PAL.hairBrown, left: 'basket' },
  // The Colonel's photographer: a sports jacket over a black polo neck, spectacles, a box camera on its strap.
  // handoff: (cove) Bayard's Cove in free flight (game/cove.ts): the boatman, the private, the neighbour, the lieutenant.
  cove_boatman: { ...CIVILIAN, id: 'cove_boatman', height: 1.68, girth: 1.04, belly: 0.3, coat: 'jersey', tie: undefined, hat: 'flat', coatColour: 0x2f4a63, coatDark: 0x24394e, legColour: 0x4a4438, seaBoots: true, hair: PAL.hairGrey, skin: PAL.skinRuddy, brows: -0.2, moustache: 2, pipe: true, right: undefined },
  cove_private: { ...SOLDIER, id: 'cove_private', height: 1.77, girth: 0.9, hair: PAL.hairFair, skin: PAL.skinPale, brows: -0.4, ears: 1.35, nose: 1.1, jaw: 0.9, rolledSleeves: true, capBack: 0.25, right: undefined },
  cove_neighbour: { ...TOWNSWOMAN, id: 'cove_neighbour', height: 1.6, girth: 1.06, belly: 0.3, coat: 'blouse', coatColour: 0xc9b06a, coatDark: 0xa99253, legColour: 0x6d7f86, band: 0x3d6b58, hair: PAL.hairBrown, apron: true, rolledSleeves: true },
  cove_lieutenant: { ...OFFICER, id: 'cove_lieutenant', height: 1.8, girth: 0.86, hair: PAL.hairDark, skin: PAL.skinPale, brows: 0.3, glasses: true, nose: 1.15, jaw: 0.9, left: 'clipboard' },
  photographer: { ...CIVILIAN, id: 'photographer', height: 1.75, girth: 0.9, belly: 0, coatColour: 0x5c5a4a, coatDark: 0x48463a, tie: undefined, polo: 0x1e1f22, hat: 'none', hair: PAL.hairDark, skin: PAL.skinPale, brows: 0.1, moustache: 0, glasses: true, left: 'camera' },
  // Pte Borovsky of the Anti-Gull Section: the same man, with a shrimp net instead of his mug.
  borovsky_net: { ...SOLDIER, id: 'borovsky_net', height: 1.69, girth: 1.3, shoulders: 1.08, belly: 1, skin: PAL.skinRuddy, hair: PAL.hairDark, brows: -0.7, moustache: 1, face: 1.1, capBack: 0.32, jowl: true, cheeks: true, nose: 1.15, jaw: 1.12, right: 'net' },
  // File 4. Capt. 3rd Rank Chaikin of S-197: navy double-breasted jacket, the white cap cover, grey at the temples.
  chaikin: { ...NAVAL, id: 'chaikin', height: 1.76, girth: 1.0, hair: PAL.hairGrey, skin: PAL.skinPale, brows: 0.3, moustache: 0, face: 0.98 },
  // Michman Golubev, wireless: the blue work dress, the striped vest at the neck, no cap, spectacles, headphones round his neck.
  golubev: { ...RATING, id: 'golubev', height: 1.7, girth: 0.9, hat: 'none', coat: 'jersey', coatColour: PAL.navy, coatDark: PAL.navyDark, hair: PAL.hairBrown, skin: PAL.skinPale, brows: -0.2, glasses: true, headphones: true },
  // Kptlt Krull of the Volksmarine: a navy jacket, a dark cap (no summer cover), spectacles, and an air of having read the manual.
  krull: { ...NAVAL, id: 'krull', height: 1.83, girth: 0.88, coatColour: 0x2a3348, coatDark: 0x1f2738, legColour: 0x1f2738, crown: 0x1f2738, boards: 0xc9c9c9, hair: PAL.hairFair, skin: PAL.skinPale, brows: 0.1, moustache: 0, glasses: true },
  // The crew below: striped vests (it is warm in there), navy trousers, no caps.
  rating1: { ...RATING, id: 'rating1', coat: 'blouse', hat: 'none', coatColour: PAL.whites, coatDark: PAL.navy, hair: PAL.hairBrown, skin: PAL.skinRuddy, rolledSleeves: true },
  rating2: { ...RATING, id: 'rating2', height: 1.79, girth: 0.9, coat: 'blouse', hat: 'none', coatColour: PAL.whites, coatDark: PAL.navy, hair: PAL.hairFair, skin: PAL.skinPale, brows: -0.3, rolledSleeves: true },
  mess: { ...RATING, id: 'mess', height: 1.7, girth: 1.05, coat: 'blouse', hat: 'none', coatColour: PAL.whites, coatDark: PAL.navy, hair: PAL.hairDark, brows: 0.2, moustache: 1, rolledSleeves: true },
  helm: { ...RATING, id: 'helm', height: 1.76, girth: 1.0, coat: 'jersey', hat: 'none', hair: PAL.hairDark, skin: PAL.skinPale, brows: 0.4 },
  // File 6. The crew on the casing for the chain: square collars and round caps.
  crew0: { ...RATING, id: 'crew0' },
  crew1: { ...RATING, id: 'crew1', height: 1.8, girth: 0.9, hair: PAL.hairFair, skin: PAL.skinPale, brows: -0.2 },
  crew2: { ...RATING, id: 'crew2', height: 1.7, girth: 1.06, hair: PAL.hairDark, skin: PAL.skinRuddy, moustache: 1, brows: 0.3 },
  crew3: { ...RATING, id: 'crew3', height: 1.77, girth: 0.94, hair: PAL.hairBrown, brows: 0.1, capBack: 0.25 },
  // File 7, the cruiser Protokol. Snr Lt Sinitsyn, gunnery: the navy jacket and white cap cover, young, lean, eager.
  sinitsyn: { ...NAVAL, id: 'sinitsyn', height: 1.8, girth: 0.88, hair: PAL.hairFair, skin: PAL.skinPale, brows: 0.5, moustache: 0, face: 0.94 },
  // handoff: (qualify) Lt Melkov, acting, of her light guns (exercise.ts): older, spectacles, and the ledger he has to balance.
  melkov: { ...NAVAL, id: 'melkov', height: 1.72, girth: 1.02, belly: 0.2, hair: PAL.hairGrey, skin: PAL.skinPale, brows: -0.1, moustache: 1, face: 1.04, glasses: true, left: 'clipboard' },
  // Seaman Vorobyov, port lookout: the square collar and the round cap, small and upright.
  vorobyov: { ...RATING, id: 'vorobyov', height: 1.68, girth: 0.9, hair: PAL.hairDark, skin: PAL.skinPale, brows: 0.2 },
  // Michman Drozdov, boatswain: broad and weathered, a moustache, his cap pushed back, sleeves rolled for the paint.
  drozdov: { ...RATING, id: 'drozdov', height: 1.75, girth: 1.14, shoulders: 1.08, belly: 0.4, hair: PAL.hairGrey, skin: PAL.skinRuddy, brows: 0.4, moustache: 1, capBack: 0.3, rolledSleeves: true },
  // File 5. Pte Kulik on the ferry's tower ladder: young, thin, a cap too big for him, his net for paragraph six.
  kulik: { ...SOLDIER, id: 'kulik', height: 1.66, girth: 0.86, hair: PAL.hairFair, skin: PAL.skinPale, brows: -0.4, moustache: 0, face: 0.92, ears: 1.5, nose: 0.85, jaw: 0.9, cropped: true, right: 'net' },
  // Kulik on File 4's stores chain: his own face, and no net (the chain passes crates).
  kulik_chain: { ...SOLDIER, id: 'kulik_chain', height: 1.66, girth: 0.86, hair: PAL.hairFair, skin: PAL.skinPale, brows: -0.4, moustache: 0, face: 0.92, ears: 1.5, nose: 0.85, jaw: 0.9, cropped: true },
  // Pte Osipov: thirty-seven days to go, and it shows: round-shouldered, sleeves rolled, cap pushed back, a mug of tea.
  osipov: { ...SOLDIER, id: 'osipov', height: 1.81, girth: 1.02, shoulders: 0.95, belly: 0.3, hair: PAL.hairBrown, skin: PAL.skinRuddy, brows: -0.2, moustache: 1, face: 1.02, jaw: 1.16, nose: 1.1, stubble: true, coatColour: 0x79733f, coatDark: 0x5d5830, rolledSleeves: true, capBack: 0.4 },
  // File 6. Mother, for once in the scene: a woman going on holiday, in a good grey tweed coat and a navy felt hat, with
  // one suitcase. (Grey, not navy: she has to be seen on the quay at night.)
  mother: { ...TOWNSWOMAN, id: 'mother', height: 1.66, coat: 'overcoat', hem: 0.5, hemline: 0.42, hat: 'felt', band: 0x2a3348, coatColour: 0x8a8580, coatDark: 0x6e6964, legColour: 0x3a3f4c, shoe: 0x241a14, hair: PAL.hairGrey, brows: 0.3, face: 0.96, left: 'suitcase' },
  // Mr Pinhay, custodian of Dartmouth Castle since 1940: an old man in a cap and a brown dust coat, greased to the elbow.
  pinhay: { ...CIVILIAN, id: 'pinhay', height: 1.68, girth: 1.0, shoulders: 0.96, belly: 0.3, coat: 'overcoat', hem: 0.6, coatColour: 0x6a5434, coatDark: 0x4d3c22, legColour: 0x3a3a3e, hair: PAL.hairGrey, skin: PAL.skinRuddy, brows: -0.2, moustache: 2, face: 1.02, rolledSleeves: true, pipe: true },
  // The Colonel's orderly, Pte Lapin of No. 4 Section, in a white mess jacket, with the teapot.
  orderly: { ...SOLDIER, id: 'orderly', height: 1.73, girth: 0.92, coat: 'whites', coatColour: PAL.whites, coatDark: 0xdad7cc, hair: PAL.hairGinger, skin: PAL.skinPale, brows: -0.3, moustache: 0, ears: 1.2, cheeks: true, right: 'teapot' },
  // The last ferry's queue: a man in his raincoat, a young woman in a short coat, a man with his paper, a woman with her shopping.
  passenger0: { ...CIVILIAN, id: 'passenger0', coat: 'overcoat', hem: 0.55, coatColour: PAL.mac, coatDark: PAL.macDark, hat: 'flat', hair: PAL.hairDark, brows: 0, moustache: 0 },
  passenger2: { ...TOWNSWOMAN, id: 'passenger2', height: 1.64, girth: 0.86, coat: 'blouse', legs: 'skirt', hemline: 0.6, hat: 'none', coatColour: PAL.mustard, coatDark: 0x9a6a1c, legColour: PAL.mustard, shirt: 0xf1e7bf, shoe: 0x1c1a1a, hair: PAL.hairBrown, brows: 0.3 },
  passenger3: { ...CIVILIAN, id: 'passenger3', coatColour: PAL.suit, coatDark: PAL.suitDark, legColour: PAL.suitDark, hat: 'trilby', glasses: true, left: 'newspaper', hair: PAL.hairGrey, moustache: 1 },
  passenger4: { ...TOWNSWOMAN, id: 'passenger4', height: 1.6, hem: 0.5, coatColour: 0x6b4f3a, coatDark: 0x553e2d, legColour: 0x3a3330, band: 0x5f7a5a, hair: PAL.hairGrey, left: 'basket' },
  // Mrs Pascoe, the baker: a check nylon overall, a white apron, a headscarf, rolled sleeves, a tea towel, and no patience with gulls.
  // No. 4 Section (story/cast.ts). Starshina Filin: grey at the temples, a heavy moustache, stripes and a map case, and
  // a mug of tea (he is off duty); on parade (File 2) with a rifle like the rest, and without the mug.
  filin: { ...SOLDIER, id: 'filin', height: 1.78, girth: 1.08, shoulders: 1.06, belly: 0.25, hair: PAL.hairGrey, skin: PAL.skinRuddy, brows: 0.8, moustache: 2, face: 1.04, chevron: true, mapCase: true, right: 'mug' },
  filin_parade: { ...SOLDIER, id: 'filin_parade', height: 1.78, girth: 1.08, shoulders: 1.06, belly: 0.25, hair: PAL.hairGrey, skin: PAL.skinRuddy, brows: 0.8, moustache: 2, face: 1.04, chevron: true, rifle: true, right: undefined },
  // Pte Lapin: nineteen, red-haired, cheerful, his cap on the back of his head; on parade with a rifle.
  lapin: { ...SOLDIER, id: 'lapin', height: 1.75, girth: 0.9, hair: PAL.hairGinger, skin: PAL.skinPale, brows: 0.5, moustache: 0, face: 0.95, ears: 1.2, cheeks: true, capBack: 0.45, right: undefined },
  lapin_parade: { ...SOLDIER, id: 'lapin_parade', height: 1.75, girth: 0.9, hair: PAL.hairGinger, skin: PAL.skinPale, brows: 0.5, moustache: 0, face: 0.95, ears: 1.2, cheeks: true, capBack: 0.3, rifle: true, right: undefined },
  // File 2's worthies on their chairs by the stand (m2.ts WORTHIES), told to attend: the mayor in his chain, an
  // alderwoman in her best hat, and a councillor who would rather be fishing. handoff: (parade2).
  mayor: { ...CIVILIAN, id: 'mayor', height: 1.68, girth: 1.18, shoulders: 1.0, belly: 0.75, coatColour: 0x23252d, coatDark: 0x17181e, legColour: 0x1d1e24, hat: 'none', hair: PAL.hairGrey, skin: PAL.skinRuddy, brows: 0.4, moustache: 0, face: 1.06, chain: true, shoe: PAL.boot },
  alderwoman: { ...TOWNSWOMAN, id: 'alderwoman', height: 1.6, girth: 1.05, belly: 0.3, coatColour: 0x3b4a6b, coatDark: 0x2d3a55, legColour: 0x3b4a6b, hat: 'felt', band: 0x7a2236, hair: PAL.hairGrey, skin: PAL.skinPale, brows: 0.6, glasses: true },
  councillor: { ...CIVILIAN, id: 'councillor', height: 1.77, girth: 0.92, belly: 0.1, coatColour: PAL.tweed, hat: 'trilby', hair: PAL.hairBrown, skin: PAL.skin, brows: -0.3, moustache: 1, face: 0.96 },
  baker: { ...TOWNSWOMAN, id: 'baker', height: 1.62, girth: 1.2, shoulders: 0.92, belly: 0.55, coat: 'blouse', legs: 'longskirt', hemline: 0.44, hat: 'scarf', band: 0xb8483a, coatColour: 0x86a4c4, coatDark: 0x6c88a8, legColour: 0x6c88a8, skin: PAL.skin, hair: PAL.hairGrey, brows: 0.5, apron: true, rolledSleeves: true, right: 'towel', face: 1.04 },
};

const BAND: Record<string, string> = { 'marcher-0-0': 'drummer', 'marcher-0-1': 'bugler', 'marcher-0-2': 'bassdrum' };
/** File 2's regimental band (m2.ts RANKS): the front rank south to north, then the second rank. handoff: (parade2). */
const REGIMENTAL_BAND = ['band_cornet', 'band_tuba', 'band_tuba2', 'band_cornet2', 'band_drum', 'band_bigdrum', 'band_cornet3', 'band_drum2'];
/** The men of File 2's column who have names (No. 4 Section; cast.ts gameIds), and File 4's chain (Lapin, Kulik, Osipov). handoff: (squad). */
const SQUAD: Record<string, string> = { 'marcher-1-0': 'corporal', 'marcher-1-2': 'filin_parade', 'marcher-2-1': 'lapin_parade', chain1: 'lapin', chain2: 'kulik_chain', chain6: 'osipov' };

/** The look for a person of the game: by name if they have one of their own, else by style (varied a little by id). */
export function lookFor(id: string, style: string): FigureLook {
  const named = LOOKS[id] ?? LOOKS[SQUAD[id] ?? ''];
  if (named) return named;
  if (id.startsWith('worthy-')) return LOOKS[['councillor', 'mayor', 'alderwoman'][Number(id.slice(7)) % 3]!]!;
  if (id.startsWith('band-')) return LOOKS[REGIMENTAL_BAND[Number(id.slice(5)) % REGIMENTAL_BAND.length]!]!;
  if (id.startsWith('rank-')) {
    // The companies lining the road (m2.ts RANKS): five faces, never the same two side by side.
    const i = Number(id.split('-')[2]) || 0;
    const k = Number(id.split('-')[1]) || 0;
    return LOOKS[['marcher', 'marcher4', 'marcher2', 'marcher5', 'marcher3'][(i * 3 + k * 2 + (i % 3 === 2 ? 1 : 0)) % 5]!]!;
  }
  if (id.startsWith('marcher')) {
    // The front rank of File 2's column (marcher-0-0 to -0-2, m2.ts) is the band.
    const band = BAND[id];
    if (band) return LOOKS[band]!;
    let h = 0;
    for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
    return LOOKS[['marcher', 'marcher2', 'marcher3'][h % 3]!]!;
  }
  if (style === 'soldier') {
    let h = 0;
    for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
    return LOOKS[['soldier', 'soldier2', 'soldier3'][h % 3]!]!;
  }
  return LOOKS[style] ?? SOLDIER;
}

/** How far above the cap's place (the hat bone) its top is (reference metres): where something lands on it. */
export function capTop(look: FigureLook): number {
  switch (look.hat) {
    case 'peaked':
      return 0.14;
    case 'toque':
      return 0.18;
    case 'none':
      return 0.08;
    case 'helmet':
    case 'bescap':
    case 'skipcap':
      return 0.11;
    case 'trilby':
      return 0.13;
    case 'felt':
      return 0.1;
    case 'beret':
      return 0.11;
    default:
      return 0.095;
  }
}

// ------------------------------------------------------------------ building one

const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** A skin down a limb: `top` above the first joint, blending across each joint (at ± half) to the bone below it. */
function skinY(b: RigBuilder<FigBone>, top: FigBone, joints: readonly { at: number; half: number; below: FigBone }[]): Skin {
  const I = b.def.index;
  return (_x, y, _z, out) => {
    let above = I[top];
    for (const j of joints) {
      const below = I[j.below];
      if (y > j.at + j.half) {
        out.a = out.b = above;
        out.w = 0;
        return;
      }
      if (y > j.at - j.half) {
        out.a = above;
        out.b = below;
        out.w = smooth((j.at + j.half - y) / (2 * j.half));
        return;
      }
      above = below;
    }
    out.a = out.b = above;
    out.w = 0;
  };
}

/** Where each kind of coat ends (m above the ground, on the reference figure), unless the look says. */
const HEMS: Record<Coat, number> = { tunic: 0.86, kitel: 0.82, reefer: 0.8, greatcoat: 0.36, overcoat: 0.52, jacket: 0.83, whites: 0.86, blouse: 0.98, jersey: 0.86, flanelka: 0.9, smock: 0.72 };

/** A colour part of the way from one to another (sRGB hex: near enough for paint). */
const blend = (a: number, b: number, t: number): number => {
  const ch = (shift: number) => Math.round(((a >> shift) & 255) * (1 - t) + ((b >> shift) & 255) * t);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
};

/**
 * A hoop: a round tube of radius `r` along a rounded oblong in the XY plane, `a` its half length along x and `b` along
 * y (a superellipse: `power` 2 is an ellipse, more is squarer).
 */
function hoop(a: number, b: number, r: number, power: number, around = 20, sides = 6): THREE.BufferGeometry {
  const at = (t: number): [number, number] => {
    const c = Math.cos(t);
    const s = Math.sin(t);
    return [a * Math.sign(c) * Math.pow(Math.abs(c), 2 / power), b * Math.sign(s) * Math.pow(Math.abs(s), 2 / power)];
  };
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i < around; i++) {
    const t = (i / around) * Math.PI * 2;
    const [x, y] = at(t);
    const [x0, y0] = at(t - 0.03);
    const [x1, y1] = at(t + 0.03);
    const l = Math.hypot(x1 - x0, y1 - y0) || 1;
    // The path runs anticlockwise, so outwards is its tangent turned a quarter clockwise.
    const nx = (y1 - y0) / l;
    const ny = -(x1 - x0) / l;
    for (let j = 0; j < sides; j++) {
      const u = (j / sides) * Math.PI * 2;
      pos.push(x + nx * Math.cos(u) * r, y + ny * Math.cos(u) * r, Math.sin(u) * r);
    }
  }
  for (let i = 0; i < around; i++) {
    const i1 = (i + 1) % around;
    for (let j = 0; j < sides; j++) {
      const j1 = (j + 1) % sides;
      idx.push(i * sides + j, i1 * sides + j, i * sides + j1, i * sides + j1, i1 * sides + j, i1 * sides + j1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** 1 at 0, falling off over `w`. */
const bell = (d: number, w: number) => Math.exp(-(d / w) * (d / w));

/** A round thing's outline, for `pad`. */
const disc = (x: number, y: number, r: number) => (t: number) => [x - r * Math.cos(Math.PI * t), y - r * Math.sin(Math.PI * t) - 0.0005, y + r * Math.sin(Math.PI * t) + 0.0005] as const;

/** A stripe down the outer seam of a leg made of these rings: laid on the cloth, at the heights given. */
function seam(rings: readonly Ring[], ys: readonly number[], width: number): THREE.BufferGeometry {
  const at = (y: number): P3 => {
    let i = 1;
    while (i < rings.length - 1 && rings[i]![0] > y) i++;
    const [p, q] = [rings[i - 1]!, rings[i]!];
    const f = Math.max(0, Math.min(1, (y - p[0]) / (q[0] - p[0] || 1)));
    const v = (k: 1 | 3 | 4) => (p[k] ?? 0) + ((q[k] ?? 0) - (p[k] ?? 0)) * f;
    return [v(1) + v(3), y, v(4)];
  };
  return ribbon(ys.map((y) => ({ p: at(y), n: [1, 0, 0] as P3 })), width, 0.0025);
}

/** (faces) A piece of clothing that has markings cut into it (./skin.ts): each piece keeps what it is (rig.ts cloth). */
class Painted {
  private readonly skin: { pos: number[]; col: number[]; nor: number[]; gloss: number[] } = { pos: [], col: [], nor: [], gloss: [] };
  constructor(g: THREE.BufferGeometry, colour: number, tag = 1) {
    const c = new THREE.Color().setHex(colour, THREE.SRGBColorSpace);
    const [p, n, ix] = [g.getAttribute('position'), g.getAttribute('normal'), g.index!];
    for (let k = 0; k < ix.count; k++) {
      const i = ix.getX(k);
      this.skin.pos.push(p.getX(i), p.getY(i), p.getZ(i));
      this.skin.nor.push(n.getX(i), n.getY(i), n.getZ(i));
      this.skin.col.push(c.r, c.g, c.b);
      this.skin.gloss.push(tag);
    }
  }

  /** Cut outlines in (x, height) into the front (`side` -1) or the back (1); `both` puts one either side of the middle. */
  cut(side: -1 | 1, patches: readonly { pts: readonly (readonly [number, number])[]; colour: number; both?: boolean; tag?: number }[]): void {
    const frame = { at: new THREE.Vector3(), u: new THREE.Vector3(side, 0, 0), v: new THREE.Vector3(0, 1, 0) };
    const c = new THREE.Color();
    paint(this.skin, frame, patches.flatMap(({ pts, colour, both, tag }) => {
      c.setHex(colour, THREE.SRGBColorSpace);
      const p = { rgb: [c.r, c.g, c.b] as [number, number, number], gloss: tag ?? 1 };
      // (The frame's right is the reader's: x is turned to the figure's own.)
      const own = (k: number) => ({ ...p, pts: pts.map(([x, y]) => [x * k * side, y] as const) });
      return both ? [own(1), own(-1)] : [own(1)];
    }), 0.01);
  }

  /** What there is of each kind, as geometry with its own colours; `below` paints by height (a welt has its own ring). */
  pieces(below?: (y: number) => number | undefined): { tag: number; geo: THREE.BufferGeometry }[] {
    const { pos, col, nor, gloss } = this.skin;
    const by = new Map<number, { pos: number[]; col: number[]; nor: number[] }>();
    const c = new THREE.Color();
    for (let t = 0; t < gloss.length; t += 3) {
      const tag = Math.round(gloss[t]!);
      let g = by.get(tag);
      if (!g) by.set(tag, (g = { pos: [], col: [], nor: [] }));
      const hex = below?.((pos[t * 3 + 1]! + pos[t * 3 + 4]! + pos[t * 3 + 7]!) / 3);
      if (hex !== undefined) c.setHex(hex, THREE.SRGBColorSpace);
      for (let i = t * 3; i < t * 3 + 9; i++) {
        g.pos.push(pos[i]!);
        g.nor.push(nor[i]!);
        g.col.push(hex === undefined ? col[i]! : [c.r, c.g, c.b][i % 3]!);
      }
    }
    return [...by].map(([tag, g]) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(g.nor, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(g.col, 3));
      return { tag, geo };
    });
  }
}

const GEOMETRY = new Map<string, RigGeometry<FigBone>>();

/** A person's geometry, built once for each look. */
export function figureGeometry(look: FigureLook): RigGeometry<FigBone> {
  let g = GEOMETRY.get(look.id);
  if (!g) {
    g = buildFigure(look);
    GEOMETRY.set(look.id, g);
  }
  return g;
}

/** (faces) The ranks and the band, who are drawn by the dozen (File 2 has fifty): the same figure with fewer sides. */
const PLAIN = /^(marcher|crew\d|band_|bandmaster|drummer|bugler|bassdrum)/;

const { sin, cos, abs, min, max, PI } = Math;
/** A line round the head on a head in a hat, or a woman's, or a recruit's. */
type Pt = readonly [x: number, y: number];

function buildFigure(L: FigureLook): RigGeometry<FigBone> {
  const b = new RigBuilder(FIG_RIG);
  // Gull Britannia (agent closeup): what each part is, by its colour, for the cloth drawn close to (rig.ts castMaterial).
  const byColour = (c: number | null) => (c === null ? 0 : c === L.skin ? 3 : c === L.hair ? 4 : c === L.coatColour || c === L.coatDark ? 1 : c === L.legColour ? 2 : 0);
  // (portrait) And in tenths what sort: the cloth of the coat and of the legs, and how much shade a hat keeps on a face.
  const woven = L.coat === 'greatcoat' ? CLOTH.greatcoat : L.coat === 'jersey' ? CLOTH.knit : L.coat === 'smock' || L.coatColour === PAL.mac ? CLOTH.oilskin : L.coat === 'jacket' && L.boards === undefined ? CLOTH.tweed : L.coat === 'flanelka' || L.coat === 'overcoat' || L.boards !== undefined ? CLOTH.serge : CLOTH.cotton;
  const underBrim = ({ peaked: 9, trilby: 9, flat: 8, skipcap: 9, felt: 6, helmet: 4 } as Partial<Record<string, number>>)[L.hat ?? 'none'] ?? 0;
  const sorted = (tag: number) => tag + 0.1 * (tag === 1 ? woven : tag === 2 ? CLOTH.serge : tag === 3 ? underBrim : 0);
  const byColourAndSort = (c: number | null) => sorted(byColour(c));
  b.tagOf = byColourAndSort;
  /** Add a part that brings its own colours, as this kind of thing (rig.ts cloth). */
  const addAs = (tag: number, geo: THREE.BufferGeometry, skin: FigBone | Skin) => {
    b.tagOf = () => sorted(tag);
    b.add(geo, null, skin);
    b.tagOf = byColourAndSort;
  };
  // (faces) A body is one surface from the neck to its hem, an arm one from the shoulder's cap to the cuff, a head one
  // with its nose, brow, sockets and lips in it (src/render/bodyShape.ts, shared with the street's people); what is worn
  // on them is cut into the cloth or laid on it. `fine` is everybody but the ranks.
  const fine = !PLAIN.test(L.id);
  const G = L.girth;
  const SH = L.shoulders;
  const B = L.belly;
  const woman = L.legs === 'skirt' || L.legs === 'longskirt';
  const torsoSkin = skinY(b, 'chest', [
    { at: 1.265, half: 0.07, below: 'spine' },
    { at: 1.07, half: 0.06, below: 'pelvis' },
  ]);
  /** Below the waist a coat's skirts follow the legs as well as the hips, more so lower down and further out. */
  const skirtSkin = (reach: number): Skin => {
    const I = FIG_RIG.index;
    return (x, y, z, out: SkinOut) => {
      if (y > 1.0) {
        torsoSkin(x, y, z, out);
        return;
      }
      out.a = I.pelvis;
      out.b = x < 0 ? I.legL : I.legR;
      out.w = smooth((1.0 - y) / reach) * 0.92 * smooth(Math.abs(x) / 0.05);
    };
  };

  // ---------------------------------------------------------------- legs and feet
  const Gl = 1 + (G - 1) * 0.55;
  const legSeg = fine ? 9 : 6;
  for (const s of [-1, 1] as const) {
    const left = s < 0;
    const leg = left ? 'legL' : 'legR';
    const shin = left ? 'shinL' : 'shinR';
    const foot = left ? 'footL' : 'footR';
    const fit = <T extends THREE.BufferGeometry>(g: T): T => (left ? mirrorX(g) : g);
    const legSkin = skinY(b, leg, [
      { at: 0.51, half: 0.055, below: shin },
      { at: 0.1, half: 0.035, below: foot },
    ]);
    // (A uniform skirt goes with tall boots unless the look gives shoes: then stockings and shoes.)
    const boots = L.legs === 'breeches' || (L.legs === 'skirt' && L.boards !== undefined && L.shoe === undefined);
    if (L.legs === 'breeches') {
      // Breeches: full in the thigh, close at the knee, into the boot.
      const rings: Ring[] = [
        [0.995, 0.03, 0.035, 0.085, 0],
        [0.97, 0.086 * Gl, 0.098 * Gl, 0.087, 0],
        [0.84, 0.1 * Gl, 0.105 * Gl, 0.104, 0],
        [0.7, 0.09 * Gl, 0.096 * Gl, 0.105, 0],
        [0.58, 0.066, 0.07, 0.099, 0.002],
        [0.5, 0.056, 0.061, 0.097, 0.005],
        [0.45, 0.054, 0.058, 0.097, 0.008],
      ];
      b.add(fit(tube('y', rings, { seg: legSeg, sq: 2.3 })), L.legColour, legSkin);
      // An officer's stripe down the outer seam, in blue breeches: laid along the cloth.
      if (L.piping !== undefined) b.add(fit(seam(rings, [0.94, 0.84, 0.7, 0.58, 0.5], 0.026)), L.piping, legSkin);
    } else if (L.legs === 'trousers') {
      const rings: Ring[] = [
        [0.995, 0.03, 0.035, 0.085, 0],
        [0.97, 0.074 * G, 0.09 * Gl, 0.08, 0],
        [0.84, 0.081 * G, 0.094 * Gl, 0.087, 0],
        [0.72, 0.079 * Gl, 0.09 * Gl, 0.093, 0],
        [0.5, 0.068, 0.074, 0.097, 0.004],
        ...(L.seaBoots
          ? ([[0.4, 0.055, 0.06, 0.097, 0.006]] as const)
          : ([[0.28, 0.063, 0.069, 0.097, 0.008], [0.088, 0.062, 0.07, 0.097, 0.004], [0.088, 0.056, 0.064, 0.097, 0.004], [0.105, 0.05, 0.056, 0.097, 0.004]] as const)),
      ];
      b.add(fit(tube('y', rings, { seg: legSeg, sq: 2.4, open: 'end' })), L.legColour, legSkin);
      // An officer's piped seam.
      if (L.piping !== undefined) b.add(fit(seam(rings, [0.94, 0.84, 0.72, 0.5, 0.28, 0.092], 0.02)), L.piping, legSkin);
      if (L.seaBoots) {
        // Rubber sea boots to just under the knee, the tops turned down.
        const shaft: Ring[] = [
          [0.45, 0.07, 0.076, 0.097, 0.006],
          [0.472, 0.079, 0.086, 0.097, 0.006],
          [0.43, 0.081, 0.088, 0.097, 0.006],
          [0.428, 0.074, 0.08, 0.097, 0.006],
          [0.3, 0.071, 0.077, 0.097, 0.01],
          [0.12, 0.066, 0.074, 0.097, 0.008],
          [0.07, 0.062, 0.072, 0.097, 0.006],
        ];
        b.add(fit(tube('y', shaft, { seg: legSeg, open: 'both' })), PAL.seaBoot, legSkin, { paint: (_x, y) => (y > 0.4295 ? 0x3a3e45 : undefined) });
      }
    } else {
      // Under a skirt: the leg itself. (Under a uniform skirt it is the skirt's colour above the boot, and in stockings
      // and shoes above the hem, so that a long stride does not show.)
      const hemAt = (L.hemline ?? (L.legs === 'skirt' ? 0.5 : 0.42)) + 0.01;
      const stockings = !boots && L.legs === 'skirt' && L.boards !== undefined;
      const upper: Ring[] = [[0.97, 0.052, 0.068, 0.074, 0], [0.75, 0.062, 0.07, 0.09, 0]];
      const knee: Ring = [0.5, 0.05, 0.054, 0.097, 0.004];
      const lower: Ring[] = [[0.43, 0.05, 0.055, 0.097, 0.009], [0.34, 0.052, 0.058, 0.097, 0.018], [0.22, 0.043, 0.048, 0.097, 0.013], [0.1, 0.033, 0.037, 0.097, 0.008], [0.055, 0.034, 0.042, 0.097, 0.004]];
      if (stockings) {
        // Two pieces that meet at one ring: painted a triangle at a time the change ran round the leg in teeth.
        const joint: Ring = [hemAt, 0.0502, 0.0545, 0.097, 0.004];
        b.add(fit(tube('y', [...upper, joint], { seg: legSeg, open: 'both' })), L.legColour, legSkin);
        b.add(fit(tube('y', [joint, ...(hemAt > 0.5 ? [knee] : []), ...lower], { seg: legSeg, open: 'both' })), 0xc9a58c, legSkin);
      } else b.add(fit(tube('y', [...upper, knee, ...lower], { seg: legSeg, open: 'end' })), boots ? L.legColour : 0xc9a58c, legSkin);
    }
    if (boots) {
      // Tall black boots, their tops standing off the leg.
      const shaft: Ring[] = [
        [0.45, 0.054, 0.058, 0.097, 0.008],
        [0.475, 0.0585, 0.0635, 0.097, 0.008],
        [0.473, 0.063, 0.068, 0.097, 0.008],
        [0.3, 0.058, 0.065, 0.097, 0.014],
        [0.15, 0.047, 0.053, 0.097, 0.012],
        [0.07, 0.046, 0.056, 0.097, 0.008],
      ];
      b.add(fit(tube('y', shaft, { seg: legSeg, open: 'both' })), PAL.boot, legSkin, { paint: (_x, y) => (y > 0.455 ? PAL.bootShine : undefined) });
    }
    const heavy = boots || L.seaBoots === true;
    b.add(fit(shoe({ x: 0.097, heel: heavy ? 0.088 : 0.082, toe: woman ? 0.172 : heavy ? 0.205 : 0.186, half: woman ? 0.039 : heavy ? 0.052 : 0.047, high: heavy ? 0.098 : woman ? 0.066 : 0.084, block: woman && !boots ? 0.03 : 0.02, narrow: woman && !boots }, fine ? 7 : 5)), boots ? PAL.boot : L.seaBoots ? PAL.seaBoot : (L.shoe ?? PAL.shoe), foot);
  }

  // ---------------------------------------------------------------- the coat
  const hem = L.hem ?? HEMS[L.coat];
  const long = hem < 0.8;
  const bust = woman ? 0.014 : 0;
  // A servicewoman's tunic is taken in at the waist.
  const waist = woman && L.boards !== undefined ? 0.88 : 1;
  const torso: Ring[] = [];
  if (L.coat === 'greatcoat') torso.push([0.36, 0.225 * G, 0.165 * G, 0, 0.004], [0.6, 0.208 * G, 0.152 * G, 0, 0.002]);
  else if (long) {
    // A coat or smock that hangs below the hips, flaring a little to its hem.
    const fl = Math.min(1, (0.83 - hem) / 0.47);
    torso.push([hem, (0.184 + 0.036 * fl) * G, (0.132 + 0.03 * fl) * G + B * 0.01, 0, 0.004]);
    if (hem < 0.66) torso.push([(hem + 0.83) / 2, (0.184 + 0.02 * fl) * G, (0.132 + 0.016 * fl) * G + B * 0.012, 0, 0.002]);
  }
  if (hem < 0.9) torso.push([Math.max(hem, 0.83), 0.182 * G, 0.13 * G + B * 0.012, 0, -B * 0.01]);
  // The shoulders fall from the collar to the top of the sleeve, whose own cap closes the corner (bodyShape.ts limb).
  const ax = (SH - 1) * 0.19;
  torso.push(
    [0.95, 0.172 * G, 0.125 * G + B * 0.022, 0, -B * 0.018],
    [1.03, (0.152 * G + B * 0.012) * waist, (0.107 * G + B * 0.04) * waist, 0, -B * 0.032],
    [1.1, (0.157 * G + B * 0.01) * waist, (0.111 * G + B * 0.038) * waist, 0, -B * 0.03],
    [1.2, 0.171 * (G * 0.6 + SH * 0.4), 0.117 * G + B * 0.02 + bust, 0, -B * 0.014 - bust],
    [1.31, 0.186 * SH, 0.122 * (G * 0.5 + 0.5) + bust * 1.5, 0, -0.004 - bust * 1.5],
    [1.4, 0.189 + ax, 0.107 * (G * 0.4 + 0.6), 0, 0.004],
    [1.445, 0.183 + ax, 0.087, 0, 0.007],
    [1.474, 0.166 + ax, 0.071, 0, 0.008],
    [1.488, 0.128 + ax * 0.6, 0.067, 0, 0.009],
    [1.5, 0.09, 0.063, 0, 0.008],
    [1.51, 0.056, 0.052, 0, 0.008],
  );
  const coatSkin = L.coat === 'greatcoat' || hem < 0.6 ? skirtSkin(0.5) : long ? skirtSkin(0.3) : skirtSkin(0.16);
  const body = through(torso.map(([y, rx, rz, , cz]) => [y, rx, rz, rz, cz] as const), 2.4);
  const round = fine ? bothSides([0, 0.2, 0.46, 0.8, 1.15, 1.55, 1.95, 2.35, 2.75, PI]) : bothSides([0, 0.42, 0.95, 1.55, 2.1, 2.65, PI]);
  // A guernsey's welt at the hem has its own ring, so that the change of colour is a line.
  const welt = L.coat === 'jersey' ? hem + 0.05 : undefined;
  const heights = [...torso.map((r) => r[0]).filter((y) => fine || (y !== 1.1 && y !== 1.5)), ...(welt === undefined ? [] : [welt])].sort((p, q) => p - q);
  const coatGeo = wrap(body, heights, round);
  /** Where the coat's front is at (x, y), as it is drawn. */
  const onCoat = drape(coatGeo, -0.1);
  const cloth = new Painted(coatGeo, L.coatColour);
  const front = (...patches: { pts: readonly Pt[]; colour: number; both?: boolean; tag?: number }[]) => cloth.cut(-1, patches);
  /** The coat's cross-section at a height: half width, half depth, and where its middle is. */
  const at = (y: number): { rx: number; rz: number; cz: number } => {
    let i = 1;
    while (i < torso.length - 1 && torso[i]![0] < y) i++;
    const p = torso[i - 1]!;
    const q = torso[i]!;
    const f = Math.max(0, Math.min(1, (y - p[0]) / (q[0] - p[0])));
    return { rx: p[1] + (q[1] - p[1]) * f, rz: p[2] + (q[2] - p[2]) * f, cz: p[4]! + (q[4]! - p[4]!) * f };
  };
  const frontZ = (y: number) => onCoat(0, y);
  /** A button, set on the cloth. */
  const button = (x: number, y: number, r: number, colour: number, skin: Skin = torsoSkin) => b.add(new THREE.ConeGeometry(r, 0.006, fine ? 8 : 5, 1, true).rotateX(-PI / 2).translate(x, y, onCoat(x, y) - 0.002), colour, skin);
  /** A strap across the body: over a shoulder (`from`, 1 the right), down to the other hip, and up the back again. */
  const across = (from: number, low: number, width: number, colour: number, o: { thick?: number; out?: number; hip?: number } = {}) => {
    const top = 1.484;
    const hip = o.hip ?? 0.165 * G;
    const k = (top - low) / (0.115 * SH + hip);
    const m = low + k * hip;
    // Closer together over the chest, which is what is seen and what is roundest; as many turns as the coat has corners.
    const turns = [...round.filter((a) => a >= 0), ...round.filter((a) => a < 0).map((a) => a + 2 * PI), 2 * PI].flatMap((a, i, all) => (i && fine && (a < 1.6 || a > 4.6) ? [(a + all[i - 1]!) / 2, a] : [a]));
    const lifted = outside(body, o.out ?? 0.002);
    const path: { p: P3; n: P3 }[] = [];
    for (const a of turns) {
      let [lo, hi] = [low - 0.04, 1.5];
      for (let j = 0; j < 18; j++) {
        const y = (lo + hi) / 2;
        if (y - m - k * from * body(a, y)[0] > 0) hi = y;
        else lo = y;
      }
      const y = (lo + hi) / 2;
      const [p, q] = [lifted(a, y), body(a, y)];
      const d = [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
      const l = Math.hypot(...d) || 1;
      path.push({ p, n: [d[0]! / l, d[1]! / l, d[2]! / l] });
    }
    b.add(ribbon(path, width, o.thick ?? 0.005), colour, coatSkin);
  };
  /** A band round the body at a height (a belt, a stripe of a vest). */
  const band = (y: number, half: number, colour: number, out = 0.005, skin: Skin = torsoSkin) => {
    b.add(wrap(outside(body, out), [y - half, y + half], round), colour, skin);
  };
  /** A striped vest showing at the neck, between `w` either side at the top and a point at `low`: white, with blue stripes across it. */
  const vestAtNeck = (w: number, low: number) => {
    const top = 1.52;
    const wide = (y: number) => (w * (y - low)) / (top - low);
    front({ pts: [[-w, top], [w, top], [0, low]], colour: PAL.whites, tag: 0 });
    for (let y = low + 0.022; y < top; y += 0.028) front({ pts: [[-wide(y), y], [wide(y), y], [wide(y + 0.012), y + 0.012], [-wide(y + 0.012), y + 0.012]], colour: PAL.vestBlue, tag: 0 });
  };

  // The neck of the coat: shirt and tie between lapels, a polo neck, or the coat buttoned to the throat.
  const lapelled = L.coat === 'jacket' || L.coat === 'kitel' || L.coat === 'reefer' || L.coat === 'overcoat';
  /** An open neck: what shows in the V, the tie down it, and the lapels turned back either side. */
  const openNeck = (low: number, inside: number, lapel: number, wide: number, tie?: number) => {
    const w = woman ? 0.044 : 0.054;
    front({ pts: [[-w, 1.53], [w, 1.53], [0, low]], colour: inside, tag: 0 });
    if (tie !== undefined) front({ pts: [[-0.009, 1.49], [0.009, 1.49], [0.018, low + 0.1], [0, low], [-0.018, low + 0.1]], colour: tie, tag: 0 }, { pts: [[-0.015, 1.53], [0.015, 1.53], [0.01, 1.476], [-0.01, 1.476]], colour: tie, tag: 0 });
    front({ pts: [[w, 1.53], [w + wide, 1.43], [0.016, low - 0.025], [0, low]], colour: lapel, both: true, tag: 1 });
    // The collar's step into the lapel.
    if (fine) front({ pts: [[w + wide, 1.43], [w + wide - 0.02, 1.437], [w + wide - 0.024, 1.431], [w + wide - 0.002, 1.422]], colour: blend(lapel, 0x000000, 0.45), both: true, tag: 1 });
  };
  const lapelLow = L.coat === 'kitel' ? 1.29 : L.coat === 'reefer' ? 1.25 : L.coat === 'overcoat' ? 1.3 : 1.2;
  if (lapelled) openNeck(lapelLow, L.polo ?? L.shirt ?? PAL.shirt, L.coatDark, L.coat === 'overcoat' ? 0.044 : 0.034, L.polo === undefined && (!woman || L.boards !== undefined) ? L.tie : undefined);
  /** A collar standing round the neck: from `y0` to `y1`, `grow` outside the neck; `gap` radians open at the front. */
  const stand = (y0: number, y1: number, grow: number, colour: number, o: { gap?: number; low?: number } = {}): THREE.BufferGeometry => {
    const s = through([[y0, 0.063 + grow + (o.low ?? 0), 0.057 + grow, 0.064 + grow, 0.008], [y1, 0.056 + grow, 0.055 + grow, 0.059 + grow, 0.007]]);
    const n = fine ? 14 : 8;
    const angles = o.gap ? Array.from({ length: n }, (_, i) => o.gap! + ((2 * PI - 2 * o.gap!) * i) / (n - 1)) : evenly(n);
    const g = skinOver([y0, y1].map((y) => angles.map((a) => s(a, y))), !o.gap);
    b.add(g.clone(), colour, 'neck');
    return g;
  };
  if (L.polo !== undefined) {
    stand(1.49, 1.556, 0.0, L.polo);
    stand(1.52, 1.552, 0.004, L.polo);
  } else if (lapelled) {
    if (!woman || L.boards !== undefined) stand(1.494, 1.53, 0.001, L.shirt ?? PAL.shirt);
    stand(1.484, 1.52, 0.008, L.coatDark, { gap: 0.85 });
  }
  if (L.coat === 'kitel') {
    // The open-collar tunic: four buttons below the lapels, breast pockets.
    front({ pts: [[0.06 * SH, 1.345], [0.132 * SH, 1.345], [0.13 * SH, 1.322], [0.095 * SH, 1.312], [0.062 * SH, 1.322]], colour: L.coatDark, both: true });
    for (const y of [1.24, 1.13, 1.02, 0.91]) button(0, y, 0.0095, PAL.brass);
  }
  if (L.coat === 'reefer') {
    // Double-breasted: two rows of gilt buttons.
    for (const y of [1.22, 1.1, 0.98]) for (const s of [-1, 1]) button(s * 0.062, y, 0.011, PAL.brass);
  }
  if (L.coat === 'jacket') for (const y of [1.12, 1.01]) button(0.012, y, 0.009, L.coatDark);
  if (L.coat === 'overcoat') {
    for (const y of [1.2, 1.05, 0.9]) button(0.02, y, 0.012, L.coatDark, coatSkin);
    // A raincoat's belt.
    if (L.coatColour === PAL.mac) band(1.035, 0.024, L.coatDark);
  }
  if (L.coat === 'smock') {
    // A canvas smock: the neck band and the big front pocket.
    stand(1.488, 1.524, 0.006, L.coatDark);
    const w = 0.085 * G;
    front({ pts: [[-w, 1.14], [w, 1.14], [w * 1.12, 1.02], [-w * 1.12, 1.02]], colour: L.coatDark });
  }
  if (L.coat === 'jersey') {
    // A guernsey's (or a work jumper's) neck: a ribbed band, the vest under it for a sailor.
    if (L.stripes) vestAtNeck(0.036, 1.44);
    stand(1.488, 1.528, 0.004, L.coatDark, L.stripes ? { gap: 0.6 } : {});
  }
  if (L.coat === 'flanelka') {
    // The sailor's square collar: pale blue, three white stripes at its edge, lying on the back; its points come down to a
    // V at the front, where the striped vest shows. All of it is cut into the jumper's own cloth.
    front({ pts: [[0.05, 1.53], [0.125 * SH, 1.52], [0.105 * SH, 1.4], [0, 1.29], [0, 1.32]], colour: PAL.navyCollar, both: true, tag: 0 });
    vestAtNeck(0.054, 1.32);
    const w = 0.142 * SH;
    const square = (x: number, low: number, colour: number) => ({ pts: [[-x, 1.53], [x, 1.53], [x, low], [-x, low]] as const, colour, tag: 0 });
    cloth.cut(1, [square(w, 1.27, PAL.navyCollar), ...(fine ? [0, 1, 2] : [1]).flatMap((k) => {
      const [x, y] = [w - 0.008 - k * 0.012, 1.278 + k * 0.012];
      return [
        { pts: [[-x, y], [x, y], [x, y + 0.006], [-x, y + 0.006]] as const, colour: PAL.whites, tag: 0 },
        { pts: [[x - 0.006, y], [x, y], [x, 1.5], [x - 0.006, 1.5]] as const, colour: PAL.whites, both: true, tag: 0 },
      ];
    })]);
  }
  const military = L.boards !== undefined;
  const standCollar = L.coat === 'tunic' || (L.coat === 'greatcoat' && military);
  if (standCollar) {
    // The belt, and its buckle.
    band(1.035, 0.028, PAL.belt);
    b.add(pad(onCoat, (t) => [(t - 0.5) * 0.052, 1.011, 1.059], 3, 0.0095), PAL.brass, torsoSkin);
  }
  // Wide lapels faced in red.
  if (L.coat === 'greatcoat' && military) openNeck(1.27, L.coatDark, PAL.facing, 0.05);
  if (military && (standCollar || L.coat === 'kitel' || L.coat === 'reefer')) {
    // The boards lie along the shoulder, from beside the collar to the sleeve's head.
    const crest = (x: number): { p: P3; n: P3 } => {
      let [lo, hi] = [1.4, 1.513];
      for (let i = 0; i < 16; i++) {
        const y = (lo + hi) / 2;
        if (body(1.55, y)[0] < x) hi = y;
        else lo = y;
      }
      // (Past the trunk's edge it lies on the sleeve's cap.)
      const y = x > 0.166 + ax ? 1.476 - (x - 0.166 - ax) * 0.3 : max(lo, 1.476);
      return { p: [x, y + 0.002, 0.007], n: [0.22, 0.975, 0] };
    };
    const [x0, x1] = [0.092, 0.198 + ax];
    const run = (p: number, q: number, n: number, w: number, thick: number) => ribbon(Array.from({ length: n + 1 }, (_, i) => crest(p + ((q - p) * i) / n)), w, thick);
    for (const s of [-1, 1]) {
      const side = (g: THREE.BufferGeometry) => (s < 0 ? mirror(g) : g);
      b.add(side(run(x0, x1, 3, 0.05, 0.007)), L.boards!, 'chest');
      // A sergeant's or corporal's stripes run across his boards.
      if (L.chevron) for (const d of [0.6, 0.78]) b.add(side(run(x0 + (x1 - x0) * d, x0 + (x1 - x0) * d + 0.011, 1, 0.052, 0.009)), PAL.gold, 'chest');
    }
  }
  if (standCollar) {
    // A stand collar with coloured tabs, and (the ranks) the white liner along its top that is sewn in fresh every morning.
    const collar = stand(1.49, 1.528, 0.004, L.coatColour);
    const onCollar = drape(collar, -0.06);
    for (const s of [-1, 1]) b.add(pad(onCollar, (t) => [s * (0.009 + (s > 0 ? t : 1 - t) * 0.03), 1.499, 1.523], 2, 0.002), L.boards ?? PAL.tab, 'neck');
    if (L.coat === 'tunic') {
      stand(1.52, 1.536, 0.0015, PAL.collarLiner);
      front({ pts: [[0.045 * SH, 1.362], [0.13 * SH, 1.362], [0.128 * SH, 1.338], [0.088 * SH, 1.326], [0.047 * SH, 1.338]], colour: L.coatDark, both: true });
      // The placket, buttoned (unbuttoned at the throat on a man with his cap pushed back).
      if (fine) front({ pts: [[-0.014, 1.53], [0.014, 1.53], [0.014, 1.245], [-0.014, 1.245]], colour: blend(L.coatColour, L.coatDark, 0.5) });
      if (L.capBack) front({ pts: [[-0.03, 1.53], [0.03, 1.53], [0, 1.43]], colour: L.skin, tag: 3 }, { pts: [[0.03, 1.53], [0.052, 1.485], [0, 1.41], [0, 1.43]], colour: L.coatDark, both: true });
      for (const y of L.capBack ? [1.36, 1.28] : [1.44, 1.36, 1.28]) button(0, y, 0.0085, PAL.brass);
    } else {
      // The greatcoat: two rows of buttons, a deep collar.
      for (const y of [1.2, 1.08, 0.94, 0.8]) for (const s of [-1, 1]) button(s * 0.062, y, 0.013, PAL.brass, coatSkin);
      stand(1.486, 1.532, 0.014, L.coatDark, { gap: 0.62, low: 0.012 });
    }
  }
  if (L.ribbons && military) {
    // Ribbon bars in rows: plain colours, and more of them than is decent. Each row is one strip that lies on the cloth.
    const rows = L.ribbons;
    const bars = (x0: number, dir: number, n: number, y: number, pick: (c: number) => number) => {
      const w = 0.027;
      for (let c = 0; c < n; c++) {
        const [p, q] = [x0 + dir * c * (w + 0.0015), x0 + dir * (c * (w + 0.0015) + w)];
        b.add(laid(onCoat, (t) => [min(p, q) + t * w, y - 0.0062, y + 0.0062], 1, 0.0035), PAL.ribbons[pick(c) % PAL.ribbons.length]!, torsoSkin);
      }
    };
    const top = 1.385;
    const x0 = lapelled || L.coat === 'greatcoat' ? 0.062 : 0.05;
    for (let r = 0; r < rows; r++) {
      const y = top - r * 0.0145;
      bars(-x0 * SH, -1, 4, y, (c) => r * 3 + c * 5);
      if (rows > 4 && r < rows - 2) bars(x0 * SH + 0.004, 1, 3, y, (c) => r * 7 + c * 3 + 2);
    }
    if (L.coat === 'greatcoat') b.add(pad(onCoat, disc(0.1, 1.3, 0.028), 8, 0.004, 0.003), PAL.gold, torsoSkin);
  }
  if (L.chain) {
    // The chain of office: gilt links from shoulder to shoulder, down to a badge on the chest.
    const y = (a: number) => 1.47 - (1 - a * a) * 0.17;
    for (let k = 0; k <= 14; k++) {
      const a = k / 7 - 1;
      const x = a * 0.115 * SH;
      b.add(ball(0.0125, x, y(a), onCoat(x, y(a)) - 0.002, 1, 1, 0.55, 6), PAL.gold, torsoSkin);
    }
    b.add(pad(onCoat, disc(0, 1.262, 0.036), 8, 0.006, 0.004), PAL.gold, torsoSkin);
  }
  // An officer's cross strap, right shoulder to left hip.
  if (L.crossStrap) across(1, 1.05, 0.03, PAL.belt);
  if (L.coat === 'whites') {
    for (const y of [1.36, 1.26, 1.16]) for (const s of [-1, 1]) button(s * 0.05, y, 0.01, 0xcfccc0);
    stand(1.49, 1.526, 0.006, PAL.facing);
  }
  if (L.coat === 'blouse') {
    if (L.stripes) {
      // A striped vest: blue bands round a white body.
      for (let y = 1.02; y < 1.43; y += 0.05) band(y, 0.012, PAL.vestBlue, 0.0025);
    } else {
      // A blouse, open at the neck, its collar turned down.
      front({ pts: [[-0.04, 1.53], [0.04, 1.53], [0, 1.425]], colour: L.skin, tag: 3 }, { pts: [[0.04, 1.53], [0.078, 1.49], [0.05, 1.425], [0, 1.4], [0, 1.425]], colour: L.shirt ?? PAL.shirt, both: true, tag: 0 });
      stand(1.494, 1.522, 0.005, L.shirt ?? PAL.shirt, { gap: 0.7 });
    }
  }
  // The coat itself, all that is cut into it done; and its hem turned under, dark inside.
  for (const { tag, geo } of cloth.pieces(welt === undefined ? undefined : (y) => (y < welt ? L.coatDark : undefined))) addAs(tag, geo, coatSkin);
  const low = torso[0]![0];
  if (fine) b.add(wrap(outside(body, (_a, y) => -0.006 - 0.02 * (y > low + 0.01 ? 1 : 0)), [low, low + 0.06], round, true), blend(L.coatDark, 0x000000, 0.45), coatSkin);

  const skirt = L.legs === 'skirt' || L.legs === 'longskirt';
  const sLow = L.hemline ?? (L.legs === 'skirt' ? 0.5 : 0.42);
  const sRx = (L.legs === 'skirt' ? 0.19 : 0.22) * G;
  const sRz = (L.legs === 'skirt' ? 0.14 : 0.165) * G;
  const skirtRings: Ring[] = [];
  if (skirt && long) {
    // Under a long coat only what shows below its hem is drawn, a little inside it.
    if (sLow < hem - 0.02) {
      const c = at(hem + 0.001);
      skirtRings.push([sLow, Math.min(sRx, c.rx * 0.95), Math.min(sRz, c.rz * 0.95), 0, 0.004], [hem + 0.04, c.rx * 0.94, c.rz * 0.94, 0, c.cz]);
    }
  } else if (skirt && waist < 1) {
    // A uniform skirt of another colour than the tunic: only what shows below the tunic's hem, a little inside it.
    const c = at(hem + 0.001);
    skirtRings.push([sLow, sRx, sRz, 0, 0.004], [hem + 0.05, c.rx * 0.95, c.rz * 0.95, 0, c.cz]);
  } else if (skirt) {
    skirtRings.push(
      [sLow, sRx, sRz, 0, 0.004],
      [(sLow + 1.0) / 2, Math.max(sRx, 0.2 * G), Math.max(sRz, 0.15 * G), 0, 0.002],
      [0.93, 0.176 * G, 0.13 * G + B * 0.02, 0, -B * 0.014],
      [1.02, 0.15 * G + B * 0.012, 0.106 * G + B * 0.038, 0, -B * 0.03],
    );
  }
  let onSkirt: ((x: number, y: number) => number) | undefined;
  if (skirtRings.length) {
    const s = skirtSkin(Math.max(0.4, 1 - sLow));
    const under = through(skirtRings.map(([y, rx, rz, , cz]) => [y, rx, rz, rz, cz] as const), 2.3);
    const g = wrap(under, skirtRings.map((r) => r[0]), evenly(18));
    if (L.apron) onSkirt = drape(g, -0.1);
    b.add(g, L.legColour, s);
    b.add(wrap(outside(under, (_a, y) => (y > sLow + 0.01 ? -0.02 : -0.005)), [sLow, sLow + 0.07], evenly(18), true), blend(L.legColour, 0x000000, 0.45), s);
  }
  if (L.apron) {
    // An apron: a skirt of it, a waistband, a bib, lying on the front of whatever is under it.
    const low = skirtRings.length ? sLow + 0.05 : 0.56;
    const w = 0.15 * G;
    const under = (x: number, y: number) => min(onCoat(x, max(y, hem + 0.001)), onSkirt ? onSkirt(x, y) : 0);
    /** Cloth over that front, its edges turned back to it. */
    const sheet = (ys: number[], half: (y: number) => number, out = 0.012) => {
      const cols = 10;
      return skinOver(ys.map((y) => Array.from({ length: cols + 1 }, (_, c): P3 => {
        const x = (c / cols - 0.5) * 2 * half(y);
        return [x, y, under(x, y) - (c === 0 || c === cols ? 0.006 : out)];
      })), false);
    };
    const ys = [low, 0.68, 0.83, 0.95, 1.035].filter((y, i) => i === 0 || y > low + 0.04);
    b.add(sheet(ys, (y) => w * (1.05 + (1.0 - Math.min(1, y)) * 0.12)), PAL.apron, skirtSkin(skirtRings.length ? Math.max(0.4, 1 - sLow) : 0.7));
    b.add(sheet([1.035, 1.1, 1.16, 1.2, 1.255, 1.31, 1.33], () => w * 0.62, 0.0095), PAL.apron, torsoSkin);
    b.add(wrap(outside(body, 0.0095), [1.022, 1.05], round), 0xe2ded2, torsoSkin);
    // The bib's tapes, up to the neck.
    for (const s of [-1, 1]) b.add(ribbon([[0.58 * w, 1.325], [0.5 * w, 1.4], [0.07, 1.47]].map(([x, y]) => ({ p: [s * x!, y!, onCoat(s * x!, y!) - 0.001] as P3, n: [0, 0.2, -1] as P3 })), 0.016, 0.004), 0xe2ded2, torsoSkin);
  }

  // ---------------------------------------------------------------- arms and hands
  const armSeg = fine ? 10 : 6;
  for (const s of [-1, 1] as const) {
    const left = s < 0;
    const arm = left ? 'armL' : 'armR';
    const fore = left ? 'foreL' : 'foreR';
    const handBone = left ? 'handL' : 'handR';
    const armSkin = skinY(b, arm, [{ at: 1.165, half: 0.045, below: fore }]);
    const fat = 1 + (G - 1) * 0.5;
    const X = SHOULDER[0] + ax;
    /** The sleeve: height, radii, and how far out from the shoulder's joint its line is. */
    const sleeve: LimbRing[] = [
      [SHOULDER[1], 0.054, 0.0405 * (0.7 + 0.3 * fat), 0.003, 0],
      [1.375, 0.053 * fat, 0.056 * fat, 0.009, 0],
      [1.285, 0.0505 * fat, 0.055 * fat, 0.014, 0.001],
      [1.2, 0.0465 * fat, 0.051 * fat, 0.017, 0.003],
      [1.14, 0.045 * fat, 0.0495 * fat, 0.018, 0.005],
      [1.02, 0.042, 0.046, 0.021, 0.001],
      [0.925, 0.038, 0.042, 0.022, -0.003],
      [0.905, 0.037, 0.041, 0.022, -0.004],
    ];
    const put = (rings: readonly LimbRing[], colour: number, skin: FigBone | Skin, o: Parameters<typeof limb>[4] = { slope: 0.42 }) => b.add(limb(s * X, SHOULDER[1], rings.map(([y, rx, rz, dx, dz]) => [y, rx, rz, s * (dx ?? 0), dz] as const), armSeg, { z: SHOULDER[2], sq: 2.15, ...o }), colour, skin);
    /** The same sleeve let out by `by`, between two heights: a cuff, a roll, a band. */
    const over = (y0: number, y1: number, by: number): LimbRing[] => {
      const cut = (y: number): LimbRing => {
        let i = 1;
        while (i < sleeve.length - 1 && sleeve[i]![0] > y) i++;
        const [p, q] = [sleeve[i - 1]!, sleeve[i]!];
        const f = (y - p[0]) / (q[0] - p[0]);
        const v = (k: 1 | 2 | 3 | 4) => (p[k] ?? 0) + ((q[k] ?? 0) - (p[k] ?? 0)) * f;
        return [y, v(1) + by, v(2) + by, v(3), v(4)];
      };
      const [t, u] = [cut(y1), cut(y0)];
      return [[t[0], t[1] - by, t[2] - by, t[3], t[4]], t, ...sleeve.filter((r) => r[0] < y1 - 0.004 && r[0] > y0 + 0.004).map((r) => cut(r[0])), u, [u[0], u[1] - by, u[2] - by, u[3], u[4]]];
    };
    const shoulder = { cap: fine ? 4 : 2, slope: 0.42 };
    if (L.rolledSleeves) {
      // Rolled to the elbow: the sleeve ends in the roll, and the arm comes out of it down to the hand.
      put(sleeve.filter((r) => r[0] > 1.13), L.coatColour, armSkin, shoulder);
      put(over(1.085, 1.142, 0.006), L.coatDark, fore);
      put([[1.12, 0.039 * fat, 0.043 * fat, 0.019, 0.004], [1.04, 0.037, 0.041, 0.02, 0.001], [0.95, 0.027, 0.032, 0.022, -0.003], [0.9, 0.0225, 0.0285, 0.022, -0.004]], L.skin, fore);
    } else {
      put(sleeve, L.coatColour, armSkin, { ...shoulder, turnedIn: true });
      if (L.coat === 'greatcoat') put(over(0.905, 0.99, 0.004), L.coatDark, fore);
      // A shirt's cuff shows below a jacket's, and a gauntlet comes up over the sleeve.
      if (lapelled && !woman && fine) put([[0.915, 0.0305, 0.034, 0.022, -0.004], [0.893, 0.0305, 0.034, 0.022, -0.004]], L.polo ?? L.shirt ?? PAL.shirt, fore, { turnedIn: true });
      if (L.goggles) put(over(0.9, 1.0, 0.006), 0x5a4630, fore);
    }
    // The duty man's armband, on the left arm above the elbow.
    if (left && L.armband !== undefined) put(over(1.285, 1.375, 0.0035), L.armband, arm);
    // A hand: the palm towards the thigh, the fingers a little curled, the thumb forward.
    const skinOrGlove = L.goggles ? 0x5a4630 : L.skin;
    // (portrait) Closed, if there is always something in it.
    const [hx, hz, hk] = [s * (X + 0.022), SHOULDER[2] - 0.006, woman ? 0.98 : 1.1];
    const open = handShape(hx, 0.905, hz, s, hk, fine);
    const holds = left ? L.left !== undefined && L.left !== 'boxfile' : L.right !== undefined && L.right !== 'mug';
    for (const g of holds && fine ? closed(open, hx, 0.905, hz, s, hk) : open) b.add(g, skinOrGlove, handBone);
  }

  // ---------------------------------------------------------------- neck and head
  const EA = 1 + ((L.ears ?? 1) - 1) * 0.5;
  const F = L.face ?? 1;
  const hairDrawn = L.cropped ? blend(L.skin, L.hair, 0.6) : L.hair;
  const beard = blend(L.skin, 0x3a3836, 0.34);
  const H: Head = { chin: 1.534, crown: 1.776, z: 0.004, width: F * (woman ? 0.96 : 1), nose: (L.nose ?? 1) * (woman ? 0.85 : 1), jaw: (L.jaw ?? 1) * (woman ? 0.94 : 1), jowl: L.jowl, cheeks: L.cheeks };
  const HK = H.crown - H.chin;
  const neckSkin = skinY(b, 'head', [{ at: 1.535, half: 0.02, below: 'neck' }, { at: 1.49, half: 0.012, below: 'chest' }]);
  b.add(wrap(through([[1.47, 0.056, 0.05, 0.056, 0.012], [1.52, 0.05 * (L.jowl ? 1.1 : 1), 0.047, 0.053, 0.014], [1.6, 0.047, 0.045, 0.055, 0.018]]), [1.47, 1.52, 1.545, 1.6], evenly(fine ? 12 : 6)), L.skin, neckSkin);
  const columns = fine ? FACE_COLUMNS : bothSides([0, angleOf(0.05), angleOf(0.155), angleOf(0.26), 1.3, 1.9, 2.5, PI]);
  const headGeo = wrap(headSurface(H), (fine ? FACE_ROWS : [0, 0.06, 0.2, 0.31, 0.36, 0.41, 0.5, 0.57, 0.67, 0.88]).map((v) => headAt(H, v)), columns);
  /** The face's front, as drawn; and a place on it: x in heads from the middle, y in heads up from the chin. */
  const onFace = drape(headGeo, -0.08);
  const X = (x: number) => x * HK * H.width!;
  const Y = (v: number) => headAt(H, v);
  {
    // The skin's own tones: a ruddy nose and cheeks, a day's beard along the jaw, a little shade in the sockets.
    const p = headGeo.getAttribute('position');
    const col = new Float32Array(p.count * 3);
    const c = new THREE.Color();
    const to = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [abs(p.getX(i)) / (HK * H.width!), (p.getY(i) - H.chin) / HK, p.getZ(i)];
      c.setHex(L.skin, THREE.SRGBColorSpace);
      const forward = z < 0 ? 1 : 0;
      const tone = (hex: number, w: number) => c.lerp(to.setHex(hex, THREE.SRGBColorSpace), w * forward);
      if (L.stubble) c.lerp(to.setHex(beard, THREE.SRGBColorSpace), (1 - ease(0.36, 0.46, y + 0.1 * bell(x - 0.3, 0.1))) * (z < 0.03 ? 1 : 0) * 0.9);
      tone(0xc4503c, (L.cheeks ? 0.34 : 0.1) * bell(x - 0.2, 0.1) * bell(y - 0.43, 0.09));
      tone(0xc4503c, (L.cheeks ? 0.24 : 0.1) * bell(x, 0.06) * bell(y - 0.4, 0.05));
      tone(PAL.skinShade, 0.5 * bell(x - 0.15, 0.07) * bell(y - 0.6, 0.05));
      col.set([c.r, c.g, c.b], i * 3);
    }
    headGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    addAs(3, headGeo, 'head');
  }
  const on = (g: THREE.BufferGeometry, colour: number) => b.add(g, colour, 'head');
  const browColour = L.hair === PAL.hairGrey ? 0x77756f : L.hair === PAL.hairFair ? 0x7a5f36 : L.hair === PAL.hairGinger ? 0x7c3d1c : PAL.hairDark;
  const n = fine ? 5 : 2;
  for (const s of [-1, 1]) {
    // An eye: what shows of it between the lids, the iris under the upper one, the lid's dark edge.
    const ex = FACE.eyeX;
    const open = 0.0205 - 0.003 * max(0, L.brows);
    const almond = (t: number) => 4 * t * (1 - t);
    const along = (t: number, half: number) => s * (ex + (s > 0 ? 1 : -1) * (t - 0.5) * 2 * half);
    on(laid(onFace, (t) => [X(along(t, 0.056)), Y(FACE.eye - open * 0.75 * almond(t)), Y(FACE.eye + open * almond(t) + 0.0005)], n, fine ? 0.0012 : 0.005), 0xd9d0c4);
    on(laid(onFace, (t) => [X(along(t, 0.021)), Y(FACE.eye - open * 0.72 * almond(t) ** 0.5), Y(FACE.eye + open * 0.92)], fine ? 3 : 1, fine ? 0.0019 : 0.0065), PAL.pupil);
    if (fine) on(pad(onFace, (t) => [X(along(t, 0.063)), Y(FACE.eye + open * almond(t) - 0.002), Y(FACE.eye + open * almond(t) + 0.0095)], 4, 0.0024), blend(L.skin, 0x2a1a12, 0.62));
    // A brow, by temperament: raised and mild, or drawn down to the nose.
    const tilt = L.brows * 0.034;
    const lift = max(0, -L.brows) * 0.022;
    on(pad(onFace, (t) => {
      const u = s > 0 ? t : 1 - t;
      const y = FACE.brow + lift + tilt * (u - 0.45) + 0.014 * sin(PI * min(1, u * 1.1)) - 0.012 * u;
      const thick = (woman ? 0.013 : 0.0215) * (1 - 0.55 * u);
      return [X(along(t, 0.092)), Y(y - thick / 2), Y(y + thick / 2)];
    }, fine ? 5 : 2, fine ? 0.0028 : 0.007), browColour);
    on(ear(H, s, EA, fine), L.skin);
  }
  // The mouth: a line with the lower lip under it, up or down at the corners by the same temperament.
  const sour = 0.016 * L.brows - 0.004;
  const lips = (t: number) => FACE.mouth - sour * (2 * t - 1) ** 2;
  if (fine) on(laid(onFace, (t) => [X((t - 0.5) * 0.18), Y(lips(t) - 0.032 * sin(PI * t)), Y(lips(t))], 4, 0.0012), blend(L.skin, 0xa8443a, woman ? 0.6 : 0.34));
  on(laid(onFace, (t) => [X((t - 0.5) * 0.2), Y(lips(t) - 0.0045), Y(lips(t) + 0.0045)], fine ? 4 : 2, fine ? 0.0016 : 0.004), blend(PAL.lip, 0x2a1210, 0.4));
  if (fine) for (const s of [-1, 1]) on(laid(onFace, (t) => [X(s * (0.026 + (t - 0.5) * 0.024)), Y(FACE.noseBase - 0.002), Y(FACE.noseBase + 0.008)], 1, 0.001), blend(L.skin, 0x2a1210, 0.6));
  // A moustache, clipped or grand: a grand one comes round the corners of the mouth.
  if (L.moustache === 1) on(pad(onFace, (t) => [X((t - 0.5) * 0.24), Y(FACE.mouth + 0.014 + 0.016 * (1 - abs(2 * t - 1)) - 0.012 * abs(2 * t - 1)), Y(FACE.noseBase - 0.008 - 0.024 * abs(2 * t - 1) ** 2)], fine ? 6 : 4, 0.004, 0.002), L.hair);
  if (L.moustache === 2) on(pad(onFace, (t) => {
    const u = abs(2 * t - 1);
    return [X((2 * t - 1) * 0.2), Y(FACE.mouth + 0.004 - 0.075 * u * u), Y(FACE.noseBase - 0.004 - 0.075 * u ** 1.7)];
  }, fine ? 10 : 6, 0.007, 0.005), L.hair);
  if (L.glasses) {
    // Spectacles: two rims, the bridge, and the sides back to the ears.
    const [ex, ey] = [X(FACE.eyeX), Y(FACE.eye)];
    const z = min(onFace(ex, ey), onFace(X(0.05), ey)) - 0.008;
    for (const s of [-1, 1]) {
      on(new THREE.TorusGeometry(0.0225, 0.0026, 4, 12).scale(1.08, 0.92, 1).translate(s * ex, ey, z), PAL.ink);
      on(ribbon([{ p: [s * (ex + 0.024), ey + 0.004, z], n: [s, 0, -0.4] }, { p: [s * (0.35 * HK * H.width! + 0.004), ey + 0.004, z + 0.05], n: [s, 0, 0] }, { p: [s * (0.355 * HK * H.width! + 0.004), ey, 0.012], n: [s, 0, 0] }], 0.005, 0.003), PAL.ink);
    }
    on(box(2 * (ex - 0.024) + 0.002, 0.004, 0.004, 0, ey + 0.004, z), PAL.ink);
  }

  // ---------------------------------------------------------------- hair, and hats cut for this head
  const hairAngles = fine ? HAIR_COLUMNS : columns;
  const hairRows = fine ? [0, 0.13, 0.4, 0.7, 1] : [0, 0.45, 1];
  const bareHead = L.hat === 'none';
  const grow = (line: Hair['line'], thick: Hair['thick']) => hairOver(H, { line, thick }, hairAngles, hairRows);
  if (woman) on(grow(SET, L.bun ? (a, v) => 0.7 * setThick(a, v) : setThick), L.hair);
  else if (L.cropped) on(grow(SHORT, () => 0.016), hairDrawn);
  else on(grow(SHORT, bareHead ? (a, v) => 0.03 + 0.055 * ease(0.7, 0.96, v) + 0.014 * cos(a) + 0.012 * sin(a) : shortThick), hairDrawn);
  if (L.bun) on(ball(0.04, 0, Y(0.36), 0.108, 1.05, 0.9, 0.8, 8), L.hair);

  const { turned, tip, peak, brim, ring, sideCap } = hatter(fine, fine ? 16 : 9);
  /** Everything worn on the head goes through here: cut for this head, a cap pushed back turned about its middle. */
  const tiltBack = L.capBack ?? 0;
  const hat = (g: THREE.BufferGeometry, colour: number, opts?: Parameters<typeof b.add>[3]) => b.add(fitted(tiltBack ? tip(g, tiltBack * 0.8) : g, H), colour, 'hat', opts);
  /** The invented badge, a brass lozenge with a teal pip, at the front of a hat `g` outside the head. */
  const badge = (y: number, g: number) => {
    const [, , f, , z] = ring(g);
    for (const [r, out, colour] of [[0.0135, 0.004, PAL.brass], [0.0055, 0.006, PAL.badgePip]] as const) hat(new THREE.CylinderGeometry(r * 0.8, r, 0.004, 4, 1).rotateX(-PI / 2).translate(0, y, z! - f - out + 0.002), colour, { flat: true });
  };
  const goggles = (y: number, z: number) => {
    for (const s of [-1, 1]) {
      hat(ball(0.024, s * 0.031, y, z, 1, 0.8, 0.5, 6), 0x2c2d31);
      hat(ball(0.018, s * 0.031, y, z - 0.007, 1, 0.8, 0.4, 6), 0xa9bcc2);
    }
  };
  if (L.hat === 'sidecap') {
    // A side cap, worn a little to the right and forward.
    const [crown, flap] = sideCap();
    const set = (g: THREE.BufferGeometry) => g.translate(0, -1.66, 0).rotateZ(-0.07).translate(0.003, 1.66, 0);
    hat(set(crown), L.coatColour);
    hat(set(flap), L.coatDark);
    const [, , f] = ring(0);
    for (const [r, out, colour] of [[0.0125, 0.021, PAL.brass], [0.005, 0.0225, PAL.badgePip]] as const) hat(set(new THREE.CylinderGeometry(r * 0.8, r, 0.004, 4, 1).rotateX(-PI / 2).translate(0, 1.671, -f - out)), colour, { flat: true });
  } else if (L.hat === 'peaked') {
    // A peaked cap: coloured band, a wide crown rising at the front, a black peak.
    hat(turned([[1.65, 0.0115], [1.706, 0.0122]], { closed: false }), L.band ?? PAL.red);
    const crown = turned(fine ? [[1.688, 0.0125], [1.708, 0.036, 0, 0.034], [1.72, 0.045, 0, 0.041], [1.729, 0.037, 0, 0.032], [1.736, -0.012, 0, -0.014]] : [[1.688, 0.0125], [1.716, 0.044, 0, 0.04], [1.731, 0.028, 0, 0.024]]);
    hat(crown.translate(0, -1.69, 0).rotateX(0.13).translate(0, 1.69, 0), L.crown ?? L.coatColour);
    // The Marshal's peak is worked in gold.
    const grand = L.coat === 'greatcoat' && L.ribbons !== undefined;
    if (grand) hat(peak(1.654, 0.05, 0.026, 0.0135, 1.05), PAL.gold);
    hat(peak(grand ? 1.6575 : 1.654, grand ? 0.034 : 0.05, grand ? 0.019 : 0.026, 0.0135, 1.05), 0x141416);
    const [, half, f, , z] = ring(0.0135);
    hat(ribbon(Array.from({ length: 7 }, (_, i) => (i / 6 - 0.5) * 2).map((a) => ({ p: [sin(a) * half, 1.6575, z! - cos(a) * f] as P3, n: [sin(a), 0, -cos(a)] as P3 })), 0.007, 0.003), PAL.gold);
    badge(1.674, 0.012);
  } else if (L.hat === 'flat') {
    hat(turned([[1.64, 0.011], [1.655, 0.017, 0, 0.019], [1.676, 0.019, -0.005, 0.025], [1.695, 0.007, -0.009, 0.014], [1.706, -0.022, -0.009, -0.014]]), PAL.flatCap);
    hat(peak(1.65, 0.044, 0.016, 0.015, 0.95), 0x40382e);
  } else if (L.hat === 'toque') {
    // A cook's white cap: tall enough to tell him by, not a French chef's.
    hat(turned([[1.645, 0.011], [1.685, 0.012]], { closed: false }), 0xe6e3d8);
    hat(turned([[1.684, 0.011], [1.72, 0.018], [1.755, 0.024], [1.772, 0.016], [1.782, -0.03]]), PAL.whites);
  } else if (L.hat === 'scarf') {
    // A headscarf over her hair, its ends round the jaw to a knot under the chin.
    const scarf = L.band ?? 0xb4553d;
    b.add(hairOver(H, { line: SCARF, thick: (a, v) => 0.066 + setThick(a, v) }, hairAngles, hairRows), scarf, 'head');
    for (const s of [-1, 1]) {
      const end = (pts: readonly { p: P3; n: P3 }[], w: number, t: number) => b.add(fitted(ribbon(pts, w, t), H), scarf, 'head');
      end([{ p: [s * 0.075, 1.512, 0.0], n: [s, 0, -0.2] }, { p: [s * 0.066, 1.488, -0.04], n: [s * 0.8, -0.5, -0.5] }, { p: [s * 0.034, 1.463, -0.07], n: [s * 0.3, -0.6, -0.7] }, { p: [0, 1.455, -0.082], n: [0, -0.4, -0.9] }], 0.034, 0.006);
      end([{ p: [s * 0.004, 1.456, -0.086], n: [0, 0.1, -1] }, { p: [s * 0.02, 1.43, -0.1], n: [0, 0.2, -1] }, { p: [s * 0.03, 1.4, -0.112], n: [0, 0.2, -1] }], 0.026, 0.004);
    }
    b.add(fitted(ball(0.013, 0, 1.456, -0.09, 1.2, 0.9, 0.9, 6), H), scarf, 'head');
  } else if (L.hat === 'helmet') {
    // A despatch rider's black padded helmet: ridges over the dome, ear pieces, the goggles on its brow.
    hat(turned([[1.625, 0.014], [1.66, 0.017], [1.695, 0.008], [1.718, -0.018], [1.728, -0.05]]), 0x24211f);
    for (const x of [-0.034, 0, 0.034]) {
      hat(ribbon(Array.from({ length: 5 }, (_, i) => (i / 4 - 0.5) * 2.4).map((a) => ({ p: [x * (0.75 + 0.25 * cos(a)), 1.66 + 0.066 * cos(a) - abs(x) * 0.3, 0.002 + sin(a) * 0.107] as P3, n: [0, cos(a), sin(a)] as P3 })), 0.018, 0.006), 0x34302c);
    }
    for (const s of [-1, 1]) hat(limb(s * 0.0855, 1.62, [[1.63, 0.01, 0.03], [1.585, 0.01, 0.029], [1.555, 0.007, 0.018]], 8, { cap: 2, foot: 1, sq: 2.8, z: 0.012 }), 0x24211f);
    goggles(1.668, -0.113);
    hat(turned([[1.659, 0.0195], [1.677, 0.0195]], { closed: false }), PAL.leather);
  } else if (L.hat === 'trilby') {
    // A trilby: a pinched crown, a dark band, the brim turned down at the front.
    const felt = 0x55544c;
    hat(turned([[1.655, 0.0125], [1.68, 0.012]], { closed: false }), 0x24221f);
    const crown = turned([[1.678, 0.0125], [1.712, 0.009, 0, 0.008], [1.744, 0, 0.002, 0.003], [1.757, -0.013, 0.003, -0.007], [1.75, -0.038, 0.003, -0.02]]);
    pinch(crown);
    hat(crown, felt);
    hat(brim(1.656, 0.052, 0.0125), felt);
  } else if (L.hat === 'felt') {
    // A woman's small felt hat with a narrow brim, on her set hair.
    const felt = L.band ?? L.coatDark;
    hat(turned([[1.668, 0.022], [1.69, 0.02], [1.72, 0.01], [1.742, -0.012], [1.75, -0.04]]), felt);
    hat(turned([[1.67, 0.0232], [1.684, 0.0222]], { closed: false }), blend(felt, 0x000000, 0.4));
    hat(brim(1.668, 0.026, 0.022, 0.009), felt);
  } else if (L.hat === 'beret') {
    // A servicewoman's beret: a narrow band, a soft round crown pulled down to her right, the badge at the front.
    const cloth = L.crown ?? L.coatDark;
    hat(turned([[1.655, 0.017], [1.676, 0.019]], { closed: false }), blend(cloth, 0x000000, 0.25));
    const crown = turned([[1.674, 0.018], [1.69, 0.042, 0.002, 0.032], [1.708, 0.042, 0.004, 0.032], [1.721, 0.016, 0.006, 0.01], [1.726, -0.03, 0.006, -0.03]]);
    hat(crown.translate(0, -1.675, 0).rotateZ(-0.2).translate(0.006, 1.677, 0), cloth);
    badge(1.667, 0.018);
  } else if (L.hat === 'bescap') {
    // A sailor's round cap: black band, the white summer top, two ribbons down the back.
    hat(turned([[1.65, 0.0115], [1.684, 0.0125]], { closed: false }), 0x121316);
    hat(turned([[1.682, 0.0125], [1.7, 0.036], [1.71, 0.042], [1.719, 0.036], [1.724, -0.02]]), PAL.whites);
    const [, , , back, z] = ring(0.0125);
    for (const s of [-1, 1]) hat(ribbon([{ p: [s * 0.012, 1.665, z! + back], n: [0, 0, 1] }, { p: [s * 0.018, 1.6, z! + back + 0.006], n: [0, 0, 1] }, { p: [s * 0.026, 1.52, z! + back + 0.002], n: [0, 0, 1] }], 0.02, 0.003), 0x121316);
    badge(1.667, 0.012);
  } else if (L.hat === 'skipcap') {
    // A fisherman's soft peaked cap.
    hat(turned([[1.648, 0.0115], [1.672, 0.013]], { closed: false }), blend(PAL.jersey, 0x000000, 0.3));
    hat(turned([[1.67, 0.013], [1.69, 0.024, 0, 0.022], [1.705, 0.02, 0.002, 0.018], [1.717, -0.008, 0.003, -0.01]]), PAL.jersey);
    hat(peak(1.653, 0.045, 0.02, 0.013, 0.95), 0x141416);
  }

  // ---------------------------------------------------------------- kit
  if (L.rifle) {
    // A rifle slung muzzle up behind the right shoulder; its sling comes over the shoulder, down the chest on the cloth and
    // round under the arm to the butt.
    const back = at(1.3).cz + at(1.3).rz + 0.028;
    const slung = (g: THREE.BufferGeometry) => g.rotateZ(-0.05).translate(0.15 * SH, 1.47, back);
    for (const { geo, wood } of rifle(fine)) b.add(slung(geo), wood ? PAL.rifleWood : PAL.rifleSteel, 'chest');
    // The curved magazine of a rifle of the 1960s, not a wartime one.
    b.add(slung(place(box(0.026, 0.05, 0.085), 0, -0.24, 0.068, 0.15)), PAL.rifleSteel, 'chest', { flat: true });
    if (fine) b.add(slung(place(box(0.026, 0.05, 0.07), 0, -0.2, 0.135, 0.55)), PAL.rifleSteel, 'chest', { flat: true });
    const place3 = (a: number, y: number): { p: P3; n: P3 } => {
      const [p, q] = [outside(body, fine ? 0.0015 : 0.005)(a, y), body(a, y)];
      const l = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) || 1;
      return { p, n: [(p[0] - q[0]) / l, (p[1] - q[1]) / l, (p[2] - q[2]) / l] };
    };
    const x = 0.135 * SH;
    const run: { p: P3; n: P3 }[] = [{ p: [0.146 * SH, 1.42, back - 0.004], n: [0, 0.3, 1] }, { p: [x, 1.475, back * 0.62], n: [0, 0.7, 0.7] }, { p: [x, 1.4885, 0.01], n: [0.2, 0.98, 0] }];
    for (const [a, y] of fine ? [[0.98, 1.468], [0.86, 1.43], [0.84, 1.38], [0.87, 1.3], [0.95, 1.22], [1.1, 1.15], [1.4, 1.09], [1.8, 1.04], [2.2, 1.0]] as const : [[0.95, 1.468], [0.85, 1.4], [0.87, 1.31], [0.95, 1.2], [1.15, 1.12], [1.55, 1.06], [2.1, 1.0]] as const) run.push(place3(a, y));
    run.push({ p: [0.125 * SH, 0.97, back + 0.01], n: [0, -0.3, 1] });
    b.add(ribbon(run, 0.032, 0.005), PAL.belt, torsoSkin);
  }
  if (L.roll) {
    // His greatcoat in a roll across the body, over the left shoulder and round the right hip, the ends strapped.
    const r = 0.04;
    const top: [number, number] = [-0.125 * SH, 1.495];
    const low: [number, number] = [0.165 * G, 1.0];
    const half = Math.hypot(low[0] - top[0], low[1] - top[1]) / 2;
    const c = at(1.25);
    const g = hoop(half + r * 0.85, c.rz + r * 0.9, r, 2.7, 22);
    g.rotateX(Math.PI / 2);
    g.rotateZ(Math.atan2(low[1] - top[1], low[0] - top[0]));
    const mx = (top[0] + low[0]) / 2;
    const my = (top[1] + low[1]) / 2;
    g.translate(mx, my, c.cz);
    const ux = (low[0] - top[0]) / (2 * half);
    const uy = (low[1] - top[1]) / (2 * half);
    // Two straps round it, front and back.
    b.add(g, 0x80745c, torsoSkin);
    for (const along of [-1, 1]) for (const face of [-1, 1]) {
      const strap = new THREE.CylinderGeometry(r + 0.003, r + 0.003, 0.034, 6, 1, true).rotateZ(Math.atan2(uy, ux) - PI / 2);
      b.add(strap.translate(mx + along * ux * half * 0.42, my + along * uy * half * 0.42, c.cz + face * (c.rz + r * 0.9) * 0.965), PAL.belt, torsoSkin);
    }
    b.add(place(box(0.1, 0.03, 0.1), low[0] + 0.005, low[1] + 0.03, c.cz, 0, 0, 0.5), PAL.belt, 'pelvis', { flat: true });
  }
  /** A flat case at the left hip, its corners rounded, the flap over its top third. */
  const caseAt = (x: number, y: number, thick: number, tall: number, wide: number, colour: number, flap: number, z: number) => {
    const set = (g: THREE.BufferGeometry) => g.rotateZ(0.05).translate(x, y, z);
    const body = (t: number, up: number, down: number, w: number): LimbRing[] => [[up + 0.004, t * 0.6, w * 0.96], [up, t, w], [down, t, w], [down - 0.004, t * 0.6, w * 0.96]];
    b.add(set(limb(0, 0, body(thick / 2, tall / 2, -tall / 2, wide / 2), 8, { sq: 6, cap: 1, foot: 1 })), colour, 'pelvis');
    b.add(set(limb(0, 0, body(thick / 2 + 0.002, tall / 2 + 0.002, tall * 0.12, wide / 2 + 0.002), 8, { sq: 6, cap: 1, foot: 1 })), flap, 'pelvis');
  };
  if (L.mapCase) {
    // An officer's (or a sergeant's) flat leather map case at the left hip, its thin strap over the right shoulder.
    caseAt(-0.202 * G, 0.92, 0.03, 0.22, 0.2, PAL.leather, PAL.leatherDark, -0.01);
    across(1, 1.0, 0.016, PAL.leatherDark, { out: L.rifle ? 0.0025 : 0.001 });
  }
  if (L.headphones) {
    // Headphones round his neck: two black cups on the collarbones and the band behind.
    for (const s of [-1, 1]) b.add(place(post(0.032, 0.032, 0, 0.022, 0, 0, 8), s * 0.065, 1.47, onCoat(0.065, 1.46) - 0.012, Math.PI / 2 - 0.3, 0, 0), 0x1a1b1e, 'chest');
    b.add(tube('y', [[1.5, 0.078, 0.078, 0, 0.012], [1.51, 0.078, 0.078, 0, 0.012]], { seg: 8, open: 'both' }), 0x2a2b2e, 'neck');
  }
  if (L.instrument === 'sidedrum') {
    // A side drum slung at the left thigh, white with red hoops; a stick in each hand.
    const d = place(post(0.17, 0.17, -0.065, 0.065, 0, 0, 12), -0.1, 0.84, -0.2, 0.25, 0, 0.12);
    b.add(d, PAL.red, 'pelvis', { paint: (_x, _y, _z, _nx, ny) => (Math.abs(ny) > 0.7 ? PAL.drumShell : undefined) });
    across(1, 1.02, 0.03, PAL.whites);
    const [gx, gy, gz] = GRIP;
    b.add(post(0.007, 0.006, gy - 0.02, gy + 0.3, gx, gz - 0.02, 5), PAL.woodPale, 'propR');
    b.add(post(0.007, 0.006, gy - 0.02, gy + 0.3, -gx, gz - 0.02, 5), PAL.woodPale, 'propL');
  } else if (L.instrument === 'bassdrum') {
    // A bass drum on his chest: a broad white face, red hoops, a beater in the right hand.
    const k = L.drum ?? 1;
    const d = place(post(0.23 * k, 0.23 * k, -0.1 * k, 0.1 * k, 0, 0, 14), 0, 1.06 - (k - 1) * 0.12, frontZ(1.12) - 0.12 * k, 0, 0, Math.PI / 2);
    b.add(d, PAL.red, 'chest', { paint: (_x, _y, _z, nx) => (Math.abs(nx) > 0.7 ? PAL.drumShell : undefined) });
    const [gx, gy, gz] = GRIP;
    b.add(post(0.009, 0.008, gy - 0.02, gy + 0.3, gx, gz - 0.02, 5), PAL.woodPale, 'propR');
    b.add(ball(0.035, gx, gy + 0.31, gz - 0.02, 1, 1, 1, 6), PAL.cream, 'propR');
  } else if (L.instrument === 'cornet') {
    // A brass cornet, mouthpiece at the hand, bell forward.
    const [gx, gy, gz] = GRIP;
    b.add(place(post(0.012, 0.012, 0, 0.18, 0, 0, 6), gx, gy, gz - 0.02, -Math.PI / 2, 0, 0), PAL.brassBand, 'propR');
    b.add(box(0.04, 0.05, 0.12, gx, gy - 0.04, gz - 0.1), PAL.brassBand, 'propR', { flat: true });
    b.add(place(new THREE.ConeGeometry(0.05, 0.12, 10, 1, true), gx, gy, gz - 0.24, Math.PI / 2, 0, 0), PAL.brassBand, 'propR');
  } else if (L.instrument === 'tuba') {
    // A tuba held before the chest: the coiled body, and the bell up over the left shoulder (it shows from the air).
    const z = frontZ(1.15) - 0.17;
    b.add(post(0.12, 0.12, 0.92, 1.24, 0.02, z, 12), PAL.brassBand, 'chest');
    b.add(place(new THREE.TorusGeometry(0.12, 0.035, 6, 12), 0.02, 1.0, z, 0, Math.PI / 2, 0), PAL.brassBand, 'chest');
    b.add(post(0.05, 0.08, 1.24, 1.5, -0.1, z + 0.03, 10), PAL.brassBand, 'chest');
    b.add(post(0.09, 0.21, 1.5, 1.66, -0.12, z + 0.03, 14), PAL.brassBand, 'chest');
  } else if (L.instrument === 'mace') {
    // The bandmaster's mace: a black staff with a silver ferrule and a gilt head.
    const [gx, gy, gz] = GRIP;
    b.add(post(0.013, 0.013, gy - 0.55, gy + 0.55, gx, gz - 0.02, 6), 0x1a1a1c, 'propR');
    b.add(ball(0.055, gx, gy + 0.6, gz - 0.02, 1, 1.2, 1, 8), PAL.brassBand, 'propR');
    b.add(post(0.017, 0.013, gy - 0.6, gy - 0.55, gx, gz - 0.02, 6), 0xc8c8cc, 'propR');
  }
  if (L.pipe) {
    // A briar pipe in the corner of his mouth.
    const [px, py] = [X(0.06), Y(FACE.mouth)];
    const pz = onFace(px, py);
    b.add(place(post(0.0042, 0.0035, 0, 0.066, 0, 0, 5), px, py, pz + 0.006, -PI / 2 - 0.25, 0, 0), 0x2a1d14, 'head');
    b.add(post(0.0125, 0.0145, py - 0.03, py + 0.012, px, pz - 0.062, 8), 0x3e2a1a, 'head', { paint: (_x, _y, _z, _nx, ny) => (ny > 0.8 ? 0x14100d : undefined) });
  }
  if (L.satchel) {
    // The despatch case on its strap: where the dispatch goes.
    caseAt(-0.212 * G, 0.94, 0.09, 0.2, 0.26, 0x6b4a2c, 0x5a3d24, 0.02);
    across(1, 1.02, 0.028, 0x5a3d24);
  }
  if (L.right === 'mug') {
    // An enamel mug, white with a blue rim, tea in it.
    const [gx, gy, gz] = GRIP;
    b.add(post(0.04, 0.044, gy - 0.045, gy + 0.045, gx, gz - 0.05, 10), PAL.enamel, 'propR', { paint: (_x, y, _z, _nx, ny) => (ny > 0.9 ? PAL.tea : y > gy + 0.032 ? PAL.enamelRim : undefined) });
    b.add(new THREE.TorusGeometry(0.026, 0.007, 4, 8, Math.PI).rotateZ(-Math.PI / 2).rotateY(-Math.PI / 2).translate(gx, gy, gz - 0.006), PAL.enamel, 'propR');
  } else if (L.right === 'towel') {
    // A tea towel, gripped by a corner.
    const [gx, gy, gz] = GRIP;
    const g = new THREE.PlaneGeometry(0.3, 0.46, 6, 23);
    const p = g.getAttribute('position');
    // Cloth hanging from a corner: soft folds that open towards the free edge, and a curl at the hem.
    for (let i = 0; i < p.count; i++) {
      const down = (0.23 - p.getY(i)) / 0.46;
      p.setZ(i, Math.sin(p.getX(i) * 31 + down * 2) * 0.012 * (0.4 + down) + Math.sin(down * 5.5) * 0.02 + (down > 0.9 ? (down - 0.9) * 0.4 : 0));
      p.setX(i, p.getX(i) * (0.75 + 0.3 * down));
    }
    g.computeVertexNormals();
    const back = flip(g.clone());
    for (const side of [g, back]) b.add(place(side, gx + 0.02, gy - 0.2, gz - 0.02, 0, Math.PI / 2 + 0.25, 0), 0xf3f0e6, 'propR', { paint: (_x, y) => (y < gy - 0.33 && y > gy - 0.375 ? PAL.red : undefined) });
  } else if (L.right === 'flask') {
    // A tin flask, dented, with a cup for a lid.
    const [gx, gy, gz] = GRIP;
    b.add(post(0.036, 0.036, gy - 0.1, gy + 0.05, gx, gz - 0.04, 10), 0x8f948f, 'propR');
    b.add(post(0.04, 0.038, gy + 0.05, gy + 0.1, gx, gz - 0.04, 10), 0x5b5f5a, 'propR');
  } else if (L.right === 'net') {
    // A shrimp net on a pole, held upright: the pole, its iron ring, and the bag of netting hanging from it.
    const [gx, gy, gz] = GRIP;
    b.add(post(0.014, 0.012, gy - 0.5, gy + 0.95, gx, gz - 0.02, 6), PAL.rifleWood, 'propR');
    b.add(place(new THREE.TorusGeometry(0.13, 0.008, 4, 14), gx, gy + 1.03, gz - 0.02, Math.PI / 2, 0, 0.35), PAL.steel, 'propR');
    b.add(place(new THREE.ConeGeometry(0.125, 0.3, 10, 1, true), gx + 0.04, gy + 0.88, gz - 0.02, Math.PI, 0, 0.35), 0xc9c4a8, 'propR');
  } else if (L.right === 'teapot') {
    // A brown teapot, held by its handle: body, lid, spout.
    const [gx, gy, gz] = GRIP;
    b.add(ball(0.08, gx, gy - 0.1, gz - 0.02, 1, 0.8, 1, 10), 0x5a3420, 'propR');
    b.add(ball(0.03, gx, gy - 0.03, gz - 0.02, 1, 0.5, 1, 8), 0x5a3420, 'propR');
    b.add(post(0.012, 0.018, gy - 0.12, gy - 0.04, gx, gz - 0.12, 6), 0x5a3420, 'propR');
  } else if (L.right === 'ladle') {
    const [gx, gy, gz] = GRIP;
    b.add(post(0.008, 0.008, gy - 0.4, gy + 0.05, gx, gz - 0.015, 5), PAL.steel, 'propR');
    b.add(ball(0.045, gx, gy - 0.41, gz - 0.035, 1, 0.6, 1, 8), PAL.steel, 'propR');
  }
  if (L.left === 'clipboard') {
    // A clipboard: board, a sheet, the clip.
    const [gx, gy, gz] = GRIP;
    const x = -gx - 0.012;
    b.add(box(0.012, 0.33, 0.235, x, gy - 0.07, gz - 0.01), 0x6d5334, 'propL', { flat: true });
    b.add(box(0.006, 0.29, 0.205, x - 0.008, gy - 0.085, gz - 0.01), PAL.paper, 'propL', { flat: true });
    b.add(box(0.012, 0.03, 0.09, x - 0.01, gy + 0.075, gz - 0.01), PAL.steel, 'propL', { flat: true });
    for (let i = 0; i < 5; i++) b.add(box(0.003, 0.006, 0.15, x - 0.012, gy + 0.02 - i * 0.04, gz - 0.01), PAL.ink, 'propL', { flat: true });
  } else if (L.left === 'binoculars') {
    // Field glasses: two barrels and a bridge, along the line of the hand.
    const [gx, gy, gz] = GRIP;
    const x = -gx - 0.01;
    for (const dx of [-0.035, 0.035]) b.add(place(post(0.024, 0.02, -0.07, 0.07, 0, 0, 8), x + dx, gy, gz - 0.03, Math.PI / 2, 0, 0), 0x22252a, 'propL');
    b.add(box(0.05, 0.02, 0.05, x, gy, gz - 0.03), 0x3a3d42, 'propL', { flat: true });
  } else if (L.left === 'camera') {
    // A box camera on its strap: a black box, a lens, a finder on top.
    const [gx, gy, gz] = GRIP;
    const x = -gx - 0.01;
    b.add(box(0.11, 0.12, 0.16, x, gy + 0.02, gz - 0.05), 0x1e1f22, 'propL', { flat: true });
    b.add(place(post(0.03, 0.03, 0, 0.04, 0, 0, 10), x, gy + 0.02, gz - 0.13, Math.PI / 2, 0, 0), 0x6a6e75, 'propL');
    b.add(box(0.04, 0.03, 0.05, x, gy + 0.095, gz - 0.06), 0x3a3d42, 'propL', { flat: true });
  } else if (L.left === 'suitcase') {
    // One suitcase, brown, strapped, by its handle at her side.
    const [gx, gy, gz] = GRIP;
    const x = -gx - 0.02;
    b.add(box(0.13, 0.36, 0.5, x, gy - 0.22, gz - 0.02), 0x6b4a2a, 'propL', { flat: true });
    b.add(box(0.135, 0.03, 0.51, x, gy - 0.12, gz - 0.02), 0x3d2a18, 'propL', { flat: true });
    b.add(box(0.03, 0.03, 0.1, x, gy + 0.0, gz - 0.02), 0x3d2a18, 'propL', { flat: true });
  } else if (L.left === 'basket') {
    // A wicker shopping basket on her arm's end, a loaf in it.
    const [gx, gy, gz] = GRIP;
    const x = -gx - 0.02;
    b.add(box(0.2, 0.15, 0.3, x - 0.04, gy - 0.2, gz - 0.02), PAL.withy, 'propL', { flat: true });
    b.add(place(new THREE.TorusGeometry(0.12, 0.008, 4, 10, Math.PI), x - 0.04, gy - 0.125, gz - 0.02, 0, Math.PI / 2, 0), PAL.withy, 'propL');
    b.add(ball(0.06, x - 0.04, gy - 0.115, gz + 0.05, 1, 0.6, 1.5, 6), PAL.crust, 'propL');
  } else if (L.left === 'boxfile') {
    // (castlefolk) A box file, held flat before him on the left hand: the board, the lid, a label on its end.
    const [gx, gy, gz] = GRIP;
    const x = -gx + 0.1;
    b.add(box(0.27, 0.075, 0.35, x, gy + 0.05, gz - 0.06), 0xa89a7a, 'propL', { flat: true });
    b.add(box(0.28, 0.012, 0.36, x, gy + 0.094, gz - 0.06), 0x77705a, 'propL', { flat: true });
    b.add(box(0.21, 0.008, 0.29, x, gy + 0.104, gz - 0.06), PAL.paper, 'propL', { flat: true });
    for (let i = 0; i < 5; i++) b.add(box(0.16, 0.003, 0.012, x, gy + 0.109, gz - 0.15 + i * 0.045), PAL.ink, 'propL', { flat: true });
  } else if (L.left === 'handset') {
    // (castlefolk) A field telephone's handset: the grip, an earpiece and a mouthpiece turned to the face.
    const [gx, gy, gz] = GRIP;
    b.add(box(0.03, 0.2, 0.035, -gx, gy, gz - 0.01), 0x1d1d1f, 'propL', { flat: true });
    for (const sd of [-1, 1]) b.add(place(post(0.028, 0.024, 0, 0.04, 0, 0, 8), -gx + 0.012, gy + sd * 0.09, gz - 0.01, 0, 0, -Math.PI / 2), 0x1d1d1f, 'propL');
  } else if (L.left === 'newspaper') {
    // A newspaper, open: two pages meeting in a shallow fold, held up between the hands.
    const [gx, gy, gz] = GRIP;
    for (const s of [0, 1]) {
      const page = new THREE.BoxGeometry(0.25, 0.38, 0.006, 1, 16, 1);
      place(page, 0.125, 0, 0, 0, s ? -0.22 : 0.22, 0);
      if (s) place(page, 0.245, 0, -0.027);
      b.add(place(page, -gx - 0.02, gy + 0.02, gz - 0.02), PAL.newsprint, 'propL', {
        flat: true,
        // Lines of print, a masthead, margins.
        paint: (_x, y, _z, _nx, _ny, nz) => {
          if (Math.abs(nz) < 0.8) return undefined;
          const row = Math.floor((y - (gy + 0.02) + 0.19) / (0.38 / 16));
          return row >= 13 && row < 15 ? PAL.ink : row < 12 && row > 0 && row % 2 === 1 ? 0x8d8a80 : undefined;
        },
      });
    }
  }
  return b.build();
}

// ------------------------------------------------------------------ animation

export interface FigurePose {
  anim: string;
  /** Walk cycle (rad). */
  phase: number;
  moving: boolean;
  running: boolean;
  time: number;
  /** Where the head is turned: right of the body's heading, and above level (rad). */
  headYaw: number;
  headPitch: number;
  /** The mug is in his hand (a soldier at his tea). */
  mug?: boolean;
  /** (castlefolk) So is his box file, or the telephone's handset (the looks that have one; not drawn otherwise). */
  held?: boolean;
  capOff?: boolean;
  /** (sitting2) An umbrella in his left hand: 0 furled at the slope, 1 up over his head; undefined, none. */
  brolly?: number;
  /** (interiors) What his hands are on at his own place (drawing only: tasks.ts). */
  task?: Task | undefined;
}

/** What a person remembers between frames. */
export interface FigureState {
  seed: number;
  anim: string;
  moving: boolean;
  running: boolean;
  /** Seconds since the pose last changed kind: joints ease into the new one. */
  since: number;
  seated: boolean;
  started: boolean;
  q: THREE.Quaternion[];
  lift: THREE.Vector3;
  mug: number;
  cap: number;
  /** (manner) Their own walk, their feet, where they were, and for how long they have gone without going anywhere (s). */
  manner?: Manner;
  feet?: Footwork;
  e: number;
  n: number;
  held: number;
}
/** (manner) Where a person is (metres east and north, height) and the way they go; the way they are drawn facing is left in `yaw`. */
export interface FigureFeet {
  e: number;
  n: number;
  h: number;
  yaw: number;
}
const FEET = { footR: 0, footL: 0, footPlaces: 0 };

export function newFigureState(seed = 0): FigureState {
  const q: THREE.Quaternion[] = [];
  for (let i = 0; i < FIG_RIG.count; i++) q.push(new THREE.Quaternion());
  return { seed, anim: '', moving: false, running: false, since: 9, seated: false, started: false, q, lift: new THREE.Vector3(), mug: 0, cap: 1, e: 0, n: 0, held: 0 };
}

const ARM = ['armL', 'armR'] as const;
const FORE = ['foreL', 'foreR'] as const;
const HAND = ['handL', 'handR'] as const;
const LEG = ['legL', 'legR'] as const;
const SHIN = ['shinL', 'shinR'] as const;
const FOOT = ['footL', 'footR'] as const;
type P = RigPose<FigBone>;
const sgn = (i: number) => (i === 0 ? -1 : 1);
/** Upper arm: raised forward, out to the side, turned inward (rad). */
const arm = (p: P, i: number, raise: number, out = 0.07, twist = 0) => p.rot(ARM[i]!, raise, sgn(i) * twist, sgn(i) * out, 'XZY');
/** Forearm: bent at the elbow; `side` folds it in the plane the arm is held out in (a salute). */
const fore = (p: P, i: number, flex: number, side = 0) => p.rot(FORE[i]!, flex, 0, sgn(i) * side, 'ZXY');
const hand = (p: P, i: number, bend: number, twist = 0, side = 0) => p.rot(HAND[i]!, bend, sgn(i) * twist, sgn(i) * side, 'ZXY');
const leg = (p: P, i: number, swing: number, out = 0.02, turn = 0) => p.rot(LEG[i]!, swing, sgn(i) * turn, sgn(i) * out, 'ZXY');
const shin = (p: P, i: number, bend: number) => p.rot(SHIN[i]!, -bend, 0, 0);
const foot = (p: P, i: number, toesUp: number) => p.rot(FOOT[i]!, toesUp, 0, 0);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const sstep = (a: number, b: number, x: number) => smooth((x - a) / (b - a));

const I = FIG_RIG.index;
const QA = new THREE.Quaternion();
const QB = new THREE.Quaternion();
const EU = new THREE.Euler();
const HAND_CHAIN_R = [I.pelvis, I.spine, I.chest, I.armR, I.foreR, I.handR];
const HAND_CHAIN_L = [I.pelvis, I.spine, I.chest, I.armL, I.foreL, I.handL];

/** Make a held thing keep an orientation of its own (in the person's frame) whatever the arm is doing. */
function holdLevel(p: P, chain: readonly number[], prop: number, rx: number, ry: number, rz: number, order: THREE.EulerOrder = 'YXZ'): void {
  QA.identity();
  for (const i of chain) QA.multiply(p.q[i]!);
  QB.setFromEuler(EU.set(rx, ry, rz, order));
  p.q[prop]!.copy(QA.invert().multiply(QB));
}

/**
 * (interiors) What the hands of somebody standing idle are at, for some seconds at a time: hanging, clasped behind, a thumb
 * in the belt, clasped before, at the back of the neck. `right`, `left`: which are free.
 */
function habit(p: P, t: number, seed: number, right: boolean, left: boolean): void {
  if (!left) return;
  const every = 9 + (seed * 7) % 5;
  const at = t / every + seed * 13;
  const n = Math.floor(at);
  // (Eased out of one and into the next: hanging in between.)
  const into = sstep(0, 0.09, at - n) * (1 - sstep(0.91, 1, at - n));
  const pick = Math.floor(hashOf(n * 7.13 + seed * 91.7) * 5);
  const put = (i: number, raise: number, out: number, twist: number, flex: number, bend: number) => {
    arm(p, i, mix(0.05, raise, into), mix(0.075, out, into), mix(0.15, twist, into));
    fore(p, i, mix(0.2, flex, into));
    hand(p, i, mix(0.12, bend, into));
  };
  if (pick === 1 && right) {
    put(0, -0.34, 0.2, 1.72, 0.82, 0.1);
    put(1, -0.4, 0.2, 1.72, 0.9, 0.1);
    p.rot('chest', 0.02 * into, 0, 0);
  } else if (pick === 2) put(0, -0.34, 0.5, 0.95, 1.2, 0.3);
  else if (pick === 3 && right) {
    put(0, 0.24, 0.1, 0.95, 0.72, 0.15);
    put(1, 0.28, 0.1, 0.95, 0.8, 0.15);
  } else if (pick === 4 && right) {
    // A hand to the back of his neck, and down again.
    const up = bumpy(Math.min(1, Math.max(0, ((at - n) * every - 2) / 3.4)));
    arm(p, 1, mix(0.05, 1.5, up), mix(0.075, 0.75, up), mix(0.15, 0.3, up));
    fore(p, 1, mix(0.2, 2.35, up));
  }
}
const hashOf = (x: number) => {
  const h = Math.sin(x * 127.1 + 11.7) * 43758.5453;
  return h - Math.floor(h);
};

/** Standing: weight on one leg and then the other (held a while, not a pendulum), breathing, arms loose. */
function stand(p: P, t: number, seed: number, stiff: number): void {
  // (interiors) His weight stays where he has put it, then goes over: a plain sine rocked him like a boat.
  const swing = Math.sin(t * 0.42 + seed * 6 + Math.sin(t * 0.13 + seed * 4));
  const sway = (swing / Math.sqrt(0.16 + 0.84 * swing * swing)) * (1 - stiff) * 1.12;
  const breath = Math.sin(t * 1.6 + seed * 3);
  p.move('pelvis', sway * 0.02, -Math.abs(sway) * 0.006, 0);
  p.rot('pelvis', 0, 0, -sway * 0.035);
  p.rot('spine', 0.02 - stiff * 0.02, 0, sway * 0.03);
  p.rot('chest', -0.03 + breath * 0.012 + stiff * 0.07, 0, sway * 0.018);
  for (let i = 0; i < 2; i++) {
    const off = Math.max(0, -sgn(i) * sway);
    leg(p, i, off * 0.1, 0.03 + sway * sgn(i) * 0.02 - stiff * 0.015, 0.1 - stiff * 0.02);
    shin(p, i, off * 0.2);
    foot(p, i, off * 0.1);
    arm(p, i, 0.05 + breath * 0.01 - stiff * 0.08, 0.075 - stiff * 0.04, 0.15);
    fore(p, i, 0.2 - stiff * 0.17);
    hand(p, i, 0.12);
  }
}

/** This rig's leg over the street figure's (hip to ankle), whose walk it takes. */
const LEG_K = (HIP[1] - ANKLE[1]) / (STREET_LEG.link * 2);
/** Thigh and shin, how far each lies back of plumb at rest (rad), and the ankle over the sole beyond the street figure's. */
const THIGH = Math.hypot(HIP[1] - KNEE[1], KNEE[2]);
const CALF = Math.hypot(KNEE[1] - ANKLE[1], ANKLE[2] - KNEE[2]);
const THIGH_BACK = Math.atan2(KNEE[2], HIP[1] - KNEE[1]);
const CALF_BACK = Math.atan2(ANKLE[2] - KNEE[2], KNEE[1] - ANKLE[1]);
const SOLE_MORE = ANKLE[1] - STREET_LEG.ankle * LEG_K;
const UNIFORM = new Set<Coat>(['tunic', 'kitel', 'reefer', 'greatcoat', 'flanelka']);
const WALK = new Float32Array(GAIT_FLOATS);
const STEP: Stepping = { manner: EVEN, scale: 1, running: false, pace: 0, near: true, calm: false };

/**
 * (manner) The street's walk (src/render/gait.ts, each foot kept where it was put by ../../render/footwork.ts) on this
 * rig: the cast walked on two sines, their feet sliding, all of them alike.
 */
function walkOn(p: P, g: ArrayLike<number>, yawR: number, yawL: number, putR: number, putL: number): void {
  const sway = g[G.run]!;
  p.move('pelvis', sway * LEG_K, g[G.rise]! * LEG_K, 0);
  p.rot('spine', -g[G.lean]! * 0.55, -g[G.twist]! * 0.4, g[G.roll]! * 0.5, 'YXZ');
  p.rot('chest', -g[G.lean]! * 0.45, -g[G.twist]! * 0.8, g[G.roll]! * 0.5, 'YXZ');
  for (let i = 0; i < 2; i++) {
    const right = i === 1;
    const [yaw, put] = right ? [yawR, putR] : [yawL, putL];
    // The ankle where the street figure's is, by this rig's own thigh and shin.
    const thigh = g[right ? G.hipR : G.hipL]!;
    const calf = thigh + g[right ? G.kneeR : G.kneeL]!;
    const sole = calf + g[right ? G.footR : G.footL]!;
    const x = STREET_LEG.link * LEG_K * (Math.sin(thigh) + Math.sin(calf)) - SOLE_MORE * Math.sin(sole);
    const y = STREET_LEG.link * LEG_K * (Math.cos(thigh) + Math.cos(calf)) + SOLE_MORE * (1 - Math.cos(sole));
    const d = Math.min(THIGH + CALF - 1e-6, Math.hypot(x, y));
    const h = Math.atan2(x, y) + Math.acos(Math.min(1, (THIGH * THIGH + d * d - CALF * CALF) / (2 * THIGH * d)));
    const k = Math.atan2(x - THIGH * Math.sin(h), y - THIGH * Math.cos(h));
    leg(p, i, h + THIGH_BACK, Math.atan2(sgn(i) * (put - sway) * LEG_K, y + ANKLE[1]), 0);
    shin(p, i, h + THIGH_BACK - k - CALF_BACK);
    // The shoe turned about the plumb line, not about a bent leg's own: that swept it sideways over the ground.
    p.rot(FOOT[i]!, -k - CALF_BACK, -yaw, 0);
    p.nudge(FOOT[i]!, sole);
    arm(p, i, g[right ? G.armR : G.armL]!, 0.08, 0.2);
    fore(p, i, g[right ? G.elbR : G.elbL]!);
    hand(p, i, 0.2);
  }
}

/**
 * Pose a person. Fills `pose` (the caller solves and writes it); `st` carries the easing between poses.
 * Allocation-free. (manner) `feet`: where they are and which way they go, for a walk by the ground they cover; without,
 * a walk by `f.phase`.
 */
export function poseFigure(pose: P, st: FigureState, f: FigurePose, look: FigureLook, dt: number, feet?: FigureFeet): void {
  pose.reset();
  const first = !st.started;
  st.started = true;
  if (f.anim !== st.anim || f.moving !== st.moving || f.running !== st.running) {
    st.anim = f.anim;
    st.moving = f.moving;
    st.running = f.running;
    st.since = first ? 9 : 0;
  }
  st.since += dt;
  const t = f.time;
  const seed = st.seed;
  const since = st.since;
  const anim = f.anim;
  if (anim === 'sit' || anim === 'ponder' || anim === 'draught' || anim === 'fold' || anim === 'guard' || anim === 'roofward') st.seated = true;
  else if (!(anim === 'flail' && !f.moving)) st.seated = false;
  let headYaw = f.headYaw;
  let headPitch = Math.max(-0.5, Math.min(0.7, f.headPitch)) * 0.85;
  let headRoll = 0;
  const rifle = look.rifle === true;

  // (manner) Their legs, if they are going or a foot is not yet home.
  let stepping = f.moving && anim !== 'march' && !st.seated;
  if (feet && !st.seated && anim !== 'march') {
    STEP.manner = (st.manner ??= mannerOf({ key: Math.round(seed * 1e6), look: look.hemline !== undefined ? 1 : UNIFORM.has(look.coat) ? 4 : 0, holds: look.right === 'net' || look.right === 'towel' }));
    STEP.scale = (look.height / REF) * LEG_K;
    STEP.running = f.running;
    STEP.carried = !f.moving;
    STEP.calm = flagMotionReduced();
    STEP.left = seed * 97 % 1 < 0.5;
    const w = (st.feet ??= new Footwork());
    w.room(1, () => seed * 6.28);
    w.next();
    // (Going, but not over the ground: the studio's bench.)
    const on = Math.hypot(feet.e - st.e, feet.n - st.n) > 1e-5;
    st.held = on || !f.moving ? 0 : st.held + dt;
    st.e = feet.e;
    st.n = feet.n;
    stepping = w.step(0, feet.e, feet.n, feet.h, feet.yaw, STEP, dt, WALK, 0);
    feet.yaw = stepped.yaw;
    headYaw += stepped.ahead;
    FEET.footR = stepped.right;
    FEET.footL = stepped.left;
    FEET.footPlaces = stepped.places;
    if (st.held > 0.3) {
      walkInto(WALK, 0, f.phase + Math.PI / 2, f.running ? 2 : 1.35, f.running ? 1 : 0, STEP.manner);
      stepping = true;
    }
  } else if (stepping) walkInto(WALK, 0, f.phase + Math.PI / 2, f.running ? 2 : 1.35, f.running ? 1 : 0, EVEN);
  // ---- the base: sitting, walking, running or standing
  if (st.seated) {
    pose.move('pelvis', 0, -0.375, 0.03);
    pose.rot('spine', -0.04, 0, 0);
    pose.rot('chest', -0.06, 0, 0);
    for (let i = 0; i < 2; i++) {
      leg(pose, i, 1.47, 0.09, 0.02);
      shin(pose, i, 1.5 + Math.sin(t * 0.4 + i) * 0.03);
      foot(pose, i, 0.03);
      arm(pose, i, 0.35, 0.1, 0.3);
      fore(pose, i, 0.95);
    }
  } else if (stepping) {
    if (feet) {
      const [fr, fl] = [footOf(FEET, false), footOf(FEET, true)];
      walkOn(pose, WALK, fr.yaw, fl.yaw, fr.x, fl.x);
    } else walkOn(pose, WALK, 0, 0, 0, 0);
  } else stand(pose, t, seed, anim === 'attention' || anim === 'salute' || anim === 'march' || anim === 'play' ? 1 : 0);

  // ---- what he is doing
  switch (anim) {
    case 'idle':
      if (!f.moving) {
        headYaw += Math.sin(t * 0.37 + seed * 9) * 0.16;
        if (!f.running && !look.instrument) habit(pose, t, seed, !rifle && !f.mug && look.right !== 'net' && look.right !== 'towel', look.left === undefined && f.brolly === undefined);
      }
      break;
    case 'attention':
    case 'play':
      headPitch += 0.05;
      break;
    case 'march': {
      // A parade step: the leg swung straight and high, the free arm across the chest.
      const s = Math.sin(f.phase);
      const c = Math.cos(f.phase);
      pose.move('pelvis', 0, 0.018 * Math.abs(c) - 0.01, 0);
      pose.rot('chest', 0.06, s * 0.07, 0, 'YXZ');
      for (let i = 0; i < 2; i++) {
        const sw = (i === 0 ? 1 : -1) * s;
        leg(pose, i, 0.1 + Math.max(0, sw) * 0.68 - Math.max(0, -sw) * 0.36, 0.015, 0.02);
        shin(pose, i, 0.04 + Math.max(0, -sw) * Math.max(0, (i === 0 ? 1 : -1) * c) * 0.5);
        foot(pose, i, -Math.max(0, sw) * 0.4);
        if (i === 1 && rifle) continue;
        arm(pose, i, Math.max(0, -sw) * 0.5 - Math.max(0, sw) * 0.55, 0.04, 0.2 + Math.max(0, -sw) * 0.8);
        fore(pose, i, 0.06 + Math.max(0, -sw) * 1.3);
        hand(pose, i, 0);
      }
      headPitch += 0.06;
      break;
    }
    case 'salute':
      arm(pose, 1, 0.3, 1.3, 0.1);
      fore(pose, 1, 0.1, 2.5);
      hand(pose, 1, 0, 0, 0.1);
      headPitch += 0.05;
      break;
    case 'sip': {
      const tip = Math.max(0, Math.sin(t * 0.8)) * 0.14;
      arm(pose, 1, 0.9, 0.12, 0.42);
      fore(pose, 1, 2.0 + tip);
      hand(pose, 1, 0.1);
      arm(pose, 0, 0.12, 0.32, 0.9);
      fore(pose, 0, 1.25);
      headPitch += 0.06 + tip * 0.9;
      break;
    }
    case 'outrage': {
      // Both fists at the sky, and off the ground with it.
      const hop = Math.max(0, Math.sin(t * 9));
      pose.move('pelvis', 0, hop * 0.07 - 0.02, 0);
      pose.rot('spine', 0.12, 0, 0);
      pose.rot('chest', 0.1, 0, 0);
      for (let i = 0; i < 2; i++) {
        arm(pose, i, 2.7 + Math.sin(t * 14 + i * 1.7) * 0.28, 0.42, 0);
        fore(pose, i, 0.55 + Math.cos(t * 14 + i) * 0.3);
        hand(pose, i, 1.2);
        shin(pose, i, 0.25 * (1 - hop));
        leg(pose, i, 0.12 * (1 - hop), 0.06);
      }
      headPitch += 0.4;
      break;
    }
    case 'scrub': {
      // Bent over the pump, scrubbing at his chest.
      pose.move('pelvis', 0, -0.05, 0.03);
      pose.rot('spine', -0.42, 0, 0);
      pose.rot('chest', -0.22, 0, 0);
      for (let i = 0; i < 2; i++) {
        leg(pose, i, 0.3, 0.05);
        shin(pose, i, 0.42);
        foot(pose, i, 0.1);
      }
      arm(pose, 1, 0.78, 0.05, 1.05);
      fore(pose, 1, 1.85 + Math.sin(t * 10) * 0.22);
      arm(pose, 0, 0.5, 0.1, 0.6);
      fore(pose, 0, 1.6);
      headPitch -= 0.45;
      break;
    }
    case 'shoo': {
      pose.rot('spine', -0.1, 0, 0);
      arm(pose, 1, 1.5 + Math.sin(t * 16) * 0.5, 0.3, 0);
      fore(pose, 1, 0.55 + Math.cos(t * 16) * 0.4);
      hand(pose, 1, Math.sin(t * 16 + 1) * 0.5);
      arm(pose, 0, 1.1 + Math.cos(t * 15) * 0.45, 0.25, 0);
      fore(pose, 0, 0.65 + Math.sin(t * 15) * 0.3);
      headPitch += 0.25;
      break;
    }
    case 'flail': {
      if (f.moving && f.running) {
        // Running for it, arms anywhere.
        for (let i = 0; i < 2; i++) {
          arm(pose, i, 2.6 + Math.sin(t * 15 + i * 2) * 0.45, 0.5 + Math.cos(t * 11 + i) * 0.2, 0);
          fore(pose, i, 0.5 + Math.cos(t * 13 + i) * 0.35);
        }
        headPitch += 0.25;
      } else if (st.seated) {
        for (let i = 0; i < 2; i++) {
          arm(pose, i, 2.5 + Math.sin(t * 15 + i * 2) * 0.5, 0.5, 0);
          fore(pose, i, 0.5 + Math.cos(t * 14 + i) * 0.4);
        }
        pose.rot('chest', 0.15, 0, Math.sin(t * 7) * 0.08);
        headPitch += 0.35;
      } else {
        // Hit, and keeping his place: ducked, with his arms over his cap.
        pose.rot('spine', -0.22, 0, 0);
        pose.rot('chest', -0.16, 0, 0);
        for (let i = 0; i < 2; i++) {
          arm(pose, i, 2.3 + Math.sin(t * 12 + i) * 0.12, 0.5, 0.4);
          fore(pose, i, 1.75);
          if (!f.moving) shin(pose, i, 0.3);
        }
        headPitch -= 0.3;
      }
      break;
    }
    case 'glass':
      // Binoculars to his eyes, both hands, elbows out.
      pose.rot('spine', 0.04, 0, 0);
      for (let i = 0; i < 2; i++) {
        arm(pose, i, 1.2, 0.25, 0.72);
        fore(pose, i, 2.15);
        hand(pose, i, 0.15);
      }
      break;
    case 'look_up':
      // A hand to shade his eyes.
      pose.rot('spine', 0.07, 0, 0);
      arm(pose, 1, 0.5, 1.2, 0.2);
      fore(pose, 1, 0.25, 2.25);
      hand(pose, 1, 0, 0, 0.3);
      headPitch = 0.55;
      break;
    case 'look_around': {
      const turn = Math.sin(t * 1.3);
      pose.rot('chest', -0.03, -turn * 0.3, 0, 'YXZ');
      for (let i = 0; i < 2; i++) {
        arm(pose, i, 0.1, 0.22, 0.1);
        fore(pose, i, 0.45);
        shin(pose, i, 0.1);
      }
      headYaw = turn * 0.75;
      headPitch = 0.22;
      break;
    }
    case 'carry':
      // A crate held in front at the waist, both hands under it, leaning back a little against its weight.
      pose.rot('spine', -0.08, 0, 0);
      for (let i = 0; i < 2; i++) {
        arm(pose, i, 0.42, 0.2, 0.1);
        fore(pose, i, 1.2, -0.15);
        hand(pose, i, 0.2);
      }
      headPitch -= 0.1;
      break;
    case 'point':
      pose.rot('spine', -0.1, 0, 0);
      arm(pose, 1, 1.45 + Math.sin(t * 8) * 0.07, 0.06, 0);
      fore(pose, 1, 0.08);
      hand(pose, 1, 0);
      if (look.left !== 'clipboard') {
        // The other fist on his hip.
        arm(pose, 0, -0.15, 0.62, -0.3);
        fore(pose, 0, 1.35, 0);
      }
      break;
    case 'throw': {
      // Wound up, and then through.
      const wind = 1 - sstep(0.05, 0.3, since);
      pose.rot('spine', mix(-0.2, 0.1, wind), 0, 0);
      pose.rot('chest', 0, mix(0.4, -0.45, wind), 0, 'YXZ');
      arm(pose, 1, mix(1.05, 3.0, wind), 0.3, 0);
      fore(pose, 1, mix(0.25, 1.5, wind));
      arm(pose, 0, mix(-0.3, 0.9, wind), 0.2, 0);
      leg(pose, 0, 0.3, 0.03);
      shin(pose, 0, 0.25);
      leg(pose, 1, -0.2, 0.03);
      break;
    }
    case 'read':
      arm(pose, 1, 0.62, 0.05, 0.85);
      fore(pose, 1, 1.5 + Math.sin(t * 2.2) * 0.07);
      headPitch -= 0.38;
      break;
    case 'sit':
      if (look.left === 'newspaper') {
        // Behind his paper; now and then a hand goes down for a chip.
        const chip = (t % 7) < 2.2 ? bumpy((t % 7) / 2.2) : 0;
        for (let i = 0; i < 2; i++) {
          arm(pose, i, 0.82, 0.02, 0.12);
          fore(pose, i, 1.05);
        }
        arm(pose, 1, mix(0.82, 1.15, chip), 0.02, mix(0.12, 0.55, chip));
        fore(pose, 1, mix(1.05, 2.15, chip));
        headPitch -= 0.16;
      } else {
        // At his lunch: a spoon going up and down.
        const bite = bumpy(((t + seed) % 3.2) / 3.2);
        arm(pose, 1, mix(0.5, 1.0, bite), 0.08, 0.45);
        fore(pose, 1, mix(1.2, 2.1, bite));
        arm(pose, 0, 0.42, 0.05, 0.5);
        fore(pose, 0, 1.25);
        headPitch -= 0.2 - bite * 0.1;
      }
      break;
    // handoff: (cove) Seated at a board (game/cove.ts): thinking about it, chin on a fist; reaching over it; a hand
    // over what is his to mind; and folding a form small in both hands.
    case 'ponder':
      pose.rot('spine', -0.22, 0, 0);
      arm(pose, 1, 0.5, 0.02, 0.46);
      fore(pose, 1, 2.3 + Math.sin(t * 0.7 + seed * 5) * 0.03);
      arm(pose, 0, 0.5, 0.05, 0.5);
      fore(pose, 0, 1.15);
      headPitch -= 0.26;
      headYaw += Math.sin(t * 0.5 + seed * 7) * 0.09;
      break;
    case 'draught': {
      const over = sstep(0, 0.7, since) * (1 - sstep(2.2, 2.9, since));
      pose.rot('spine', -0.2 - over * 0.16, 0, 0);
      arm(pose, 1, mix(0.6, 1.15, over), 0.02, 0.2);
      fore(pose, 1, mix(1.5, 0.35, over));
      hand(pose, 1, -0.25 * over);
      arm(pose, 0, 0.5, 0.05, 0.5);
      fore(pose, 0, 1.15);
      headPitch -= 0.32;
      break;
    }
    // (secondlook) Seated still, an arm up to the ridge behind the other man: up there.
    case 'roofward':
      pose.rot('spine', 0.06, 0, 0);
      arm(pose, 1, 2.25 + Math.sin(t * 6) * 0.06, 0.12, 0);
      fore(pose, 1, 0.08);
      hand(pose, 1, 0);
      arm(pose, 0, 0.5, 0.05, 0.5);
      fore(pose, 0, 1.15);
      headPitch += 0.12;
      break;
    case 'guard':
      pose.rot('spine', -0.16, 0, 0);
      pose.rot('chest', -0.05, 0.5, 0, 'YXZ');
      arm(pose, 0, 0.7, 0.75, 0);
      fore(pose, 0, 0.3);
      arm(pose, 1, 0.5, 0.05, 0.5);
      fore(pose, 1, 1.15);
      break;
    case 'fold':
      pose.rot('spine', -0.24, 0, 0);
      for (let i = 0; i < 2; i++) {
        arm(pose, i, 0.55 + Math.sin(t * 1.9 + i * 1.6) * 0.05, 0.02, 0.5);
        fore(pose, i, 1.45 + Math.sin(t * 2.7 + i * 2.2) * 0.1);
      }
      headPitch -= 0.42;
      break;
    case 'stir': {
      pose.rot('spine', -0.16, 0, 0);
      arm(pose, 1, 0.95 + Math.cos(t * 3) * 0.1, 0.02 + Math.sin(t * 3) * 0.16, 0.2);
      fore(pose, 1, 0.8 + Math.sin(t * 3) * 0.08);
      arm(pose, 0, 0.45, 0.12, 0.3);
      fore(pose, 0, 0.95);
      headPitch -= 0.28;
      break;
    }
    case 'polish': {
      // (castlefolk) Bent to a gun's breech, the rag going round on it, the other hand on the metal.
      const round = t * 4.6;
      pose.rot('spine', -0.26, 0, 0);
      pose.rot('chest', -0.12, Math.sin(round) * 0.07, 0, 'YXZ');
      arm(pose, 1, 0.95 + Math.cos(round) * 0.16, 0.04, 0.12 + Math.sin(round) * 0.24);
      fore(pose, 1, 0.55 - Math.cos(round) * 0.2);
      hand(pose, 1, -0.3);
      arm(pose, 0, 0.72, 0.1, 0.15);
      fore(pose, 0, 0.5);
      headPitch -= 0.34;
      break;
    }
    case 'file': {
      // (castlefolk) Along a shelf at his eyes' height, box by box, and one eased out and pushed home again.
      const go = (t % 5) / 5;
      const pull = bumpy(Math.max(0, Math.min(1, (go - 0.55) / 0.4)));
      const along = go < 0.55 ? go / 0.55 : 1 - sstep(0.93, 1, go);
      arm(pose, 1, 1.62 - pull * 0.25, mix(0.02, 0.3, along), 0);
      fore(pose, 1, 0.28 + pull * 0.75);
      hand(pose, 1, 0.1);
      pose.rot('chest', 0.04, -0.1 - along * 0.14, 0, 'YXZ');
      headYaw += along * 0.3 - 0.05;
      headPitch += 0.05;
      break;
    }
    case 'wind': {
      // (castlefolk) The telephone's crank, wound at the chest, the handset ready.
      const round = t * 9;
      arm(pose, 1, 0.62 + Math.cos(round) * 0.12, 0.08, 0.22);
      fore(pose, 1, 1.05 + Math.sin(round) * 0.22);
      pose.rot('chest', -0.05, Math.sin(round) * 0.03, 0, 'YXZ');
      arm(pose, 0, 0.35, 0.12, 0.3);
      fore(pose, 0, 1.2);
      headPitch -= 0.22;
      break;
    }
    case 'pour': {
      // (castlefolk) A teapot at the waist, under a tap or over a mug, tipped a little and righted.
      const tip = 0.5 + 0.5 * Math.sin(t * 1.7);
      pose.rot('spine', -0.2, 0, 0);
      arm(pose, 1, 0.5 + tip * 0.14, 0.12, 0.25);
      fore(pose, 1, 0.72 + tip * 0.12);
      hand(pose, 1, 0.1 - tip * 0.35);
      arm(pose, 0, 0.42, 0.1, 0.3);
      fore(pose, 0, 0.9 + tip * 0.08);
      headPitch -= 0.34;
      break;
    }
    case 'phone': {
      // (castlefolk) Listening: the handset at his ear, his weight going from foot to foot, a drum of the fingers.
      arm(pose, 0, 0.53, 0.05, 0.34);
      fore(pose, 0, 2.6, 0.08);
      arm(pose, 1, 0.3, 0.12, 0.7);
      fore(pose, 1, 1.35 + Math.max(0, Math.sin(t * 7)) * 0.06 * (Math.sin(t * 0.8) > 0 ? 1 : 0));
      headYaw += Math.sin(t * 0.55) * 0.35;
      headPitch += 0.12 + Math.sin(t * 0.9) * 0.08;
      headRoll = -0.14;
      break;
    }
    case 'stretch': {
      // The tell: a long stretch, arms up and out, back arched, up on his toes. Then he will turn.
      const up = sstep(0, 0.45, since);
      const twist = Math.sin(since * 2.6) * 0.1 * up;
      pose.move('pelvis', 0, up * 0.03, 0);
      pose.rot('spine', up * 0.12, 0, 0);
      pose.rot('chest', up * 0.2, twist, 0, 'YXZ');
      for (let i = 0; i < 2; i++) {
        arm(pose, i, mix(0.05, 2.75, up), mix(0.07, 0.85, up), 0);
        fore(pose, i, mix(0.2, 0.55, up) - Math.sin(since * 2.2) * 0.12 * up);
        hand(pose, i, 1.0 * up);
        foot(pose, i, -up * 0.3);
        leg(pose, i, 0, 0.04);
        shin(pose, i, 0);
      }
      headPitch += up * 0.3;
      headRoll = twist * 0.8;
      break;
    }
    default:
      break;
  }
  if (f.task && !f.moving) headRoll = taskPose(pose, f.task, t, f);
  if (f.task && !f.moving) headPitch = TASK_LOOKS[f.task];

  // ---- what he has in his hands
  if (rifle && (anim === 'march' || anim === 'attention' || anim === 'idle' || anim === 'salute') && !f.running) {
    // On parade the right hand is on the sling at the chest.
    if (anim !== 'salute') {
      arm(pose, 1, 0.12, 0.1, 0.95);
      fore(pose, 1, 1.75);
      hand(pose, 1, 1.3, 1.4);
    }
  }
  if (f.brolly !== undefined && !look.instrument && !f.running && anim !== 'flail') {
    // (sitting2) The left hand at his belt with the shaft lying back over the shoulder, or before his chest with it up.
    arm(pose, 0, mix(0.32, 0.62, f.brolly), 0.1, mix(0.3, 0.55, f.brolly));
    fore(pose, 0, mix(1.25, 1.62, f.brolly));
    hand(pose, 0, 0.1);
  }
  if (look.instrument && !f.running && (anim === 'march' || anim === 'attention' || anim === 'idle' || anim === 'play')) {
    // The band plays as it marches (and holds its instruments at rest when it does not). Standing to play (File 2's
    // band, 'play'), it keeps the march's time: 112 to the minute (sound/score.ts m2), a stroke a beat.
    const playing = anim === 'march' || anim === 'play';
    const beatPhase = anim === 'play' ? t * Math.PI * (112 / 60) : f.phase;
    const beat = playing ? Math.max(0, Math.sin(beatPhase * 2)) : 0;
    if (look.instrument === 'mace') {
      // Beating time: the mace raised before him, up and down on the beat.
      arm(pose, 1, playing ? 0.75 + beat * 0.35 : 0.1, 0.15, 0.3);
      fore(pose, 1, playing ? 0.9 - beat * 0.3 : 0.3);
      hand(pose, 1, 0.2);
      holdLevel(pose, HAND_CHAIN_R, I.propR, playing ? -0.25 - beat * 0.25 : 0, 0, 0, 'XYZ');
    } else if (look.instrument === 'tuba') {
      for (let i = 0; i < 2; i++) {
        arm(pose, i, 0.55, 0.18, 0.45);
        fore(pose, i, 1.35);
        hand(pose, i, 0.3 + (i === 1 && playing ? beat * 0.25 : 0));
      }
      if (playing) headPitch -= 0.08;
    } else if (look.instrument === 'sidedrum') {
      for (let i = 0; i < 2; i++) {
        const b2 = playing ? Math.max(0, Math.sin(beatPhase * 2 + i * Math.PI)) : 0;
        arm(pose, i, 0.5, 0.12, 0.55);
        fore(pose, i, 1.15 + b2 * 0.45);
        hand(pose, i, 0.5);
      }
    } else if (look.instrument === 'bassdrum') {
      arm(pose, 0, 0.6, 0.25, 0.5);
      fore(pose, 0, 1.2);
      arm(pose, 1, 0.55 + beat * 0.35, 0.4, 0.2);
      fore(pose, 1, 0.9 + beat * 0.3);
      hand(pose, 1, 0.4);
    } else if (playing) {
      // The cornet to his lips.
      arm(pose, 1, 0.95, 0.12, 0.42);
      fore(pose, 1, 2.0);
      hand(pose, 1, 0.1);
      holdLevel(pose, HAND_CHAIN_R, I.propR, -0.05, 0, 0, 'XYZ');
    } else {
      // At rest: the cornet held at the hip, bell down.
      holdLevel(pose, HAND_CHAIN_R, I.propR, -1.2, 0, 0, 'XYZ');
    }
  }
  if (look.left === 'clipboard') {
    if (anim === 'read') {
      arm(pose, 0, 0.58, 0.02, 0.45);
      fore(pose, 0, 1.42);
      holdLevel(pose, HAND_CHAIN_L, I.propL, -0.8, Math.PI / 2, 0, 'XYZ');
    } else if (anim !== 'flail' && anim !== 'outrage' && anim !== 'shoo' && !f.running) {
      // Held to her chest.
      arm(pose, 0, 0.2, 0.06, 1.15);
      fore(pose, 0, 1.72);
      hand(pose, 0, 0.2);
      holdLevel(pose, HAND_CHAIN_L, I.propL, 0.12, Math.PI / 2 - 0.25, 0, 'XYZ');
    }
  }
  if (look.left === 'handset' && anim === 'phone') holdLevel(pose, HAND_CHAIN_L, I.propL, -0.45, 0, -0.1, 'XYZ');
  if (look.left === 'boxfile' && f.held) {
    // (castlefolk) His file on the left arm, before him: under his eyes as he reads it.
    const eyes = anim === 'read' ? 1 : 0;
    arm(pose, 0, mix(0.3, 0.62, eyes), 0.1, 0.25);
    fore(pose, 0, mix(1.3, 1.35, eyes));
    hand(pose, 0, 0);
    holdLevel(pose, HAND_CHAIN_L, I.propL, mix(0, 0.35, eyes), 0.15, 0, 'XYZ');
  }
  if (look.left === 'newspaper' && anim === 'sit') holdLevel(pose, HAND_CHAIN_L, I.propL, -0.32, 0, 0, 'XYZ');
  // Field glasses point where he looks; a camera and a net pole stay upright.
  if (look.left === 'binoculars') holdLevel(pose, HAND_CHAIN_L, I.propL, anim === 'glass' ? headPitch : -0.9, 0, 0, 'XYZ');
  if (look.left === 'camera') holdLevel(pose, HAND_CHAIN_L, I.propL, 0, 0, 0, 'XYZ');
  if (look.right === 'net' && anim !== 'shoo' && anim !== 'throw') holdLevel(pose, HAND_CHAIN_R, I.propR, 0.12, 0, 0, 'XYZ');

  // ---- the head
  pose.rot('neck', headPitch * 0.35, -headYaw * 0.4, 0, 'YXZ');
  pose.rot('head', headPitch * 0.65, -headYaw * 0.6, headRoll, 'YXZ');

  // ---- ease into a new pose, joint by joint (a quarter of a second), then follow it exactly
  if (first) {
    for (let i = 0; i < FIG_RIG.count; i++) st.q[i]!.copy(pose.q[i]!);
    st.lift.copy(pose.t[I.pelvis]!);
  } else {
    const k = since >= 0.35 ? 1 : 1 - Math.exp(-dt * (7 + 90 * smooth(since / 0.35)));
    for (let i = 0; i < FIG_RIG.count; i++) {
      // (manner) Legs that are stepping are where the ground has them, all but at once.
      const kk = stepping && i >= I.legL ? Math.max(k, 1 - Math.exp(-dt * 40)) : k;
      if (kk < 1) pose.q[i]!.copy(st.q[i]!.slerp(pose.q[i]!, kk));
      else st.q[i]!.copy(pose.q[i]!);
    }
    pose.t[I.pelvis]!.copy(st.lift.lerp(pose.t[I.pelvis]!, stepping ? Math.max(k, 1 - Math.exp(-dt * 40)) : k));
  }

  // ---- things that appear and go: the mug in his hand, the cap on his head
  const ease = first ? 1 : 1 - Math.exp(-dt * 14);
  st.mug += ((f.mug ? 1 : 0) - st.mug) * ease;
  st.cap += ((f.capOff ? 0 : 1) - st.cap) * ease;
  if (look.right === 'mug') {
    pose.scale('propR', Math.max(0.0001, st.mug));
    // Upright, however the arm is held; tipped to his lips as he drinks.
    if (st.mug > 0.01) holdLevel(pose, HAND_CHAIN_R, I.propR, anim === 'sip' ? 0.25 + Math.max(0, Math.sin(t * 0.8)) * 0.5 : 0, 0.4, 0);
  }
  if (look.left === 'boxfile' || look.left === 'handset') pose.scale('propL', f.held ? 1 : 0.0001);
  pose.scale('hat', Math.max(0.0001, st.cap));
}

/** (interiors) What a named man's hands are on, at a place of his own (tasks.ts says who and when). */
export type Task = 'dial' | 'log' | 'letter' | 'planes' | 'behind' | 'finger';
/** Where each has him look, above level (rad). */
const TASK_LOOKS: Record<Task, number> = { dial: -0.12, log: -0.5, letter: -0.5, planes: 0.08, behind: 0.06, finger: 0.1 };

/** The pose of a task, over his standing; how far his head is on one side comes back. */
function taskPose(p: P, task: Task, t: number, f: FigurePose): number {
  // (Written in strokes: some, and then a think.)
  const pen = Math.max(0, Math.sin(t * 0.7)) * Math.sin(t * 9);
  switch (task) {
    case 'dial':
      // Listening: one hand on the tuning, a hair this way and that; the other flat on the log; his head on one side.
      p.rot('spine', -0.13, 0, 0);
      arm(p, 0, 1.02 + Math.sin(t * 0.6) * 0.02, 0.1, 0.1);
      fore(p, 0, 0.52);
      hand(p, 0, -0.25, Math.sin(t * 0.9) * 0.35);
      arm(p, 1, 0.5, 0.26, -0.15);
      fore(p, 1, 0.82);
      hand(p, 1, -0.35);
      return 0.16 + Math.sin(t * 0.5) * 0.05;
    case 'log':
      p.rot('spine', -0.2, 0, 0);
      arm(p, 1, 0.55 + pen * 0.012, 0.24 + pen * 0.02, -0.12);
      fore(p, 1, 0.85 + pen * 0.03);
      hand(p, 1, -0.1, 0.3);
      arm(p, 0, 0.62, 0.08, 0.35);
      fore(p, 0, 0.7);
      hand(p, 0, -0.35);
      return 0.05;
    case 'letter':
      // Bent over the mess table on one hand, writing home with the other.
      p.rot('spine', -0.34, 0, 0);
      p.rot('chest', -0.1, 0, 0);
      arm(p, 0, 0.72, 0.16, 0.1);
      fore(p, 0, 0.3);
      hand(p, 0, -0.75);
      arm(p, 1, 0.78 + pen * 0.012, 0.06, 0.25 + pen * 0.03);
      fore(p, 1, 0.66 + pen * 0.03);
      hand(p, 1, -0.15, 0.3);
      return -0.1;
    case 'planes': {
      // A hand on each of the planes' wheels, easing one as he eases the other back.
      const e = Math.sin(t * 0.45) * 0.09;
      for (let i = 0; i < 2; i++) {
        arm(p, i, 0.72 + e * sgn(i), 0.2, 0.05);
        fore(p, i, 0.42 - e * sgn(i));
        hand(p, i, 0.15);
      }
      return 0;
    }
    case 'finger': {
      // He reads it with a finger, word by word, and goes back over it; the other hand behind him.
      const along = ((t % 4.2) / 4.2 - 0.5) * (t % 4.2 < 3.6 ? 1 : -6 * ((t % 4.2) / 4.2 - 0.92));
      arm(p, 1, 1.32, 0.04 - along * 0.12, 0.05);
      fore(p, 1, 0.32);
      hand(p, 1, 0);
      arm(p, 0, -0.36, 0.2, 1.72);
      fore(p, 0, 0.85);
      return 0.04;
    }
    case 'behind':
      for (let i = 0; i < 2; i++) {
        arm(p, i, -0.34 - i * 0.06, 0.2, 1.72);
        fore(p, i, 0.82 + i * 0.08);
        hand(p, i, 0.1);
      }
      p.rot('chest', f.mug ? 0 : 0.03, 0, 0);
      return 0;
  }
}

/** 0 → 1 → 0 over [0, 1]. */
const bumpy = (x: number) => smooth(x / 0.3) * (1 - smooth((x - 0.7) / 0.3));

// ------------------------------------------------------------------ a mission's people

const UP = new THREE.Vector3(0, 1, 0);

/** One person of a cast. */
export class Figure {
  private readonly state: FigureState;
  /** Where the right hand is (in the cast's frame), after `pose`: for what he carries. */
  readonly hand = new THREE.Vector3();
  /** (sitting2) And the left. */
  readonly handL = new THREE.Vector3();
  /** Where the cap sits and how it is turned (in the cast's frame), after `pose`: for what lands on it. */
  readonly hatMatrix = new THREE.Matrix4();
  private shown = false;
  private readonly at: FigureFeet = { e: 0, n: 0, h: 0, yaw: 0 };

  constructor(
    private readonly cast: Cast,
    private readonly slot: BatchSlot,
    readonly look: FigureLook,
    seed: number,
  ) {
    this.state = newFigureState(seed);
  }

  /** Place and pose: feet at `pos` (in the frame of the cast's mesh), compass heading. */
  pose(pos: THREE.Vector3, yaw: number, p: FigurePose, dt: number): void {
    const c = this.cast;
    this.at.e = pos.x;
    this.at.n = -pos.z;
    this.at.h = pos.y;
    this.at.yaw = yaw;
    poseFigure(c.rig, this.state, p, this.look, dt, this.at);
    const k = this.look.height / REF;
    c.root.compose(pos, c.q.setFromAxisAngle(UP, -this.at.yaw), c.s.set(k, k, k));
    c.rig.solve(c.root);
    c.rig.write(c.batch.matrices, this.slot.bone);
    c.rig.point('handR', GRIP[0], GRIP[1], GRIP[2], this.hand);
    c.rig.point('handL', -GRIP[0], GRIP[1], GRIP[2], this.handL);
    this.hatMatrix.copy(c.rig.world[I.hat]!);
    this.shown = true;
  }

  /** (farewell) Posed for one photograph: as `pose`, without touching what the figure remembers (Cast.restore after). */
  poseStill(pos: THREE.Vector3, yaw: number, p: FigurePose): void {
    const c = this.cast;
    poseFigure(c.rig, newFigureState(this.state.seed), p, this.look, 0);
    const k = this.look.height / REF;
    c.root.compose(pos, c.q.setFromAxisAngle(UP, -yaw), c.s.set(k, k, k));
    c.rig.solve(c.root);
    c.rig.write(c.batch.matrices, this.slot.bone);
  }

  hide(): void {
    if (!this.shown) return;
    this.cast.batch.hide(this.slot);
    this.shown = false;
  }
}

/** All the people of a mission as one skinned mesh: one draw call a pass, whoever and however many they are. */
export class Cast {
  readonly mesh: THREE.SkinnedMesh;
  readonly figures: Figure[] = [];
  readonly batch: RigBatch;
  readonly rig = new RigPose(FIG_RIG);
  readonly root = new THREE.Matrix4();
  readonly q = new THREE.Quaternion();
  readonly s = new THREE.Vector3();

  constructor(looks: readonly FigureLook[]) {
    this.batch = new RigBatch(
      looks.map((look) => ({ geo: figureGeometry(look), copies: 1 })),
      castMaterial(), // Gull Britannia (agent closeup): the rig material with cloth close to.
      'people',
    );
    this.mesh = this.batch.mesh;
    this.mesh.visible = looks.length > 0;
    // A person's shadow is under a texel of the far shadow map (src/render/shadowCull.ts).
    castWholeOnlyInto(this.mesh, 0b011);
    looks.forEach((look, i) => this.figures.push(new Figure(this, this.batch.slots[i]!, look, 0.17 + i * 0.618)));
  }

  /** (farewell) Every pose as it is now; the function puts them back (after a photograph posed by `poseStill`). */
  keep(): () => void {
    const was = this.batch.matrices.slice();
    return () => {
      this.batch.matrices.set(was);
      this.commit();
    };
  }

  /** After posing: send the poses to the GPU. */
  commit(): void {
    this.batch.commit();
  }

  dispose(): void {
    this.batch.dispose();
  }
}
