/**
 * The ledger of the game's audio (agent score67): what every piece, instrument, effect, room and shipped sound file is,
 * where it came from, and by what licence it is here. The readable copy is docs/sound/ledger.md, written from this by
 * tools/music/ledger.ts. tests/gull/audioLedger.test.ts holds the table to the code and to the files: a new cue, a new
 * instrument, a new family of effects or a new sound file fails there until it has its line.
 *
 * The rule for a recording: CC0 or CC BY, the licence's own text read where the recording is published and kept in the
 * repository beside the files. Nothing marked share-alike or non-commercial, nothing "royalty free" with no licence to
 * read, and nothing whose licence could not be read. Of an old tune: its composer must be long enough dead for both
 * the United Kingdom and the United States, and the line says so. There is none in the score today.
 */
import type { InstName } from './music/instruments';

/** The licences anything in the ledger may be under. */
export const LICENCES = {
  own: 'MIT, the repository’s own (LICENSE)',
  cc0: 'CC0 1.0 Universal',
  ccby3: 'CC BY 3.0',
  ccby4: 'CC BY 4.0',
  pd: 'public domain (composition)',
} as const;
export type Licence = keyof typeof LICENCES;

export interface Piece {
  /** The cue's name in the score (cues.ts, cues67.ts), or the family made to order ('tension', 'sting:medal'). */
  id: string;
  title: string;
  date: string;
  licence: Licence;
  /** New in the score of 1967, reworked in it, or as it was. */
  was: 'new' | 'reworked' | 'kept';
  /** An old tune's composer, dates and why it is free; every line without this is original. */
  old?: string;
}

const DAY = '27 December 2026';
const FIRST = '22 December 2026';
const p = (id: string, title: string, was: Piece['was'] = 'new', date = was === 'new' ? DAY : FIRST): Piece => ({ id, title, date, licence: 'own', was });

/** The compositions. Every one was written for this game; none is, quotes or is arranged from another piece. */
export const PIECES: readonly Piece[] = [
  p('title', 'The theme', 'reworked'),
  p('title2', 'The theme, after File 4'),
  p('m1', 'File 1: morning on the quay', 'kept'),
  p('m2', 'File 2: the garrison’s march (its trio new)', 'reworked'),
  p('m3', 'File 3: noon on the mud', 'kept'),
  p('m4', 'File 4: a submarine at night', 'kept'),
  p('m5', 'File 5: dawn in the mist', 'kept'),
  p('m6', 'File 6: the gale', 'reworked'),
  p('m7', 'File 7: the hornpipe', 'kept'),
  p('m8', 'File 8: the archive', 'kept'),
  p('m9', 'File 9: a periscope at dusk', 'kept', '26 December 2026'),
  p('m9out', 'File 9: outward bound'),
  p('free', 'Free flight', 'reworked'),
  p('results', 'The review', 'kept'),
  p('results_lost', 'The review, compromised', 'kept'),
  p('results_m9', 'The review: File 9'),
  p('results_carried', 'The review: carried off by the 07.05'),
  p('epilogue', 'The epilogue', 'kept'),
  p('credits', 'The credits'),
  p('folk', 'The bandstand: three dances (the second and third new)', 'reworked'),
  ...['m1', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9'].map((f) => p(`turn_${f}`, `File ${f.slice(1)}: the turn`)),
  ...Object.entries({ town: 'the old town', kingswear: 'Kingswear and the station', college: 'the College', castle: 'the castle', creek: 'Old Mill Creek', range: 'the Range', yard: 'the yards' }).map(([k, t]) => p(`place_${k}`, `A place: ${t} (and its late version)`)),
  p('radio_beat', 'The wireless: a beat number, approved in error'),
  p('radio_polka', 'The wireless: “Tractors of the Dart Valley”'),
  p('radio_late', 'The wireless: for those at sea'),
  p('tension', 'Trouble, in every file’s key (three rungs, twelve choruses)', 'reworked'),
  p('cadence', 'Trouble over', 'kept'),
  p('sting:objective', 'An order done', 'kept'),
  p('sting:deliver', 'A delivery', 'kept'),
  p('sting:medal', 'An award', 'kept'),
  p('sting:complete', 'A file done', 'kept'),
  p('sting:lost', 'A file lost', 'kept'),
  p('sting:orders', 'An order of the day'),
  p('sting:badge', 'A badge'),
  p('sting:book', 'The field book'),
  p('sting:keepsake', 'A keepsake'),
  p('grade', 'Raised a grade (eleven of them)'),
];

/** Which line a cue's name is under: a late version, a take, a key and a grade's number are all the one piece. */
export function pieceOf(cue: string): string {
  const [kind, a] = cue.split('#')[0]!.split(':');
  if (kind === 'sting') return `sting:${a}`;
  return kind!;
}

/** A set of recordings some of the band is played from. */
export interface Source {
  id: string;
  title: string;
  by: string;
  from: string;
  /** Which state of it: a tag or a branch, and the day it was read (its files' own hashes are in the origins list). */
  at: string;
  licence: Licence;
  /** The licence's text as published with the set, kept in the repository. */
  text: string;
}
const READ = 'read 27 December 2026';
export const SOURCES: readonly Source[] = [
  { id: 'virtuosity', title: 'Virtuosity Drums', by: 'Versilian Studios and Virtuosity Musical Instruments; played by Austin McMahon', from: 'github.com/sfzinstruments/virtuosity_drums', at: `branch master, ${READ}`, licence: 'cc0', text: 'public/music/licences/virtuosity-drums.txt' },
  { id: 'greenguitar', title: 'Black And Green Guitars', by: 'Karoryfer Lecolds; recorded by Brian Wood', from: 'github.com/sfzinstruments/karoryfer.black-and-green-guitars', at: `branch master, ${READ}`, licence: 'cc0', text: 'public/music/licences/black-and-green-guitars.txt' },
  { id: 'pastabass', title: 'Pastabass', by: 'Karoryfer Lecolds', from: 'github.com/sfzinstruments/karoryfer.pastabass', at: `branch master, ${READ}`, licence: 'cc0', text: 'public/music/licences/pastabass.txt' },
  { id: 'vsco', title: 'Versilian Studios Chamber Orchestra 2, Community Edition', by: 'Versilian Studios; recorded by Sam Gossner and Simon Dalzell, cut by Elan Hickler', from: 'github.com/sgossner/VSCO-2-CE', at: `tag 1.1.0, ${READ}`, licence: 'cc0', text: 'public/music/licences/vsco-2-ce.txt' },
  { id: 'typewriter', title: 'Typewriter sounds', by: 'Cassie-OrbitGames', from: 'opengameart.org/content/typewriter-sounds', at: 'read 29 December 2026', licence: 'cc0', text: 'public/sound/licences/typewriter-sounds.txt' },
  { id: 'more202', title: '202 More Sound Effects', by: 'OwlishMedia', from: 'opengameart.org/content/202-more-sound-effects', at: 'read 29 December 2026', licence: 'cc0', text: 'public/sound/licences/202-more-sound-effects.txt' },
];

/** A sound file that goes out with the game. */
export interface Shipped {
  file: string;
  sha256: string;
  /** The recordings it was cut from, or undefined where it is the game's own. */
  source?: string;
  licence: Licence;
  what: string;
}
const CUT = 'trimmed, made mono, levelled, tuned by measurement, ended at zero and coded as IMA ADPCM (tools/music/pack-notes.ts)';
const SHORT = 'cut, high-passed, levelled (tools/foley/desk.ts); a layer of the effects that use it (fx/recorded.ts)';
const FILM = 'the film’s sound: the game’s own effects and score rendered by the game (tools/promo/sound.cjs); no recording';
export const SHIPPED: readonly Shipped[] = [
  { file: 'public/music/kit.wav', sha256: '5e59ae48784dcf0548bb4d208b23b9009e67baae0eea003277c461cb43480d33', source: 'virtuosity', licence: 'cc0', what: `39 strokes on a drum kit, bongos and a tambourine: ${CUT}` },
  { file: 'public/music/guitar.wav', sha256: '598900493b84d2568d63e95157425421843fb775d46a32123559be75617bfe3a', source: 'greenguitar', licence: 'cc0', what: `13 notes of an electric guitar: ${CUT}` },
  { file: 'public/music/bass.wav', sha256: 'b144e9dd9d3aabad283b5415d5aa419bf32de179c54cdaf21fabf1e333909b50', source: 'pastabass', licence: 'cc0', what: `9 notes of an electric bass, flat-wound and damped: ${CUT}` },
  { file: 'public/music/trumpet.wav', sha256: 'b828a0e2d04a4bdb5f713311d9a11e876b837cfc319d9694c6f1f3e21a474946', source: 'vsco', licence: 'cc0', what: `9 held notes of a trumpet: ${CUT}` },
  { file: 'public/music/trombone.wav', sha256: 'b9068741c8bc3cef160aaf54bc983621e44f45b311c62fb862267dd3e02f1afb', source: 'vsco', licence: 'cc0', what: `6 held notes of a tenor trombone: ${CUT}` },
  { file: 'public/music/piano.wav', sha256: 'e2985bb509de7c5b973119866d622c2e25dacf5998f257e6cb7d66cf66510122', source: 'vsco', licence: 'cc0', what: `13 notes of an upright piano: ${CUT}` },
  { file: 'public/sound/keys.wav', sha256: '924b44f144d09225df792ce6d96c5ddf6209632f5225c5ae1dcb7ce2a0819756', source: 'typewriter', licence: 'cc0', what: `8 strokes of a typewriter’s keys: ${SHORT}` },
  { file: 'public/sound/paper.wav', sha256: '05fae5d578dcab593924572ec543885ac628885cb08f73e61a7c413a0987d2b8', source: 'more202', licence: 'cc0', what: `8 sheets of paper handled and 2 strokes of a camera’s shutter: ${SHORT}` },
  { file: 'public/film/gull-britannia-wide.mp4', sha256: 'f882d39993ad8f5d1f78c087bcdb8bac4a0a6430ea113b26836230d29f83b55d', licence: 'own', what: FILM },
  { file: 'public/film/gull-britannia-tall.mp4', sha256: 'e49bc67b5d8f0719747fe9e3b510e1a24f996a47702f379d26e7c8b58cc069e8', licence: 'own', what: FILM },
];

/** An instrument: a model (made by the program, no recording), or a pack of recorded notes with a model to stand in. */
export interface Instr {
  name: InstName;
  what: string;
  /** The shipped file it is played from; undefined, a model alone. */
  file?: string;
  /** Where it is made. */
  code: string;
}
const model = (code: string, names: Partial<Record<InstName, string>>): Instr[] => Object.entries(names).map(([name, what]) => ({ name: name as InstName, what, code }));
const cut = (pack: string, names: Partial<Record<InstName, string>>): Instr[] => Object.entries(names).map(([name, what]) => ({ name: name as InstName, what, file: `public/music/${pack}.wav`, code: 'music/band67.ts' }));
export const INSTRUMENT_ROWS: readonly Instr[] = [
  ...model('music/instruments.ts', { vibes: 'vibraphone', celesta: 'celesta', glock: 'glockenspiel', bell: 'tubular bell', timp: 'timpani', bass: 'double bass', harp: 'harp', guitar: 'nylon guitar', bala: 'balalaika', balabass: 'contrabass balalaika', clarinet: 'clarinet', flute: 'flute', flugel: 'flugelhorn', cornet: 'cornet', euph: 'euphonium', tuba: 'tuba', bayan: 'bayan', strings: 'string section', brush: 'brush, swept', tap: 'brush, tapped', snare: 'side drum', bassdrum: 'bass drum', tamb: 'tambourine (the bandstand’s)', bleep: 'the garrison’s radio' }),
  ...cut('kit', { kick: 'bass drum of the kit', snr: 'snare', ghost: 'snare, a ghost note', xstick: 'stick across the rim', hat: 'hi-hat, closed', hato: 'hi-hat, open', hatp: 'hi-hat, by the foot', ride: 'ride cymbal', crash: 'crash cymbal', tomhi: 'high tom', tomlo: 'low tom', bongohi: 'high bongo', bongolo: 'low bongo', jingle: 'tambourine, shaken' }),
  ...cut('guitar', { egtr: 'electric guitar, damped', twang: 'electric guitar through a spring and a tremolo', fuzz: 'electric guitar through a fuzz box' }),
  ...cut('bass', { ebass: 'electric bass, with a plectrum' }),
  ...cut('trumpet', { trumpet: 'trumpet', mutetpt: 'trumpet with a cup mute (the mute is a filter)' }),
  ...cut('trombone', { trombone: 'trombone' }),
  ...cut('piano', { piano: 'upright piano' }),
  ...model('music/band67.ts', { combo: 'transistor organ', tone: 'tonewheel organ and its turning loudspeaker', epiano: 'electric piano', harpsi: 'harpsichord', cimbalom: 'cimbalom' }),
];

/** The families of effects, by the file they are made in. All are models: no recording. */
export const EFFECT_ROWS: readonly { id: string; code: string; what: string }[] = [
  { id: 'gull', code: 'fx/defs/gull.ts', what: 'the gull: calls, wings, feet, beak' },
  { id: 'water', code: 'fx/defs/water.ts', what: 'splashes, drips, lapping' },
  { id: 'people', code: 'fx/defs/people.ts', what: 'people: wordless voices, boots, tea' },
  { id: 'machines', code: 'fx/defs/machines.ts', what: 'engines, bells, whistles, timber and steel' },
  { id: 'cues', code: 'fx/defs/cues.ts', what: 'the mission’s own cues: stamp, pencil, shutter, blocks' },
  { id: 'desk', code: 'fx/defs/desk.ts', what: 'the interface’s own, on Section G’s desk: paper, a typewriter’s key, the stamp, a pencil, a teacup' },
  { id: 'birds', code: 'fx/defs/birds.ts', what: 'the birds of a Devon June' },
  { id: 'places', code: 'fx/defs/places.ts', what: 'what the places make of themselves' },
  { id: 'wildlife', code: 'fx/defs/wildlife.ts', what: 'what the wildlife says' },
  { id: 'beds', code: 'fx/beds.ts', what: 'the beds that play on: wind, water, crowds, engines' },
];

/** The nine halls, each an answer to one tap made by the program, that the effects and the score are heard in, and the short room the tools measure in. */
export const ROOM_ROWS: readonly { id: string; code: string; what: string }[] = [
  { id: 'open', code: 'fx/hall.ts', what: 'the open harbour' },
  { id: 'street', code: 'fx/hall.ts', what: 'a street' },
  { id: 'hull', code: 'fx/hall.ts', what: 'below decks' },
  { id: 'stone', code: 'fx/hall.ts', what: 'a stone casemate' },
  { id: 'quay', code: 'fx/hall.ts', what: 'a quay: one row of fronts behind, the river before' },
  { id: 'water', code: 'fx/hall.ts', what: 'out on the river' },
  { id: 'shed', code: 'fx/hall.ts', what: 'Kingswear’s train shed' },
  { id: 'carriage', code: 'fx/hall.ts', what: 'a railway carriage' },
  { id: 'high', code: 'fx/hall.ts', what: 'high over everything (no answer)' },
];
