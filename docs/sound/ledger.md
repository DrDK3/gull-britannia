# The ledger of the game's audio

Written from `src/gull/app/sound/ledger.ts` by `npx tsx tools/music/ledger.ts`; do not edit it by hand. `tests/gull/audioLedger.test.ts` holds it to the code and to the files: every cue, instrument, family of effects, hall and shipped sound file has one line, and each file is the one whose SHA-256 is given.

**In short.** 24 compositions, all written for this game, none an old tune or an arrangement of one: 19 recorded (`tools/score`: every note played from 8 sets of recordings, all of them CC0 1.0) and 5 played live by the bands in the scene. The bands have 33 instruments: 16 modelled in code, 17 played from recorded notes in 5 files, all of them CC0 1.0. 10 families of effects and 9 halls, modelled in code; a few of the interface's and the orders' have a recording for a layer, CC0 1.0 as well (`src/gull/app/sound/fx/recorded.ts`). Nothing in the game's audio is under a share-alike or a non-commercial licence, and nothing is owed a fee.

## The music

Licence of every line: MIT, the repository’s own (LICENSE), but where another is given. The date is the day it was written.

| Name in the code | Title | Origin | Written | How it is played | Licence |
| --- | --- | --- | --- | --- | --- |
| `theme` | The main theme | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `action` | Action: the way out | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `day/amble` | The day suite: a stroll with nothing in mind | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `day/errand` | The day suite: an errand | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `day/washing` | The day suite: washing on the line | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `day/sidle` | The day suite: along a wall | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `day/gossip` | The day suite: gossip | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `day/lookout` | The day suite: the lookout | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `day/trouble` | The day suite: trouble, three layers over either set of changes | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `night/lamps` | The night suite: lamps | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `night/watch` | The night suite: the watch | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `night/cat` | The night suite: a cat on a wall | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `night/tide` | The night suite: the tide | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `night/moon` | The night suite: the moon on the river | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `night/ledger` | The night suite: somebody’s ledger | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `night/trouble` | The night suite: trouble, three layers over either set of changes | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `stings` | Thirteen stings: an order done, a delivery, a tag, an award, the stamp, the alarm, a thing lost, the ladder up and down, a file done and not | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `ends/won` | A file done | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `ends/lost` | A file compromised | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `m2` | File 2: the garrison’s march | original, written for this game | 22 December 2026 | live, by a band in the scene | MIT, the repository’s own (LICENSE) |
| `folk` | The bandstand: three dances | original, written for this game | 22 December 2026 | live, by a band in the scene | MIT, the repository’s own (LICENSE) |
| `radio_beat` | The wireless: a beat number, approved in error | original, written for this game | 27 December 2026 | live, by a band in the scene | MIT, the repository’s own (LICENSE) |
| `radio_polka` | The wireless: “Tractors of the Dart Valley” | original, written for this game | 27 December 2026 | live, by a band in the scene | MIT, the repository’s own (LICENSE) |
| `radio_late` | The wireless: for those at sea | original, written for this game | 27 December 2026 | live, by a band in the scene | MIT, the repository’s own (LICENSE) |

## The recordings

| Set | By | Published at | State | Licence | Its text, as published |
| --- | --- | --- | --- | --- | --- |
| Virtuosity Drums | Versilian Studios and Virtuosity Musical Instruments; played by Austin McMahon | github.com/sfzinstruments/virtuosity_drums | branch master, read 27 December 2026 | CC0 1.0 Universal | `public/music/licences/virtuosity-drums.txt` |
| Black And Green Guitars | Karoryfer Lecolds; recorded by Brian Wood | github.com/sfzinstruments/karoryfer.black-and-green-guitars | branch master, read 27 December 2026 | CC0 1.0 Universal | `public/music/licences/black-and-green-guitars.txt` |
| Pastabass | Karoryfer Lecolds | github.com/sfzinstruments/karoryfer.pastabass | branch master, read 27 December 2026 | CC0 1.0 Universal | `public/music/licences/pastabass.txt` |
| Versilian Studios Chamber Orchestra 2, Community Edition | Versilian Studios; recorded by Sam Gossner and Simon Dalzell, cut by Elan Hickler | github.com/sgossner/VSCO-2-CE | tag 1.1.0, read 27 December 2026 | CC0 1.0 Universal | `public/music/licences/vsco-2-ce.txt` |
| Typewriter sounds | Cassie-OrbitGames | opengameart.org/content/typewriter-sounds | read 29 December 2026 | CC0 1.0 Universal | `public/sound/licences/typewriter-sounds.txt` |
| 202 More Sound Effects | OwlishMedia | opengameart.org/content/202-more-sound-effects | read 29 December 2026 | CC0 1.0 Universal | `public/sound/licences/202-more-sound-effects.txt` |
| Versilian Community Sample Library | Versilian Studios and its contributors | github.com/sgossner/VCSL | branch master, read 29 December 2026 | CC0 1.0 Universal | `public/music/licences/vcsl.txt` |
| Swirly Drums | Karoryfer Lecolds | github.com/sfzinstruments/karoryfer.swirly-drums | branch master, read 29 December 2026 | CC0 1.0 Universal | `public/music/licences/swirly-drums.txt` |
| Meatbass | Karoryfer Lecolds; played by Drogomir Smolken, recorded by Ludwik Zamenhof | github.com/sfzinstruments/karoryfer.meatbass | branch master, read 29 December 2026 | CC0 1.0 Universal | `public/music/licences/meatbass.txt` |
| Weresax | Karoryfer Lecolds | github.com/sfzinstruments/karoryfer.weresax | branch master, read 29 December 2026 | CC0 1.0 Universal | `public/music/licences/weresax.txt` |

The original files each of the live bands' notes was cut from, by name and SHA-256, are in `docs/sound/notes-origins.json`. The recorded score was played from the sets at these commits (`tools/score/setup.md` says how to fetch them):

| Set | Commit |
| --- | --- |
| Virtuosity Drums | `9f04cf9a734527edfbb0a4eee1f674e45bbf71bc` |
| Black And Green Guitars | `b3b3249d37dc977a1a297bd2dc053e6d9b6b805c` |
| Pastabass | `90135cd026db5d4fa0fe538240b4203f085f5244` |
| Versilian Studios Chamber Orchestra 2, Community Edition | `52ceb8232052f43e60090dbdccc6eff7d0252ac2` |
| Versilian Community Sample Library | `7f9e4b50cf48d03092cbcb8091c77bc67cd81409` |
| Swirly Drums | `c40dafe0011cb2e54c0c220ff0fa308a11fc60f5` |
| Meatbass | `ac9e859564bda286ab5ec672d00ff1aa2fef2895` |
| Weresax | `a4d756b21d2a573aca0d840cce7e71ba5effd4c6` |

## The sound files that go out with the game

| File | What | From | Licence | SHA-256 |
| --- | --- | --- | --- | --- |
| `public/music/score/theme.opus` | the main theme, in Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Black And Green Guitars, Meatbass, Weresax | MIT, the repository’s own (LICENSE) | `ea5dcf9958765cf6724d06509f193694b57014c1371d16fe0f2285a473c20e1d` |
| `public/music/score/theme.mp3` | the main theme, in MP3, for a browser that has no Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Black And Green Guitars, Meatbass, Weresax | MIT, the repository’s own (LICENSE) | `6747cba5ed9b2926b5f749c092790909373fa4b9d414e3464bf3179e37fc6077` |
| `public/music/score/day.opus` | the day suite and its trouble, in Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Swirly Drums, Black And Green Guitars, Meatbass, Pastabass | MIT, the repository’s own (LICENSE) | `178015b9eae25c58b67b4e3742fd1200c0193438b955dc71274fb92a0cb04c34` |
| `public/music/score/day.mp3` | the day suite and its trouble, in MP3, for a browser that has no Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Swirly Drums, Black And Green Guitars, Meatbass, Pastabass | MIT, the repository’s own (LICENSE) | `4343f53d6f76850c33e78726e460555bd1b88b68d4a11050fa32bc7504d14555` |
| `public/music/score/night.opus` | the night suite and its trouble, in Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Swirly Drums, Black And Green Guitars, Meatbass, Pastabass | MIT, the repository’s own (LICENSE) | `81719fb37cf931c423f4cf04b1754b4933f0b93b3789081427e157a65cc5381f` |
| `public/music/score/night.mp3` | the night suite and its trouble, in MP3, for a browser that has no Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Swirly Drums, Black And Green Guitars, Meatbass, Pastabass | MIT, the repository’s own (LICENSE) | `a497d240bcbf751e8e76b1e095156a26af6d24e60b8662a2707f5c02d5374cd3` |
| `public/music/score/action.opus` | the action, in Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Black And Green Guitars, Pastabass, Weresax | MIT, the repository’s own (LICENSE) | `7d1820f3acfdbf583e243e342a15f671b01c650c31898b20f6848666b37f0dd6` |
| `public/music/score/action.mp3` | the action, in MP3, for a browser that has no Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Black And Green Guitars, Pastabass, Weresax | MIT, the repository’s own (LICENSE) | `f42a769ca2c241eadb20f1445f4ed8277982b2191c18308d2b8ca96236c81ada` |
| `public/music/score/ends.opus` | the end sheets’ two pieces, in Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Black And Green Guitars, Meatbass | MIT, the repository’s own (LICENSE) | `cc980cc519d296557671a443d50d432cf4e1fed4a96679a41e619cb7587a29a3` |
| `public/music/score/ends.mp3` | the end sheets’ two pieces, in MP3, for a browser that has no Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Black And Green Guitars, Meatbass | MIT, the repository’s own (LICENSE) | `8d46a8073d2dc951810d1ea96e5efe64d2126553e49b2c903242cdb45ca818a5` |
| `public/music/score/stings.opus` | the stings, in Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Swirly Drums, Black And Green Guitars, Meatbass, Pastabass, Weresax | MIT, the repository’s own (LICENSE) | `6a7b404732e1b31706eeaa02fb851a14fc266c66f8eb633ee9ed8e0d6f5afd22` |
| `public/music/score/stings.mp3` | the stings, in MP3, for a browser that has no Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Swirly Drums, Black And Green Guitars, Meatbass, Pastabass, Weresax | MIT, the repository’s own (LICENSE) | `91c1848a8dd86261710eb014646bcc8ae5783fd12a734567b51232af96de6342` |
| `public/music/kit.wav` | 33 strokes on a drum kit and a tambourine: trimmed, made mono, levelled, tuned by measurement, ended at zero and coded as IMA ADPCM (tools/music/pack-notes.ts) | Virtuosity Drums | CC0 1.0 Universal | `6c1f9925ae93c07de0f06bf0022d941e281d8f05a61d1cbc5855acbadb631d47` |
| `public/music/guitar.wav` | 13 notes of an electric guitar: trimmed, made mono, levelled, tuned by measurement, ended at zero and coded as IMA ADPCM (tools/music/pack-notes.ts) | Black And Green Guitars | CC0 1.0 Universal | `598900493b84d2568d63e95157425421843fb775d46a32123559be75617bfe3a` |
| `public/music/bass.wav` | 9 notes of an electric bass, flat-wound and damped: trimmed, made mono, levelled, tuned by measurement, ended at zero and coded as IMA ADPCM (tools/music/pack-notes.ts) | Pastabass | CC0 1.0 Universal | `b144e9dd9d3aabad283b5415d5aa419bf32de179c54cdaf21fabf1e333909b50` |
| `public/music/trumpet.wav` | 9 held notes of a trumpet: trimmed, made mono, levelled, tuned by measurement, ended at zero and coded as IMA ADPCM (tools/music/pack-notes.ts) | Versilian Studios Chamber Orchestra 2, Community Edition | CC0 1.0 Universal | `b828a0e2d04a4bdb5f713311d9a11e876b837cfc319d9694c6f1f3e21a474946` |
| `public/music/trombone.wav` | 6 held notes of a tenor trombone: trimmed, made mono, levelled, tuned by measurement, ended at zero and coded as IMA ADPCM (tools/music/pack-notes.ts) | Versilian Studios Chamber Orchestra 2, Community Edition | CC0 1.0 Universal | `b9068741c8bc3cef160aaf54bc983621e44f45b311c62fb862267dd3e02f1afb` |
| `public/sound/keys.wav` | 8 strokes of a typewriter’s keys: cut, high-passed, levelled (tools/foley/desk.ts); a layer of the effects that use it (fx/recorded.ts) | Typewriter sounds | CC0 1.0 Universal | `924b44f144d09225df792ce6d96c5ddf6209632f5225c5ae1dcb7ce2a0819756` |
| `public/sound/paper.wav` | 8 sheets of paper handled and 2 strokes of a camera’s shutter: cut, high-passed, levelled (tools/foley/desk.ts); a layer of the effects that use it (fx/recorded.ts) | 202 More Sound Effects | CC0 1.0 Universal | `05fae5d578dcab593924572ec543885ac628885cb08f73e61a7c413a0987d2b8` |
| `public/film/gull-britannia-wide.mp4` | the film’s sound: the game’s own effects and score rendered by the game (tools/promo/sound.cjs); no recording | the game itself | MIT, the repository’s own (LICENSE) | `f882d39993ad8f5d1f78c087bcdb8bac4a0a6430ea113b26836230d29f83b55d` |
| `public/film/gull-britannia-tall.mp4` | the film’s sound: the game’s own effects and score rendered by the game (tools/promo/sound.cjs); no recording | the game itself | MIT, the repository’s own (LICENSE) | `e49bc67b5d8f0719747fe9e3b510e1a24f996a47702f379d26e7c8b58cc069e8` |

## The live bands' instruments

A model is made by the program from nothing: no recording. An instrument played from recorded notes has a model to stand in until they have come.

| Name in the code | Instrument | Origin | Made in |
| --- | --- | --- | --- |
| `guitar` | nylon guitar | model | `music/instruments.ts` |
| `bala` | balalaika | model | `music/instruments.ts` |
| `balabass` | contrabass balalaika | model | `music/instruments.ts` |
| `flute` | flute | model | `music/instruments.ts` |
| `flugel` | flugelhorn | model | `music/instruments.ts` |
| `cornet` | cornet | model | `music/instruments.ts` |
| `euph` | euphonium | model | `music/instruments.ts` |
| `tuba` | tuba | model | `music/instruments.ts` |
| `bayan` | bayan | model | `music/instruments.ts` |
| `snare` | side drum | model | `music/instruments.ts` |
| `bassdrum` | bass drum | model | `music/instruments.ts` |
| `tamb` | tambourine (the bandstand’s) | model | `music/instruments.ts` |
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
| `jingle` | tambourine, shaken | recorded: `public/music/kit.wav` | `music/band67.ts` |
| `egtr` | electric guitar, damped | recorded: `public/music/guitar.wav` | `music/band67.ts` |
| `twang` | electric guitar through a spring and a tremolo | recorded: `public/music/guitar.wav` | `music/band67.ts` |
| `ebass` | electric bass, with a plectrum | recorded: `public/music/bass.wav` | `music/band67.ts` |
| `trumpet` | trumpet | recorded: `public/music/trumpet.wav` | `music/band67.ts` |
| `trombone` | trombone | recorded: `public/music/trombone.wav` | `music/band67.ts` |
| `combo` | transistor organ | model | `music/band67.ts` |
| `tone` | tonewheel organ and its turning loudspeaker | model | `music/band67.ts` |
| `epiano` | electric piano | model | `music/band67.ts` |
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
