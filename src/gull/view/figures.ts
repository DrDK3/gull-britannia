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
import { ball, box, flip, mirrorX, place, post, slab, tube, type Ring } from './shapes';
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
  left?: 'clipboard' | 'newspaper' | 'binoculars' | 'camera' | 'suitcase' | 'basket';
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
  archivist: { ...SOLDIER, id: 'archivist', height: 1.74, girth: 0.86, shoulders: 0.95, hair: PAL.hairBrown, skin: PAL.skinPale, brows: 0.4, moustache: 0, face: 0.96, nose: 1.05, jaw: 0.9, glasses: true, chevron: true, rolledSleeves: true, right: 'mug' },
  // The Colonel's photographer: a sports jacket over a black polo neck, spectacles, a box camera on its strap.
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

function buildFigure(L: FigureLook): RigGeometry<FigBone> {
  const b = new RigBuilder(FIG_RIG);
  // Gull Britannia (agent closeup): what each part is, by its colour, for the cloth drawn close to (rig.ts castMaterial).
  b.tagOf = (c) => (c === null ? 0 : c === L.skin ? 3 : c === L.hair ? 4 : c === L.coatColour || c === L.coatDark ? 1 : c === L.legColour ? 2 : 0);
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
      b.add(fit(tube('y', rings, { seg: 8, sq: 2.3 })), L.legColour, legSkin);
      // An officer's stripe down the outer seam, in blue breeches.
      if (L.piping !== undefined) b.add(fit(place(box(0.008, 0.36, 0.03), 0.2 * Gl, 0.75, 0, 0, 0, 0.14)), L.piping, leg, { flat: true });
    } else if (L.legs === 'trousers') {
      const rings: Ring[] = [
        [0.995, 0.03, 0.035, 0.085, 0],
        [0.97, 0.085 * Gl, 0.096 * Gl, 0.088, 0],
        [0.76, 0.083 * Gl, 0.09 * Gl, 0.095, 0],
        [0.5, 0.068, 0.074, 0.097, 0.004],
        [0.28, 0.063, 0.069, 0.097, 0.008],
        [0.085, 0.062, 0.07, 0.097, 0.004],
      ];
      b.add(fit(tube('y', rings, { seg: 8, sq: 2.4, open: 'end' })), L.legColour, legSkin);
      // An officer's piped seam.
      if (L.piping !== undefined) {
        const top = 0.097 + 0.083 * Gl;
        const bottom = 0.097 + 0.066;
        b.add(fit(place(box(0.008, 0.6, 0.022), (top + bottom) / 2 + 0.002, 0.56, 0.004, 0, 0, -Math.atan2(top - bottom, 0.6))), L.piping, legSkin, { flat: true });
      }
      if (L.seaBoots) {
        // Rubber sea boots to just under the knee, the tops turned down.
        const shaft: Ring[] = [
          [0.47, 0.079, 0.086, 0.097, 0.006],
          [0.43, 0.074, 0.08, 0.097, 0.006],
          [0.3, 0.071, 0.077, 0.097, 0.01],
          [0.12, 0.066, 0.074, 0.097, 0.008],
          [0.07, 0.062, 0.072, 0.097, 0.006],
        ];
        b.add(fit(tube('y', shaft, { seg: 8, open: 'end' })), PAL.seaBoot, legSkin, { paint: (_x, y) => (y > 0.43 ? 0x3a3e45 : undefined) });
      }
    } else {
      // Under a skirt: the leg itself.
      const rings: Ring[] = [
        [0.97, 0.07, 0.076, 0.09, 0],
        [0.75, 0.066, 0.072, 0.094, 0],
        [0.5, 0.05, 0.054, 0.097, 0.004],
        [0.34, 0.052, 0.058, 0.097, 0.016],
        [0.12, 0.036, 0.04, 0.097, 0.008],
      ];
      // (Under a uniform skirt the leg is the skirt's colour above the boot, so that a long stride does not show.)
      // (In stockings and shoes the leg is the skirt's colour above the hem for the same reason.)
      const hemAt = L.hemline ?? (L.legs === 'skirt' ? 0.5 : 0.42);
      const stockings = !boots && L.legs === 'skirt' && L.boards !== undefined;
      b.add(fit(tube('y', rings, { seg: 7, open: 'end' })), boots ? L.legColour : 0xc9a58c, legSkin, stockings ? { paint: (_x, y) => (y > hemAt + 0.01 ? L.legColour : undefined) } : undefined);
    }
    if (boots) {
      // Tall black boots.
      const shaft: Ring[] = [
        [0.475, 0.061, 0.066, 0.097, 0.008],
        [0.3, 0.057, 0.063, 0.097, 0.013],
        [0.15, 0.047, 0.053, 0.097, 0.012],
        [0.07, 0.046, 0.056, 0.097, 0.008],
      ];
      b.add(fit(tube('y', shaft, { seg: 8, open: 'end' })), PAL.boot, legSkin, { paint: (_x, y) => (y > 0.455 ? PAL.bootShine : undefined) });
    }
    const heavy = boots || L.seaBoots === true;
    const sole: Ring[] = heavy
      ? [
          [0.09, 0.036, 0.04, 0.097, 0.04, 0.04],
          [0.04, 0.047, 0.055, 0.097, 0.055, 0.055],
          [-0.05, 0.051, 0.047, 0.097, 0.047, 0.047],
          [-0.13, 0.05, 0.035, 0.097, 0.036, 0.036],
          [-0.185, 0.041, 0.025, 0.097, 0.027, 0.027],
          [-0.207, 0.02, 0.013, 0.097, 0.016, 0.016],
        ]
      : [
          [0.085, 0.034, 0.036, 0.097, 0.036, 0.036],
          [0.03, 0.044, 0.046, 0.097, 0.046, 0.046],
          [-0.06, 0.047, 0.038, 0.097, 0.039, 0.039],
          [-0.14, 0.044, 0.028, 0.097, 0.029, 0.029],
          [-0.185, 0.026, 0.016, 0.097, 0.018, 0.018],
        ];
    b.add(fit(tube('z', sole, { seg: 8, sq: 2.6 })), boots ? PAL.boot : L.seaBoots ? PAL.seaBoot : (L.shoe ?? PAL.shoe), foot);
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
  torso.push(
    [0.95, 0.172 * G, 0.125 * G + B * 0.022, 0, -B * 0.018],
    [1.03, (0.152 * G + B * 0.012) * waist, (0.107 * G + B * 0.04) * waist, 0, -B * 0.032],
    [1.1, (0.157 * G + B * 0.01) * waist, (0.111 * G + B * 0.038) * waist, 0, -B * 0.03],
    [1.2, 0.171 * (G * 0.6 + SH * 0.4), 0.117 * G + B * 0.02 + bust, 0, -B * 0.014 - bust],
    [1.31, 0.187 * SH, 0.122 * (G * 0.5 + 0.5) + bust * 1.5, 0, -0.004 - bust * 1.5],
    [1.41, 0.2 * SH, 0.108 * (G * 0.4 + 0.6), 0, 0.004],
    [1.46, 0.165 * SH, 0.088, 0, 0.006],
    [1.497, 0.066, 0.064, 0, 0.006],
  );
  const coatSkin = L.coat === 'greatcoat' || hem < 0.6 ? skirtSkin(0.5) : long ? skirtSkin(0.3) : skirtSkin(0.16);
  b.add(tube('y', torso, { seg: 12, sq: 2.6, open: 'start' }), L.coatColour, coatSkin, {
    // A guernsey's welt at the hem.
    paint: L.coat === 'jersey' ? (_x, y) => (y < hem + 0.05 ? L.coatDark : undefined) : undefined,
  });
  /** The coat's cross-section at a height: half width, half depth, and where its middle is. */
  const at = (y: number): { rx: number; rz: number; cz: number } => {
    let i = 1;
    while (i < torso.length - 1 && torso[i]![0] < y) i++;
    const p = torso[i - 1]!;
    const q = torso[i]!;
    const f = Math.max(0, Math.min(1, (y - p[0]) / (q[0] - p[0])));
    return { rx: p[1] + (q[1] - p[1]) * f, rz: p[2] + (q[2] - p[2]) * f, cz: p[4]! + (q[4]! - p[4]!) * f };
  };
  /** Where the coat's front is at (x, y): it is a rounded box, so it falls away towards the sides. */
  const frontAt = (x: number, y: number) => {
    const c = at(y);
    const k = Math.min(0.999, Math.abs(x) / c.rx);
    return c.cz - c.rz * Math.pow(1 - Math.pow(k, 2.6), 1 / 2.6);
  };
  const frontZ = (y: number) => frontAt(0, y);
  /** Something small worn on the chest: a box set on the coat's front. */
  const worn = (colour: number, w: number, h: number, x: number, y: number, bone: FigBone | Skin = torsoSkin, d = 0.012, proud = 0) => {
    b.add(box(w, h, d, x, y, frontAt(x, y) - proud), colour, bone, { flat: true });
  };
  /** A band round the body at a height (a belt, a stripe of a vest). */
  const band = (y: number, half: number, colour: number, out = 0.005, skin: Skin = torsoSkin) => {
    const ring: Ring[] = [y - half, y + half].map((yy) => {
      const c = at(yy);
      return [yy, c.rx + out, c.rz + out, 0, c.cz] as const;
    });
    b.add(tube('y', ring, { seg: 12, sq: 2.6, open: 'both' }), colour, skin);
  };
  /** A striped vest showing at the neck: white, with blue stripes across it. */
  const vestAtNeck = (y: number, h: number) => {
    worn(PAL.whites, 0.07, h, 0, y, torsoSkin, 0.01, 0.001);
    for (let k = 0; k < 3; k++) worn(PAL.vestBlue, 0.072, 0.011, 0, y - h / 2 + 0.018 + k * 0.03, torsoSkin, 0.01, 0.003);
  };

  // The neck of the coat: shirt and tie between lapels, a polo neck, or the coat buttoned to the throat.
  const lapelled = L.coat === 'jacket' || L.coat === 'kitel' || L.coat === 'reefer' || L.coat === 'overcoat';
  if (L.polo !== undefined) {
    b.add(tube('y', [[1.45, 0.078, 0.074, 0, 0.006], [1.505, 0.064, 0.064, 0, 0.005], [1.548, 0.058, 0.06, 0, 0.004]], { seg: 10, open: 'both' }), L.polo, skinY(b, 'neck', [{ at: 1.485, half: 0.015, below: 'chest' }]));
    worn(L.polo, 0.07, 0.2, 0, 1.385, torsoSkin, 0.01, 0.001);
  } else if (lapelled && !woman) {
    worn(L.shirt ?? PAL.shirt, 0.07, 0.21, 0, 1.385, torsoSkin, 0.01, 0.001);
    if (L.tie !== undefined) {
      worn(L.tie, 0.024, 0.19, 0, 1.375, torsoSkin, 0.012, 0.004);
      b.add(box(0.05, 0.02, 0.014, 0, 1.478, frontZ(1.46) + 0.012), L.tie, 'neck', { flat: true });
    }
  } else if (lapelled) {
    // A blouse at the neck of a woman's coat (and under a uniform tunic, the tie).
    worn(L.shirt ?? PAL.shirt, 0.07, 0.12, 0, 1.42, torsoSkin, 0.01, 0.001);
    if (L.tie !== undefined && L.boards !== undefined) worn(L.tie, 0.022, 0.1, 0, 1.415, torsoSkin, 0.012, 0.004);
  }
  if (lapelled) {
    const wide = L.coat === 'overcoat' ? 0.05 : 0.036;
    for (const s of [-1, 1]) b.add(place(box(wide, 0.25, 0.014), s * (0.046 + wide / 6), 1.375, frontAt(0.05, 1.375) - 0.004, 0, 0, s * 0.2), L.coatDark, torsoSkin, { flat: true });
  }
  if (L.coat === 'kitel') {
    // The open-collar tunic: four buttons below the lapels, breast pockets.
    for (const y of [1.24, 1.13, 1.02, 0.91]) b.add(ball(0.0095, 0, y, frontZ(y) - 0.002, 1, 1, 0.6, 6), PAL.brass, torsoSkin);
    for (const s of [-1, 1]) worn(L.coatDark, 0.075, 0.016, s * 0.095 * SH, 1.33);
  }
  if (L.coat === 'reefer') {
    // Double-breasted: two rows of gilt buttons.
    for (const y of [1.22, 1.1, 0.98]) for (const s of [-1, 1]) b.add(ball(0.011, s * 0.062, y, frontAt(0.062, y) - 0.003, 1, 1, 0.6, 6), PAL.brass, torsoSkin);
  }
  if (L.coat === 'overcoat') {
    for (const y of [1.2, 1.05, 0.9]) b.add(ball(0.012, 0.02, y, frontAt(0.02, y) - 0.003, 1, 1, 0.6, 6), L.coatDark, coatSkin);
    // A raincoat's belt.
    if (L.coatColour === PAL.mac) band(1.035, 0.024, L.coatDark);
  }
  if (L.coat === 'smock') {
    // A canvas smock: the neck band and the big front pocket.
    b.add(tube('y', [[1.455, 0.076, 0.071, 0, 0.005], [1.5, 0.064, 0.064, 0, 0.005]], { seg: 8, open: 'both' }), L.coatDark, 'neck');
    worn(L.coatDark, 0.17 * G, 0.12, 0, 1.08, torsoSkin, 0.012, 0.002);
  }
  if (L.coat === 'jersey') {
    // A guernsey's (or a work jumper's) neck: a ribbed band, the vest under it for a sailor.
    b.add(tube('y', [[1.455, 0.075, 0.071, 0, 0.005], [1.505, 0.062, 0.062, 0, 0.005]], { seg: 8, open: 'both' }), L.coatDark, 'neck');
    if (L.stripes) vestAtNeck(1.445, 0.05);
  }
  if (L.coat === 'flanelka') {
    // The sailor's square collar: pale blue, three white stripes at its edge, lying on the back; its points come down to a
    // V at the front, where the striped vest shows.
    const by = 1.37;
    const bz = at(by).cz + at(by).rz * 0.97 + 0.006;
    b.add(place(box(0.3 * SH, 0.19, 0.012), 0, by, bz, 0.12, 0, 0), PAL.navyCollar, torsoSkin, { flat: true });
    for (let k = 0; k < 3; k++) b.add(place(box(0.3 * SH - 0.01, 0.0065, 0.014), 0, by - 0.082 + k * 0.012, bz + 0.002 + 0.0012 * k, 0.12, 0, 0), PAL.whites, torsoSkin, { flat: true });
    for (const s of [-1, 1]) b.add(place(box(0.045, 0.2, 0.012), s * 0.07, 1.38, frontAt(0.07, 1.38) - 0.003, 0, 0, s * 0.42), PAL.navyCollar, torsoSkin, { flat: true });
    vestAtNeck(1.395, 0.11);
  }
  const military = L.boards !== undefined;
  const standCollar = L.coat === 'tunic' || (L.coat === 'greatcoat' && military);
  if (standCollar) {
    // The belt, and its buckle.
    band(1.035, 0.028, PAL.belt);
    worn(PAL.brass, 0.05, 0.05, 0, 1.035, torsoSkin, 0.014, 0.008);
  }
  if (L.coat === 'greatcoat' && military) {
    // Wide lapels faced in red.
    for (const s of [-1, 1]) b.add(place(box(0.07, 0.24, 0.014), s * 0.05, 1.37, frontAt(0.05, 1.37) - 0.005, 0, 0, s * 0.3), PAL.facing, torsoSkin, { flat: true });
  }
  if (military && (standCollar || L.coat === 'kitel' || L.coat === 'reefer')) {
    for (const s of [-1, 1]) {
      b.add(place(box(0.115, 0.014, 0.058), s * 0.15 * SH, 1.468, 0.006, 0, 0, -s * 0.2), L.boards!, 'chest', { flat: true });
      // A sergeant's or corporal's stripes run across his boards.
      if (L.chevron) for (const d of [-0.012, 0.012]) b.add(place(box(0.012, 0.016, 0.06), s * (0.15 * SH + 0.02 + d), 1.47 - (0.02 + d) * 0.2, 0.006, 0, 0, -s * 0.2), PAL.gold, 'chest', { flat: true });
    }
  }
  if (standCollar) {
    // A stand collar with coloured tabs, and (the ranks) the white liner along its top that is sewn in fresh every morning.
    b.add(tube('y', [[1.47, 0.068, 0.066, 0, 0.006], [1.522, 0.058, 0.059, 0, 0.004]], { seg: 10, open: 'both' }), L.coatColour, 'neck', {
      paint: (x, _y, z) => (z < -0.035 && Math.abs(x) > 0.008 && Math.abs(x) < 0.045 ? (L.boards ?? PAL.tab) : undefined),
    });
    if (L.coat === 'tunic') {
      b.add(tube('y', [[1.516, 0.0605, 0.0615, 0, 0.004], [1.53, 0.0575, 0.0585, 0, 0.004]], { seg: 10, open: 'both' }), PAL.collarLiner, 'neck');
      for (const s of [-1, 1]) worn(L.coatDark, 0.09, 0.016, s * 0.088 * SH, 1.345);
      // The placket, buttoned (unbuttoned at the throat on a man with his cap pushed back).
      for (const y of L.capBack ? [1.36, 1.28] : [1.44, 1.36, 1.28]) b.add(ball(0.0085, 0, y, frontZ(y) - 0.002, 1, 1, 0.6, 6), PAL.brass, torsoSkin);
      if (L.capBack) worn(PAL.collarLiner, 0.04, 0.05, 0, 1.455, torsoSkin, 0.008, 0.002);
    } else {
      // The greatcoat: two rows of buttons, a deep collar.
      for (const y of [1.2, 1.08, 0.94, 0.8]) for (const s of [-1, 1]) b.add(ball(0.013, s * 0.062, y, frontZ(y) - 0.003, 1, 1, 0.6, 6), PAL.brass, coatSkin);
      b.add(tube('y', [[1.44, 0.13 * SH, 0.095, 0, 0.012], [1.5, 0.085, 0.08, 0, 0.014], [1.54, 0.074, 0.074, 0, 0.018]], { seg: 10, open: 'both', sq: 2.4 }), L.coatDark, 'chest', {
        paint: (_x, _y, z) => (z < -0.02 ? PAL.facing : undefined),
      });
    }
  }
  if (military) {
    if (L.ribbons) {
      // Ribbon bars in rows: plain colours, and more of them than is decent.
      const rows = L.ribbons;
      const proud = lapelled ? 0.008 : 0.004;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < 4; c++) worn(PAL.ribbons[(r * 3 + c * 5) % PAL.ribbons.length]!, 0.026, 0.012, -0.05 * SH - c * 0.029, 1.37 - r * 0.016, torsoSkin, 0.01, proud);
        if (rows > 4 && r < rows - 2) for (let c = 0; c < 3; c++) worn(PAL.ribbons[(r * 7 + c * 3 + 2) % PAL.ribbons.length]!, 0.026, 0.012, 0.055 * SH + c * 0.029, 1.37 - r * 0.016, torsoSkin, 0.01, proud);
      }
      if (L.coat === 'greatcoat') b.add(ball(0.03, 0.08, 1.3, frontZ(1.3) - 0.004, 1, 1, 0.35, 8), PAL.gold, torsoSkin);
    }
    if (L.chain) {
      // The chain of office: gilt links from shoulder to shoulder, down to a badge on the chest.
      for (let k = 0; k <= 12; k++) {
        const a = k / 6 - 1;
        const y = 1.43 - (1 - a * a) * 0.14;
        b.add(ball(0.013, a * 0.12 * SH, y, frontZ(y) - 0.006, 1, 1, 1, 6), PAL.gold, torsoSkin);
      }
      b.add(ball(0.034, 0, 1.27, frontZ(1.27) - 0.01, 1, 1, 0.4, 8), PAL.gold, torsoSkin);
    }
    if (L.crossStrap) {
      // An officer's cross strap, right shoulder to left hip.
      b.add(place(box(0.032, 0.5, 0.012), 0.012, 1.25, frontZ(1.25) - 0.004, 0.06, 0, -0.62), PAL.belt, torsoSkin, { flat: true });
    }
  }
  if (L.coat === 'whites') {
    for (const y of [1.36, 1.26, 1.16]) for (const s of [-1, 1]) b.add(ball(0.01, s * 0.05, y, frontZ(y) - 0.002, 1, 1, 0.6, 6), 0xcfccc0, torsoSkin);
    b.add(tube('y', [[1.455, 0.075, 0.07, 0, 0.004], [1.5, 0.064, 0.064, 0, 0.004]], { seg: 8, open: 'both' }), PAL.facing, 'neck');
  }
  if (L.coat === 'blouse') {
    if (L.stripes) {
      // A striped vest: blue bands round a white body.
      for (let y = 1.02; y < 1.43; y += 0.05) band(y, 0.012, PAL.vestBlue, 0.002);
    } else b.add(tube('y', [[1.455, 0.08, 0.072, 0, 0.004], [1.495, 0.066, 0.064, 0, 0.004]], { seg: 8, open: 'both' }), L.shirt ?? PAL.shirt, 'neck');
  }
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
  if (skirtRings.length) b.add(tube('y', skirtRings, { seg: 12, sq: 2.3, open: 'both' }), L.legColour, skirtSkin(Math.max(0.4, 1 - sLow)));
  if (L.apron) {
    // An apron: a skirt of it, a waistband, a bib, lying on the front of whatever is under it.
    const low = skirtRings.length ? sLow + 0.05 : 0.56;
    const w = 0.15 * G;
    const under = (x: number, y: number) => {
      if (y >= 0.98 || !skirtRings.length) return frontAt(x, Math.max(y, hem + 0.001));
      // The skirt's own front (its rings are in the block above; the tube is straight between them).
      let i = 1;
      while (i < skirtRings.length - 1 && skirtRings[i]![0] < y) i++;
      const p = skirtRings[i - 1]!;
      const q = skirtRings[i]!;
      const f = Math.max(0, Math.min(1, (y - p[0]) / (q[0] - p[0])));
      const rx = p[1] + (q[1] - p[1]) * f;
      const rz = p[2] + (q[2] - p[2]) * f;
      const cz = p[4]! + (q[4]! - p[4]!) * f;
      return cz - rz * Math.pow(1 - Math.pow(Math.min(0.999, Math.abs(x) / rx), 2.3), 1 / 2.3);
    };
    const sheet = (ys: number[], half: (y: number) => number) => {
      const pts: number[] = [];
      const idx: number[] = [];
      const cols = 9;
      ys.forEach((y, r) => {
        for (let c = 0; c < cols; c++) {
          const x = (c / (cols - 1) - 0.5) * 2 * half(y);
          pts.push(x, y, under(x, y) - 0.011);
        }
        if (r === 0) return;
        for (let c = 0; c < cols - 1; c++) {
          const p0 = (r - 1) * cols + c;
          const p1 = r * cols + c;
          idx.push(p0, p1, p0 + 1, p0 + 1, p1, p1 + 1);
        }
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    };
    const ys = [low, 0.64, 0.8, 0.95, 1.035].filter((y, i) => i === 0 || y > low + 0.04);
    b.add(sheet(ys, (y) => w * (1.05 + (1.0 - Math.min(1, y)) * 0.3)), PAL.apron, skirtSkin(skirtRings.length ? Math.max(0.4, 1 - sLow) : 0.7));
    b.add(sheet([1.035, 1.12, 1.22, 1.33], () => w * 0.62), PAL.apron, torsoSkin);
    b.add(sheet([1.02, 1.05], () => w * 1.12), 0xe2ded2, torsoSkin);
  }

  // ---------------------------------------------------------------- arms and hands
  for (const s of [-1, 1] as const) {
    const left = s < 0;
    const arm = left ? 'armL' : 'armR';
    const fore = left ? 'foreL' : 'foreR';
    const handBone = left ? 'handL' : 'handR';
    const fit = <T extends THREE.BufferGeometry>(g: T): T => (left ? mirrorX(g) : g);
    const armSkin = skinY(b, arm, [{ at: 1.165, half: 0.045, below: fore }]);
    const ax = (SH - 1) * 0.19;
    const fat = 1 + (G - 1) * 0.5;
    const rings: Ring[] = [
      [1.482, 0.03, 0.036, 0.196 + ax, 0.005],
      [1.445, 0.055 * fat, 0.061 * fat, 0.208 + ax, 0.005],
      [1.32, 0.051 * fat, 0.056 * fat, 0.214 + ax, 0.006],
      [1.2, 0.046 * fat, 0.05 * fat, 0.217 + ax, 0.008],
      [1.14, 0.044 * fat, 0.048 * fat, 0.218 + ax, 0.01],
      [1.02, 0.042, 0.045, 0.221 + ax, 0.006],
      [0.93, 0.039, 0.043, 0.222 + ax, 0.002],
      [0.905, 0.036, 0.04, 0.222 + ax, 0],
    ];
    b.add(fit(tube('y', rings, { seg: 8, sq: 2.2 })), L.coatColour, armSkin, {
      paint: (_x, y) => (L.rolledSleeves && y < 1.1 ? L.skin : L.coat === 'greatcoat' && y < 0.99 ? L.coatDark : undefined),
    });
    if (L.rolledSleeves) b.add(fit(tube('y', [[1.085, 0.05 * fat, 0.054 * fat, 0.219 + ax, 0.01], [1.125, 0.05 * fat, 0.054 * fat, 0.218 + ax, 0.01]], { seg: 8 })), L.coatDark, fore);
    // The duty man's armband, on the left arm above the elbow.
    if (left && L.armband !== undefined) b.add(fit(tube('y', [[1.285, 0.0502 * fat + 0.005, 0.055 * fat + 0.005, 0.2145 + ax, 0.0063], [1.375, 0.0528 * fat + 0.005, 0.058 * fat + 0.005, 0.2115 + ax, 0.0056]], { seg: 8, sq: 2.2, open: 'both' })), L.armband, arm);
    // A hand: the palm towards the thigh, fingers a little curled, the thumb forward.
    const hx = 0.222 + ax;
    const palm: Ring[] = [
      [0.918, 0.022, 0.03, hx, 0],
      [0.87, 0.02, 0.046, hx, -0.004],
      [0.826, 0.018, 0.044, hx + 0.001, -0.006],
      [0.81, 0.012, 0.036, hx + 0.002, -0.006],
    ];
    const skinOrGlove = L.goggles ? 0x5a4630 : L.skin;
    b.add(fit(tube('y', palm, { seg: 7 })), skinOrGlove, handBone);
    // Fingers, not a mitten: four, a little curled towards the palm, the middle one longest.
    for (const [dz, len, r] of [
      [-0.03, 0.074, 0.0085],
      [-0.0095, 0.082, 0.0088],
      [0.011, 0.076, 0.0085],
      [0.03, 0.058, 0.0075],
    ] as const) {
      const z = -0.006 + dz;
      b.add(fit(tube('y', [[0.832, r, r, hx + 0.001, z], [0.832 - len * 0.55, r * 0.95, r * 0.95, hx + 0.005, z], [0.832 - len, r * 0.75, r * 0.8, hx + 0.012, z]], { seg: 5 })), skinOrGlove, handBone);
    }
    b.add(fit(tube('y', [[0.892, 0.012, 0.014, hx - 0.004, -0.04], [0.85, 0.011, 0.013, hx - 0.008, -0.058], [0.818, 0.007, 0.009, hx - 0.01, -0.066]], { seg: 5 })), skinOrGlove, handBone);
  }

  // ---------------------------------------------------------------- neck and head
  const F = L.face ?? 1;
  const J = L.jaw ?? 1;
  const NO = L.nose ?? 1;
  const EA = L.ears ?? 1;
  const hairDrawn = L.cropped ? blend(L.skin, L.hair, 0.45) : L.hair;
  const beard = blend(L.skin, 0x3a3836, 0.34);
  b.add(tube('y', [[1.465, 0.052, 0.054, 0, 0.008], [1.52, 0.047, 0.05, 0, 0.005], [1.565, 0.046, 0.05, 0, 0.004]], { seg: 8, open: 'both' }), L.skin, skinY(b, 'head', [{ at: 1.535, half: 0.02, below: 'neck' }, { at: 1.485, half: 0.015, below: 'chest' }]));
  const skull: Ring[] = [
    [1.53, 0.03 * F * (1 + (J - 1) * 2.5), 0.034, 0, -0.024],
    [1.558, 0.064 * F * J, 0.07, 0, -0.012],
    [1.6, 0.078 * F * (1 + (J - 1) * 0.5), 0.086, 0, -0.006],
    [1.645, 0.084 * F, 0.094, 0, 0],
    [1.69, 0.085 * F, 0.097, 0, 0.002],
    [1.73, 0.079 * F, 0.092, 0, 0.004],
    [1.762, 0.056 * F, 0.066, 0, 0.006],
    [1.777, 0.02, 0.025, 0, 0.006],
  ];
  b.add(tube('y', skull, { seg: 12, sq: 2.3, smooth: 1 }), L.skin, 'head', {
    paint: (_x, y, z) => ((y > 1.708 && (z > -0.035 || y > 1.748)) || (z > 0.04 && y > 1.6) ? hairDrawn : L.stubble && y < 1.612 && z < 0.035 ? beard : undefined),
  });
  // The face. Everything on it is a size up, and dark on light, so that it carries.
  const fz = -0.094;
  b.add(place(box(0.03 * NO, 0.05 * (0.7 + 0.3 * NO), 0.036 * NO), 0, 1.638, fz - 0.012 * NO, -0.3), PAL.skinShade, 'head', { flat: true });
  for (const s of [-1, 1]) {
    const ex = s * 0.036 * F;
    b.add(ball(0.017, ex, 1.667, fz + 0.006, 1.15, 0.72, 0.5, 6), PAL.eyeWhite, 'head');
    b.add(ball(0.0095, ex, 1.666, fz - 0.002, 1, 1, 0.6, 6), PAL.pupil, 'head');
    // Brows: thick, and angled by temperament.
    b.add(place(box(0.046 * F, 0.013, 0.016), ex, 1.694 + Math.max(0, -L.brows) * 0.006, fz - 0.002, 0, 0, s * L.brows * 0.34), L.hair === PAL.hairGrey ? 0x8d8c86 : L.hair === PAL.hairFair ? 0x7a5f36 : L.hair === PAL.hairGinger ? 0x7c3d1c : PAL.hairDark, 'head', { flat: true });
    b.add(ball(0.024 * EA, s * (0.087 * F + (EA - 1) * 0.014), 1.652, 0.006, 0.42 * (1 + (EA - 1) * 1.2), 1, 0.72, 6), L.skin, 'head');
    if (L.cheeks) b.add(ball(0.021, s * 0.05 * F, 1.622, fz + 0.02, 1, 0.8, 0.42, 6), blend(L.skin, 0xc4503c, 0.4), 'head');
  }
  // A second chin, between the jaw and the collar.
  if (L.jowl) b.add(ball(0.046, 0, 1.538, -0.046, 1.3 * F, 0.6, 0.86, 8), L.skin, 'head');
  b.add(box(0.04, 0.009, 0.01, 0, 1.588, fz + 0.004), PAL.lip, 'head', { flat: true });
  if (L.moustache === 1) b.add(box(0.058, 0.016, 0.018, 0, 1.607, fz - 0.004), L.hair, 'head', { flat: true });
  if (L.moustache === 2) {
    // A grand moustache: it comes round the corners of the mouth.
    b.add(box(0.075, 0.024, 0.024, 0, 1.607, fz - 0.007), L.hair, 'head', { flat: true });
    for (const s of [-1, 1]) b.add(place(box(0.04, 0.02, 0.022), s * 0.05, 1.596, fz - 0.002, 0, 0, s * 0.6), L.hair, 'head', { flat: true });
  }
  if (L.glasses) {
    for (const s of [-1, 1]) b.add(place(new THREE.TorusGeometry(0.023, 0.0035, 4, 10), s * 0.036, 1.667, fz - 0.008), PAL.ink, 'head');
    b.add(box(0.03, 0.005, 0.005, 0, 1.672, fz - 0.008), PAL.ink, 'head');
  }
  if (L.bun) b.add(ball(0.046, 0, 1.635, 0.108, 1, 0.9, 0.8, 8), L.hair, 'head');
  if (woman) b.add(ball(0.09, 0, 1.69, 0.03, 1.02 * F, 0.85, 1, 8), L.hair, 'head');

  // ---------------------------------------------------------------- hats
  /** Everything worn on the head goes through here: a cap pushed back is turned about the crown of the head. */
  const tiltBack = L.capBack ?? 0;
  const hat = (g: THREE.BufferGeometry, colour: number, opts?: Parameters<typeof b.add>[3]) => {
    if (tiltBack) {
      g.translate(0, -1.66, -0.02);
      g.rotateX(tiltBack);
      g.translate(0, 1.66 + tiltBack * 0.02, 0.02);
    }
    b.add(g, colour, 'hat', opts);
  };
  const badge = (x: number, y: number, z: number) => {
    hat(place(box(0.024, 0.024, 0.008), x, y, z, 0, 0, Math.PI / 4), PAL.brass, { flat: true });
    hat(place(box(0.009, 0.009, 0.01), x, y, z - 0.002, 0, 0, Math.PI / 4), PAL.badgePip, { flat: true });
  };
  /** A flat oval (a brim or a peak), centred on (0, y, cz), radii rx and rz, `t` thick, tipped forward by `tip`. */
  const brim = (rx: number, rz: number, y: number, cz: number, t: number, tip = 0) => {
    const pts: [number, number][] = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      pts.push([Math.cos(a) * rx, Math.sin(a) * rz]);
    }
    return place(slab(pts, t), 0, y, cz, tip);
  };
  const goggles = (y: number, z: number) => {
    for (const s of [-1, 1]) {
      hat(ball(0.026, s * 0.034, y, z, 1, 0.8, 0.5, 8), 0x2c2d31);
      hat(ball(0.019, s * 0.034, y, z - 0.008, 1, 0.8, 0.4, 8), 0xa9bcc2);
    }
  };
  if (L.hat === 'sidecap') {
    // A side cap: a folded boat of cloth, worn a little to the right and forward.
    const cap: Ring[] = [
      [-0.135, 0.012, 0.024, 0, 1.766, 0.024],
      [-0.095, 0.074 * F, 0.052, 0, 1.775, 0.042],
      [-0.01, 0.094 * F, 0.062, 0, 1.78, 0.05],
      [0.075, 0.084 * F, 0.055, 0, 1.776, 0.046],
      [0.135, 0.014, 0.026, 0, 1.766, 0.026],
    ];
    const g = tube('z', cap, { seg: 8, sq: 1.5, smooth: 1 });
    place(g, 0, -1.74, 0);
    place(g, 0.008, 1.738, 0.004, -0.06, 0, -0.1);
    hat(g, L.coatColour, { paint: (_x, y) => (y < 1.75 ? L.coatDark : undefined) });
    badge(0.012, 1.77, -0.128);
  } else if (L.hat === 'peaked') {
    // A peaked cap: coloured band, a wide crown rising at the front, a black peak.
    hat(tube('y', [[1.722, 0.09 * F, 0.101, 0, 0.004], [1.768, 0.092 * F, 0.103, 0, 0.004]], { seg: 12, open: 'both' }), L.band ?? PAL.red);
    const crown = tube('y', [[1.764, 0.094, 0.104, 0, 0.004], [1.8, 0.142, 0.148, 0, 0.002], [1.822, 0.134, 0.14, 0, 0.002], [1.832, 0.06, 0.065, 0, 0.002]], { seg: 12 });
    place(crown, 0, -1.764, 0);
    place(crown, 0, 1.764, 0, 0.13);
    hat(crown, L.crown ?? L.coatColour);
    const peak: [number, number][] = [];
    for (let i = 0; i <= 8; i++) {
      const a = -1.25 + (2.5 * i) / 8;
      peak.push([Math.sin(a) * 0.092, -Math.cos(a) * 0.1 + 0.004]);
    }
    for (let i = 8; i >= 0; i--) {
      const a = -1.25 + (2.5 * i) / 8;
      peak.push([Math.sin(a) * 0.118, -Math.cos(a) * 0.168 + 0.012]);
    }
    const pk = slab(peak, 0.008);
    place(pk, 0, 0, 0.1);
    place(pk, 0, 1.728, -0.1, -0.3);
    // The Marshal's peak is worked in gold.
    const grand = L.coat === 'greatcoat' && L.ribbons !== undefined;
    hat(pk, 0x141416, grand ? { paint: (_x, _y, z) => (z < -0.15 ? PAL.gold : undefined) } : undefined);
    hat(box(0.15 * F, 0.008, 0.008, 0, 1.732, -0.1), PAL.gold, { flat: true });
    badge(0, 1.752, -0.103);
  } else if (L.hat === 'flat') {
    hat(ball(0.1, 0, 1.752, -0.004, 1.02 * F, 0.36, 1.16, 10), PAL.flatCap);
    hat(place(slab([[-0.07, 0], [0.07, 0], [0.058, -0.06], [0, -0.076], [-0.058, -0.06]], 0.01), 0, 1.728, -0.085, -0.18), 0x40382e);
  } else if (L.hat === 'toque') {
    // A cook's white cap: tall enough to tell him by, not a French chef's.
    hat(tube('y', [[1.722, 0.088, 0.098, 0, 0.004], [1.8, 0.094, 0.102, 0, 0.004], [1.83, 0.1, 0.106, 0, 0.004], [1.86, 0.09, 0.096, 0, 0.004], [1.875, 0.04, 0.044, 0, 0.004]], { seg: 10 }), PAL.whites);
  } else if (L.hat === 'scarf') {
    // A headscarf over the hair, knotted under the chin.
    const scarf = L.band ?? 0xb4553d;
    hat(ball(0.101, 0, 1.702, 0.02, 0.98 * F, 0.86, 1.06, 10), scarf, { paint: (_x, y, z) => (z < -0.06 && y < 1.7 ? L.skin : undefined) });
    for (const s of [-1, 1]) hat(place(box(0.022, 0.1, 0.03), s * 0.07 * F, 1.6, -0.035, 0, 0, s * 0.35), scarf, { flat: true });
    hat(ball(0.02, 0, 1.548, -0.07, 1.3, 0.8, 0.9, 6), scarf);
  } else if (L.hat === 'helmet') {
    // A despatch rider's black padded helmet: ridges over the dome, ear pieces, the goggles on its brow.
    hat(tube('y', [[1.69, 0.1 * F, 0.11, 0, 0.008], [1.73, 0.101 * F, 0.112, 0, 0.006], [1.775, 0.086 * F, 0.097, 0, 0.006], [1.808, 0.046, 0.052, 0, 0.006], [1.818, 0.012, 0.014, 0, 0.006]], { seg: 10, open: 'start' }), 0x24211f);
    for (const x of [-0.032, 0, 0.032]) hat(place(box(0.016, 0.03, 0.2), x * F, 1.795 - Math.abs(x) * 0.4, 0.006, 0, 0, 0), 0x34302c, { flat: true });
    for (const s of [-1, 1]) hat(box(0.026, 0.08, 0.08, s * 0.095 * F, 1.655, 0.012), 0x24211f, { flat: true });
    goggles(1.74, -0.11);
    hat(tube('y', [[1.728, 0.103 * F, 0.114, 0, 0.007], [1.75, 0.103 * F, 0.114, 0, 0.007]], { seg: 10, open: 'both' }), PAL.leather);
  } else if (L.hat === 'trilby') {
    // A trilby: a pinched crown, a dark band, the brim turned down at the front.
    const felt = 0x55544c;
    hat(tube('y', [[1.722, 0.09 * F, 0.1, 0, 0.004], [1.748, 0.089 * F, 0.099, 0, 0.004]], { seg: 10, open: 'both' }), 0x24221f);
    hat(tube('y', [[1.746, 0.089 * F, 0.099, 0, 0.004], [1.805, 0.078 * F, 0.09, 0, 0.006], [1.832, 0.045 * F, 0.06, 0, 0.008]], { seg: 10, open: 'start' }), felt);
    hat(brim(0.152 * F, 0.168, 1.724, 0.0, 0.008, -0.08), felt);
  } else if (L.hat === 'felt') {
    // A woman's small felt hat with a narrow brim.
    const felt = L.band ?? L.coatDark;
    hat(tube('y', [[1.735, 0.09 * F, 0.098, 0, 0.004], [1.79, 0.082 * F, 0.09, 0, 0.004], [1.812, 0.045, 0.05, 0, 0.004]], { seg: 10, open: 'start' }), felt);
    hat(brim(0.122 * F, 0.132, 1.738, 0.004, 0.007, -0.05), felt);
  } else if (L.hat === 'beret') {
    // A servicewoman's beret: a narrow band, a soft round crown pulled down to her right, the badge at the front.
    const cloth = L.crown ?? L.coatDark;
    hat(tube('y', [[1.722, 0.09 * F, 0.1, 0, 0.004], [1.746, 0.093 * F, 0.103, 0, 0.004]], { seg: 12, open: 'both' }), cloth);
    hat(tube('y', [[1.742, 0.094 * F, 0.104, 0, 0.004], [1.768, 0.124 * F, 0.126, 0.014, 0.008], [1.79, 0.12 * F, 0.122, 0.022, 0.01], [1.805, 0.074 * F, 0.078, 0.026, 0.012], [1.81, 0.012, 0.012, 0.028, 0.012]], { seg: 12 }), cloth);
    badge(0, 1.762, -0.11);
  } else if (L.hat === 'bescap') {
    // A sailor's round cap: black band, the white summer top, two ribbons down the back.
    hat(tube('y', [[1.722, 0.091 * F, 0.101, 0, 0.004], [1.758, 0.092 * F, 0.102, 0, 0.004]], { seg: 12, open: 'both' }), 0x121316);
    hat(tube('y', [[1.756, 0.094, 0.104, 0, 0.004], [1.785, 0.135, 0.14, 0, 0.004], [1.8, 0.13, 0.135, 0, 0.004], [1.808, 0.05, 0.05, 0, 0.004]], { seg: 12 }), PAL.whites);
    for (const s of [-1, 1]) hat(place(box(0.022, 0.17, 0.005), s * 0.02, 1.645, 0.106, 0.18, 0, s * 0.08), 0x121316, { flat: true });
    badge(0, 1.74, -0.104);
  } else if (L.hat === 'skipcap') {
    // A fisherman's soft peaked cap.
    hat(tube('y', [[1.722, 0.092 * F, 0.102, 0, 0.006], [1.77, 0.099 * F, 0.11, 0, 0.012], [1.795, 0.086 * F, 0.096, 0, 0.014], [1.808, 0.03, 0.035, 0, 0.014]], { seg: 10, open: 'start' }), PAL.jersey);
    hat(place(slab([[-0.075, 0], [0.075, 0], [0.062, -0.058], [0, -0.072], [-0.062, -0.058]], 0.01), 0, 1.728, -0.088, -0.12), 0x141416);
  }
  if (L.goggles && L.hat === 'sidecap') {
    // A despatch rider's goggles, pushed up.
    goggles(1.742, -0.094);
    hat(tube('y', [[1.73, 0.092, 0.1, 0, 0.004], [1.752, 0.092, 0.1, 0, 0.004]], { seg: 10, open: 'both' }), PAL.belt);
  }

  // ---------------------------------------------------------------- kit
  if (L.rifle) {
    // A rifle slung muzzle up behind the right shoulder, its sling across the chest.
    const back = at(1.3).cz + at(1.3).rz + 0.03;
    const sling = (g: THREE.BufferGeometry) => place(g, 0.15, 1.22, back, 0.05, 0, -0.1);
    b.add(sling(box(0.05, 0.3, 0.09, 0, -0.33, 0.012)), PAL.rifleWood, 'chest', { flat: true });
    b.add(sling(box(0.042, 0.5, 0.052, 0, 0.05, 0)), PAL.rifleWood, 'chest', { flat: true });
    b.add(sling(post(0.013, 0.011, 0.28, 0.6, 0, -0.006, 6)), PAL.rifleSteel, 'chest');
    // The curved magazine of a rifle of the 1960s, not a wartime one.
    b.add(sling(place(box(0.028, 0.05, 0.085), 0, 0.04, 0.068, 0.15)), PAL.rifleSteel, 'chest', { flat: true });
    b.add(sling(place(box(0.028, 0.05, 0.07), 0, 0.08, 0.14, 0.55)), PAL.rifleSteel, 'chest', { flat: true });
    b.add(place(box(0.03, 0.62, 0.01), 0.05, 1.22, frontZ(1.22) - 0.006, 0.08, 0, 0.42), PAL.belt, torsoSkin, { flat: true });
  }
  if (L.roll) {
    // His greatcoat in a roll across the body, over the left shoulder and round the right hip, the ends strapped.
    const r = 0.04;
    const top: [number, number] = [-0.125 * SH, 1.495];
    const low: [number, number] = [0.165 * G, 1.0];
    const half = Math.hypot(low[0] - top[0], low[1] - top[1]) / 2;
    const c = at(1.25);
    const g = hoop(half + r * 0.85, c.rz + r * 0.9, r, 2.7, 26);
    g.rotateX(Math.PI / 2);
    g.rotateZ(Math.atan2(low[1] - top[1], low[0] - top[0]));
    const mx = (top[0] + low[0]) / 2;
    const my = (top[1] + low[1]) / 2;
    g.translate(mx, my, c.cz);
    const ux = (low[0] - top[0]) / (2 * half);
    const uy = (low[1] - top[1]) / (2 * half);
    // Two straps round it, front and back.
    b.add(g, 0x80745c, torsoSkin, { paint: (x, y) => (Math.abs(Math.abs((x - mx) * ux + (y - my) * uy) - half * 0.5) < 0.026 ? PAL.belt : undefined) });
    b.add(place(box(0.1, 0.03, 0.1), low[0] + 0.005, low[1] + 0.03, c.cz, 0, 0, 0.5), PAL.belt, 'pelvis', { flat: true });
  }
  if (L.mapCase) {
    // An officer's (or a sergeant's) flat leather map case at the left hip, its thin strap over the right shoulder.
    b.add(place(box(0.03, 0.22, 0.2), -0.205 * G, 0.92, -0.01, 0, 0, 0.05), PAL.leather, 'pelvis', { flat: true });
    b.add(place(box(0.034, 0.05, 0.204), -0.207 * G, 1.0, -0.01, 0, 0, 0.05), PAL.leatherDark, 'pelvis', { flat: true });
    b.add(place(box(0.018, 0.56, 0.01), -0.01, 1.24, frontZ(1.24) - 0.007, 0.06, 0, 0.7), PAL.leatherDark, torsoSkin, { flat: true });
  }
  if (L.headphones) {
    // Headphones round his neck: two black cups on the collarbones and the band behind.
    for (const s of [-1, 1]) b.add(place(post(0.032, 0.032, 0, 0.022, 0, 0, 8), s * 0.065, 1.47, frontZ(1.46) - 0.006, Math.PI / 2 - 0.3, 0, 0), 0x1a1b1e, 'chest');
    b.add(tube('y', [[1.49, 0.075, 0.075, 0, 0.012], [1.5, 0.075, 0.075, 0, 0.012]], { seg: 8, open: 'both' }), 0x2a2b2e, 'neck');
  }
  if (L.instrument === 'sidedrum') {
    // A side drum slung at the left thigh, white with red hoops; a stick in each hand.
    const d = place(post(0.17, 0.17, -0.065, 0.065, 0, 0, 12), -0.1, 0.84, -0.2, 0.25, 0, 0.12);
    b.add(d, PAL.red, 'pelvis', { paint: (_x, _y, _z, _nx, ny) => (Math.abs(ny) > 0.7 ? PAL.drumShell : undefined) });
    b.add(place(box(0.03, 0.62, 0.01), 0.04, 1.2, frontZ(1.2) - 0.006, 0.08, 0, -0.5), PAL.whites, torsoSkin, { flat: true });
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
    b.add(place(box(0.008, 0.008, 0.06), 0.025, 1.582, -0.115, 0.2, 0, 0), 0x2a1d14, 'head', { flat: true });
    b.add(post(0.014, 0.012, 1.57, 1.6, 0.025, -0.148, 6), 0x3e2a1a, 'head');
  }
  if (L.satchel) {
    // The despatch case on its strap: where the dispatch goes.
    b.add(place(box(0.09, 0.2, 0.26), -0.215 * G, 0.94, 0.02, 0, 0, 0.06), 0x6b4a2c, 'pelvis', { flat: true });
    b.add(place(box(0.095, 0.085, 0.265), -0.217 * G, 1.0, 0.02, 0, 0, 0.06), 0x5a3d24, 'pelvis', { flat: true });
    b.add(place(box(0.03, 0.56, 0.012), -0.01, 1.24, frontZ(1.24) - 0.005, 0.06, 0, 0.7), 0x5a3d24, torsoSkin, { flat: true });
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
  capOff?: boolean;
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
}

export function newFigureState(seed = 0): FigureState {
  const q: THREE.Quaternion[] = [];
  for (let i = 0; i < FIG_RIG.count; i++) q.push(new THREE.Quaternion());
  return { seed, anim: '', moving: false, running: false, since: 9, seated: false, started: false, q, lift: new THREE.Vector3(), mug: 0, cap: 1 };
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

/** Standing: weight on one leg and then the other, breathing, arms loose. */
function stand(p: P, t: number, seed: number, stiff: number): void {
  const sway = Math.sin(t * 0.55 + seed * 6) * (1 - stiff);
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

/** Legs, hips and arm swing for a walk (`run` 0…1 turns it into a run). */
function gait(p: P, phase: number, run: number, armSwing: number): void {
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  const amp = mix(0.46, 0.85, run);
  p.move('pelvis', -s * 0.012, mix(0.022, 0.05, run) * Math.abs(c) - mix(0.03, 0.06, run), 0);
  p.rot('pelvis', -mix(0.03, 0.1, run), -s * 0.1, s * 0.03, 'YXZ');
  p.rot('spine', -mix(0.03, 0.14, run), 0, -s * 0.02);
  p.rot('chest', -mix(0.02, 0.1, run), s * 0.16, 0, 'YXZ');
  for (let i = 0; i < 2; i++) {
    const k = i === 0 ? 1 : -1;
    const sw = k * s;
    // The knee bends as the leg comes through, and a little as it takes the weight.
    const through = Math.max(0, k * Math.cos(phase + 0.5));
    leg(p, i, sw * amp + mix(0.06, 0.2, run), 0.02, 0.05);
    shin(p, i, 0.1 + through * mix(0.85, 1.5, run) + Math.max(0, sw) * 0.1);
    foot(p, i, Math.max(0, sw) * 0.28 - Math.max(0, -sw) * 0.3 * (1 - through));
    arm(p, i, (-sw * mix(0.42, 0.85, run) + 0.05 + run * 0.15) * armSwing, 0.08, 0.2);
    fore(p, i, mix(0.28, 1.45, run) + Math.max(0, -sw) * 0.25 * armSwing);
    hand(p, i, 0.2);
  }
}

/**
 * Pose a person. Fills `pose` (the caller solves and writes it); `st` carries the easing between poses.
 * Allocation-free.
 */
export function poseFigure(pose: P, st: FigureState, f: FigurePose, look: FigureLook, dt: number): void {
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
  if (anim === 'sit') st.seated = true;
  else if (!(anim === 'flail' && !f.moving)) st.seated = false;
  let headYaw = f.headYaw;
  let headPitch = Math.max(-0.5, Math.min(0.7, f.headPitch)) * 0.85;
  let headRoll = 0;
  const rifle = look.rifle === true;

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
  } else if (f.moving && anim !== 'march') gait(pose, f.phase, f.running ? 1 : 0, 1);
  else stand(pose, t, seed, anim === 'attention' || anim === 'salute' || anim === 'march' || anim === 'play' ? 1 : 0);

  // ---- what he is doing
  switch (anim) {
    case 'idle':
      if (!f.moving) headYaw += Math.sin(t * 0.37 + seed * 9) * 0.16;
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
    case 'stir': {
      pose.rot('spine', -0.16, 0, 0);
      arm(pose, 1, 0.95 + Math.cos(t * 3) * 0.1, 0.02 + Math.sin(t * 3) * 0.16, 0.2);
      fore(pose, 1, 0.8 + Math.sin(t * 3) * 0.08);
      arm(pose, 0, 0.45, 0.12, 0.3);
      fore(pose, 0, 0.95);
      headPitch -= 0.28;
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

  // ---- what he has in his hands
  if (rifle && (anim === 'march' || anim === 'attention' || anim === 'idle' || anim === 'salute') && !f.running) {
    // On parade the right hand is on the sling at the chest.
    if (anim !== 'salute') {
      arm(pose, 1, 0.12, 0.1, 0.95);
      fore(pose, 1, 1.75);
      hand(pose, 1, 1.3, 1.4);
    }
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
      if (k < 1) pose.q[i]!.copy(st.q[i]!.slerp(pose.q[i]!, k));
      else st.q[i]!.copy(pose.q[i]!);
    }
    pose.t[I.pelvis]!.copy(st.lift.lerp(pose.t[I.pelvis]!, k));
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
  pose.scale('hat', Math.max(0.0001, st.cap));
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
  /** Where the cap sits and how it is turned (in the cast's frame), after `pose`: for what lands on it. */
  readonly hatMatrix = new THREE.Matrix4();
  private shown = false;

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
    poseFigure(c.rig, this.state, p, this.look, dt);
    const k = this.look.height / REF;
    c.root.compose(pos, c.q.setFromAxisAngle(UP, -yaw), c.s.set(k, k, k));
    c.rig.solve(c.root);
    c.rig.write(c.batch.matrices, this.slot.bone);
    c.rig.point('handR', GRIP[0], GRIP[1], GRIP[2], this.hand);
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
