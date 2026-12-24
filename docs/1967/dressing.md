# Set-dressing: who is in charge, and what year it is

The town's bones are right (houses, shopfronts, boats, vehicles, street furniture, landmarks, trees). Its surfaces were
almost silent: outside the six files' set pieces nothing said who runs Dartmouth, and little said 1967. This layer
adds the paperwork of an officious occupation, the small print of an English harbour town in 1967, and enough red and
stripes to read from a gull's height.

Code: `src/render/dressing/` (`texts.ts` every word, `plan.ts` where things stand, `atlas.ts` the one texture,
`build.ts` the geometry). Tests: `tests/dressing/`.

## Principles

1. **Administration, not menace.** The occupation shows itself in notices, queues, permits, forms in triplicate and
   tea. Nobody is threatened; the gulls are taken very seriously. British officialdom gets the same treatment: the
   borough's byelaws, the Harbour Master, the parish, the railway.
2. **No figures.** A person that is not a real sentry would mislead a stealth player. The sentry boxes are empty, and
   each says why: a card on the front reads ПЕРЕРЫВ / AT TEA, a mug on the shelf, a newspaper, a bicycle.
3. **Keep clear of the files.** Nothing stands within the street plan's mission areas (`KEEP_CLEAR` in
   `src/render/period/street.ts`), within 12 m of any guard or his route, or within 4 m of any perch, item or drop
   point of any file (tested on the real missions). Banners lie flat on walls, so they hide nobody.
4. **Drawing only, but for two kinds.** Everything is under one group, `dressing`, which the collision bake skips,
   except the news kiosks and the poster columns: they go in `dressing-solid`, which the bake keeps, so a gull can
   stand on a kiosk's flat roof (2.65 m) or a column's cornice. They are placed exactly, the same on both presets
   (tested), and need a bake where they stand.
5. **Cheap.** One merged mesh of vertex-coloured geometry and one mesh of painted faces on one canvas atlas, drawn once
   at load. Nothing moves (flags are cut with a still ripple), so reduced motion needs nothing. The low preset leaves
   out the smallest clutter (milk bottles, coal, the things inside the boxes).
6. **Legible.** Every face has its own pixel density: about 300 px a metre for what is read at arm's length, 40 to 60
   for banners read across the river, 26 for the roof. Strong contrast; plain period letterforms from the system
   fonts the landmarks' lettering already uses (no font is downloaded).
7. **Russian only where it is short and certain**: headings, banners and signs, each phrase from the list below. The
   English always carries the joke.

## What goes where

| Where | What | Read from |
| --- | --- | --- |
| The College's river front | A 36 m banner under the parapet, two tall МИР · ТРУД · ЧАЙ banners either side of the tower, two flags | Across the river, the air |
| The Guildhall, Victoria Road | A banner along the front, Order No. 114 in a case, the tea-coupon queue (sign, posts and rope), a flag, the dog licence bill | Street, low flight |
| The Market | Notice to Traders, posters | Street |
| Lower Ferry, Dartmouth | Sentry box, raised barrier, Order No. 117, loudspeaker pole, flag | Street, ferry, air |
| Lower Ferry, Kingswear | Sentry box, raised barrier, the welcome banner strung on two poles over the way up from the slip (lorry height), flag, TO THE FERRY | River, air |
| North Embankment, north end | Sentry box, barrier, the Anti-Gull Section's notice, loudspeaker | Street, air |
| South Embankment | The ORDER · PUNCTUALITY · TEA banner, the Harbour Master's notice, tide tables, the regatta bill, a crab-pot stack | River, street |
| Royal Avenue Gardens | Deckchairs in rings round the bandstand (a pattern from the air), the byelaws board, KEEP OFF THE GRASS, the deckchair board | Air, street |
| The Boatel's flat roof, North Embankment | GULLS / KEEP OFF / BY ORDER painted in 3 m letters | The air only |
| The College, west of the tower | The premier's portrait, 7 × 10 m, МИРУ — МИР | Across the river, the air |
| The Cinema, Zion Place | Name board, a 6.4 m hoarding over the entrance and the bill by the door for YOU ONLY QUEUE TWICE, the supporting programme and next week, times and prices | Street, low flight |
| News kiosks (North Embankment by the Gardens; the Market square; Zion Place) | Solid, flat-roofed: ГАЗЕТЫ · ЖУРНАЛЫ, the day's papers and magazines in the windows, the occupation's own papers, a LATEST NEWS placard | Air, street |
| Poster columns (Zion Place across from the Cinema; the Gardens by the North Embankment) | Solid, 1.3 m across and 3 m high under a conical cap: the premier, Order No. 118, the film with its NOW SHOWING slip | Street, low flight |
| Boards on posts along the Embankment and in Zion Place and the streets, and on the wall at the Lower Ferry | The premier's posters, no two alike | Street, low flight |
| Kingswear station and square | Fares board, TO THE FERRY, Travel beyond Newton Abbot, the parish board by St Thomas's | Street |
| The shopping streets | Posters (Anti-Gull Section, tea ration, careless crumbs, the lost carbon, lights out), chalk A-boards with prices in shillings and pence, enamel plates, milk bottles on steps, coal sacks by the coal lorry, a baker's delivery bicycle | Street |
| South Embankment, north of the first banner (the owner, 15 December) | ТОЛЬКО ДЛЯ ДАРТМУТСКИХ ЧАЕК · DARTMOUTH GULLS ONLY, an 11 m banner facing Kingswear; Order No. 119 (the gulls' curfew) in a case on Dartmouth Court | River, the air, street |
| The Lower Ferry at Dartmouth, the Market, and Kingswear station's road side (the owner, 15 December) | The plate DARTMOUTH GULLS ONLY in both languages: 2.7 m up in the town; at Kingswear between two of the booking office's windows under the canopy, placed by eye as a wall board (the station is a landmark, and the plan does not know its windows) | Street, low flight |
| Over Royal Avenue Gardens' north end (the owner, 15 December) | НАРОДНЫЙ МОРСКОЙ ПРАЗДНИК · COMING NEXT YEAR · DARTMOUTH PEOPLE’S MARITIME FESTIVAL, a 16 m banner on the four-storey terrace | The Gardens, the river, the air |
| The shopping streets, Kingswear's square and the two poster columns (the owner, 15 December) | The gulls' curfew (a bill and Order No. 119), the Cultural Section's two bills (the Comrade Beatles' new record; the Rolling Stones denounced), next year's festival | Street |

## Every line of text

All of it is in `src/render/dressing/texts.ts`; this list is generated from that file. Under 60 characters a line
wherever it is meant to be read in flight. Section G says nothing here; British officials never shout; the garrison
shouts once (HALT!).

### garrison

- `order-guildhall` (order, 1.3 × 1 m): “ПРИКАЗ № 114” / “KOMMANDATURA DARTMOUTH · ORDER No. 114” / “1.  Tea is served at 11.00 and at 16.00. Not before.” / “2.  Queues will form on the left.” / “3.  Gulls are not to be fed, encouraged or addressed.” / “4.  All forms are to be completed in triplicate, in ink.” / “For the Commandant: A. GRUSHKOV, Colonel”
- `order-market` (order, 1.3 × 1 m): “ОБЪЯВЛЕНИЕ” / “NOTICE TO TRADERS · THE MARKET” / “1.  Market days are Tuesday and Friday, as before.” / “2.  The pasty is not a controlled item.” / “3.  Fish will be weighed. Gulls will be counted.” / “4.  Complaints on Form 9, at Room 2, the Guildhall.” / “For the Commandant: Finance Section”
- `order-ferry` (order, 1.3 × 1 m): “ПРИКАЗ № 117” / “THE LOWER FERRY · ORDER No. 117” / “1.  Passengers will show their permits on request.” / “2.  Vehicles wait in line. A horn is not a request.” / “3.  The barrier is raised. This is not an invitation.” / “4.  Gulls travel at their own risk.” / “For the Commandant: A. GRUSHKOV, Colonel”
- `order-kingswear` (order, 1.3 × 1 m): “ОБЪЯВЛЕНИЕ” / “TRAVEL BEYOND NEWTON ABBOT” / “1.  A permit is needed. Apply on Form 17.” / “2.  A lost permit is reported on Form 17A.” / “3.  A lost Form 17A is reported in person.” / “4.  Room 2, the Guildhall. Not on Wednesdays.” / “For the Commandant: Movements Section”
- `order-antigull` (order, 1.3 × 1 m): “ВНИМАНИЕ” / “THE ANTI-GULL SECTION” / “1.  The Section is open from 09.00 to 17.00.” / “2.  Report any gull seen acting with purpose.” / “3.  Do not approach the gull.” / “4.  Do not argue with the gull.” / “G. BOROVSKY, Private, the Anti-Gull Section”
- `banner-college` (banner, 36 × 6 m, read in flight): “КОМЕНДАТУРА” across three-quarters of the cloth, “KOMMANDATURA” small under it, the hammer and sickle beside (since 11 December 2026; before, 36 × 3.6 m with the district's full title, which could not be read from 150 m)
- `banner-tea` (banner, 3.4 × 10 m, read in flight): “МИР” / “ТРУД” / “ЧАЙ” / “PEACE · LABOUR · TEA”
- `banner-guildhall` (banner, 15 × 1.8 m, read in flight): “FRATERNAL ASSISTANCE · NOW IN ITS FIFTH YEAR” / “БРАТСКАЯ ПОМОЩЬ”
- `banner-embankment` (banner, 13 × 1.9 m, read in flight): “ORDER · PUNCTUALITY · TEA” / “ПОРЯДОК · ПУНКТУАЛЬНОСТЬ · ЧАЙ”
- `banner-kingswear` (banner, 7.2 × 2.4 m, read in flight): “ДОБРО ПОЖАЛОВАТЬ” / “WELCOME TO THE” / “SOUTH-WESTERN DISTRICT”
- `flag` (flag, 1.8 × 1.2 m): (no words: the lozenge alone)
- `checkpoint` (checkpoint, 1.1 × 0.8 m): “КПП” / “CHECKPOINT” / “HALT! PERMITS, PLEASE.”
- `card-tea` (card, 0.42 × 0.3 m): “ПЕРЕРЫВ” / “AT TEA”
- `barrier-hours` (checkpoint, 0.7 × 0.42 m): “BARRIER” / “LOWERED 23.00 TO 06.00”
- `queue` (checkpoint, 0.9 × 0.6 m): “ОЧЕРЕДЬ” / “QUEUE HERE” / “FOR TEA COUPONS”
- `poster-seen` (poster, 0.6 × 0.86 m): “HAVE YOU SEEN” / “THIS GULL?” / “Report all sightings to” / “THE ANTI-GULL SECTION”
- `poster-feed` (poster, 0.62 × 0.86 m, read in flight): “НЕ КОРМИТЬ ЧАЕК” / “DO NOT” / “FEED” / “THE GULLS” / “BY ORDER”
- `poster-crumbs` (poster, 0.6 × 0.86 m): “CARELESS” / “CRUMBS” / “FEED GULLS”
- `poster-ration` (poster, 0.6 × 0.84 m): “TEA” / “Ration: 2 oz. a head” / “a week” / “Coupons at the Guildhall” / “Chips are not rationed.” / “Yet.”
- `poster-queue` (poster, 0.6 × 0.84 m): “THE” / “KOMMANDATURA” / “THANKS YOU” / “FOR” / “QUEUEING”
- `poster-carbon` (poster, 0.5 × 0.62 m): “LOST” / “One carbon copy.” / “Of no interest.” / “Return to Finance Section.” / “Reward: 6d.”
- `poster-lights` (poster, 0.6 × 0.84 m): “LIGHTS OUT” / “AT 23.00” / “Wireless sets included.” / “Gulls are presumed” / “to be asleep.”
- `roof-gulls` (paint, 13 × 14 m, read in flight): “GULLS” / “KEEP OFF” / “BY ORDER”
- `premier-labour` (poster, 0.66 × 0.94 m, read in flight): “СЛАВА ТРУДУ” / “GLORY TO LABOUR.” / “LUNCH IS AT ONE.”
- `premier-peace` (poster, 0.66 × 0.94 m, read in flight): “МИРУ — МИР” / “PEACE TO THE WORLD.” / “AND QUIET AFTER LUNCH.”
- `premier-gossip` (poster, 0.66 × 0.94 m, read in flight): “НЕ БОЛТАЙ” / “DO NOT GOSSIP.” / “THE GULLS ARE” / “LISTENING.”
- `premier-vigilant` (poster, 0.66 × 0.94 m, read in flight): “БУДЬ БДИТЕЛЕН” / “BE VIGILANT.” / “LOOK UP.”
- `premier-plan` (poster, 0.66 × 0.94 m, read in flight): “ПЯТИЛЕТКУ —” / “В ЧЕТЫРЕ ГОДА” / “THE FIVE-” / “YEAR PLAN” / “IN FOUR” / “YEARS.” / “TEA” / “BREAKS” / “IN FULL.”
- `premier-overtake` (poster, 0.66 × 0.94 m, read in flight): “ДОГНАТЬ И ПЕРЕГНАТЬ” / “CATCH UP AND OVERTAKE.” / “Queue in single file.” / “PREMIER K. K. KIPYATKOV”
- `premier-ready` (poster, 0.66 × 0.94 m, read in flight): “ALWAYS” / “READY.” / “ВСЕГДА ГОТОВ” / “09.00 to 17.00. Closed for lunch.”
- `premier-banner` (banner, 7 × 10 m, read in flight): “МИРУ — МИР” / “PEACE TO THE WORLD” / “PREMIER K. K. KIPYATKOV”
- `order-column` (order, 0.66 × 0.94 m): “ПРИКАЗ № 118” / “THE POSTER COLUMN” / “1.  The column is a gift” / “     to the town.” / “2.  Bills are pasted by” / “     the Section only.” / “3.  Gulls will not perch” / “     on the column.” / “For the Commandant:” / “A. GRUSHKOV, Colonel”

The premier, K. K. Kipyatkov (from *kipyatok*, the boiling water of the samovar), is invented: a round face, round
spectacles, a hat and a glass of tea in its metal holder, drawn in two or three flat inks. No real leader's name or
likeness; the tests forbid the real ones.

The owner's list of 15 December 2026 (`GULL_NOTICES`, `RECORD_BILLS`, `FESTIVAL` and two of `BANNERS` in `texts.ts`):

- `order-gulls` (order, 1.3 × 1 m): “ПРИКАЗ № 119” / “CURFEW FOR GULLS · ORDER No. 119” / “1.  Gulls will be at roost from 21.00 to 06.00.” / “2.  The harbour is for Dartmouth gulls only.” / “3.  Visiting gulls apply on Form 17-G, in person.” / “4.  A gull cannot read. This is no excuse.” / “For the Commandant: the Anti-Gull Section”
- `gulls-curfew` (poster, 0.62 × 0.88 m, a gull across a moon): “КОМЕНДАНТСКИЙ ЧАС” / “ДЛЯ ЧАЕК” / “CURFEW” / “FOR GULLS” / “21.00 TO 06.00” / “ORDER No. 119”
- `gulls-only` (checkpoint plate, 1.3 × 0.86 m, four heavy lines and no small print: the permit is in Order No. 119): “ТОЛЬКО ДЛЯ” / “ДАРТМУТСКИХ ЧАЕК” / “DARTMOUTH” / “GULLS ONLY”
- `banner-gulls` (banner, 11 × 1.9 m, read in flight): “ТОЛЬКО ДЛЯ ДАРТМУТСКИХ ЧАЕК” / “DARTMOUTH GULLS ONLY”
- `poster-beatles` (poster, a quad crown sheet, 0.76 × 1.02 m, rays): “НОВАЯ ПЛАСТИНКА” / “THE COMRADE” / “BEATLES” / the record's name in quotation marks on three lines, COMRADE PEPPER’S / HAPPY QUEUE / CLUB BAND / “A new long-player. 32s. 6d.” / “Thirteen songs. Twelve approved.” / “THE CULTURAL SECTION”
- `poster-stones` (poster, a quad crown sheet, 0.76 × 1.02 m, a black head and a slanting band): “ПОЗОР” / “THE ROLLING STONES” / “ARE” / “DENOUNCED” / “Not on the approved list.” / “Satisfaction has not been authorised.” / “A rolling stone gathers no coupons.” / “THE CULTURAL SECTION”
- `poster-festival` (poster, 0.66 × 0.9 m): “В БУДУЩЕМ ГОДУ” / “COMING NEXT YEAR” / “DARTMOUTH” / “PEOPLE’S MARITIME” / “FESTIVAL” / “Formerly the Royal Regatta.” / “Rowing · Sailing · Queueing” / “Fireworks subject to Form 12.”
- `banner-festival` (banner, 16 × 2.8 m, read in flight): “НАРОДНЫЙ МОРСКОЙ ПРАЗДНИК” / “COMING NEXT YEAR” / “DARTMOUTH PEOPLE’S MARITIME FESTIVAL”

The two bands are named at the owner's asking, in words and nothing more (decision D74 in `reports/backlog.md`): the
bills are the Kommandatura's own plain type on a plain ground, with rays or a band of colour; no face, no figure, no
member's name, neither band's lettering or device, and nothing of any record's sleeve. The test forbids members'
names, the real record's title and the record companies. What the bills say is about lists, coupons and
authorisation, and nothing about anybody. Thirty-two shillings and sixpence was a long-player's price in 1967.

**These pieces must stay drawing only.** A wall piece's anchor within 25 m keeps a long outline from being drawn as
separate houses (`WALL_ANCHORS`, `src/render/fabric/terrace.ts`), which changes roofs, and roofs are in the collision
grids. The pieces of 15 December are in `LATER_WALLS` and the later banners, which give the rule no anchor; the tests
(`tests/fabric/terrace.test.ts`, `tests/gull/kingswear4.test.ts`) then hold every wall piece off the outlines drawn as
houses. A new wall piece goes into `LATER_WALLS`, and if it lands on a terrace its anchor is moved.

**The one texture is 2048 px wide and at most 2560 px high** (`ATLAS_MAX_H`, `src/render/dressing/atlas.ts`): 2,368 px
are used. It was 2048 × 2048 and full; its height is now a whole number of 64 px rows, not a power of two.

### press

Real 1967 titles appear as plain words only, never as mastheads; the occupation's own papers are invented.

- `kiosk-sign` (poster, 2.3 × 0.32 m, read in flight): “ГАЗЕТЫ · ЖУРНАЛЫ”
- `kiosk-plate` (notice, 0.8 × 0.32 m): “NEWSPAPERS AND PERIODICALS” / “English editions Thursdays, if passed.”
- `kiosk-dailies` (window, 1.7 × 0.42 m): ПРАВДА (17 июня 1967 г.; МИРУ — МИР) / ИЗВЕСТИЯ (17 июня 1967 г.; ПОРЯДОК · ПУНКТУАЛЬНОСТЬ · ЧАЙ) / ТРУД (17 июня 1967 г.; СЛАВА ТРУДУ) / КРАСНАЯ ЗВЕЗДА (17 июня 1967 г.; ВСЕГДА ГОТОВ) / СОВЕТСКИЙ СПОРТ (17 июня 1967 г.; ДОГНАТЬ И ПЕРЕГНАТЬ)
- `kiosk-magazines` (window, 1.7 × 0.42 m): ОГОНЁК (ИЮНЬ 1967) / ВЕСТНИК КОМЕНДАТУРЫ (17 июня 1967 г.; ЧАЙ) / КРОКОДИЛ (ИЮНЬ 1967) / БРАТСКАЯ ПОМОЩЬ (17 июня 1967 г.; МИР) / ОГОНЁК (ИЮНЬ 1967)
- `paper-bulletin` (poster, 0.52 × 0.74 m): “ВЕСТНИК КОМЕНДАТУРЫ” / “THE KOMMANDATURA BULLETIN” / “Dartmouth · Saturday 17 June 1967 · 1d.” / “TEA RATION” / “UNCHANGED” / “Town takes the news calmly”
- `paper-fraternal` (poster, 0.52 × 0.74 m): “БРАТСКАЯ ПОМОЩЬ” / “THE FRATERNAL ASSISTANT” / “Organ of the Kommandatura · 2d.” / “GULL NUMBERS:” / “FIGURES TO FOLLOW” / “Section “confident””
- `kiosk-placard-0` (poster, 0.46 × 0.66 m): “LATEST NEWS” / “PREMIER’S” / “PORTRAIT:” / “MORE TO” / “FOLLOW”
- `kiosk-placard-1` (poster, 0.46 × 0.66 m): “LATEST NEWS” / “QUEUE FOR” / “NEWS LONGER” / “THAN NEWS”
- `kiosk-placard-2` (poster, 0.46 × 0.66 m): “LATEST NEWS” / “CINEMA:” / “SECOND QUEUE” / ““A SUCCESS””

The three placard headlines also join the newspaper sellers' boards (`HEADLINES` in `src/render/period/furniture.ts`).

### borough

- `gardens-byelaws` (borough, 1.5 × 1.15 m): “BOROUGH OF DARTMOUTH” / “ROYAL AVENUE GARDENS” / “No ball games. No cycling.” / “Dogs to be kept on a lead.” / “Persons will keep off the grass.” / “BY ORDER  ·  TOWN CLERK”
- `grass` (borough, 0.62 × 0.26 m): “KEEP OFF THE GRASS”
- `deckchairs` (borough, 1 × 0.7 m): “DECK CHAIRS” / “6d a session” / “Tickets from the attendant” / “BOROUGH OF DARTMOUTH”
- `dog-licence` (poster, 0.56 × 0.78 m): “BOROUGH OF DARTMOUTH” / “DOG” / “LICENCES” / “are now due. 7s. 6d.” / “At the Guildhall, 10 till 4.”
- `regatta` (poster, 0.66 × 0.9 m): “DARTMOUTH” / “ROYAL REGATTA” / “24, 25, 26 AUGUST” / “Rowing · Sailing · Fireworks” / “Subject to permit” / “(Form 12, in triplicate)”

### harbour

- `harbour-speed` (notice, 1.4 × 1 m): “NOTICE” / “SPEED LIMIT IN THE HARBOUR” / “6 KNOTS” / “Persons feeding gulls from the quay” / “will be spoken to.” / “BY ORDER  ·  HARBOUR MASTER”
- `tide-tables` (notice, 0.9 × 0.55 m): “TIDE TABLES 1967” / “Sixpence, at the Harbour Office”

### parish

- `parish` (parish, 1.3 × 1 m): “KINGSWEAR PARISH” / “FLOWER SHOW” / “Saturday 22nd July, in the Square” / “Marrows to be entered by 10 a.m.” / “The garrison’s officer will judge the jam.” / “His decision is final.” / “Whist drive, Tuesdays, 7.30.”
- `jumble` (poster, 0.5 × 0.66 m): “JUMBLE” / “SALE” / “Parish Hall, Saturday 2.30” / “Admission 3d. Teas.”

### railway

- `railway-fares` (notice, 1.2 × 0.9 m): “BRITISH RAILWAYS” / “CHEAP DAY RETURN TICKETS” / “Paignton 3s. 9d.   Torquay 4s. 3d.” / “Newton Abbot 6s. 0d.” / “Passengers must show tickets” / “and travel permits on demand.”
- `railway-ferry` (notice, 1.1 × 0.6 m): “TO THE FERRY” / “for Dartmouth”

### trade

- `chalk-teas` (chalk, 0.56 × 0.78 m): “TEAS” / “4d a cup” / “Toasted teacake 6d” / “Ration books” / “please”
- `chalk-crab` (chalk, 0.56 × 0.78 m): “FRESH” / “CRAB” / “Sandwiches 1/6” / “Dressed crab 3/-”
- `chalk-chips` (chalk, 0.56 × 0.78 m): “FISH” / “& CHIPS” / “Cod 1/9  Chips 6d” / “Chips not rationed”
- `chalk-trips` (chalk, 0.6 × 0.82 m): “RIVER TRIPS” / “to Totnes” / “5/- return” / “Next boat 2.30” / “Permits on board”
- `chalk-ices` (chalk, 0.5 × 0.7 m): “ICES” / “Cornets 6d” / “Wafers 4d”
- `chalk-mackerel` (chalk, 0.56 × 0.78 m): “MACKEREL” / “fresh today” / “1/- a pound” / “No gulls”
- `enamel-tea` (enamel, 0.9 × 0.32 m): “TEA”
- `enamel-tobacco` (enamel, 1 × 0.3 m): “TOBACCO”
- `enamel-cycles` (enamel, 1 × 0.3 m): “CYCLES · REPAIRS”
- `enamel-ices` (enamel, 0.7 × 0.32 m): “ICES”
- `enamel-stamps` (enamel, 0.8 × 0.28 m): “STAMPS”
- `enamel-billeted` (enamel, 0.8 × 0.34 m): “NO VACANCIES” / “(billeted)”
- `bike-plate` (enamel, 0.5 × 0.14 m): “FAMILY BAKER”

### cinema

The main feature is the Kommandatura Film Section's own spy picture. It is invented from end to end: no hero, number,
villain, title or line from any real film series.

- `film-twice` (film, 0.75 × 1 m): “NOW SHOWING · ALL WEEK” / “ЖДЁШЬ ТОЛЬКО ДВАЖДЫ” / “YOU ONLY” / “QUEUE TWICE” / “He stamps. He files. He waits.” / “with INSPECTOR V. V. SHTAMPOV” / “and THE THERMOS as itself” / “A Kommandatura Film Section picture” / “In SEPIACOLOUR · Certificate A” / “3 hrs 10 mins, with an interval for tea” / “By permission of the Kommandatura”
- `cinema-hoarding` (film, 6.4 × 2.6 m, read in flight): “ЖДЁШЬ ТОЛЬКО ДВАЖДЫ” / “YOU ONLY” / “QUEUE TWICE” / “HE STAMPS. HE FILES. HE WAITS.” / “IN SEPIACOLOUR · CERTIFICATE A”
- `slip-now` (poster, 0.62 × 0.12 m): “NOW SHOWING · THE CINEMA”
- `film-carbon` (film, 0.75 × 1 m): “SUPPORTING PROGRAMME” / “THE THIRD” / “CARBON” / “Somebody filed it.” / “A”
- `film-ferry` (film, 0.75 × 1 m): “NEXT WEEK” / “NIGHT” / “FERRY” / “The last crossing is at 10.45” / “A”
- `cinema-name` (borough, 4.4 × 0.7 m, read in flight): “THE CINEMA”
- `cinema-times` (notice, 0.9 × 0.5 m): “CONTINUOUS FROM 2 P.M.” / “Stalls 2/6  Circle 3/6” / “Second queue for the Circle.”

### The Russian, with its meaning

- ВОЕННАЯ КОМЕНДАТУРА: Military commandant’s office (the Kommandatura)
- КОМЕНДАТУРА: Commandant’s office (the Kommandatura); the College's banner
- ПРИКАЗ № 114: Order No. 114
- ПРИКАЗ № 117: Order No. 117
- ОБЪЯВЛЕНИЕ: Notice
- ВНИМАНИЕ: Attention
- СТОЙ: Halt
- КПП: Checkpoint (kontrolno-propusknoi punkt)
- ПЕРЕРЫВ: Closed for a break (the card on a shop door)
- ОЧЕРЕДЬ: Queue
- МИР: Peace
- ТРУД: Labour (and Trud, the trade unions’ daily, in the kiosks)
- ЧАЙ: Tea
- НЕ КОРМИТЬ ЧАЕК: Do not feed the gulls
- БРАТСКАЯ ПОМОЩЬ: Fraternal assistance
- ДОБРО ПОЖАЛОВАТЬ: Welcome
- ПОРЯДОК · ПУНКТУАЛЬНОСТЬ · ЧАЙ: Order · Punctuality · Tea
- СЛАВА ТРУДУ: Glory to labour
- МИРУ — МИР: Peace to the world
- НЕ БОЛТАЙ: Don’t gossip (the wartime poster’s words)
- БУДЬ БДИТЕЛЕН: Be vigilant
- ПЯТИЛЕТКУ — В ЧЕТЫРЕ ГОДА: The five-year plan in four years (set on two lines: ПЯТИЛЕТКУ — / В ЧЕТЫРЕ ГОДА)
- ДОГНАТЬ И ПЕРЕГНАТЬ: Catch up and overtake
- ВСЕГДА ГОТОВ: Always ready (the Pioneers’ answer)
- ПРИКАЗ № 118: Order No. 118
- ГАЗЕТЫ · ЖУРНАЛЫ: Newspapers · Magazines
- ПРАВДА: Pravda (“Truth”), the Party’s daily
- ИЗВЕСТИЯ: Izvestia (“News”), the government’s daily
- КРАСНАЯ ЗВЕЗДА: Red Star, the army’s daily
- СОВЕТСКИЙ СПОРТ: Soviet Sport, a daily
- ОГОНЁК: Ogonyok (“Little flame”), a weekly magazine
- КРОКОДИЛ: Krokodil (“Crocodile”), the satirical magazine
- 17 июня 1967 г.: 17 June 1967 (a Saturday)
- ИЮНЬ 1967: June 1967
- ВЕСТНИК КОМЕНДАТУРЫ: The Kommandatura’s Bulletin (invented)
- ЖДЁШЬ ТОЛЬКО ДВАЖДЫ: You only wait twice (the Film Section’s picture: invented)
- ПРИКАЗ № 119: Order No. 119
- КОМЕНДАНТСКИЙ ЧАС: Curfew (literally, the commandant’s hour); with ДЛЯ ЧАЕК under it, for gulls
- ТОЛЬКО ДЛЯ ДАРТМУТСКИХ ЧАЕК: For Dartmouth gulls only (on the plate, set on two lines: ТОЛЬКО ДЛЯ / ДАРТМУТСКИХ ЧАЕК)
- НОВАЯ ПЛАСТИНКА: A new record (a gramophone record)
- ПОЗОР: Shame (the word at the head of a board of shame)
- В БУДУЩЕМ ГОДУ: Next year
- НАРОДНЫЙ МОРСКОЙ ПРАЗДНИК: People’s maritime festival
