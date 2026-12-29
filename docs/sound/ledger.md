# The ledger of the game's audio

Written from `src/gull/app/sound/ledger.ts` by `npx tsx tools/music/ledger.ts`; do not edit it by hand. `tests/gull/audioLedger.test.ts` holds it to the code and to the files: every cue, instrument, family of effects, hall and shipped sound file has one line, and each file is the one whose SHA-256 is given.

**In short.** 50 compositions, all written for this game (28 new in the score of 1967, 6 reworked in it, 16 kept), none an old tune or an arrangement of one. 51 instruments: 29 modelled in code, 22 played from recorded notes in 6 files, all of them CC0 1.0. 10 families of effects and 9 halls, modelled in code; a few of the interface's and the orders' have a recording for a layer, CC0 1.0 as well (`src/gull/app/sound/fx/recorded.ts`). Nothing in the game's audio is under a share-alike or a non-commercial licence, and nothing is owed a fee.

## The music

Licence of every line: MIT, the repository’s own (LICENSE), but where another is given. The date is the day it was written; a piece reworked was first written on the day given and has changed since.

| Name in the code | Title | Origin | Written | In the score of 1967 | Licence |
| --- | --- | --- | --- | --- | --- |
| `title` | The theme | original, written for this game | 22 December 2026 | reworked | MIT, the repository’s own (LICENSE) |
| `title2` | The theme, after File 4 | original, written for this game | 27 December 2026 | new | MIT, the repository’s own (LICENSE) |
| `m1` | File 1: morning on the quay | original, written for this game | 22 December 2026 | kept | MIT, the repository’s own (LICENSE) |
| `m2` | File 2: the garrison’s march (its trio new) | original, written for this game | 22 December 2026 | reworked | MIT, the repository’s own (LICENSE) |
| `m3` | File 3: noon on the mud | original, written for this game | 22 December 2026 | kept | MIT, the repository’s own (LICENSE) |
| `m4` | File 4: a submarine at night | original, written for this game | 22 December 2026 | kept | MIT, the repository’s own (LICENSE) |
| `m5` | File 5: dawn in the mist | original, written for this game | 22 December 2026 | kept | MIT, the repository’s own (LICENSE) |
| `m6` | File 6: the gale | original, written for this game | 22 December 2026 | reworked | MIT, the repository’s own (LICENSE) |
| `m7` | File 7: the hornpipe | original, written for this game | 22 December 2026 | kept | MIT, the repository’s own (LICENSE) |
| `m8` | File 8: the archive | original, written for this game | 22 December 2026 | kept | MIT, the repository’s own (LICENSE) |
| `m9` | File 9: a periscope at dusk | original, written for this game | 26 December 2026 | kept | MIT, the repository’s own (LICENSE) |
| `m9out` | File 9: outward bound | original, written for this game | 27 December 2026 | new | MIT, the repository’s own (LICENSE) |
| `free` | Free flight | original, written for this game | 22 December 2026 | reworked | MIT, the repository’s own (LICENSE) |
| `results` | The review | original, written for this game | 22 December 2026 | kept | MIT, the repository’s own (LICENSE) |
| `results_lost` | The review, compromised | original, written for this game | 22 December 2026 | kept | MIT, the repository’s own (LICENSE) |
| `results_m9` | The review: File 9 | original, written for this game | 27 December 2026 | new | MIT, the repository’s own (LICENSE) |
| `results_carried` | The review: carried off by the 07.05 | original, written for this game | 27 December 2026 | new | MIT, the repository’s own (LICENSE) |
| `epilogue` | The epilogue | original, written for this game | 22 December 2026 | kept | MIT, the repository’s own (LICENSE) |
| `credits` | The credits | original, written for this game | 27 December 2026 | new | MIT, the repository’s own (LICENSE) |
| `folk` | The bandstand: three dances (the second and third new) | original, written for this game | 22 December 2026 | reworked | MIT, the repository’s own (LICENSE) |
| `turn_m1` | File 1: the turn | original, written for this game | 27 December 2026 | new | MIT, the repository’s own (LICENSE) |
| `turn_m3` | File 3: the turn | original, written for this game | 27 December 2026 | new | MIT, the repository’s own (LICENSE) |
| `turn_m4` | File 4: the turn | original, written for this game | 27 December 2026 | new | MIT, the repository’s own (LICENSE) |
| `turn_m5` | File 5: the turn | original, written for this game | 27 December 2026 | new | MIT, the repository’s own (LICENSE) |
| `turn_m6` | File 6: the turn | original, written for this game | 27 December 2026 | new | MIT, the repository’s own (LICENSE) |
| `turn_m7` | File 7: the turn | original, written for this game | 27 December 2026 | new | MIT, the repository’s own (LICENSE) |
| `turn_m8` | File 8: the turn | original, written for this game | 27 December 2026 | new | MIT, the repository’s own (LICENSE) |
| `turn_m9` | File 9: the turn | original, written for this game | 27 December 2026 | new | MIT, the repository’s own (LICENSE) |
| `place_town` | A place: the old town (and its late version) | original, written for this game | 27 December 2026 | new | MIT, the repository’s own (LICENSE) |
| `place_kingswear` | A place: Kingswear and the station (and its late version) | original, written for this game | 27 December 2026 | new | MIT, the repository’s own (LICENSE) |
| `place_college` | A place: the College (and its late version) | original, written for this game | 27 December 2026 | new | MIT, the repository’s own (LICENSE) |
| `place_castle` | A place: the castle (and its late version) | original, written for this game | 27 December 2026 | new | MIT, the repository’s own (LICENSE) |
| `place_creek` | A place: Old Mill Creek (and its late version) | original, written for this game | 27 December 2026 | new | MIT, the repository’s own (LICENSE) |
| `place_range` | A place: the Range (and its late version) | original, written for this game | 27 December 2026 | new | MIT, the repository’s own (LICENSE) |
| `place_yard` | A place: the yards (and its late version) | original, written for this game | 27 December 2026 | new | MIT, the repository’s own (LICENSE) |
| `radio_beat` | The wireless: a beat number, approved in error | original, written for this game | 27 December 2026 | new | MIT, the repository’s own (LICENSE) |
| `radio_polka` | The wireless: “Tractors of the Dart Valley” | original, written for this game | 27 December 2026 | new | MIT, the repository’s own (LICENSE) |
| `radio_late` | The wireless: for those at sea | original, written for this game | 27 December 2026 | new | MIT, the repository’s own (LICENSE) |
| `tension` | Trouble, in every file’s key (three rungs, twelve choruses) | original, written for this game | 22 December 2026 | reworked | MIT, the repository’s own (LICENSE) |
| `cadence` | Trouble over | original, written for this game | 22 December 2026 | kept | MIT, the repository’s own (LICENSE) |
| `sting:objective` | An order done | original, written for this game | 22 December 2026 | kept | MIT, the repository’s own (LICENSE) |
| `sting:deliver` | A delivery | original, written for this game | 22 December 2026 | kept | MIT, the repository’s own (LICENSE) |
| `sting:medal` | An award | original, written for this game | 22 December 2026 | kept | MIT, the repository’s own (LICENSE) |
| `sting:complete` | A file done | original, written for this game | 22 December 2026 | kept | MIT, the repository’s own (LICENSE) |
| `sting:lost` | A file lost | original, written for this game | 22 December 2026 | kept | MIT, the repository’s own (LICENSE) |
| `sting:orders` | An order of the day | original, written for this game | 27 December 2026 | new | MIT, the repository’s own (LICENSE) |
| `sting:badge` | A badge | original, written for this game | 27 December 2026 | new | MIT, the repository’s own (LICENSE) |
| `sting:book` | The field book | original, written for this game | 27 December 2026 | new | MIT, the repository’s own (LICENSE) |
| `sting:keepsake` | A keepsake | original, written for this game | 27 December 2026 | new | MIT, the repository’s own (LICENSE) |
| `grade` | Raised a grade (eleven of them) | original, written for this game | 27 December 2026 | new | MIT, the repository’s own (LICENSE) |

## The recordings

| Set | By | Published at | State | Licence | Its text, as published |
| --- | --- | --- | --- | --- | --- |
| Virtuosity Drums | Versilian Studios and Virtuosity Musical Instruments; played by Austin McMahon | github.com/sfzinstruments/virtuosity_drums | branch master, read 27 December 2026 | CC0 1.0 Universal | `public/music/licences/virtuosity-drums.txt` |
| Black And Green Guitars | Karoryfer Lecolds; recorded by Brian Wood | github.com/sfzinstruments/karoryfer.black-and-green-guitars | branch master, read 27 December 2026 | CC0 1.0 Universal | `public/music/licences/black-and-green-guitars.txt` |
| Pastabass | Karoryfer Lecolds | github.com/sfzinstruments/karoryfer.pastabass | branch master, read 27 December 2026 | CC0 1.0 Universal | `public/music/licences/pastabass.txt` |
| Versilian Studios Chamber Orchestra 2, Community Edition | Versilian Studios; recorded by Sam Gossner and Simon Dalzell, cut by Elan Hickler | github.com/sgossner/VSCO-2-CE | tag 1.1.0, read 27 December 2026 | CC0 1.0 Universal | `public/music/licences/vsco-2-ce.txt` |
| Typewriter sounds | Cassie-OrbitGames | opengameart.org/content/typewriter-sounds | read 29 December 2026 | CC0 1.0 Universal | `public/sound/licences/typewriter-sounds.txt` |
| 202 More Sound Effects | OwlishMedia | opengameart.org/content/202-more-sound-effects | read 29 December 2026 | CC0 1.0 Universal | `public/sound/licences/202-more-sound-effects.txt` |

The original files each note was cut from, by name and SHA-256, are in `docs/sound/notes-origins.json`.

## The sound files that go out with the game

| File | What | From | Licence | SHA-256 |
| --- | --- | --- | --- | --- |
| `public/music/kit.wav` | 39 strokes on a drum kit, bongos and a tambourine: trimmed, made mono, levelled, tuned by measurement, ended at zero and coded as IMA ADPCM (tools/music/pack-notes.ts) | Virtuosity Drums | CC0 1.0 Universal | `5e59ae48784dcf0548bb4d208b23b9009e67baae0eea003277c461cb43480d33` |
| `public/music/guitar.wav` | 13 notes of an electric guitar: trimmed, made mono, levelled, tuned by measurement, ended at zero and coded as IMA ADPCM (tools/music/pack-notes.ts) | Black And Green Guitars | CC0 1.0 Universal | `598900493b84d2568d63e95157425421843fb775d46a32123559be75617bfe3a` |
| `public/music/bass.wav` | 9 notes of an electric bass, flat-wound and damped: trimmed, made mono, levelled, tuned by measurement, ended at zero and coded as IMA ADPCM (tools/music/pack-notes.ts) | Pastabass | CC0 1.0 Universal | `b144e9dd9d3aabad283b5415d5aa419bf32de179c54cdaf21fabf1e333909b50` |
| `public/music/trumpet.wav` | 9 held notes of a trumpet: trimmed, made mono, levelled, tuned by measurement, ended at zero and coded as IMA ADPCM (tools/music/pack-notes.ts) | Versilian Studios Chamber Orchestra 2, Community Edition | CC0 1.0 Universal | `b828a0e2d04a4bdb5f713311d9a11e876b837cfc319d9694c6f1f3e21a474946` |
| `public/music/trombone.wav` | 6 held notes of a tenor trombone: trimmed, made mono, levelled, tuned by measurement, ended at zero and coded as IMA ADPCM (tools/music/pack-notes.ts) | Versilian Studios Chamber Orchestra 2, Community Edition | CC0 1.0 Universal | `b9068741c8bc3cef160aaf54bc983621e44f45b311c62fb862267dd3e02f1afb` |
| `public/music/piano.wav` | 13 notes of an upright piano: trimmed, made mono, levelled, tuned by measurement, ended at zero and coded as IMA ADPCM (tools/music/pack-notes.ts) | Versilian Studios Chamber Orchestra 2, Community Edition | CC0 1.0 Universal | `e2985bb509de7c5b973119866d622c2e25dacf5998f257e6cb7d66cf66510122` |
| `public/sound/keys.wav` | 8 strokes of a typewriter’s keys: cut, high-passed, levelled (tools/foley/desk.ts); a layer of the effects that use it (fx/recorded.ts) | Typewriter sounds | CC0 1.0 Universal | `924b44f144d09225df792ce6d96c5ddf6209632f5225c5ae1dcb7ce2a0819756` |
| `public/sound/paper.wav` | 8 sheets of paper handled and 2 strokes of a camera’s shutter: cut, high-passed, levelled (tools/foley/desk.ts); a layer of the effects that use it (fx/recorded.ts) | 202 More Sound Effects | CC0 1.0 Universal | `05fae5d578dcab593924572ec543885ac628885cb08f73e61a7c413a0987d2b8` |
| `public/film/gull-britannia-wide.mp4` | the film’s sound: the game’s own effects and score rendered by the game (tools/promo/sound.cjs); no recording | the game itself | MIT, the repository’s own (LICENSE) | `f882d39993ad8f5d1f78c087bcdb8bac4a0a6430ea113b26836230d29f83b55d` |
| `public/film/gull-britannia-tall.mp4` | the film’s sound: the game’s own effects and score rendered by the game (tools/promo/sound.cjs); no recording | the game itself | MIT, the repository’s own (LICENSE) | `e49bc67b5d8f0719747fe9e3b510e1a24f996a47702f379d26e7c8b58cc069e8` |

## The instruments

A model is made by the program from nothing: no recording. An instrument played from recorded notes has a model to stand in until they have come.

| Name in the code | Instrument | Origin | Made in |
| --- | --- | --- | --- |
| `vibes` | vibraphone | model | `music/instruments.ts` |
| `celesta` | celesta | model | `music/instruments.ts` |
| `glock` | glockenspiel | model | `music/instruments.ts` |
| `bell` | tubular bell | model | `music/instruments.ts` |
| `timp` | timpani | model | `music/instruments.ts` |
| `bass` | double bass | model | `music/instruments.ts` |
| `harp` | harp | model | `music/instruments.ts` |
| `guitar` | nylon guitar | model | `music/instruments.ts` |
| `bala` | balalaika | model | `music/instruments.ts` |
| `balabass` | contrabass balalaika | model | `music/instruments.ts` |
| `clarinet` | clarinet | model | `music/instruments.ts` |
| `flute` | flute | model | `music/instruments.ts` |
| `flugel` | flugelhorn | model | `music/instruments.ts` |
| `cornet` | cornet | model | `music/instruments.ts` |
| `euph` | euphonium | model | `music/instruments.ts` |
| `tuba` | tuba | model | `music/instruments.ts` |
| `bayan` | bayan | model | `music/instruments.ts` |
| `strings` | string section | model | `music/instruments.ts` |
| `brush` | brush, swept | model | `music/instruments.ts` |
| `tap` | brush, tapped | model | `music/instruments.ts` |
| `snare` | side drum | model | `music/instruments.ts` |
| `bassdrum` | bass drum | model | `music/instruments.ts` |
| `tamb` | tambourine (the bandstand’s) | model | `music/instruments.ts` |
| `bleep` | the garrison’s radio | model | `music/instruments.ts` |
| `kick` | bass drum of the kit | recorded: `public/music/kit.wav` | `music/band67.ts` |
| `snr` | snare | recorded: `public/music/kit.wav` | `music/band67.ts` |
| `ghost` | snare, a ghost note | recorded: `public/music/kit.wav` | `music/band67.ts` |
| `xstick` | stick across the rim | recorded: `public/music/kit.wav` | `music/band67.ts` |
| `hat` | hi-hat, closed | recorded: `public/music/kit.wav` | `music/band67.ts` |
| `hato` | hi-hat, open | recorded: `public/music/kit.wav` | `music/band67.ts` |
| `hatp` | hi-hat, by the foot | recorded: `public/music/kit.wav` | `music/band67.ts` |
| `ride` | ride cymbal | recorded: `public/music/kit.wav` | `music/band67.ts` |
| `crash` | crash cymbal | recorded: `public/music/kit.wav` | `music/band67.ts` |
| `tomhi` | high tom | recorded: `public/music/kit.wav` | `music/band67.ts` |
| `tomlo` | low tom | recorded: `public/music/kit.wav` | `music/band67.ts` |
| `bongohi` | high bongo | recorded: `public/music/kit.wav` | `music/band67.ts` |
| `bongolo` | low bongo | recorded: `public/music/kit.wav` | `music/band67.ts` |
| `jingle` | tambourine, shaken | recorded: `public/music/kit.wav` | `music/band67.ts` |
| `egtr` | electric guitar, damped | recorded: `public/music/guitar.wav` | `music/band67.ts` |
| `twang` | electric guitar through a spring and a tremolo | recorded: `public/music/guitar.wav` | `music/band67.ts` |
| `fuzz` | electric guitar through a fuzz box | recorded: `public/music/guitar.wav` | `music/band67.ts` |
| `ebass` | electric bass, with a plectrum | recorded: `public/music/bass.wav` | `music/band67.ts` |
| `trumpet` | trumpet | recorded: `public/music/trumpet.wav` | `music/band67.ts` |
| `mutetpt` | trumpet with a cup mute (the mute is a filter) | recorded: `public/music/trumpet.wav` | `music/band67.ts` |
| `trombone` | trombone | recorded: `public/music/trombone.wav` | `music/band67.ts` |
| `piano` | upright piano | recorded: `public/music/piano.wav` | `music/band67.ts` |
| `combo` | transistor organ | model | `music/band67.ts` |
| `tone` | tonewheel organ and its turning loudspeaker | model | `music/band67.ts` |
| `epiano` | electric piano | model | `music/band67.ts` |
| `harpsi` | harpsichord | model | `music/band67.ts` |
| `cimbalom` | cimbalom | model | `music/band67.ts` |

## The effects and the halls

All made by the program, but for the layers cut from `public/sound/keys.wav` and `paper.wav` (above). Licence: MIT, the repository’s own (LICENSE).

| Family | What | Made in |
| --- | --- | --- |
| gull | the gull: calls, wings, feet, beak | `fx/defs/gull.ts` |
| water | splashes, drips, lapping | `fx/defs/water.ts` |
| people | people: wordless voices, boots, tea | `fx/defs/people.ts` |
| machines | engines, bells, whistles, timber and steel | `fx/defs/machines.ts` |
| cues | the mission’s own cues: stamp, pencil, shutter, blocks | `fx/defs/cues.ts` |
| desk | the interface’s own, on Section G’s desk: paper, a typewriter’s key, the stamp, a pencil, a teacup | `fx/defs/desk.ts` |
| birds | the birds of a Devon June | `fx/defs/birds.ts` |
| places | what the places make of themselves | `fx/defs/places.ts` |
| wildlife | what the wildlife says | `fx/defs/wildlife.ts` |
| beds | the beds that play on: wind, water, crowds, engines | `fx/beds.ts` |
| hall: open | the open harbour | `fx/hall.ts` |
| hall: street | a street | `fx/hall.ts` |
| hall: hull | below decks | `fx/hall.ts` |
| hall: stone | a stone casemate | `fx/hall.ts` |
| hall: quay | a quay: one row of fronts behind, the river before | `fx/hall.ts` |
| hall: water | out on the river | `fx/hall.ts` |
| hall: shed | Kingswear’s train shed | `fx/hall.ts` |
| hall: carriage | a railway carriage | `fx/hall.ts` |
| hall: high | high over everything (no answer) | `fx/hall.ts` |
