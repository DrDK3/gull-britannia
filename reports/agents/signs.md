# Signs: do they fit? (agent `signs`, O-97)

The owner: "Please check all signs on boats, vehicles and buildings to ensure they fit correctly." The register and the
rule are `docs/signs.md`; the test is `tests/gull/signsFit.test.ts`; the pictures are `docs/screenshots/signs/`.
Drawing only: no bake is needed for it (one cell or two will move at the next: see 7).

## 1. What was found, in one paragraph

The cause of most of it was one habit. A canvas draws a line that is too long by squeezing it, without a word, and every
painter of signs relied on that: of the town's 1,146 painted lines 381 were narrower than 0.84 of their own shape, 56
less than half, and the worst (TRAVELLERS WELCOME on an inn's board) was at 0.24. The rest were things in the way (97
lines partly covered), boards hung in the air off their wall (31 with nothing within reach behind them) or too far off
it (26), and one that was never seen at all: the name and number on the port bow of all twelve boats of File 3.

## 2. The rule, in numbers

Letters no narrower than 0.86 as painted (0.84 to 1.13 as drawn), smaller before narrower, on two rows where that is a
tenth larger; 8 per cent of the capitals' height clear all round; nothing cut; upright, the right way round; at most
6.2 cm off a carrier that is behind the whole of it; nothing before it within 60 cm; the largest words 7.5 px at
1280 × 720 from 2.5 m (14 m for boards wider than 6 m); a Russian line no smaller than the English that translates it.

## 3. What was mended

| Kind | Fault | Mended by |
| --- | --- | --- |
| Every painted board, bill, banner and inn sign | Squeezed letters (381 of 1,146 lines) | `fitLines`, `fitFont` (`src/render/lettering.ts`) in every painter |
| File 3's boats, 12 | Port-bow name and number wound inward: never drawn. Starboard name cut through its feet by the rubbing strake | `hullText` one winding; name 9 cm lower |
| Newsagents' placards | GARRISON TEA RATION: STATEMENT, MARSHAL'S, CONCERNED cut at both edges | The type goes down until its longest word fits |
| S-197 | ПРОВИАНТ on the crates drawn from 0.48 to 1.58 of its shape on six faces; inside plates 0.65 to 1.30; a dial over ALARM; a frame through RAUCHEN VERBOTEN; tower number 0.69 | Words on the two long faces only; `letter()` takes the plate's shape; plates moved clear |
| Patrol craft 138 and 41 | The middle of the number inside the flared plating | The number laid in four courses up the flare |
| Requisitioned yacht's 12 | Bars standing in the air off her bow | Each bar laid on the planking |
| File 6's launch | Name under a lifebelt | 11 cm lower |
| Checkpoint boards | The post stood through КПП; the barrier's far board hung on the wrong side | A face-board either side, clear of the post |
| Low signs, queue signs | The post showed through the letters | The posts stop under the board |
| Enamel plates, wall boards, bills | Frames 6 cm off the wall | Backs to the wall |
| College banners | Window surrounds pushed through the cloth | Hung 24 cm out |
| Kingswear's bills | A notice and two bills across the booking office's windows | Moved to the blank wall (`LATER_WALLS`) |
| Market's inspection notice, BRITISH RAILWAYS, bus stop, platform 1 and 2 | Hung in the air, up to 12.6 cm off | A backing or a bracket to the wall |
| Museum board, H.M. CUSTOMS AND EXCISE, 1739, tobacco plate, signal-box boards | Across a pier, an overlight, a sill; 6 cm off | Set in the blank band, or closed up |
| Dartmouth Yacht Club | 8 cm off the wall | 4 cm |
| Four posters | A gull standing on the words (FEED GULLS, Report all sightings to), its bill off the paper; ПОЗОР cut by its band; TEA BREAKS across the Premier's sleeve | The gull sized to its own gap (`gullPlace`); the band deeper; three rows |
| Bills with Russian smaller than the English | Feed, curfew, gulls only, the two cinema bills | Russian on two rows and as large |
| Red and white boards, the cinema's hoarding | Long lines run on to the stripes and the picture | Letters keep inside the border (`borderOf`) |
| Kingswear's platform numbers | A pier of the canopy straight before the 1 | Hung half way between two piers |
| The Steam Packet's blackboard | Its head through the window sill, across TRAIN | Stood 14 cm further out |
| Dark names on white, on Ultra | Gone to a faint grey | See 4 |

## 4. Ultra

Pictures: `docs/screenshots/signs/ultra.jpg` (the paddle box on Balanced and Ultra, before and after). The lead's cause
holds: Ultra tones after its samples are joined, so it is the **edge** of a dark stroke on white that goes pale. It
therefore touches what has an edge in the picture, and not what is painted, ground and all, on one opaque canvas: the
castle's notice, the tea ration bill, the lost carbon bill, the museum's board and a shop's fascia were
as dark on Ultra as on Balanced before any change. Two kinds were touched:

- **Names built of strokes** (the paddle steamers): `painted` (`shipwright.ts`) gives a dark colour a brush half as thick
  again. Light names keep theirs.
- **Names laid on by their alpha** (the river boats, the Royal Castle, the Lower Ferry's float): their material is
  `trueInk` (`lettering.ts`), which on Ultra alone makes a dark letter's half-covered edge cover more. The other presets
  compile without it.

I left the pipeline's order alone: toning before the samples are joined would change every edge in the picture.

## 5. Words

No author's line was shortened. **One name is changed:** the Higher Ferry's toll board said PHILIP & SON LTD, a real
firm; it now says THE FERRY COMPANY (D270). Lines broken differently, same words: НЕ КОРМИТЬ / ЧАЕК / DO NOT FEED / THE
GULLS (was НЕ КОРМИТЬ ЧАЕК / DO NOT / FEED / THE GULLS); КОМЕНДАНТСКИЙ / ЧАС ДЛЯ ЧАЕК (was КОМЕНДАНТСКИЙ ЧАС / ДЛЯ ЧАЕК);
ЖДЁШЬ ТОЛЬКО / ДВАЖДЫ (one line before; two bills); TEA / BREAKS (one line before).

## 6. What the test holds, and what it cannot

It paints every canvas with a stand-in that writes the words down, finds each word again on the triangles that show it,
and looks along rays from the reader's side and back to the wall. The town, the twelve File 3 boats, the river's
vessels, S-197, the floating bridge, the launch, the halt and the stand are read so: 296 boards of 139 kinds in the
town, 281 lines on the rest. A second pass makes every letter 15 per cent wider, for a machine with other fonts. Bus and van letters and
the buses' blinds are held as geometry. It cannot read the shops' fascias and goods (made in the wall's shader), figures
painted into a skin (the tank, the aircraft, the moored boats), the street's placards as they hang, or colour: those are
in the pictures. Exceptions with their reasons are in the test (`LEAVE_TOWN`, `KNOWN`).

## 7. Handoffs and what is still wrong

- **To the lead, at the next bake** (`// handoff:` in `src/render/landmarks67/inns.ts`): the lettering of an inn's leaning
  blackboard is in the collision grids. The Steam Packet's moved 14 cm out from its wall, so expect a cell or two to
  change at (94.8, 94.0), by up to a metre. It needs no bake of its own: until then the gull meets the board 14 cm in.
- **To the ships' agent** (its files, not touched, except the dark brush in `painted`, `shipwright.ts`): the floating
  bridge's toll board HIGHER FERRY / CARS 3/- is squeezed to 0.47 and her name board stretched to 1.26
  (`src/gull/view/m5props.ts`: give `letter()` the plate's `aspect`, as `m4props.ts` does). The name on her paddle boxes is faint at 17 m on
  every preset, and the end bars of the fan run into its F and its 7; the cruiser's 412 stands 13 cm and ПРОТОКОЛ 21 cm
  off her flare (`cruiser1967.ts`: lay each in courses, as `pennant()` in `patrol1967.ts`).
- NORAGH PHILIP of NOSS (`src/render/traffic.ts`) is a real boat's name, but she is not drawn in 1967.
- One fish and chip board in an alley off a slope has a bottom corner of its frame in the ground; its words are clear.
- One greengrocer under a jettied front has its fascia behind the jetty's beam: the name is there and not seen. To show
  it the fascia would have to drop into the window.
- At 2.5 m the smallest lines of the orders are under 5 px. They are small print, and Settings has no part in it.

## 8. For the owner

| No. | Question | Built |
| --- | --- | --- |
| D270 | The Higher Ferry's board named a real firm. Keep it as history, or not? | THE FERRY COMPANY |
| D271 | How narrow may a signwriter go? | 0.86, then smaller, then two rows |
| D272 | Two record bills name THE ROLLING STONES and "THE COMRADE BEATLES", and the kiosk's papers carry real titles (ПРАВДА and others). The house rule is no real people. | Left as they were: they were passed before, and this was a check of fit. I recommend invented bands |
| D273 | Six bills have English larger than the Russian, because it is a headline and not a translation | Left so |

## 9. Checks

All exit 0, each alone, the last lines on the tree merged with `lead/b10` e655f16: `npm run typecheck`, `npm run lint`,
`npm run build`, `npm run e2e -- --only budget` (no cap raised; closest: m1_opening on Balanced and the lower ferry on Smooth); `tests/gull/signsFit` (12 tests, 20 s), `ensigns`,
`flagsWind`, `landmarks67`, `oldtown`, `inns`, `steamPacket`, `kingswear3`, `4`, `5`, `kingswearHall`, `market`,
`garrisonPosts`, `listed`, `monuments`, `churches`, `solids`, `setPiecesView`, `trainShed`, `flotilla`, `afloat`,
`afloatModels`, `vessels`, `fleet67`, `craft`, `looseCraft`, `shapeLevels`, `fittings`, `moverShapes`, `gait`,
`additions`; `tests/fabric/facadeAudit`, `shops`, `rows`, `terrace`; `tests/dressing/civic`, `plan`, `texts`.
Some of these ran before the last small edits; the ones those edits touch were run again. Not run: the full `npm test`.

Nothing solid moved: every mesh of the fixed scenery was compared with the starting tree's, corner by corner, and only
`landmark-fine`, `landmarks67-lettering`, `dressing-things` and `dressing-faces` differ (compared before the last two small
edits, which are in the same meshes). The bake leaves out all but `landmarks67-lettering`, whose upright faces have no
plan area; the one leaning face that moved is the handoff in 7; the moored fleet's measured shapes pass
`moverShapes` and `afloat`.

Pictures (`docs/screenshots/signs/`): `before_after_boards`, `before_after_boats`, `ultra` (before and after); `faces_before`
and `_after`, `landmarks_before` and `_after`, `placards` (the painted sheets themselves, every board at once);
`after_town`, `after_rest` (Balanced), `after_smooth` (Smooth; the river boats' names are whole there). In
`after_town` the platform numbers are taken from the old place, so a pier stands between. To take them again:
`VIEWS=tools/signs/views.cjs BOARDS=<boards.json> node tools/shine/shots.cjs <url> <dir> <preset> <pattern>` and
`node tools/signs/atlases.cjs <url> <dir>`.
