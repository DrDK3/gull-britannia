# Every lettered thing, and what "fits" means

The owner, 24 December 2026 (O-97): "Please check all signs on boats, vehicles and buildings to ensure they fit
correctly." This is the list of them, the one rule they are held to, and where each kind is made. The rule is
`src/render/lettering.ts` in the painting and `tests/gull/signsFit.test.ts` in the checking.

## The rule

1. **Letters keep their shape.** A line too long for its board is painted smaller, and is narrowed by no more than a
   signwriter would: to 0.86 of its own width (`NARROWEST`). If one row would be less than half the size asked for and
   two rows would be a tenth larger, it goes on two. The test allows 0.84 to 1.13 as drawn, plate and all.
2. **Clear of the edge.** Nothing is cut off, no letter lies on a painted border, no picture lies on the words, and the ink stands inside its field by 8 per cent of the capitals'
   height at the least, all round.
3. **Russian no smaller.** A Russian line is no smaller than the English under it that says the same. Six bills whose
   English is a headline of its own, not a translation, are named in the test (`HEADLINE`).
4. **On its carrier.** Never behind it, never in the air, no more than 6.2 cm off it, over the whole of the ink.
5. **Nothing before it** within 60 cm: no post, column, lamp, sash, strake, rail or lifebelt.
6. **Upright and the right way round** from the side it is read from, on both sides where it has two.
7. **Large enough where it is met.** At 1280 × 720 and the game's 70 degrees, the largest words are 7.5 px or more at
   2.5 m (a gull on the ground or perched before it), or at 14 m for a board more than 6 m wide (from the air).
   That is capitals of 3.6 cm, and 21 cm. The kiosks' newspapers, the card in a kiosk and the baker's plate
   are under it on purpose: they are read from a metre, as they are in life.

`fitFont(g, text, font, maxW)` is the rule for one line and `fitLines` for a board; a new sign is painted through one of
them, and through `trueInk` if its letters are laid on a surface by their alpha. The test reads every sign from the
drawn scene: a stand-in canvas writes down each word painted and each is found again on the triangles that carry its
part of the picture, so it needs no list of signs and a new one is held without being added. Letter widths are the
browser's own, measured once (`node tools/signs/fonts.cjs`, `tests/gull/signFonts.json`); a new font has to be measured,
and the test says so.

**What the test does not read**, and what holds it instead:

| Kind | Why | Held by |
| --- | --- | --- |
| Shops' names over the windows (40 trades) | Drawn in the wall's shader from one sheet of words | Each word is fitted to its cell as painted (`tradeAtlas`), the cell keeps its shape on the wall, and the shader scales it to its shopfront: pictures |
| The tank's 217, the jets' and helicopters' two figures, bow numbers of the moored boats | Painted into the skin itself, triangle by triangle | They cannot stand off what they are part of; pictures |
| Number plates | Blocks, not letters | `src/render/period/vehicles.ts` seats every plate on its vehicle by measurement |
| Goods behind the shops' glass, prices | A painted sheet in the shader | Fitted as painted (`goods.ts`): pictures |
| The street's placards, kiosks and bus stop flags | Placed by the street, not the fixed scenery | Fitted as painted (`placardTexture`); stroke letters have every glyph they are asked for (test): pictures |
| Ultra's look | A test has no graphics card | Pictures (below) |

The fingerposts, telephone kiosks' TELEPHONE and the parade's corner cloths are painted by the same rule.

## Where each kind is made

| Kind | Words | Field and carrier |
| --- | --- | --- |
| The occupation's boards, bills, banners, newspapers; British notices, enamel plates, chalk boards; the Cinema | `src/render/dressing/texts.ts` | `atlas.ts` paints, `plan.ts` places, `build.ts` builds the board |
| Inns, stations, Custom Houses, ferries' toll boards, the Hall, the market, the castle, the museum | `src/render/landmarks67/*.ts` (`SignSpec`) | `landmarks67/signs.ts` |
| The two yacht clubs, the Royal Castle, the Royal Dart Hotel | `src/render/signs.ts`, `rdyc.ts`, `royalCastle.ts`, `landmarks67/kingswear.ts` | The same files |
| Shops | `src/render/fabric/shops.ts`; which house has which by the record: `trades67.ts` | `src/render/fabric/facade.ts` |
| Two boards over shops (STEAMER TICKETS, ICES), the carved STAMP OFFICE, and CHEMIST on the Butterwalk's west shop | `src/render/fabric/tradeFronts.ts` | `landmarks67/signs.ts` |
| Names on hulls | `src/render/afloat/ferries1967.ts` (`nameOnHull`), `riverboats1967.ts`, `gilbert1967.ts`, `lowerFerry1967.ts` (strokes, no canvas), `paddlers1967.ts`, `coasters1967.ts` | A strip on the shell |
| Naval numbers, the gangway board | `src/render/afloat/patrol1967.ts`, `cruiser1967.ts`, `fleet1967.ts` | The same; the cruiser's by `onShell`, in four courses up the flare, on the plating's own triangles |
| File 3's twelve boats, the reviewing stand | `src/gull/view/props.ts`, `missionView.ts` | `hullText` (rays at the planking) |
| S-197, the launch, the floating bridge, the halt | `src/gull/view/m4props.ts`, `m6props.ts`, `m5props.ts` (`letter`, `art4.ts`) | The same |
| Vehicles | `src/render/period/vehicles.ts`; File 7's craft `src/gull/view/m7craft.ts` | Parts of the vehicle |
| Papers and parcels the gull carries, stall prices, garrison road signs | `lettering` in `src/render/period/smallShapes.ts` | Strokes laid on the thing |

## The town, as built

One row a kind, from the test's own reading (`tools/signs/register.py`): 296 boards of 139 kinds. "Narrowest letters" is
the width of the letters as drawn over their own (1 is true).

### The dressing: 226 boards of 85 kinds

| Words | Boards | Field (m) | Largest capitals (cm) | Smallest (cm) | Largest, on the screen (px) | Narrowest letters | Face |
| --- | --- | --- | --- | --- | --- | --- | --- |
| GULLS / KEEP OFF / BY ORDER | 1 | 13.00 × 14.00 | 292.7 | 157.0 | 108 at 14 m | 0.86 | `roof-gulls` |
| КОМЕНДАТУРА / KOMMANDATURA | 1 | 36.00 × 6.00 | 188.4 | 62.0 | 69 at 14 m | 1.00 | `banner-college` |
| МИР / ТРУД / ЧАЙ / PEACE · LABOUR · TEA | 2 | 3.40 × 10.00 | 100.1 | 18.5 | 206 at 2.5 m | 0.86 | `banner-tea` |
| МИРУ — МИР / PEACE TO THE WORLD / PREMIER K. K. KIPYATKOV | 1 | 7.00 × 10.00 | 66.8 | 30.5 | 25 at 14 m | 0.86 | `premier-banner` |
| НАРОДНЫЙ МОРСКОЙ ПРАЗДНИК / COMING NEXT YEAR / DARTMOUTH PEOPLE’S MARITIME FESTIVAL | 1 | 16.00 × 2.80 | 45.3 | 27.2 | 17 at 14 m | 0.86 | `banner-festival` |
| БРАТСКАЯ ПОМОЩЬ / FRATERNAL ASSISTANCE · NOW IN ITS FIFTH YEAR | 1 | 15.00 × 1.80 | 44.3 | 31.3 | 16 at 14 m | 0.96 | `banner-guildhall` |
| ПОРЯДОК · ПУНКТУАЛЬНОСТЬ · ЧАЙ / ORDER · PUNCTUALITY · TEA | 1 | 13.00 × 1.90 | 38.5 | 33.6 | 14 at 14 m | 0.85 | `banner-embankment` |
| ТОЛЬКО ДЛЯ ДАРТМУТСКИХ ЧАЕК / DARTMOUTH GULLS ONLY | 1 | 11.00 × 1.90 | 31.8 | 31.8 | 12 at 14 m | 0.85 | `banner-gulls` |
| THE CINEMA | 1 | 4.40 × 0.70 | 30.9 | 30.9 | 64 at 2.5 m | 0.99 | `cinema-name` |
| ДОБРО ПОЖАЛОВАТЬ / WELCOME TO THE / SOUTH-WESTERN DISTRICT | 2 | 7.20 × 2.40 | 30.7 | 25.3 | 11 at 14 m | 0.86 | `banner-kingswear` |
| ЖДЁШЬ ТОЛЬКО / ДВАЖДЫ / YOU ONLY / QUEUE TWICE / HE STAMPS. HE FILES. HE WAITS. / IN S … | 1 | 6.40 × 2.60 | 21.0 | 16.1 | 8 at 14 m | 0.86 | `cinema-hoarding` |
| КПП / CHECKPOINT / HALT! PERMITS, PLEASE. | 14 | 1.10 × 0.80 | 15.7 | 6.9 | 32 at 2.5 m | 0.86 | `checkpoint` |
| ГАЗЕТЫ · ЖУРНАЛЫ | 6 | 2.30 × 0.32 | 15.1 | 15.1 | 31 at 2.5 m | 0.89 | `kiosk-sign` |
| NEXT WEEK / NIGHT / FERRY / The last crossing is at 10.45 / A | 1 | 0.75 × 1.00 | 15.1 | 4.3 | 31 at 2.5 m | 0.86 | `film-ferry` |
| TEA / Ration: 2 oz. a head / a week / Coupons at the Guildhall / Chips are not ratione … | 1 | 0.60 × 0.84 | 13.9 | 4.0 | 29 at 2.5 m | 0.86 | `poster-ration` |
| ICES / ICES / Cornets 6d / Wafers 4d / Wafers 4d | 2 | 0.50 × 0.70 | 13.1 | 6.5 | 27 at 2.5 m | 0.86 | `enamel-ices` |
| TO THE FERRY / for Dartmouth | 2 | 1.10 × 0.60 | 12.6 | 10.7 | 26 at 2.5 m | 0.86 | `railway-ferry` |
| TEA | 1 | 0.90 × 0.32 | 12.1 | 12.1 | 25 at 2.5 m | 1.00 | `poster-ration` |
| ICES | 1 | 0.70 × 0.32 | 12.0 | 12.0 | 25 at 2.5 m | 1.00 | `chalk-ices` |
| NOTICE / SPEED LIMIT IN THE HARBOUR / 6 KNOTS / Persons feeding gulls from the quay /  … | 2 | 1.40 × 1.00 | 11.8 | 4.7 | 24 at 2.5 m | 0.86 | `harbour-speed` |
| SUPPORTING PROGRAMME / THE THIRD / CARBON / Somebody filed it. / A | 1 | 0.75 × 1.00 | 11.6 | 4.2 | 24 at 2.5 m | 0.86 | `film-carbon` |
| FRESH / CRAB / Sandwiches 1/6 / Dressed crab 3/- | 2 | 0.56 × 0.78 | 11.6 | 5.0 | 24 at 2.5 m | 0.86 | `chalk-crab` |
| TEAS / 4d a cup / Toasted teacake 6d / Ration books / please | 4 | 0.56 × 0.78 | 11.4 | 4.2 | 23 at 2.5 m | 0.86 | `chalk-teas` |
| ОБЪЯВЛЕНИЕ / TRAVEL BEYOND NEWTON ABBOT / 1.  A permit is needed. Apply on Form 17. /  … | 1 | 1.30 × 1.00 | 11.3 | 4.7 | 23 at 2.5 m | 0.86 | `` |
| РАСПИСАНИЕ / KINGSWEAR · TRAINS / 10.15  Paignton      ON TIME (PROVISIONAL) / 10.15   … | 2 | 1.30 × 1.00 | 11.3 | 4.2 | 23 at 2.5 m | 0.86 | `timetable-kingswear` |
| ОБЪЯВЛЕНИЕ / NOTICE TO TRADERS · THE MARKET / 1.  Market days are Tuesday and Friday,  … | 1 | 1.30 × 1.00 | 11.3 | 4.2 | 23 at 2.5 m | 0.86 | `` |
| ВНИМАНИЕ / THE ANTI-GULL SECTION / 1.  The Section is open from 09.00 to 17.00. / 2.   … | 2 | 1.30 × 1.00 | 11.3 | 4.6 | 23 at 2.5 m | 0.86 | `` |
| ПРИКАЗ № 114 / KOMMANDATURA / DARTMOUTH · ORDER No. 114 / 1.  Tea is served at 11.00 a … | 1 | 1.30 × 1.00 | 11.3 | 4.2 | 23 at 2.5 m | 0.86 | `` |
| ПРИКАЗ № 117 / THE LOWER FERRY · ORDER No. 117 / 1.  Passengers will show their permit … | 1 | 1.30 × 1.00 | 11.3 | 4.5 | 23 at 2.5 m | 0.86 | `` |
| ПОЗОР / THE ROLLING STONES / ARE / DENOUNCED / Not on the approved list. / Satisfactio … | 4 | 0.76 × 1.02 | 11.3 | 3.5 | 23 at 2.5 m | 0.86 | `poster-stones` |
| КОМЕНДАТУРА / THE KOMMANDATURA · THE GATE / 1.  Passes are shown before asking, not af … | 2 | 1.30 × 1.00 | 11.3 | 4.2 | 23 at 2.5 m | 0.86 | `` |
| TOBACCO | 1 | 1.00 × 0.30 | 11.2 | 11.2 | 23 at 2.5 m | 0.99 | `enamel-tobacco` |
| ПРИКАЗ № 119 / CURFEW FOR GULLS · ORDER No. 119 / 1.  Gulls will be at roost from 21.0 … | 3 | 1.30 × 1.00 | 11.2 | 4.5 | 23 at 2.5 m | 0.86 | `` |
| ЗАПРЕТНАЯ ЗОНА / A MISSILE BATTERY / THE AIR DEFENCE TROOP / 1.  Engages bombers. Less … | 4 | 1.30 × 1.00 | 11.1 | 4.3 | 23 at 2.5 m | 0.86 | `` |
| ST SAVIOUR’S PARISH / NOTICE / The flag on the tower is the garrison’s. / The flagstaf … | 2 | 1.30 × 1.00 | 10.9 | 5.3 | 22 at 2.5 m | 0.86 | `parish-flagstaff` |
| BARRIER / LOWERED 23.00 TO 06.00 | 10 | 0.70 × 0.42 | 10.8 | 4.3 | 22 at 2.5 m | 0.87 | `barrier-hours` |
| FISH / & CHIPS / Cod 1/9  Chips 6d / Chips not rationed / Chips not rationed | 2 | 0.56 × 0.78 | 10.7 | 4.3 | 22 at 2.5 m | 0.86 | `chalk-chips` |
| STAMPS | 1 | 0.80 × 0.28 | 10.6 | 10.6 | 22 at 2.5 m | 0.99 | `enamel-stamps` |
| НОВАЯ ПЛАСТИНКА / THE COMRADE / BEATLES / “COMRADE PEPPER’S / HAPPY QUEUE / CLUB BAND” … | 3 | 0.76 × 1.02 | 10.5 | 3.1 | 22 at 2.5 m | 0.88 | `poster-beatles` |
| LOST / One carbon copy. / Of no interest. / Return to Finance Section. / Reward: 6d. | 1 | 0.50 × 0.62 | 10.4 | 3.1 | 21 at 2.5 m | 0.87 | `poster-carbon` |
| LIGHTS OUT / AT 23.00 / Wireless sets included. / Gulls are presumed / to be asleep. | 1 | 0.60 × 0.84 | 10.3 | 4.4 | 21 at 2.5 m | 0.86 | `poster-lights` |
| BOROUGH OF DARTMOUTH / DOG / LICENCES / are now due. 7s. 6d. / At the Guildhall, 10 ti … | 1 | 0.56 × 0.78 | 10.1 | 2.7 | 21 at 2.5 m | 0.86 | `dog-licence` |
| JUMBLE / SALE / Parish Hall, Saturday 2.30 / Admission 3d. Teas. | 2 | 0.50 × 0.66 | 10.0 | 3.2 | 20 at 2.5 m | 0.86 | `jumble` |
| KINGSWEAR PARISH / FLOWER SHOW / Saturday 22nd July, in the Square / Marrows to be ent … | 2 | 1.30 × 1.00 | 9.6 | 4.8 | 20 at 2.5 m | 0.86 | `parish` |
| DECK CHAIRS / 6d a session / Tickets from the attendant / BOROUGH OF DARTMOUTH | 2 | 1.00 × 0.70 | 9.6 | 5.1 | 20 at 2.5 m | 0.86 | `deckchairs` |
| ОЧЕРЕДЬ / QUEUE HERE / FOR TEA COUPONS | 2 | 0.90 × 0.60 | 9.5 | 6.8 | 20 at 2.5 m | 0.94 | `queue` |
| CYCLES · REPAIRS | 1 | 1.00 × 0.30 | 9.4 | 9.4 | 19 at 2.5 m | 0.85 | `enamel-cycles` |
| В БУДУЩЕМ ГОДУ / COMING NEXT YEAR / DARTMOUTH / PEOPLE’S MARITIME / FESTIVAL / Formerl … | 4 | 0.66 × 0.90 | 9.3 | 3.1 | 19 at 2.5 m | 0.86 | `poster-festival` |
| ТОЛЬКО ДЛЯ / ДАРТМУТСКИХ ЧАЕК / DARTMOUTH / GULLS ONLY | 3 | 1.30 × 0.86 | 9.2 | 9.2 | 19 at 2.5 m | 0.87 | `gulls-only` |
| BRITISH RAILWAYS / CHEAP DAY RETURN TICKETS / Paignton 3s. 9d.   Torquay 4s. 3d. / New … | 1 | 1.20 × 0.90 | 9.0 | 5.0 | 19 at 2.5 m | 0.86 | `railway-fares` |
| ОХРАНЯЕМЫЙ ОБЪЕКТ / A GUARDED PLACE · THE GUARD COMPANY / 1.  Do not loiter. Loitering … | 6 | 1.30 × 1.00 | 8.8 | 4.0 | 18 at 2.5 m | 0.86 | `` |
| НЕ КОРМИТЬ / ЧАЕК / DO NOT FEED / THE GULLS / BY ORDER | 2 | 0.62 × 0.86 | 8.5 | 5.3 | 18 at 2.5 m | 0.86 | `poster-feed` |
| THE / KOMMANDATURA / THANKS YOU / FOR / QUEUEING | 1 | 0.60 × 0.84 | 8.0 | 4.8 | 16 at 2.5 m | 0.86 | `poster-queue` |
| НЕ БОЛТАЙ / DO NOT GOSSIP. / THE GULLS ARE / LISTENING. | 2 | 0.66 × 0.94 | 7.9 | 4.1 | 16 at 2.5 m | 0.86 | `premier-gossip` |
| ALWAYS / READY. / ВСЕГДА ГОТОВ / 09.00 to 17.00. Closed for lunch. | 2 | 0.66 × 0.94 | 7.8 | 3.4 | 16 at 2.5 m | 0.86 | `premier-ready` |
| LATEST NEWS / CINEMA: / SECOND / QUEUE / “A SUCCESS” | 1 | 0.46 × 0.66 | 7.6 | 4.4 | 16 at 2.5 m | 0.86 | `` |
| BOROUGH OF DARTMOUTH / ROYAL AVENUE GARDENS / No ball games. No cycling. / Dogs to be  … | 2 | 1.50 × 1.15 | 7.6 | 5.8 | 16 at 2.5 m | 0.86 | `gardens-byelaws` |
| TIDE / TABLES 1967 / Sixpence, at the Harbour Office | 2 | 0.90 × 0.55 | 7.6 | 4.7 | 16 at 2.5 m | 0.86 | `` |
| RIVER TRIPS / RIVER TRIPS / to Totnes / 5/- return / Next boat 2.30 / Next boat 2.30 / … | 2 | 0.60 × 0.82 | 7.5 | 4.9 | 15 at 2.5 m | 0.86 | `` |
| ПРИКАЗ № 118 / THE POSTER COLUMN / For the Commandant: / A. GRUSHKOV, Colonel | 2 | 0.70 × 0.98 | 7.2 | 3.7 | 15 at 2.5 m | 0.87 | `` |
| MACKEREL / fresh today / 1/- a pound / No gulls | 2 | 0.56 × 0.78 | 7.2 | 5.8 | 15 at 2.5 m | 0.86 | `chalk-mackerel` |
| МИРУ — МИР / PEACE TO THE WORLD. / AND QUIET AFTER LUNCH. | 2 | 0.66 × 0.94 | 7.1 | 3.8 | 15 at 2.5 m | 0.86 | `premier-peace` |
| ПЕРЕРЫВ / AT TEA | 14 | 0.42 × 0.30 | 7.0 | 5.9 | 14 at 2.5 m | 0.85 | `card-tea` |
| CONTINUOUS FROM 2 P.M. / Stalls 2/6  Circle 3/6 / Second queue for the Circle. | 1 | 0.90 × 0.50 | 7.0 | 5.2 | 14 at 2.5 m | 0.86 | `cinema-times` |
| NO VACANCIES / (billeted) | 1 | 0.80 × 0.34 | 7.0 | 5.3 | 14 at 2.5 m | 0.86 | `enamel-billeted` |
| LATEST NEWS / PREMIER’S / PORTRAIT: / MORE TO / FOLLOW | 1 | 0.46 × 0.66 | 6.9 | 4.4 | 14 at 2.5 m | 0.86 | `` |
| CARELESS / CRUMBS / FEED GULLS | 1 | 0.60 × 0.86 | 6.6 | 6.6 | 14 at 2.5 m | 0.88 | `poster-crumbs` |
| HAVE YOU SEEN / THIS GULL? / Report all sightings to / THE ANTI-GULL SECTION | 3 | 0.60 × 0.86 | 6.6 | 2.8 | 14 at 2.5 m | 0.86 | `poster-seen` |
| СЛАВА ТРУДУ / GLORY TO LABOUR. / LUNCH IS AT ONE. | 2 | 0.66 × 0.94 | 6.6 | 4.6 | 14 at 2.5 m | 0.86 | `premier-labour` |
| DARTMOUTH / ROYAL REGATTA / 24, 25, 26 AUGUST / Rowing · Sailing · Fireworks / Subject … | 1 | 0.66 × 0.90 | 6.6 | 3.8 | 14 at 2.5 m | 0.86 | `regatta` |
| ВЕСТНИК КОМЕНДАТУРЫ / THE KOMMANDATURA BULLETIN / Dartmouth · Saturday 17 June 1967 ·  … | 3 | 0.52 × 0.74 | 6.2 | 2.1 | 13 at 2.5 m | 0.86 | `paper-bulletin` |
| KEEP OFF / THE GRASS | 6 | 0.62 × 0.26 | 5.8 | 5.8 | 12 at 2.5 m | 0.99 | `` |
| LATEST NEWS / QUEUE FOR / NEWS LONGER / THAN NEWS | 1 | 0.46 × 0.66 | 5.5 | 4.3 | 11 at 2.5 m | 0.86 | `` |
| БУДЬ БДИТЕЛЕН / BE VIGILANT. / LOOK UP. | 1 | 0.66 × 0.94 | 5.4 | 5.2 | 11 at 2.5 m | 0.86 | `premier-vigilant` |
| КОМЕНДАНТСКИЙ / ЧАС ДЛЯ ЧАЕК / CURFEW / FOR GULLS / 21.00 TO 06.00 / ORDER No. 119 | 4 | 0.62 × 0.88 | 4.8 | 3.2 | 10 at 2.5 m | 0.86 | `gulls-curfew` |
| БРАТСКАЯ ПОМОЩЬ / THE FRATERNAL ASSISTANT / Organ of the Kommandatura · 2d. / GULL NUM … | 3 | 0.52 × 0.74 | 4.5 | 2.5 | 9 at 2.5 m | 0.86 | `paper-fraternal` |
| ОГОНЁК / ИЮНЬ 1967 / ВЕСТНИК КОМЕНДАТУРЫ / 17 июня 1967 г. / ЧАЙ / КРОКОДИЛ / ИЮНЬ 196 … | 6 | 1.70 × 0.42 | 4.3 | 1.3 | 9 at 2.5 m | 1.00 | `` |
| NOW SHOWING · ALL WEEK / ЖДЁШЬ ТОЛЬКО / ДВАЖДЫ / YOU ONLY / QUEUE TWICE / He stamps. H … | 1 | 0.75 × 1.00 | 4.2 | 2.3 | 9 at 2.5 m | 1.00 | `film-twice` |
| 1.  The column is a gift / to the town. / 2.  Bills are pasted by / the Section only.  … | 2 | 0.70 × 0.98 | 4.0 | 4.0 | 8 at 2.5 m | 1.01 | `` |
| ПЯТИЛЕТКУ — / В ЧЕТЫРЕ ГОДА / THE FIVE- / YEAR PLAN / IN FOUR / YEARS. / TEA / BREAKS  … | 3 | 0.70 × 0.98 | 4.0 | 3.5 | 8 at 2.5 m | 0.86 | `premier-plan` |
| TELEPHONE | 24 | 0.54 × 0.09 | 4.0 | 4.0 | 8 at 2.5 m | 0.97 | `kiosk-head` |
| NEWSPAPERS AND PERIODICALS / English editions Thursdays, if passed. | 3 | 0.80 × 0.32 | 4.0 | 3.6 | 8 at 2.5 m | 0.86 | `kiosk-plate` |
| FAMILY BAKER | 2 | 0.42 × 0.12 | 3.6 | 3.6 | 8 at 2.5 m | 0.85 | `bike-plate` |
| ПРАВДА / 17 июня 1967 г. / МИРУ — МИР / ИЗВЕСТИЯ / 17 июня 1967 г. / ПОРЯДОК · ПУНКТУА … | 6 | 1.70 × 0.42 | 3.0 | 1.1 | 6 at 2.5 m | 1.00 | `` |
| ГОВОРИТЕ МЕДЛЕННО / SPEAK SLOWLY / It is being written down. | 1 | 0.44 × 0.19 | 2.8 | 2.4 | 6 at 2.5 m | 0.86 | `kiosk-card` |

### The landmarks: 73 boards of 57 kinds

| Words | Boards | Field (m) | Largest capitals (cm) | Smallest (cm) | Largest, on the screen (px) | Narrowest letters |
| --- | --- | --- | --- | --- | --- | --- |
| ROYAL  CASTLE  HOTEL | 1 | 10.46 × 0.90 | 46.8 | 46.8 | 17 at 14 m | 1.00 |
| KINGSWEAR | 6 | 5.40 × 0.88 | 37.0 | 37.0 | 76 at 2.5 m | 1.00 |
| KINGSWEAR HALL | 1 | 5.60 × 0.72 | 30.3 | 30.3 | 62 at 2.5 m | 1.01 |
| DARTMOUTH YACHT CLUB | 1 | 7.50 × 0.60 | 24.4 | 24.4 | 9 at 14 m | 1.00 |
| 1849 | 1 | 1.30 × 0.55 | 23.1 | 23.1 | 48 at 2.5 m | 1.00 |
| SHIP INN | 1 | 4.82 × 0.50 | 21.2 | 21.2 | 43 at 2.5 m | 1.00 |
| THE DOLPHIN | 1 | 3.57 × 0.50 | 21.2 | 21.2 | 43 at 2.5 m | 1.00 |
| SEALE ARMS | 1 | 3.30 × 0.50 | 21.2 | 21.2 | 43 at 2.5 m | 1.00 |
| MARKET INN | 1 | 3.30 × 0.50 | 21.2 | 21.2 | 43 at 2.5 m | 1.00 |
| SEVEN STARS | 2 | 4.20 × 0.50 | 21.2 | 21.2 | 43 at 2.5 m | 1.00 |
| GEORGE & DRAGON | 1 | 4.65 × 0.50 | 21.2 | 21.2 | 43 at 2.5 m | 1.00 |
| COMMERCIAL HOTEL | 1 | 4.92 × 0.50 | 21.2 | 21.2 | 43 at 2.5 m | 1.00 |
| FLOATING BRIDGE INN | 1 | 5.73 × 0.50 | 21.2 | 21.2 | 43 at 2.5 m | 1.00 |
| ROYAL UNION INN | 1 | 4.65 × 0.50 | 21.2 | 21.2 | 43 at 2.5 m | 1.00 |
| SHIP IN DOCK | 1 | 3.84 × 0.50 | 21.2 | 21.2 | 43 at 2.5 m | 1.00 |
| STEAM PACKET INN | 1 | 4.38 × 0.50 | 21.2 | 21.2 | 43 at 2.5 m | 1.00 |
| DARTMOUTH BOROUGH COUNCIL / LOWER FERRY / VEHICLES WAIT HERE | 2 | 2.40 × 1.10 | 19.7 | 9.5 | 41 at 2.5 m | 0.87 |
| ROYAL DART HOTEL | 1 | 3.80 × 0.44 | 18.0 | 18.0 | 37 at 2.5 m | 1.08 |
| DARTMOUTH ARMS | 1 | 2.60 × 0.50 | 17.9 | 17.9 | 37 at 2.5 m | 0.86 |
| BOROUGH OF DARTMOUTH / LOWER FERRY / MOTOR CAR 2s 6d   ·   MOTOR CYCLE 1s / FOOT PASSE … | 2 | 2.40 × 1.50 | 17.7 | 8.1 | 36 at 2.5 m | 0.86 |
| NOTICE / NO VESSEL TO LIE AT THESE STEPS / LONGER THAN IS NEEDFUL / BY ORDER  ·  HARBO … | 2 | 1.60 × 1.10 | 17.0 | 7.8 | 35 at 2.5 m | 0.86 |
| THE CHERUB | 1 | 2.60 × 0.40 | 16.8 | 16.8 | 35 at 2.5 m | 1.01 |
| 2 | 2 | 0.40 × 0.40 | 16.7 | 16.7 | 34 at 2.5 m | 1.00 |
| 1 | 2 | 0.40 × 0.40 | 16.7 | 16.7 | 34 at 2.5 m | 1.00 |
| BRITISH  RAILWAYS | 1 | 5.40 × 0.40 | 16.7 | 16.7 | 34 at 2.5 m | 1.01 |
| TRAIN / TEAS / BEDS | 1 | 0.60 × 0.87 | 15.6 | 9.6 | 32 at 2.5 m | 0.86 |
| ROYAL DART YACHT CLUB | 1 | 4.40 × 0.38 | 15.6 | 15.6 | 32 at 2.5 m | 1.09 |
| HOTEL | 2 | 0.89 × 0.36 | 14.8 | 14.8 | 30 at 2.5 m | 1.00 |
| DARTMOUTH | 1 | 4.20 × 0.36 | 14.7 | 14.7 | 30 at 2.5 m | 1.01 |
| NOTICE / NO MULES TO BE LEFT ON ANY PUBLIC / HIGHWAY, MARKET PLACE OR SLIP / BY ORDER  … | 1 | 1.60 × 0.90 | 14.2 | 5.8 | 29 at 2.5 m | 0.87 |
| H.M. CUSTOMS AND EXCISE | 1 | 2.92 × 0.34 | 14.2 | 14.2 | 29 at 2.5 m | 0.88 |
| CLINIC | 1 | 1.44 × 0.38 | 16.0 | 16.0 | 33 at 2.5 m | 1.01 |
| POST OFFICE | 1 | 2.60 × 0.34 | 14.2 | 14.2 | 29 at 2.5 m | 1.01 |
| BRITISH RAILWAYS / KINGSWEAR STATION | 1 | 5.20 × 0.62 | 14.1 | 11.4 | 29 at 2.5 m | 1.01 |
| LOWER HALL | 1 | 1.90 × 0.32 | 13.5 | 13.5 | 28 at 2.5 m | 1.01 |
| DARTMOUTH FLOATING BRIDGE / THE FERRY COMPANY / TOLLS PAYABLE ON BOARD | 2 | 2.40 × 1.00 | 13.0 | 10.0 | 27 at 2.5 m | 0.86 |
| LUNCHEONS / BEDS / TRAVELLERS / WELCOME | 1 | 0.60 × 0.87 | 12.9 | 6.4 | 26 at 2.5 m | 0.87 |
| CRAB / MACKEREL / CIDER | 1 | 0.60 × 0.87 | 12.9 | 7.6 | 26 at 2.5 m | 0.86 |
| MARKET DAYS / OPEN / ALL DAY / PIES | 1 | 0.60 × 0.87 | 12.9 | 5.9 | 26 at 2.5 m | 0.87 |
| CRAB / CIDER / EUCHRE / FRIDAY | 1 | 0.60 × 0.87 | 12.9 | 6.4 | 26 at 2.5 m | 0.93 |
| YARD / DINNERS / 12 TO 2 | 1 | 0.60 × 0.87 | 11.9 | 9.6 | 25 at 2.5 m | 0.86 |
| ИНСПЕКЦИЯ ПРОДУКТОВ / INSPECTION OF PRODUCE / ALL PRODUCE TO BE PRESENTED · GULLS ARE  … | 1 | 1.90 × 0.85 | 11.7 | 4.4 | 24 at 2.5 m | 0.86 |
| MINISTRY OF PUBLIC BUILDING AND WORKS / DARTMOUTH CASTLE / ANCIENT MONUMENT  ·  OPEN D … | 2 | 1.80 × 1.10 | 11.1 | 5.4 | 23 at 2.5 m | 0.86 |
| NEWCOMEN MEMORIAL ENGINE / ERECTED HERE 1963 | 1 | 2.20 × 0.60 | 10.8 | 9.1 | 22 at 2.5 m | 0.87 |
| DARTMOUTH MUSEUM | 2 | 1.76 × 0.40 | 10.3 | 10.3 | 21 at 2.5 m | 0.88 |
| PASTIES / CRAB TEAS / FERRY QUEUE / SERVED | 1 | 0.60 × 0.87 | 10.1 | 6.0 | 21 at 2.5 m | 0.86 |
| SKITTLES / SNUG / AT REAR | 1 | 0.60 × 0.87 | 9.6 | 8.9 | 20 at 2.5 m | 0.86 |
| BUS STOP | 2 | 0.56 × 0.34 | 9.2 | 9.2 | 19 at 2.5 m | 0.87 |
| СТАНЦИЯ / КИНГСУИР / KINGSWEAR | 1 | 0.80 × 0.60 | 8.7 | 6.8 | 18 at 2.5 m | 1.00 |
| DARTS / THURSDAY / DOMINOES / NO WIRELESS | 1 | 0.60 × 0.87 | 7.9 | 6.1 | 16 at 2.5 m | 0.86 |
| 1739 | 1 | 0.60 × 0.17 | 7.3 | 7.3 | 15 at 2.5 m | 1.02 |
| ОБЪЯВЛЕНИЕ / NOTICE / LOWER HALL: BILLIARDS / Table 1 is a map table. / Table 2 is for … | 1 | 0.66 × 1.00 | 6.9 | 3.7 | 14 at 2.5 m | 0.86 |
| PUBLIC BAR / THE BACK ROOM IS RESERVED / FOR A PRIVATE FUNCTION. / IT HAS BEEN SINCE 1 … | 1 | 0.62 × 0.46 | 6.7 | 3.3 | 14 at 2.5 m | 0.87 |
| WHIST DRIVE / TUESDAYS, 7.30 / The whist drive will be held. / It was held in 1940. /  … | 1 | 0.66 × 1.00 | 6.6 | 3.9 | 14 at 2.5 m | 0.86 |
| КОМЕНДАТУРА / THE KOMMANDATURA DOES NOT / RECOGNISE DRAGONS. / SAINTS TO REGISTER AT R … | 1 | 0.62 × 0.46 | 6.2 | 3.0 | 13 at 2.5 m | 0.87 |
| KINGSWEAR HALL / FROM THE COMMITTEE / The Hall has £4 11s 2d / and a roof. / It cannot … | 1 | 0.66 × 1.00 | 5.0 | 3.7 | 10 at 2.5 m | 0.86 |
| MEMBERS ONLY | 1 | 0.62 × 0.17 | 4.9 | 4.9 | 10 at 2.5 m | 0.90 |

### The vessels and the files' things

| Thing | Words | Places | Field (m) | Largest capitals (cm) | Narrowest letters | Off its carrier (cm) |
| --- | --- | --- | --- | --- | --- | --- |
| river:tug | HAULEY IV | 2 | 1.26 × 0.23 | 11.8 | 1.03 | 1.1 |
| river:float | DARTMOUTH FERRY FLOAT II | 2 | 2.35 × 0.17 | 11.6 | 0.86 | 1.2 |
| river:gilbert | ADRIAN GILBERT | 2 | 4.28 × 0.43 | 32.4 | 0.96 | 1.2 |
| river:cardiff | CARDIFF CASTLE | 2 | 5.03 × 0.42 | 31.4 | 0.96 | 1.3 |
| river:cardiff | R·D·S | 1 | 1.60 × 0.40 | 16.4 | 1.00 | 0.0 |
| river:greenway | R·D·S | 1 | 1.60 × 0.40 | 16.4 | 1.00 | 0.0 |
| river:bridge | FLOATING BRIDGE No. 7 | 2 | 5.20 × 0.50 | 20.8 | 1.26 | 1.0 |
| river:bridge | HIGHER FERRY / CARS 3/-   FOOT PASSENGERS 3d | 1 | 2.40 × 0.95 | 22.3 | 0.47 | 1.0 |
| river:bridge | TEIGN VALLEY CIDER / Ask for it by name | 2 | 5.20 × 1.05 | 29.0 | 0.92 | 1.0 |
| river:p122 | ТРАП / GANGWAY / ПОСТОРОННИМ ВХОД ВОСПРЕЩЁН / SAILORS CROSSING A CRAB BOAT: FORM 7-K / CRA | 1 | 1.10 × 0.80 | 11.1 | 0.86 | 0.5 |
| river:p122 | 138 | 2 | 3.15 × 1.36 | 85.8 | 0.94 | 1.6 |
| river:p183 | ТРАП / GANGWAY / ПОСТОРОННИМ ВХОД ВОСПРЕЩЁН / SAILORS CROSSING A CRAB BOAT: FORM 7-K / CRA | 1 | 1.10 × 0.80 | 11.1 | 0.86 | 0.5 |
| river:p183 | 41 | 2 | 2.00 × 1.03 | 64.2 | 0.97 | 1.6 |
| river:picket | 14 | 2 | 1.22 × 0.61 | 38.0 | 0.99 | 1.5 |
| river:cruiser | 412 | 2 | 6.40 × 3.00 | 189.8 | 1.00 | 13.4 |
| river:cruiser | ПРОТОКОЛ | 2 | 7.20 × 0.80 | 68.9 | 1.00 | 21.3 |
| set:submarine | С-197 | 2 | 20.73 × 3.65 | 95.6 | 0.90 | 0.0 |
| set:submarine | ЛЮК | 1 | 1.70 × 0.20 | 10.8 | 0.98 | 0.7 |
| set:submarine | НЕ ХОДИТЬ | 1 | 1.70 × 0.20 | 10.8 | 0.98 | 0.7 |
| set:submarine | ПРОВИАНТ | 162 | 0.80 × 0.55 | 7.9 | 0.86 | 0.0 |
| set:submarine | RAUCHEN VERBOTEN | 1 | 1.12 × 0.20 | 7.8 | 0.85 | 1.0 |
| set:submarine | NOTAUSSTIEG | 1 | 1.20 × 0.20 | 10.0 | 0.98 | 1.0 |
| set:submarine | ГАЛЬЮН | 1 | 0.60 × 0.16 | 8.0 | 0.99 | 1.0 |
| set:submarine | ALARM | 1 | 0.42 × 0.13 | 6.8 | 0.99 | 1.0 |
| set:submarine | ROHR 1   ROHR 2 | 1 | 1.40 × 0.20 | 8.5 | 0.99 | 2.0 |
| set:floating_bridge | FLOATING BRIDGE No. 7 | 2 | 5.20 × 0.50 | 20.8 | 1.26 | 1.0 |
| set:floating_bridge | HIGHER FERRY / CARS 3/-   FOOT PASSENGERS 3d | 1 | 2.40 × 0.95 | 22.3 | 0.47 | 1.0 |
| set:floating_bridge | TEIGN VALLEY CIDER / Ask for it by name | 2 | 5.20 × 1.05 | 29.0 | 0.92 | 1.0 |
| set:launch | KINGSWEAR CASTLE | 2 | 3.40 × 0.30 | 13.4 | 1.04 | 2.0 |
| set:halt | BRITANNIA HALT | 2 | 3.10 × 0.50 | 19.1 | 0.96 | 1.0 |
| prop:stand | INSPECTION OF THE DARTMOUTH GARRISON | 1 | 4.81 × 0.32 | 13.7 | 1.00 | 0.6 |
| prop:stand | СЛАВА СОВЕТСКОЙ АРМИИ! | 1 | 2.98 × 0.30 | 13.1 | 1.00 | 0.6 |
| boat (File 3, twelve) | her name, DARTMOUTH, DH and a number | 72 | 1.43 × 0.30 | 13.2 | 1.00 | 1.4 |

### What the test does not read

| Thing | Words | How many | How made, how looked at |
| --- | --- | --- | --- |
| Shops' fascias | BAKER, BUTCHER, GROCER, CHEMIST, IRONMONGER, DRAPER, NEWSAGENT, FISH AND CHIPS, TEA ROOMS, ANTIQUES, CHANDLER, OUTFITTER, HAIRDRESSER, TOBACCONIST, WOOL SHOP, CAFE, GREENGROCER, FISHMONGER, BOOKSELLER, CONFECTIONER, POST OFFICE, BOOTMAKER, JEWELLER, RADIO AND TELEVISION, BANK | 150 shops, 25 trades | One sheet of words, in the wall's shader: pictures |
| Goods, prices and cards behind the glass | by trade (`goods.ts`) | the same shops | One sheet, in the shader: pictures |
| Buses' and coach's blinds | TOTNES and the rest (`vehicles.ts`) | 2 models | Strokes on the box (the test holds the box) |
| Buses' and vans' sides | A strip of plain letter shapes, no word to be read | 3 models | Blocks on the panel (the test holds the panel) |
| Number plates | Blocks | every road vehicle | Seated by measurement when the vehicle is made |
| Tank | 217 | both sides of the turret | In the skin of the dome: pictures |
| Jets, helicopters | Two figures each | both sides | In the skin: pictures |
| Moored fleet | 12 on the requisitioned yacht | 1 type | Bars laid on her planking: pictures |
| PS Kingswear Castle, Totnes Castle, Duke of Devonshire | Their names, on the bow and round the paddle boxes | 3 ships | Strokes on the plates: pictures, and Ultra |
| Newsagents' placards | Six headlines under LATEST NEWS | along the streets | A sheet painted by the rule: its picture |
| Bus stops, milestones, a baker's plate, kiosks' card | BUS STOP, miles, GULLS and so on | along the streets | Strokes; every glyph is held by the test |
| Papers the gull carries, File 7's craft and crates | ORDER 7, LEAVE, NO 14, 50 КГ, ЧАЙ and so on | the files | Strokes laid on the thing |
