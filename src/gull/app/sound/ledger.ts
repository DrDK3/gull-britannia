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
  /** A recorded piece's name and clip in public/music/score/score.json (`pieceOf`), or a band in the scene's tune (music/cues.ts). */
  id: string;
  title: string;
  date: string;
  licence: Licence;
  /** Recorded (tools/score), or played live by a band in the scene. */
  how: 'recorded' | 'live';
  /** An old tune's composer, dates and why it is free; every line without this is original. */
  old?: string;
}

const p = (id: string, title: string, how: Piece['how'] = 'recorded', date = '29 December 2026'): Piece => ({ id, title, date, licence: 'own', how });

/** The compositions. Every one was written for this game; none is, quotes or is arranged from another piece. */
export const PIECES: readonly Piece[] = [
  p('theme', 'The main theme'),
  p('action', 'Action: the way out'),
  p('day/amble', 'The day suite: a stroll with nothing in mind'),
  p('day/errand', 'The day suite: an errand'),
  p('day/washing', 'The day suite: washing on the line'),
  p('day/sidle', 'The day suite: along a wall'),
  p('day/gossip', 'The day suite: gossip'),
  p('day/lookout', 'The day suite: the lookout'),
  p('day/trouble', 'The day suite: trouble, three layers over either set of changes'),
  p('night/lamps', 'The night suite: lamps'),
  p('night/watch', 'The night suite: the watch'),
  p('night/cat', 'The night suite: a cat on a wall'),
  p('night/tide', 'The night suite: the tide'),
  p('night/moon', 'The night suite: the moon on the river'),
  p('night/ledger', 'The night suite: somebody’s ledger'),
  p('night/trouble', 'The night suite: trouble, three layers over either set of changes'),
  p('stings', 'Thirteen stings: an order done, a delivery, a tag, an award, the stamp, the alarm, a thing lost, the ladder up and down, a file done and not'),
  p('ends/won', 'A file done'),
  p('ends/lost', 'A file compromised'),
  p('m2', 'File 2: the garrison’s march', 'live', '22 December 2026'),
  p('folk', 'The bandstand: three dances', 'live', '22 December 2026'),
  p('radio_beat', 'The wireless: a beat number, approved in error', 'live', '27 December 2026'),
  p('radio_polka', 'The wireless: “Tractors of the Dart Valley”', 'live', '27 December 2026'),
  p('radio_late', 'The wireless: for those at sea', 'live', '27 December 2026'),
];

/** Which line a recorded clip is under: a suite's layers are one piece, and so are the stings. */
export function pieceOf(piece: string, clip: string, rung?: number): string {
  if (piece === 'stings' || clip === piece || piece === 'action') return piece;
  return `${piece}/${rung ? 'trouble' : clip}`;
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
  // The recorded score's own (agent overture; tools/score/setup.md): with the four above, at the commits in `SCORE_SETS`.
  { id: 'vcsl', title: 'Versilian Community Sample Library', by: 'Versilian Studios and its contributors', from: 'github.com/sgossner/VCSL', at: 'branch master, read 29 December 2026', licence: 'cc0', text: 'public/music/licences/vcsl.txt' },
  { id: 'swirly', title: 'Swirly Drums', by: 'Karoryfer Lecolds', from: 'github.com/sfzinstruments/karoryfer.swirly-drums', at: 'branch master, read 29 December 2026', licence: 'cc0', text: 'public/music/licences/swirly-drums.txt' },
  { id: 'meatbass', title: 'Meatbass', by: 'Karoryfer Lecolds; played by Drogomir Smolken, recorded by Ludwik Zamenhof', from: 'github.com/sfzinstruments/karoryfer.meatbass', at: 'branch master, read 29 December 2026', licence: 'cc0', text: 'public/music/licences/meatbass.txt' },
  { id: 'weresax', title: 'Weresax', by: 'Karoryfer Lecolds', from: 'github.com/sfzinstruments/karoryfer.weresax', at: 'branch master, read 29 December 2026', licence: 'cc0', text: 'public/music/licences/weresax.txt' },
];

/** A sound file that goes out with the game. */
export interface Shipped {
  file: string;
  sha256: string;
  /** The recordings it was cut from, or undefined where it is the game's own. */
  source?: string;
  /** The recorded score is played from several sets: which. */
  sets?: readonly string[];
  licence: Licence;
  what: string;
}
const CUT = 'trimmed, made mono, levelled, tuned by measurement, ended at zero and coded as IMA ADPCM (tools/music/pack-notes.ts)';
const SHORT = 'cut, high-passed, levelled (tools/foley/desk.ts); a layer of the effects that use it (fx/recorded.ts)';
const FILM = 'the film’s sound: the game’s own effects and score rendered by the game (tools/promo/sound.cjs); no recording';

/** The commit each set was at when the recorded score was made from it. */
export const SCORE_SETS: Readonly<Record<string, string>> = {
  virtuosity: '9f04cf9a734527edfbb0a4eee1f674e45bbf71bc',
  greenguitar: 'b3b3249d37dc977a1a297bd2dc053e6d9b6b805c',
  pastabass: '90135cd026db5d4fa0fe538240b4203f085f5244',
  vsco: '52ceb8232052f43e60090dbdccc6eff7d0252ac2',
  vcsl: '7f9e4b50cf48d03092cbcb8091c77bc67cd81409',
  swirly: 'c40dafe0011cb2e54c0c220ff0fa308a11fc60f5',
  meatbass: 'ac9e859564bda286ab5ec672d00ff1aa2fef2895',
  weresax: 'a4d756b21d2a573aca0d840cce7e71ba5effd4c6',
};
/** The recorded score's files: what each holds, the sets it is played from, and its two codings' SHA-256 (tools/score/make.py --ship writes them to score.json). */
const SCORE: readonly { file: string; what: string; sets: readonly string[]; opus: string; mp3: string }[] = [
  { file: 'theme', what: 'the main theme', sets: ['vsco', 'vcsl', 'virtuosity', 'greenguitar', 'meatbass', 'weresax'], opus: 'ea5dcf9958765cf6724d06509f193694b57014c1371d16fe0f2285a473c20e1d', mp3: '6747cba5ed9b2926b5f749c092790909373fa4b9d414e3464bf3179e37fc6077' },
  { file: 'day', what: 'the day suite and its trouble', sets: ['vsco', 'vcsl', 'virtuosity', 'swirly', 'greenguitar', 'meatbass', 'pastabass'], opus: '178015b9eae25c58b67b4e3742fd1200c0193438b955dc71274fb92a0cb04c34', mp3: '4343f53d6f76850c33e78726e460555bd1b88b68d4a11050fa32bc7504d14555' },
  { file: 'night', what: 'the night suite and its trouble', sets: ['vsco', 'vcsl', 'virtuosity', 'swirly', 'greenguitar', 'meatbass', 'pastabass'], opus: '81719fb37cf931c423f4cf04b1754b4933f0b93b3789081427e157a65cc5381f', mp3: 'a497d240bcbf751e8e76b1e095156a26af6d24e60b8662a2707f5c02d5374cd3' },
  { file: 'action', what: 'the action', sets: ['vsco', 'vcsl', 'virtuosity', 'greenguitar', 'pastabass', 'weresax'], opus: '7d1820f3acfdbf583e243e342a15f671b01c650c31898b20f6848666b37f0dd6', mp3: 'f42a769ca2c241eadb20f1445f4ed8277982b2191c18308d2b8ca96236c81ada' },
  { file: 'ends', what: 'the end sheets’ two pieces', sets: ['vsco', 'vcsl', 'virtuosity', 'greenguitar', 'meatbass'], opus: 'cc980cc519d296557671a443d50d432cf4e1fed4a96679a41e619cb7587a29a3', mp3: '8d46a8073d2dc951810d1ea96e5efe64d2126553e49b2c903242cdb45ca818a5' },
  { file: 'stings', what: 'the stings', sets: ['vsco', 'vcsl', 'virtuosity', 'swirly', 'greenguitar', 'meatbass', 'pastabass', 'weresax'], opus: '6a7b404732e1b31706eeaa02fb851a14fc266c66f8eb633ee9ed8e0d6f5afd22', mp3: '91c1848a8dd86261710eb014646bcc8ae5783fd12a734567b51232af96de6342' },
];
export const SHIPPED: readonly Shipped[] = [
  ...SCORE.flatMap((x) => (['opus', 'mp3'] as const).map((kind): Shipped => ({ file: `public/music/score/${x.file}.${kind}`, sha256: x[kind], sets: x.sets, licence: 'own', what: `${x.what}, ${kind === 'opus' ? 'in Opus' : 'in MP3, for a browser that has no Opus'}: written for the game and played from the sets by tools/score` }))),
  { file: 'public/music/kit.wav', sha256: '6c1f9925ae93c07de0f06bf0022d941e281d8f05a61d1cbc5855acbadb631d47', source: 'virtuosity', licence: 'cc0', what: `33 strokes on a drum kit and a tambourine: ${CUT}` },
  { file: 'public/music/guitar.wav', sha256: '598900493b84d2568d63e95157425421843fb775d46a32123559be75617bfe3a', source: 'greenguitar', licence: 'cc0', what: `13 notes of an electric guitar: ${CUT}` },
  { file: 'public/music/bass.wav', sha256: 'b144e9dd9d3aabad283b5415d5aa419bf32de179c54cdaf21fabf1e333909b50', source: 'pastabass', licence: 'cc0', what: `9 notes of an electric bass, flat-wound and damped: ${CUT}` },
  { file: 'public/music/trumpet.wav', sha256: 'b828a0e2d04a4bdb5f713311d9a11e876b837cfc319d9694c6f1f3e21a474946', source: 'vsco', licence: 'cc0', what: `9 held notes of a trumpet: ${CUT}` },
  { file: 'public/music/trombone.wav', sha256: 'b9068741c8bc3cef160aaf54bc983621e44f45b311c62fb862267dd3e02f1afb', source: 'vsco', licence: 'cc0', what: `6 held notes of a tenor trombone: ${CUT}` },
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
/** The live bands' (the recorded score's players are the sets'). */
export const INSTRUMENT_ROWS: readonly Instr[] = [
  ...model('music/instruments.ts', { guitar: 'nylon guitar', bala: 'balalaika', balabass: 'contrabass balalaika', flute: 'flute', flugel: 'flugelhorn', cornet: 'cornet', euph: 'euphonium', tuba: 'tuba', bayan: 'bayan', snare: 'side drum', bassdrum: 'bass drum', tamb: 'tambourine (the bandstand’s)' }),
  ...cut('kit', { kick: 'bass drum of the kit', snr: 'snare', ghost: 'snare, a ghost note', xstick: 'stick across the rim', hat: 'hi-hat, closed', hato: 'hi-hat, open', hatp: 'hi-hat, by the foot', ride: 'ride cymbal', crash: 'crash cymbal', tomhi: 'high tom', tomlo: 'low tom', jingle: 'tambourine, shaken' }),
  ...cut('guitar', { egtr: 'electric guitar, damped', twang: 'electric guitar through a spring and a tremolo' }),
  ...cut('bass', { ebass: 'electric bass, with a plectrum' }),
  ...cut('trumpet', { trumpet: 'trumpet' }),
  ...cut('trombone', { trombone: 'trombone' }),
  ...model('music/band67.ts', { combo: 'transistor organ', tone: 'tonewheel organ and its turning loudspeaker', epiano: 'electric piano', cimbalom: 'cimbalom' }),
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
