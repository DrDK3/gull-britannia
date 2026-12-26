/**
 * Honours and awards (the owner, 15 December 2026: "a medal award system and display method for in-game and free
 * flight achievements"; backlog O-64). Section G awards medals, grudgingly and itemised; the garrison issues forms
 * of its own for what was done to its property. The player collects both.
 *
 * Three parts, all DOM-free and deterministic:
 *  - MEDALS, the table: every medal's name, who awards it, its classes, its ribbon (colours drawn in code), its one-line
 *    citation, the hint for one not yet earned (null: secret, shown as "Classified"), and where it can be earned.
 *  - `earned(tally)`, a pure function from what a play-through did (a Tally) to the medal and class each rule gives.
 *  - MedalWatch, a mission's observer (like the narrator: it reads and changes nothing that is played) that keeps the
 *    Tally on the simulation's clock and says, step by step, which medals have just been earned or raised.
 *
 * And the medal case as kept between visits (MedalCase: which medal, which class, the file it was first earned in):
 * read leniently (a bad value is ignored, never thrown on), and only ever added to: an award is given once, its class
 * can rise, and earning is never lost by failing later.
 *
 * A new medal is one entry in MEDALS (and, if the game does not yet keep what it needs, one field of Tally filled by
 * MedalWatch) and one test in tests/gull/medals.test.ts that earns it and fails to.
 */
import { CAR } from './carriage';
import { BATTERY_LINES } from './battery';
import { BREAKWATER, CRUISER, deckAt, deckHalfAt, inCruiser } from './cruiser';
import { enteredCount, FieldWatch } from './fieldbook';
import { Mode, RADIUS } from './gull';
import type { Mission, Results } from './mission';
import { STATIONS, thresholds } from './survey';
import { inPassages } from './passages';
import { SPECIES } from './wildlife';

// ------------------------------------------------------------------ the table

/** Who awards it: Section G (a medal on a ribbon) or the garrison (a form, in duplicate). */
export type Issuer = 'section' | 'garrison';

/** Where a medal can be earned: a file, free flight, or anywhere the gull flies. */
export type MedalWhere = 'm1' | 'm2' | 'm3' | 'm4' | 'm5' | 'm6' | 'm7' | 'm8' | 'm9' | 'free';

/** A ribbon: its stripes from one edge to the other (colour, relative width). Drawn in code (ui/MedalArt.tsx). */
export type Ribbon = readonly (readonly [string, number])[];

/** The medal's own outline, drawn in code. A form is the garrison's: a sheet with a rubber stamp. */
export type MedalShape = 'disc' | 'oval' | 'octagon' | 'lozenge' | 'shield' | 'scallop' | 'hexagon' | 'form';

/** What is struck on its face. */
export type Emblem = 'gull' | 'wave' | 'tower' | 'anchor' | 'wheel' | 'cup' | 'key' | 'folder' | 'theodolite' | 'ship' | 'rails' | 'ticket' | 'clock' | 'plumb' | 'crumb' | 'boot' | 'feather' | 'hat' | 'missile' | 'glasses';

export interface Medal {
  id: string;
  name: string;
  issuer: Issuer;
  /**
   * The classes, lowest first (a medal of one class has none). A class shows on the ribbon (a bar for the second, a
   * rosette for the third of three) and in the metal (bronze, silver, gilt).
   */
  classes?: readonly string[];
  ribbon: Ribbon;
  shape: MedalShape;
  emblem: Emblem;
  /** One line, for the sheet and the case: a memorandum, not a joke explained. */
  citation: string;
  /** What to do, for one not yet earned; null: secret ("Classified" until earned). */
  hint: string | null;
  /** Where it can be earned; undefined: anywhere the gull flies (every file and free flight). */
  where?: readonly MedalWhere[];
  /** The garrison's form number (forms only): digits and strokes, never a key's letter. */
  form?: string;
  /** The rule: the class this run's tally earns (0: none; 1 the lowest; classes.length the highest). */
  rule: (t: Tally) => number;
}

/** The six files of the campaign (File 7 is its postscript). */
export const CAMPAIGN_FILES = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'] as const;
/** How long a ride must last, under way, to be a ride (s). */
export const RIDE_S = 5;
/** Moving at least this fast (m/s, in plan): under way. */
export const UNDER_WAY = 1;
/** The kinds of conveyance that count for the Season Ticket, and how many each class wants. */
export const RIDE_KINDS = ['ferry', 'steamer', 'road', 'train', 'tank', 'submarine'] as const;
export type RideKind = (typeof RIDE_KINDS)[number];
export const SEASON_AT = [2, 3, 5] as const;
/** (enrich3) The Long Loan's classes: this many of the five things taken in one flight. */
export const LOAN_AT = [1, 3, 5] as const;
/** The Long Sortie's classes: this long on the wing without touching anything (s). */
export const SORTIE_AT = [120, 300, 600] as const;
/** The Plumb Line: a drop that hit something after falling this far (m). */
export const PLUMB_M = 40;
/** The survey's classes: the thresholds of Form 27G (a third, two thirds, all). */
// (finder, D142) Counted over the stations out of doors: the Old Battery's, inside, is the way into File 8 and moves no
// class of an old save.
export const SURVEY_AT = thresholds(STATIONS.filter((s) => !s.indoor).length).map((t) => t.at);
/**
 * (badges, O-114) The Field Glasses' classes: this many species in the spotter's book, a fifth of the registry's, half
 * and four fifths. (Not all of it: a rare creature is about only some of the time, and the whole book is a badge.)
 */
export const BOOK_AT = [0.2, 0.5, 0.8].map((k) => Math.round(k * SPECIES.length));
/** The College cupola's survey station (survey.ts 'college'): a landing on it, from any file. */
export const CUPOLA = STATIONS.find((s) => s.id === 'college')!;
/** Within this in plan of the station's point, and no more than this under its top (m). */
export const CUPOLA_REACH = { plan: 3.2, below: 1 };
/** The forecastle, for the clasp: ahead of the face of A turret (her frame's z, negative forward). */
export const FOCSLE_Z = -73;
/** (mission.ts TRAIN_OFF_M) A gull this near the file's edge on a train is put off it by the mission, not by herself. */
export const TRAIN_EDGE_M = 30;

/** The file medals' classes: closed; closed unseen; closed without a question raised. */
const FILE_CLASSES = ['Third Class', 'Second Class', 'First Class'] as const;

/** What a play-through did, as the medals read it. Plain data: a test can write one by hand. */
export interface Tally {
  /** The operation: 'm1' to 'm9', or 'free'. */
  op: string;
  /** How the file ended, once it has (free flight never ends). */
  outcome?: 'complete' | 'compromised';
  /** At the end: times a soldier was sure, times one wondered, deliberate hits on the watchers (scoring.ts). */
  spotted: number;
  questions: number;
  watcherHits: number;
  /** Operations ever completed, this one included once it is. */
  filesDone: string[];
  /** Form 27G's stations fixed, all visits together (free flight). */
  surveyFixed: number;
  /** The longest time on the wing without touching anything (s). */
  longestWing: number;
  /** The longest fall of one of the operative's own drops that hit something (m). */
  longestFall: number;
  /** Kinds of conveyance ridden, standing, under way for RIDE_S. */
  rode: RideKind[];
  /** Off a moving train's roof by herself, before the tunnel or the file's edge put her off. */
  trainRoofOff: boolean;
  /** Stood on the cruiser's forecastle. */
  focsle: boolean;
  /** Stood on the College cupola. */
  cupola: boolean;
  /** The garrison's missile batteries come near in free flight (battery.ts BATTERY_LINES: within each one's radius). */
  batteries: string[];
  /** What the town did (townsfolkPlay.ts): food given, kicks, swats off a head, food taken by another gull. */
  fed: number;
  kicked: number;
  swatted: number;
  stolen: number;
  /** What the garrison did: chalked by Tank 217's round, struck by a jet, struck by a helicopter's blades. */
  chalked: number;
  jetStrikes: number;
  heliStrikes: number;
  /** (O-74) A missile battery tracked the gull, lost it and stood down (samPlay.ts `hid`). */
  samLost: number;
  /** Carried off inside the train (the file lost to it). */
  carriedOff: boolean;
  /** Times Pte Osipov counted the gulls aloud (File 3). */
  counted: number;
  /** Times File 2's formation was broken. */
  paradeBroken: number;
  /** (passages, O-67) In free flight, went in at a way into the Old Battery (passages.ts `inPassages`). */
  passages: boolean;
  /** (D284) Droppings of the operative's own on the Premier's bust (additionsPlay.ts `washes`). */
  washes: number;
  /** (enrich3, D278) Things taken from the additions of 1967: a salmon, a loaf, sausages, a glass, a knight (additionsPlay.ts). */
  helped: number;
  /** (badges, O-114) Species in the spotter's book, all visits together, this run's among them (fieldbook.ts). */
  species: number;
}

export function emptyTally(op: string): Tally {
  return { op, spotted: 0, questions: 0, watcherHits: 0, filesDone: [], surveyFixed: 0, longestWing: 0, longestFall: 0, rode: [], trainRoofOff: false, focsle: false, cupola: false, batteries: [], fed: 0, kicked: 0, swatted: 0, stolen: 0, chalked: 0, jetStrikes: 0, heliStrikes: 0, samLost: 0, carriedOff: false, counted: 0, paradeBroken: 0, passages: false, washes: 0, helped: 0, species: 0 };
}

/** How many of `at` (ascending) `n` reaches: the class. */
const reach = (n: number, at: readonly number[]) => at.filter((a) => n >= a).length;
const yes = (b: boolean) => (b ? 1 : 0);

/** A file medal's rule: closed; unseen; and no question raised (the review's Ghost). */
function fileRule(id: MedalWhere): (t: Tally) => number {
  return (t) => {
    if (t.op !== id || t.outcome !== 'complete') return 0;
    if (t.spotted > 0) return 1;
    return t.questions === 0 && t.watcherHits === 0 ? 3 : 2;
  };
}

const fileHint = (n: number) => `Close File ${n}. Unseen, the Second Class; with no question raised, the First.`;

// Colours of the ribbons (invented: none is any real honour's).
const NAVY = '#1f2f4f';
const CREAM = '#efe6cf';
const GULLGREY = '#9aa3ab';
const BILLRED = '#c2402e';
const SEA = '#2f7a72';
const MUD = '#6b5236';
const SLATE = '#4d5866';
const STRAW = '#d9b44a';
const MAROON = '#6e2333';
const OLIVE = '#5e6b33';
const SKY = '#7fb0cf';
const RUST = '#9b4d22';
const KHAKI = '#a8955f';
const DRAB = '#7a7564';

export const MEDALS: readonly Medal[] = [
  // ---- Section G: the files
  { id: 'file.m1', name: 'The Bayard’s Cove Medal', issuer: 'section', classes: FILE_CLASSES, ribbon: [[NAVY, 3], [CREAM, 1], [BILLRED, 2], [CREAM, 1], [NAVY, 3]], shape: 'disc', emblem: 'cup', citation: 'For the removal of a dispatch from under a sentry’s teacup, during his lunch.', hint: fileHint(1), where: ['m1'], rule: fileRule('m1') },
  { id: 'file.m2', name: 'The Embankment Ribbon', issuer: 'section', classes: FILE_CLASSES, ribbon: [[SLATE, 2], [STRAW, 1], [SLATE, 1], [STRAW, 1], [SLATE, 2]], shape: 'octagon', emblem: 'feather', citation: 'For attending an inspection in a capacity the Adjutant had not foreseen.', hint: fileHint(2), where: ['m2'], rule: fileRule('m2') },
  { id: 'file.m3', name: 'The Boat Float Mud Medal', issuer: 'section', classes: FILE_CLASSES, ribbon: [[MUD, 3], [SEA, 2], [MUD, 3]], shape: 'oval', emblem: 'wave', citation: 'For work on the mud at low water, in conditions the Committee declined to inspect.', hint: fileHint(3), where: ['m3'], rule: fileRule('m3') },
  { id: 'file.m4', name: 'The Sandquay Wheel', issuer: 'section', classes: FILE_CLASSES, ribbon: [[GULLGREY, 2], [NAVY, 1], [GULLGREY, 1], [NAVY, 1], [GULLGREY, 2]], shape: 'scallop', emblem: 'wheel', citation: 'For the removal of a steering wheel from a vessel not on Section G’s inventory.', hint: fileHint(4), where: ['m4'], rule: fileRule('m4') },
  { id: 'file.m5', name: 'The Mid-River Medal', issuer: 'section', classes: FILE_CLASSES, ribbon: [[SKY, 2], [CREAM, 1], [SEA, 2], [CREAM, 1], [SKY, 2]], shape: 'hexagon', emblem: 'ship', citation: 'For an exchange in mid-river, effected with a dog and without a receipt.', hint: fileHint(5), where: ['m5'], rule: fileRule('m5') },
  { id: 'file.m6', name: 'The Last Ferry Medal', issuer: 'section', classes: FILE_CLASSES, ribbon: [[NAVY, 4], [STRAW, 1], [NAVY, 4]], shape: 'shield', emblem: 'key', citation: 'For a warrant delivered into the correct hand before the ferry left, which it then did.', hint: fileHint(6), where: ['m6'], rule: fileRule('m6') },
  { id: 'file.m7', name: 'The Elevenses Medal', issuer: 'section', classes: FILE_CLASSES, ribbon: [[MAROON, 2], [CREAM, 2], [MAROON, 2]], shape: 'lozenge', emblem: 'cup', citation: 'For services to a samovar aboard a foreign cruiser, at the customary hour.', hint: fileHint(7), where: ['m7'], rule: fileRule('m7') },
  // (archive) File 8 is found, not issued: its hint does not name it before it is found (D121).
  { id: 'file.m8', name: 'The Casemate Medal', issuer: 'section', classes: FILE_CLASSES, ribbon: [[KHAKI, 2], [CREAM, 1], [NAVY, 2], [CREAM, 1], [KHAKI, 2]], shape: 'octagon', emblem: 'folder', citation: 'For the recovery of a file from an archive that had not been visited since March, with thanks declined.', hint: 'Find a file, then close it. Unseen, the Second Class; with no question raised, the First.', where: ['m8'], rule: fileRule('m8') },
  { id: 'file.m9', name: 'The Pilot’s Post', issuer: 'section', classes: FILE_CLASSES, ribbon: [[SEA, 3], [CREAM, 1], [SEA, 1], [CREAM, 1], [SEA, 3]], shape: 'oval', emblem: 'ship', citation: 'For pilotage, in and out, of a vessel that was not there, by standing on it.', hint: fileHint(9), where: ['m9'], rule: fileRule('m9') },
  // ---- Section G: the campaign and the survey
  { id: 'campaign', name: 'The Closed Folder', issuer: 'section', ribbon: [[NAVY, 1], [BILLRED, 1], [CREAM, 3], [BILLRED, 1], [NAVY, 1]], shape: 'shield', emblem: 'folder', citation: 'For six files closed and none of them lost in the post. The folder is closed. It may be reopened.', hint: 'Close Files 1 to 6.', where: [...CAMPAIGN_FILES], rule: (t) => yes(t.outcome === 'complete' && CAMPAIGN_FILES.every((f) => t.filesDone.includes(f))) },
  { id: 'survey', name: 'The Theodolite Medal', issuer: 'section', classes: ['Chainman', 'Leveller', 'Surveyor'], ribbon: [[OLIVE, 2], [CREAM, 1], [OLIVE, 1], [CREAM, 1], [OLIVE, 2]], shape: 'disc', emblem: 'theodolite', citation: 'For the survey of an occupied town by standing still on it, repeatedly.', hint: `Free flight: fix the survey’s stations for Form 27G. ${SURVEY_AT[0]} for the first class.`, where: ['free'], rule: (t) => (t.op === 'free' ? reach(t.surveyFixed, SURVEY_AT) : 0) },
  // ---- Section G: flying
  { id: 'cupola', name: 'The Cupola Clasp', issuer: 'section', ribbon: [[MAROON, 1], [CREAM, 1], [NAVY, 3], [CREAM, 1], [MAROON, 1]], shape: 'octagon', emblem: 'clock', citation: 'For a landing on the College cupola without damage to the clock, or to the College.', hint: 'Stand on the cupola of the College above the river. It is higher than it looks.', rule: (t) => yes(t.cupola) },
  { id: 'forecastle', name: 'The Forecastle Clasp', issuer: 'section', ribbon: [[SLATE, 3], [BILLRED, 1], [SLATE, 3]], shape: 'oval', emblem: 'anchor', citation: 'For standing on a foreign cruiser’s forecastle, uninvited, and not being asked to leave.', hint: 'Stand on the forecastle of the cruiser in the Range, ahead of her guns.', rule: (t) => yes(t.focsle) },
  { id: 'batteries', name: 'The Map Correction', issuer: 'section', ribbon: [[OLIVE, 2], [CREAM, 1], [BILLRED, 1], [CREAM, 1], [OLIVE, 2]], shape: 'lozenge', emblem: 'missile', citation: 'For marking on the map two installations the garrison maintains are not on it.', hint: 'Free flight: the garrison keeps missiles in two places. See both in one flight.', where: ['free'], rule: (t) => yes(t.batteries.length >= BATTERY_LINES.length) },
  { id: 'tunnel', name: 'The Tunnel Clasp', issuer: 'section', ribbon: [[RUST, 2], [CREAM, 1], [RUST, 2]], shape: 'hexagon', emblem: 'rails', citation: 'For leaving the roof of a moving train before the tunnel, unassisted and without a ticket.', hint: 'Ride the roof of a train out of Kingswear, and get off by yourself before the tunnel.', rule: (t) => yes(t.trainRoofOff) },
  { id: 'season', name: 'The Season Ticket', issuer: 'section', classes: ['Single', 'Return', 'Season'], ribbon: [[SEA, 1], [STRAW, 1], [SEA, 1], [STRAW, 1], [SEA, 1], [STRAW, 1], [SEA, 1]], shape: 'lozenge', emblem: 'ticket', citation: 'For travel on public and other conveyances while they were under way, standing.', hint: 'Ride, on your feet, something that is going somewhere. Then something else.', rule: (t) => reach(t.rode.length, SEASON_AT) },
  { id: 'sortie', name: 'The Long Sortie', issuer: 'section', classes: ['Two Minutes', 'Five Minutes', 'Ten Minutes'], ribbon: [[SKY, 3], [NAVY, 1], [SKY, 3]], shape: 'disc', emblem: 'gull', citation: 'For a long time on the wing without sitting down, which the Committee has also attempted.', hint: 'Stay in the air without touching anything. Two minutes will do to begin with.', rule: (t) => reach(t.longestWing, SORTIE_AT) },
  { id: 'plumb', name: 'The Plumb Line', issuer: 'section', ribbon: [[NAVY, 2], [GULLGREY, 1], [NAVY, 1], [GULLGREY, 1], [NAVY, 2]], shape: 'lozenge', emblem: 'plumb', citation: 'For a drop of not less than forty metres that arrived where it was meant to.', hint: 'Hit something from forty metres up.', rule: (t) => yes(t.longestFall >= PLUMB_M) },
  // (badges, O-114) The spotter's book as a whole (fieldbook.ts), for how many species are in it.
  { id: 'fieldbook', name: 'The Field Glasses', issuer: 'section', classes: ['Pencil', 'Ink', 'Indelible Ink'], ribbon: [[OLIVE, 1], [STRAW, 2], [SEA, 1], [STRAW, 2], [OLIVE, 1]], shape: 'oval', emblem: 'glasses', citation: 'For looking at things that were not the garrison, in the Section’s time, and writing them down.', hint: `Fill the field book by looking. ${BOOK_AT[0]} kinds of creature for the first class.`, rule: (t) => reach(t.species, BOOK_AT) },
  // ---- Section G: what the town does to a gull
  { id: 'crumb', name: 'The Charitable Crumb', issuer: 'section', ribbon: [[STRAW, 2], [BILLRED, 1], [STRAW, 2]], shape: 'scallop', emblem: 'crumb', citation: 'For accepting food from a member of the public, within the ration.', hint: 'Let somebody in the town feed you.', rule: (t) => yes(t.fed > 0) },
  { id: 'boot', name: 'The Shoe Leather Ribbon', issuer: 'section', ribbon: [[MUD, 2], [CREAM, 1], [MUD, 1], [CREAM, 1], [MUD, 2]], shape: 'octagon', emblem: 'boot', citation: 'For being kicked at by a member of the public and declining to take it personally.', hint: 'Walk among the townspeople. Not all of them are fond of gulls.', rule: (t) => yes(t.kicked > 0) },
  { id: 'colleague', name: 'The Colleague’s Share', issuer: 'section', ribbon: [[GULLGREY, 3], [STRAW, 1], [GULLGREY, 3]], shape: 'disc', emblem: 'feather', citation: 'For lunch removed by another gull. The other gull has not been traced.', hint: 'Leave food lying in the town for a moment too long.', rule: (t) => yes(t.stolen > 0) },
  // (enrich3, D290) What the additions of 1967 have lying about (additions67.ts ADDITION_THINGS), in one flight.
  { id: 'loan', name: 'The Long Loan', issuer: 'section', classes: ['One Item', 'Three Items', 'Five Items'], ribbon: [[SEA, 2], [CREAM, 1], [MUD, 1], [CREAM, 1], [SEA, 2]], shape: 'hexagon', emblem: 'cup', citation: 'For things borrowed from the public and the garrison, with every intention of returning them.', hint: 'Six things about the town and the creek are not being held by anybody. Take one. The bill will do.', rule: (t) => reach(t.helped, LOAN_AT) },
  { id: 'hatstand', name: 'The Hat Stand', issuer: 'section', ribbon: [[BILLRED, 1], [NAVY, 1], [BILLRED, 1], [NAVY, 1], [BILLRED, 1]], shape: 'shield', emblem: 'hat', citation: 'For standing briefly on a member of the public, who was not consulted and said so.', hint: null, rule: (t) => yes(t.swatted > 0) },
  // ---- The garrison's forms
  { id: 'g.chalked', name: 'Certificate of Chalking', issuer: 'garrison', form: 'Form 217/4', ribbon: [[KHAKI, 3], [BILLRED, 1], [KHAKI, 3]], shape: 'form', emblem: 'plumb', citation: 'Tank 217 certifies one gull chalked with a practice round. The chalk is to be returned.', hint: 'Fly where Tank 217’s commander can see you, and do not take cover.', where: ['m1', 'm3', 'm4', 'free'], rule: (t) => yes(t.chalked > 0) },
  // (passages, O-67) Found by going in; secret until then.
  { id: 'g.battery', name: 'Notice of Entry by an Embrasure', issuer: 'garrison', form: 'Form 64/1861', ribbon: [[KHAKI, 2], [STRAW, 1], [KHAKI, 1], [STRAW, 1], [KHAKI, 2]], shape: 'form', emblem: 'folder', citation: 'The Old Battery was entered by an embrasure. Embrasures are for guns. The garrison has filed this.', hint: 'The Old Battery, under Dartmouth Castle, has three gunports facing the sea. A gull fits.', where: ['free'], rule: (t) => yes(t.op === 'free' && t.passages) },
  { id: 'g.parade', name: 'Notice of Damage to a Parade', issuer: 'garrison', form: 'Form 2/11', ribbon: [[DRAB, 2], [STRAW, 1], [DRAB, 2]], shape: 'form', emblem: 'feather', citation: 'The Adjutant records the parade broken by gulls and asks who authorised them.', hint: 'File 2: break the formation.', where: ['m2'], rule: (t) => yes(t.op === 'm2' && t.paradeBroken > 0) },
  { id: 'g.passenger', name: 'Unauthorised Passenger, Armoured', issuer: 'garrison', form: 'Form 217/9', ribbon: [[OLIVE, 3], [CREAM, 1], [OLIVE, 3]], shape: 'form', emblem: 'ticket', citation: 'Tank 217 reports a gull riding on its hull and charges it the usual fare, which is none.', hint: 'Stand on Tank 217 while it drives.', rule: (t) => yes(t.rode.includes('tank')) },
  { id: 'g.jet', name: 'Bird Strike, Acknowledged', issuer: 'garrison', form: 'Form 9', ribbon: [[SKY, 2], [KHAKI, 1], [SKY, 2]], shape: 'form', emblem: 'feather', citation: 'The Air Regiment acknowledges one gull struck at low level, and asks that it not recur.', hint: 'Be high over the river when the Air Regiment passes. It is not recommended.', where: ['m1', 'm3', 'm4', 'free'], rule: (t) => yes(t.jetStrikes > 0) },
  { id: 'g.rotor', name: 'Rotor Return', issuer: 'garrison', form: 'Form 9/2', ribbon: [[KHAKI, 1], [SLATE, 1], [KHAKI, 1], [SLATE, 1], [KHAKI, 1]], shape: 'form', emblem: 'feather', citation: 'The Air Regiment notes a gull among the blades and a helicopter sent home. Both are under repair.', hint: null, where: ['m1', 'm3', 'm4', 'free'], rule: (t) => yes(t.heliStrikes > 0) },
  { id: 'g.sam', name: 'Notice of Target Lost', issuer: 'garrison', form: 'Form 9/5', ribbon: [[OLIVE, 2], [CREAM, 1], [SLATE, 1], [CREAM, 1], [OLIVE, 2]], shape: 'form', emblem: 'missile', citation: 'The missile battery tracked one gull and lost it behind a roof. The roof has been reported.', hint: 'When the missile battery’s siren sounds, be behind a roof before it stops.', where: ['m1', 'm3', 'm4', 'free'], rule: (t) => yes(t.samLost > 0) },
  // (D284) The Premier's bust in Royal Avenue Gardens (additionsPlay.ts).
  { id: 'g.wash', name: 'Notice of an Unscheduled Wash', issuer: 'garrison', form: 'Form 1/3', ribbon: [[KHAKI, 2], [RUST, 1], [CREAM, 1], [RUST, 1], [KHAKI, 2]], shape: 'form', emblem: 'hat', citation: 'The Premier is washed at nine and at two. A third wash is entered against one gull, with the hour.', hint: 'The Premier stands in bronze in Royal Avenue Gardens. He is kept very clean.', rule: (t) => yes(t.washes > 0) },
  { id: 'g.carried', name: 'Excess Fare Notice', issuer: 'garrison', form: 'Form 10/15', ribbon: [[MAROON, 2], [KHAKI, 1], [MAROON, 2]], shape: 'form', emblem: 'rails', citation: 'The railway carried one gull away without a ticket and has written to Section G for the fare.', hint: null, rule: (t) => yes(t.carriedOff) },
  { id: 'g.counted', name: 'Census Return', issuer: 'garrison', form: 'Form 3/9', ribbon: [[DRAB, 1], [CREAM, 1], [DRAB, 1], [CREAM, 1], [DRAB, 1]], shape: 'form', emblem: 'gull', citation: 'Pte Osipov counted the gulls aloud, twice, and enters the operative as “several”.', hint: null, where: ['m3'], rule: (t) => yes(t.op === 'm3' && t.counted > 0) },
];

export const MEDAL_IDS = MEDALS.map((m) => m.id);
export const medalById = (id: string): Medal | undefined => MEDALS.find((m) => m.id === id);
/** How many classes a medal has (1 for one without). */
export const classCount = (m: Medal): number => m.classes?.length ?? 1;
/** The name of a class (1 the lowest), or undefined for a medal of one class. */
export const className = (m: Medal, cls: number): string | undefined => m.classes?.[cls - 1];
/** "The Long Sortie, Five Minutes": the name with its class, as the toast and the sheet say it. */
export const titleOf = (m: Medal, cls: number): string => (className(m, cls) ? `${m.name}, ${className(m, cls)}` : m.name);
/** The Russian heading every garrison form carries over its English one (never smaller than it): "Form". */
export const FORM_RU = 'ФОРМА';

/** One award: a medal, and the class earned. */
export interface Award {
  id: string;
  cls: number;
}

/** What a play-through earned: every medal whose rule gives a class, in the table's order. Pure. */
export function earned(t: Tally): Award[] {
  const out: Award[] = [];
  for (const m of MEDALS) {
    const cls = Math.min(classCount(m), Math.max(0, Math.floor(m.rule(t))));
    if (cls > 0) out.push({ id: m.id, cls });
  }
  return out;
}

// ------------------------------------------------------------------ the case, as kept

/** One medal held: its class, the operation it was first earned in, and the one its class was last raised in. */
export interface Held {
  cls: number;
  first: string;
  raised?: string;
}

export interface MedalCase {
  version: 1;
  held: Record<string, Held>;
}

export const emptyCase = (): MedalCase => ({ version: 1, held: {} });

const OPS = new Set(['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'free']);

/** A stored case, as far as it can be read: unknown medals, bad classes and bad places are left out. Never throws. */
export function readCase(raw: unknown): MedalCase {
  const out = emptyCase();
  if (!raw || typeof raw !== 'object' || (raw as { version?: unknown }).version !== 1) return out;
  const held = (raw as { held?: unknown }).held;
  if (!held || typeof held !== 'object' || Array.isArray(held)) return out;
  for (const m of MEDALS) {
    const h = (held as Record<string, unknown>)[m.id] as Partial<Held> | undefined;
    if (!h || typeof h !== 'object') continue;
    const cls = typeof h.cls === 'number' && Number.isFinite(h.cls) ? Math.floor(h.cls) : 0;
    if (cls < 1) continue;
    const first = typeof h.first === 'string' && OPS.has(h.first) ? h.first : 'free';
    const e: Held = { cls: Math.min(cls, classCount(m)), first };
    if (typeof h.raised === 'string' && OPS.has(h.raised)) e.raised = h.raised;
    out.held[m.id] = e;
  }
  return out;
}

/** What entering awards on the case did: the new case (the old is not touched) and what was new or raised. */
export interface Entered {
  next: MedalCase;
  fresh: (Award & { raised: boolean })[];
}

/** Enter awards earned in operation `op`. A medal held already at that class or higher is not touched. */
export function enterAwards(c: MedalCase, awards: readonly Award[], op: string): Entered {
  const held = { ...c.held };
  const fresh: Entered['fresh'] = [];
  for (const a of awards) {
    const m = medalById(a.id);
    if (!m) continue;
    const cls = Math.min(a.cls, classCount(m));
    const was = held[a.id];
    if (was && was.cls >= cls) continue;
    held[a.id] = was ? { cls, first: was.first, raised: op } : { cls, first: op };
    fresh.push({ id: a.id, cls, raised: !!was });
  }
  return { next: fresh.length ? { version: 1, held } : c, fresh };
}

/**
 * A save from before the medals: what its progress already proves is entered, quietly (no ceremony). Each file closed
 * has its medal's lowest class (how it was closed was not kept), six closed have the Closed Folder, and the survey
 * its class by the stations fixed. Nothing held is lowered; a case that holds all this already comes back unchanged.
 */
export function backfill(c: MedalCase, filesDone: readonly string[], surveyFixed: number): MedalCase {
  const awards: Award[] = [];
  const firstOf: Record<string, string> = {};
  for (const f of ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9']) {
    if (!filesDone.includes(f)) continue;
    awards.push({ id: `file.${f}`, cls: 1 });
    firstOf[`file.${f}`] = f;
  }
  if (CAMPAIGN_FILES.every((f) => filesDone.includes(f))) {
    awards.push({ id: 'campaign', cls: 1 });
    firstOf['campaign'] = 'm6';
  }
  const s = reach(surveyFixed, SURVEY_AT);
  if (s > 0) {
    awards.push({ id: 'survey', cls: s });
    firstOf['survey'] = 'free';
  }
  let next = c;
  for (const a of awards) next = enterAwards(next, [a], firstOf[a.id]!).next;
  return next;
}

/** "9 of 26": how many medals are held. */
export const heldCount = (c: MedalCase): number => MEDALS.filter((m) => c.held[m.id]).length;

/** One medal on the end sheet: earned in this run, at what class, and whether that was new to the case. */
export interface RunAward extends Award {
  fresh: boolean;
}

// ------------------------------------------------------------------ the watch

/** What the watch is told at the start: the files done before, and the case as it stood. */
export interface WatchStart {
  filesDone: readonly string[];
  held: MedalCase;
}

/**
 * The medals' observer of one run. Attach it to a mission (it joins `watchers`, stepped after each step in play); it
 * keeps the Tally from what the mission and its parts already count, on the mission's clock, and collects in `fresh`
 * the medals earned or raised since it was last emptied. It reads and changes nothing that is played.
 */
export class MedalWatch {
  readonly tally: Tally;
  /** Awards earned or raised since the controller last took them. */
  fresh: Award[] = [];
  /** The class of each medal as it stood when the run began, and as it stands now (the case and this run together). */
  private readonly before: Record<string, number> = {};
  private readonly best: Record<string, number> = {};
  /** Seconds on the wing now; the ride now (what, how long under way, on the roof); a cupola spot, once found. */
  private wing = 0;
  private ride: { key: string; kind?: RideKind; t: number; roof: boolean } | undefined;
  private cupolaTop: number | undefined;

  constructor(
    readonly m: Mission,
    start: WatchStart,
  ) {
    this.tally = emptyTally(m.id);
    this.tally.filesDone = [...start.filesDone];
    for (const [id, h] of Object.entries(start.held.held)) this.before[id] = this.best[id] = h.cls;
    this.tally.surveyFixed = this.surveyCount();
  }

  attach(): this {
    this.m.watchers.push(this);
    return this;
  }

  /** One step of play: read what happened, then see what it earned. */
  step(dt: number): void {
    this.read(dt);
    this.check();
  }

  /** The file is over: its outcome and the review's figures, then what that earned. Call once, with the review. */
  finish(r: Results): void {
    const t = this.tally;
    this.read(0);
    t.outcome = r.outcome;
    t.spotted = r.stats.spotted;
    t.questions = r.stats.questions;
    t.watcherHits = r.stats.watcherHits;
    if (r.outcome === 'complete' && !t.filesDone.includes(r.missionId)) t.filesDone.push(r.missionId);
    this.check();
  }

  /** Everything this run has earned, each marked new where it was more than the case held when the run began. */
  runAwards(): RunAward[] {
    return earned(this.tally).map((a) => ({ ...a, fresh: a.cls > (this.before[a.id] ?? 0) }));
  }

  /** Take what has been earned or raised since the last call. */
  take(): Award[] {
    const f = this.fresh;
    this.fresh = [];
    return f;
  }

  private check(): void {
    for (const a of earned(this.tally)) {
      if (a.cls <= (this.best[a.id] ?? 0)) continue;
      this.best[a.id] = a.cls;
      this.fresh.push(a);
    }
  }

  private surveyCount(): number {
    return (this.m as unknown as { survey?: { count?: number } }).survey?.count ?? 0;
  }

  /** Read the mission: everything here only looks. */
  private read(dt: number): void {
    const m = this.m;
    const t = this.tally;
    const g = m.gull;
    // The wing: time in the air without touching anything (a tumble is still in the air).
    this.wing = g.isAirborne() ? this.wing + dt : 0;
    t.longestWing = Math.max(t.longestWing, this.wing);
    t.longestFall = Math.max(t.longestFall, m.stats.longestFall);
    // What the town, the garrison and the Air Regiment have done, as they count it themselves.
    t.fed = m.people.stats.fed;
    t.kicked = m.people.stats.kicked;
    t.swatted = m.people.stats.swatted;
    t.stolen = m.people.stats.stolen;
    t.chalked = m.garrison.stats.chalked;
    t.jetStrikes = m.jets.stats.strikes;
    t.heliStrikes = m.helis.stats.strikes;
    t.samLost = m.sam.stats.hid;
    t.washes = m.additions.stats.washes;
    t.helped = m.additions.taken;
    t.carriedOff = m.carriedOff;
    if (m.id === 'm3') t.counted = (m as unknown as { watch?: { counts?: number } }).watch?.counts ?? 0;
    if (m.id === 'm2') t.paradeBroken = (m as unknown as { brokenCount?: number }).brokenCount ?? 0;
    t.surveyFixed = Math.max(t.surveyFixed, this.surveyCount());
    const book = m.watchers.find((w) => w instanceof FieldWatch);
    // (Only a run that entered something: the end of any other has no business with it.)
    if (book?.run.fresh.length) t.species = enteredCount(book.book);
    const still = g.mode === Mode.Ground || (g.isPerched() && g.mode !== Mode.Water);
    if (still) {
      if (!t.focsle) t.focsle = this.onForecastle();
      if (!t.cupola) t.cupola = this.onCupola();
    }
    if (m.id === 'free' && !t.passages && m.world.rooms.length && inPassages(g.pos.e, g.pos.n, g.pos.h)) t.passages = true;
    if (m.id === 'free') for (const b of BATTERY_LINES) if (!t.batteries.includes(b.id) && Math.hypot(g.pos.e - b.at[0], g.pos.n - b.at[1]) < b.r) t.batteries.push(b.id);
    this.readRide(dt);
  }

  /** Standing on the cruiser's forecastle deck, ahead of A turret. */
  private onForecastle(): boolean {
    const g = this.m.gull;
    if (Math.hypot(g.pos.e - CRUISER.e, g.pos.n - CRUISER.n) > CRUISER.length) return false;
    const q = inCruiser(g.pos.e, g.pos.n);
    if (q.z > FOCSLE_Z || Math.abs(q.x) > deckHalfAt(q.z)) return false;
    const feet = g.pos.h - RADIUS - this.m.world.waterLevel;
    const deck = deckAt(q.z);
    return feet > deck - 0.7 && feet < deck + BREAKWATER.height + 0.5;
  }

  /** Standing on the College cupola's top (the survey's station there). */
  private onCupola(): boolean {
    const g = this.m.gull;
    if (Math.hypot(g.pos.e - CUPOLA.e, g.pos.n - CUPOLA.n) > CUPOLA_REACH.plan) return false;
    if (this.cupolaTop === undefined) {
      const W = this.m.world;
      const q = [-0.25, 0, 0.25];
      this.cupolaTop = Math.max(...q.flatMap((de) => q.map((dn) => W.footAt(CUPOLA.e + de, CUPOLA.n + dn))));
    }
    return g.pos.h - RADIUS > this.cupolaTop - CUPOLA_REACH.below;
  }

  /** What the gull is standing on that is under way, and for how long; and how a ride on a train's roof ended. */
  private readRide(dt: number): void {
    const m = this.m;
    const g = m.gull;
    const t = this.tally;
    const pl = g.mode === Mode.Ground ? g.riding : undefined;
    const prev = this.ride;
    if (!pl) {
      // Off a train's roof, by herself: in the air, the train still going, and not where the mission puts her off.
      if (prev?.kind === 'train' && prev.roof && prev.t >= RIDE_S && g.mode === Mode.Air) {
        const mv = m.world.platforms.find((p) => p.id === prev.key)?.mover;
        const going = !!mv && Math.hypot(mv.vel.e, mv.vel.n) >= UNDER_WAY;
        if (going && !mv.data['alight'] && m.world.edgeRoom(g.pos.e, g.pos.n) > TRAIN_EDGE_M) t.trainRoofOff = true;
      }
      this.ride = undefined;
      return;
    }
    const kind = rideKind(pl.id, pl.mover?.kind);
    const v = pl.mover ? Math.hypot(pl.mover.vel.e, pl.mover.vel.n) : Math.hypot(pl.vel.e, pl.vel.n);
    const roof = kind === 'train' && !!pl.mover && g.pos.h - RADIUS - pl.mover.pose.h > CAR.ceiling;
    const r = prev && prev.key === pl.id ? prev : { key: pl.id, kind, t: 0, roof };
    r.roof = roof;
    if (v >= UNDER_WAY) r.t += dt;
    this.ride = r;
    if (kind && r.t >= RIDE_S && !t.rode.includes(kind)) t.rode.push(kind);
  }
}

/** What kind of conveyance a platform is, for the Season Ticket (undefined: one that does not count). */
export function rideKind(id: string, moverKind?: string): RideKind | undefined {
  if (id.startsWith('steamer:') || id === 'duke') return 'steamer';
  if (id.startsWith('river:') || id === 'ferry') return 'ferry';
  if (id.startsWith('train:') && moverKind !== 'train-doors') return 'train';
  if (id.startsWith('garrison:')) return 'tank';
  if (id === 's197') return 'submarine';
  if (moverKind === 'car' || moverKind === 'bus') return 'road';
  return undefined;
}
