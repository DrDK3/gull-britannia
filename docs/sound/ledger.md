# The ledger of the game's audio

Written from `src/gull/app/sound/ledger.ts` by `npx tsx tools/music/ledger.ts`; do not edit it by hand. `tests/gull/audioLedger.test.ts` holds it to the code and to the files: every cue, instrument, family of effects, hall and shipped sound file has one line, and each file is the one whose SHA-256 is given.

**In short.** 54 compositions, all written for this game, none an old tune or an arrangement of one: 49 recorded (`tools/score`: every note played from 8 sets of recordings, all of them CC0 1.0) and 5 played live by the bands in the scene. The bands have 33 instruments: 16 modelled in code, 17 played from recorded notes in 5 files, all of them CC0 1.0. 11 families of effects and 9 halls, modelled in code; a few of the interface's and the orders' have a recording for a layer, CC0 1.0 as well (`src/gull/app/sound/fx/recorded.ts`). Nothing in the game's audio is under a share-alike or a non-commercial licence, and nothing is owed a fee.

## The music

Licence of every line: MIT, the repository’s own (LICENSE), but where another is given. The date is the day it was written.

| Name in the code | Title | Origin | Written | How it is played | Licence |
| --- | --- | --- | --- | --- | --- |
| `theme` | The main theme | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `action` | Action: the way out | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `briefing` | The briefing sheet | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `m1/open` | File 1: its opening | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `m1/own` | File 1: a section of its own in its suite | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `m2/open` | File 2: its opening | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `m2/own` | File 2: a section of its own in its suite | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `m3/open` | File 3: its opening | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `m3/own` | File 3: a section of its own in its suite | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `m4/open` | File 4: its opening | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `m4/own` | File 4: a section of its own in its suite | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `m5/open` | File 5: its opening | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `m5/own` | File 5: a section of its own in its suite | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `m6/open` | File 6: its opening | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `m6/own` | File 6: a section of its own in its suite | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `m7/open` | File 7: its opening | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `m7/own` | File 7: a section of its own in its suite | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `m8/open` | File 8: its opening | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `m8/own` | File 8: a section of its own in its suite | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `m9/open` | File 9: its opening | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `m9/own` | File 9: a section of its own in its suite | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `free/open` | Free flight: its opening | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `places/town` | Free flight: the town | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `places/kingswear` | Free flight: Kingswear | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `places/college` | Free flight: the College | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `places/castle` | Free flight: the castle | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `places/creek` | Free flight: the creek | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `places/range` | Free flight: the Range | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `places/yard` | Free flight: the yard | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `places/evening` | Free flight: the evening | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `epilogue` | The epilogue | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
| `credits` | The credits | original, written for this game | 29 December 2026 | recorded | MIT, the repository’s own (LICENSE) |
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
| `public/music/score/theme.mp3` | the main theme, in MP3, for a browser that has no Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Black And Green Guitars, Meatbass, Weresax | MIT, the repository’s own (LICENSE) | `ec6b089d7fe6cfbf339d0d64f1bc34d3d91d7e3e05d88efa0aa66d6652ec228b` |
| `public/music/score/day.opus` | the day suite and its trouble, in Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Swirly Drums, Black And Green Guitars, Meatbass, Pastabass | MIT, the repository’s own (LICENSE) | `178015b9eae25c58b67b4e3742fd1200c0193438b955dc71274fb92a0cb04c34` |
| `public/music/score/day.mp3` | the day suite and its trouble, in MP3, for a browser that has no Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Swirly Drums, Black And Green Guitars, Meatbass, Pastabass | MIT, the repository’s own (LICENSE) | `7c55ed5b8c86842b6c1ecb16f75a0e62f37b31d8fa1b7ef3ab58c5e2e02cd2df` |
| `public/music/score/night.opus` | the night suite and its trouble, in Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Swirly Drums, Black And Green Guitars, Meatbass, Pastabass | MIT, the repository’s own (LICENSE) | `81719fb37cf931c423f4cf04b1754b4933f0b93b3789081427e157a65cc5381f` |
| `public/music/score/night.mp3` | the night suite and its trouble, in MP3, for a browser that has no Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Swirly Drums, Black And Green Guitars, Meatbass, Pastabass | MIT, the repository’s own (LICENSE) | `756c09b8d48b6fbfd165b4016d2fa2bae3e264647b72039a4d63b8dfafa0ba15` |
| `public/music/score/action.opus` | the action, in Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Black And Green Guitars, Pastabass, Weresax | MIT, the repository’s own (LICENSE) | `7d1820f3acfdbf583e243e342a15f671b01c650c31898b20f6848666b37f0dd6` |
| `public/music/score/action.mp3` | the action, in MP3, for a browser that has no Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Black And Green Guitars, Pastabass, Weresax | MIT, the repository’s own (LICENSE) | `00e31faa21e1d186974f78ec61da683cd13905ac1f4d676ae3a4c39a16765c6d` |
| `public/music/score/ends.opus` | the end sheets’ two pieces, in Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Black And Green Guitars, Meatbass | MIT, the repository’s own (LICENSE) | `cc980cc519d296557671a443d50d432cf4e1fed4a96679a41e619cb7587a29a3` |
| `public/music/score/ends.mp3` | the end sheets’ two pieces, in MP3, for a browser that has no Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Black And Green Guitars, Meatbass | MIT, the repository’s own (LICENSE) | `fc17a3cec4138bf61bc4bd31482d2d1f6425c95d5b88d1cda270dfbb12f273f0` |
| `public/music/score/stings.opus` | the stings, in Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Swirly Drums, Black And Green Guitars, Meatbass, Pastabass, Weresax | MIT, the repository’s own (LICENSE) | `6a7b404732e1b31706eeaa02fb851a14fc266c66f8eb633ee9ed8e0d6f5afd22` |
| `public/music/score/stings.mp3` | the stings, in MP3, for a browser that has no Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Swirly Drums, Black And Green Guitars, Meatbass, Pastabass, Weresax | MIT, the repository’s own (LICENSE) | `53425ac0c748fd136b5e56304666ca6b5ee897d093ea698ec125caccbfc033ce` |
| `public/music/score/briefing.opus` | the briefing sheet’s music, in Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Swirly Drums, Black And Green Guitars, Meatbass | MIT, the repository’s own (LICENSE) | `7cc5a11470eefb404e24404f38b04c6852e4c83d503bd3712d4327239ee6e1df` |
| `public/music/score/briefing.mp3` | the briefing sheet’s music, in MP3, for a browser that has no Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Swirly Drums, Black And Green Guitars, Meatbass | MIT, the repository’s own (LICENSE) | `47cd134532275f8f4490357133ce32c692525575196733cfc2824bf5840f3094` |
| `public/music/score/m1.opus` | File 1’s opening and its own section, in Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Swirly Drums, Black And Green Guitars, Meatbass | MIT, the repository’s own (LICENSE) | `7137f6b475486615505064dff343d4019322dba15cfcba2123da4c7a49d646a6` |
| `public/music/score/m1.mp3` | File 1’s opening and its own section, in MP3, for a browser that has no Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Swirly Drums, Black And Green Guitars, Meatbass | MIT, the repository’s own (LICENSE) | `d6ad64ce99e92a066b9e291cd61442c7db279807ac65306290d9ec1fd1011376` |
| `public/music/score/m2.opus` | File 2’s opening and its own section, in Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Swirly Drums | MIT, the repository’s own (LICENSE) | `c122b79afb78c79afb502d0c2be033b46ebdf6eda7258d86a494281a003ee33c` |
| `public/music/score/m2.mp3` | File 2’s opening and its own section, in MP3, for a browser that has no Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Swirly Drums | MIT, the repository’s own (LICENSE) | `98d1f892350e1d6064d631ac1a49490c52b0c944f5387878df297f8b18137a63` |
| `public/music/score/m3.opus` | File 3’s opening and its own section, in Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Swirly Drums, Black And Green Guitars, Meatbass | MIT, the repository’s own (LICENSE) | `179ce5c311be7092c5fca0efe1d0fbb5525f15ff8295eef440821d20d15d4ef9` |
| `public/music/score/m3.mp3` | File 3’s opening and its own section, in MP3, for a browser that has no Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Swirly Drums, Black And Green Guitars, Meatbass | MIT, the repository’s own (LICENSE) | `2b5fc514c0dfd739bbe61015d846ae696bcb221e1318aced33e792cffacf2746` |
| `public/music/score/m4.opus` | File 4’s opening and its own section, in Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Swirly Drums, Black And Green Guitars, Meatbass | MIT, the repository’s own (LICENSE) | `0b01a65d5494dbf09003e9f3ce47be8ee030a9a777a9b8278780edd1984ff4b3` |
| `public/music/score/m4.mp3` | File 4’s opening and its own section, in MP3, for a browser that has no Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Swirly Drums, Black And Green Guitars, Meatbass | MIT, the repository’s own (LICENSE) | `511af9e4742fdc8910ac01529c0e4357e2b8d464a3868b50ab720ca6bdbaca02` |
| `public/music/score/m5.opus` | File 5’s opening and its own section, in Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Swirly Drums, Meatbass | MIT, the repository’s own (LICENSE) | `41aad08bf9cc2cf7771c63ebd4e44ed7dae11b374308c64aa8fd4cdf95682d48` |
| `public/music/score/m5.mp3` | File 5’s opening and its own section, in MP3, for a browser that has no Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Swirly Drums, Meatbass | MIT, the repository’s own (LICENSE) | `ca7f284e64fac5d79e9fc78f7f48c4290cb30dea8d74ab17910370a59f569711` |
| `public/music/score/m6.opus` | File 6’s opening and its own section, in Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Swirly Drums, Meatbass | MIT, the repository’s own (LICENSE) | `6c7e4453be4148fedde34a34e0fadcde052a5eb6d43bf827edb2d15e5f210a51` |
| `public/music/score/m6.mp3` | File 6’s opening and its own section, in MP3, for a browser that has no Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Swirly Drums, Meatbass | MIT, the repository’s own (LICENSE) | `8e6b257ddfe22c5e8c33416fc1768386caf897e8344411a8dd1b9135291fe9c4` |
| `public/music/score/m7.opus` | File 7’s opening and its own section, in Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Swirly Drums, Black And Green Guitars, Meatbass, Weresax | MIT, the repository’s own (LICENSE) | `6f4bf1d34e8eefc71c75e6b04bce4e0909a6861018d6d8dfd4b63906684688bf` |
| `public/music/score/m7.mp3` | File 7’s opening and its own section, in MP3, for a browser that has no Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Swirly Drums, Black And Green Guitars, Meatbass, Weresax | MIT, the repository’s own (LICENSE) | `b635afa519a9ef3cf5a2cd150987670b8fdb0e3e30c5036a50501c2ed31e866b` |
| `public/music/score/m8.opus` | File 8’s opening and its own section, in Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Swirly Drums, Meatbass | MIT, the repository’s own (LICENSE) | `1a775a399d03466cb1e59fab5d725cc7ea11786fa174d65c97f86a736af50f2f` |
| `public/music/score/m8.mp3` | File 8’s opening and its own section, in MP3, for a browser that has no Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Swirly Drums, Meatbass | MIT, the repository’s own (LICENSE) | `2be9947c46e100a1373e4b6700fbb83da2332da61dce7bff86d86f57de21c500` |
| `public/music/score/m9.opus` | File 9’s opening and its own section, in Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Swirly Drums, Black And Green Guitars, Meatbass, Pastabass, Weresax | MIT, the repository’s own (LICENSE) | `0d8d62a26d29bb1002a83dc1c6a1e3a5a296adfbb29e80fe0c989184c0055a43` |
| `public/music/score/m9.mp3` | File 9’s opening and its own section, in MP3, for a browser that has no Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Swirly Drums, Black And Green Guitars, Meatbass, Pastabass, Weresax | MIT, the repository’s own (LICENSE) | `f83e7baa86ace48a6cf9de28d32543e24b5b844a58a573148778173d3de18d40` |
| `public/music/score/free.opus` | free flight’s opening, in Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Black And Green Guitars, Meatbass | MIT, the repository’s own (LICENSE) | `783491f715b6cd3110476389569a60f7a96b6a2b9a6cd0758b0d20e9ce32ee0f` |
| `public/music/score/free.mp3` | free flight’s opening, in MP3, for a browser that has no Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Black And Green Guitars, Meatbass | MIT, the repository’s own (LICENSE) | `8c94c4d40eb4e90a1bd5097f7863ce3b75f36d26a289f288c5e9c404f040e3a2` |
| `public/music/score/places.opus` | free flight’s seven places and its evening, in Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Swirly Drums, Black And Green Guitars, Meatbass, Weresax | MIT, the repository’s own (LICENSE) | `3dc45faec611215c7ce2a1656892f3f4d66acb31e575c654dde34f9ccf1c742b` |
| `public/music/score/places.mp3` | free flight’s seven places and its evening, in MP3, for a browser that has no Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Swirly Drums, Black And Green Guitars, Meatbass, Weresax | MIT, the repository’s own (LICENSE) | `c47070faf0414470fe08d04fe2682cf455dc9298e761e3c701d065a45a102a68` |
| `public/music/score/epilogue.opus` | the epilogue, in Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library | MIT, the repository’s own (LICENSE) | `194689697c6edd49b4139d3b80707d0e59cb5886297f2918ff061c2608ddd8bc` |
| `public/music/score/epilogue.mp3` | the epilogue, in MP3, for a browser that has no Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library | MIT, the repository’s own (LICENSE) | `3d7a14ed10b2f5c911cde2220cb9f6f026fff4011472a5d59c46b75618faa37a` |
| `public/music/score/credits.opus` | the credits, in Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Swirly Drums, Black And Green Guitars, Meatbass, Weresax | MIT, the repository’s own (LICENSE) | `0ad928ef3d4b17566e532e93ff71dabd72fc64126bfd09fedde425229aef441f` |
| `public/music/score/credits.mp3` | the credits, in MP3, for a browser that has no Opus: written for the game and played from the sets by tools/score | Versilian Studios Chamber Orchestra 2, Community Edition, Versilian Community Sample Library, Virtuosity Drums, Swirly Drums, Black And Green Guitars, Meatbass, Weresax | MIT, the repository’s own (LICENSE) | `0260f7084775ec9ebde50897eeb9fee14908ef831f0ee3ec5304a852a61cd755` |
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
| district | what each place says of itself: draughts, a paper boat’s crease, gunports, washing, the ferry’s ramp, St Saviour’s clock, and the rest of the town | `fx/defs/district.ts` |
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
