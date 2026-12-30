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
  p('briefing', 'The briefing sheet'),
  p('m1/open', 'File 1: its opening'),
  p('m1/own', 'File 1: a section of its own in its suite'),
  p('m2/open', 'File 2: its opening'),
  p('m2/own', 'File 2: a section of its own in its suite'),
  p('m3/open', 'File 3: its opening'),
  p('m3/own', 'File 3: a section of its own in its suite'),
  p('m4/open', 'File 4: its opening'),
  p('m4/own', 'File 4: a section of its own in its suite'),
  p('m5/open', 'File 5: its opening'),
  p('m5/own', 'File 5: a section of its own in its suite'),
  p('m6/open', 'File 6: its opening'),
  p('m6/own', 'File 6: a section of its own in its suite'),
  p('m7/open', 'File 7: its opening'),
  p('m7/own', 'File 7: a section of its own in its suite'),
  p('m8/open', 'File 8: its opening'),
  p('m8/own', 'File 8: a section of its own in its suite'),
  p('m9/open', 'File 9: its opening'),
  p('m9/own', 'File 9: a section of its own in its suite'),
  p('free/open', 'Free flight: its opening'),
  p('places/town', 'Free flight: the town'),
  p('places/kingswear', 'Free flight: Kingswear'),
  p('places/college', 'Free flight: the College'),
  p('places/castle', 'Free flight: the castle'),
  p('places/creek', 'Free flight: the creek'),
  p('places/range', 'Free flight: the Range'),
  p('places/yard', 'Free flight: the yard'),
  p('places/evening', 'Free flight: the evening'),
  p('epilogue', 'The epilogue'),
  p('credits', 'The credits'),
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
  if (piece === 'stings' || clip === 'theme') return piece;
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
  { file: 'theme', what: 'the main theme', sets: ['vsco', 'vcsl', 'virtuosity', 'greenguitar', 'meatbass', 'weresax'], opus: 'ea5dcf9958765cf6724d06509f193694b57014c1371d16fe0f2285a473c20e1d', mp3: 'ec6b089d7fe6cfbf339d0d64f1bc34d3d91d7e3e05d88efa0aa66d6652ec228b' },
  { file: 'day', what: 'the day suite and its trouble', sets: ['vsco', 'vcsl', 'virtuosity', 'swirly', 'greenguitar', 'meatbass', 'pastabass'], opus: '178015b9eae25c58b67b4e3742fd1200c0193438b955dc71274fb92a0cb04c34', mp3: '7c55ed5b8c86842b6c1ecb16f75a0e62f37b31d8fa1b7ef3ab58c5e2e02cd2df' },
  { file: 'night', what: 'the night suite and its trouble', sets: ['vsco', 'vcsl', 'virtuosity', 'swirly', 'greenguitar', 'meatbass', 'pastabass'], opus: '81719fb37cf931c423f4cf04b1754b4933f0b93b3789081427e157a65cc5381f', mp3: '756c09b8d48b6fbfd165b4016d2fa2bae3e264647b72039a4d63b8dfafa0ba15' },
  { file: 'action', what: 'the action', sets: ['vsco', 'vcsl', 'virtuosity', 'greenguitar', 'pastabass', 'weresax'], opus: '7d1820f3acfdbf583e243e342a15f671b01c650c31898b20f6848666b37f0dd6', mp3: '00e31faa21e1d186974f78ec61da683cd13905ac1f4d676ae3a4c39a16765c6d' },
  { file: 'ends', what: 'the end sheets’ two pieces', sets: ['vsco', 'vcsl', 'virtuosity', 'greenguitar', 'meatbass'], opus: 'cc980cc519d296557671a443d50d432cf4e1fed4a96679a41e619cb7587a29a3', mp3: 'fc17a3cec4138bf61bc4bd31482d2d1f6425c95d5b88d1cda270dfbb12f273f0' },
  { file: 'stings', what: 'the stings', sets: ['vsco', 'vcsl', 'virtuosity', 'swirly', 'greenguitar', 'meatbass', 'pastabass', 'weresax'], opus: '6a7b404732e1b31706eeaa02fb851a14fc266c66f8eb633ee9ed8e0d6f5afd22', mp3: '53425ac0c748fd136b5e56304666ca6b5ee897d093ea698ec125caccbfc033ce' },
  { file: 'briefing', what: 'the briefing sheet’s music', sets: ['vsco', 'vcsl', 'virtuosity', 'swirly', 'greenguitar', 'meatbass'], opus: '7cc5a11470eefb404e24404f38b04c6852e4c83d503bd3712d4327239ee6e1df', mp3: '47cd134532275f8f4490357133ce32c692525575196733cfc2824bf5840f3094' },
  { file: 'm1', what: 'File 1’s opening and its own section', sets: ['vsco', 'vcsl', 'virtuosity', 'swirly', 'greenguitar', 'meatbass'], opus: '7137f6b475486615505064dff343d4019322dba15cfcba2123da4c7a49d646a6', mp3: 'd6ad64ce99e92a066b9e291cd61442c7db279807ac65306290d9ec1fd1011376' },
  { file: 'm2', what: 'File 2’s opening and its own section', sets: ['vsco', 'vcsl', 'swirly'], opus: 'c122b79afb78c79afb502d0c2be033b46ebdf6eda7258d86a494281a003ee33c', mp3: '98d1f892350e1d6064d631ac1a49490c52b0c944f5387878df297f8b18137a63' },
  { file: 'm3', what: 'File 3’s opening and its own section', sets: ['vsco', 'vcsl', 'virtuosity', 'swirly', 'greenguitar', 'meatbass'], opus: '179ce5c311be7092c5fca0efe1d0fbb5525f15ff8295eef440821d20d15d4ef9', mp3: '2b5fc514c0dfd739bbe61015d846ae696bcb221e1318aced33e792cffacf2746' },
  { file: 'm4', what: 'File 4’s opening and its own section', sets: ['vsco', 'vcsl', 'virtuosity', 'swirly', 'greenguitar', 'meatbass'], opus: '0b01a65d5494dbf09003e9f3ce47be8ee030a9a777a9b8278780edd1984ff4b3', mp3: '511af9e4742fdc8910ac01529c0e4357e2b8d464a3868b50ab720ca6bdbaca02' },
  { file: 'm5', what: 'File 5’s opening and its own section', sets: ['vsco', 'vcsl', 'virtuosity', 'swirly', 'meatbass'], opus: '41aad08bf9cc2cf7771c63ebd4e44ed7dae11b374308c64aa8fd4cdf95682d48', mp3: 'ca7f284e64fac5d79e9fc78f7f48c4290cb30dea8d74ab17910370a59f569711' },
  { file: 'm6', what: 'File 6’s opening and its own section', sets: ['vsco', 'vcsl', 'swirly', 'meatbass'], opus: '6c7e4453be4148fedde34a34e0fadcde052a5eb6d43bf827edb2d15e5f210a51', mp3: '8e6b257ddfe22c5e8c33416fc1768386caf897e8344411a8dd1b9135291fe9c4' },
  { file: 'm7', what: 'File 7’s opening and its own section', sets: ['vsco', 'vcsl', 'virtuosity', 'swirly', 'greenguitar', 'meatbass', 'weresax'], opus: '6f4bf1d34e8eefc71c75e6b04bce4e0909a6861018d6d8dfd4b63906684688bf', mp3: 'b635afa519a9ef3cf5a2cd150987670b8fdb0e3e30c5036a50501c2ed31e866b' },
  { file: 'm8', what: 'File 8’s opening and its own section', sets: ['vsco', 'vcsl', 'swirly', 'meatbass'], opus: '1a775a399d03466cb1e59fab5d725cc7ea11786fa174d65c97f86a736af50f2f', mp3: '2be9947c46e100a1373e4b6700fbb83da2332da61dce7bff86d86f57de21c500' },
  { file: 'm9', what: 'File 9’s opening and its own section', sets: ['vsco', 'vcsl', 'swirly', 'greenguitar', 'meatbass', 'pastabass', 'weresax'], opus: '0d8d62a26d29bb1002a83dc1c6a1e3a5a296adfbb29e80fe0c989184c0055a43', mp3: 'f83e7baa86ace48a6cf9de28d32543e24b5b844a58a573148778173d3de18d40' },
  { file: 'free', what: 'free flight’s opening', sets: ['vsco', 'vcsl', 'virtuosity', 'greenguitar', 'meatbass'], opus: '783491f715b6cd3110476389569a60f7a96b6a2b9a6cd0758b0d20e9ce32ee0f', mp3: '8c94c4d40eb4e90a1bd5097f7863ce3b75f36d26a289f288c5e9c404f040e3a2' },
  { file: 'places', what: 'free flight’s seven places and its evening', sets: ['vsco', 'vcsl', 'virtuosity', 'swirly', 'greenguitar', 'meatbass', 'weresax'], opus: '3dc45faec611215c7ce2a1656892f3f4d66acb31e575c654dde34f9ccf1c742b', mp3: 'c47070faf0414470fe08d04fe2682cf455dc9298e761e3c701d065a45a102a68' },
  { file: 'epilogue', what: 'the epilogue', sets: ['vsco', 'vcsl'], opus: '194689697c6edd49b4139d3b80707d0e59cb5886297f2918ff061c2608ddd8bc', mp3: '3d7a14ed10b2f5c911cde2220cb9f6f026fff4011472a5d59c46b75618faa37a' },
  { file: 'credits', what: 'the credits', sets: ['vsco', 'vcsl', 'virtuosity', 'swirly', 'greenguitar', 'meatbass', 'weresax'], opus: '0ad928ef3d4b17566e532e93ff71dabd72fc64126bfd09fedde425229aef441f', mp3: '0260f7084775ec9ebde50897eeb9fee14908ef831f0ee3ec5304a852a61cd755' },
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
  { id: 'district', code: 'fx/defs/district.ts', what: 'what each place says of itself: draughts, a paper boat’s crease, gunports, washing, the ferry’s ramp, St Saviour’s clock, and the rest of the town' },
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
