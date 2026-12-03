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
4. **Drawing only.** Everything is under one group, `dressing`, which the collision bake skips: the baked town is
   unchanged. Things worth making solid later are listed in the report.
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
| The Cinema, Zion Place | Name board, three bills for invented films, times and prices | Street |
| Kingswear station and square | Fares board, TO THE FERRY, Travel beyond Newton Abbot, the parish board by St Thomas's | Street |
| The shopping streets | Posters (Anti-Gull Section, tea ration, careless crumbs, the lost carbon, lights out), chalk A-boards with prices in shillings and pence, enamel plates, milk bottles on steps, coal sacks by the coal lorry, a baker's delivery bicycle | Street |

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
- `banner-college` (banner, 36 × 3.6 m, read in flight): “KOMMANDATURA OF THE SOUTH-WESTERN DISTRICT” / “ВОЕННАЯ КОМЕНДАТУРА”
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
- `jumble` (poster, 0.5 × 0.66 m): “JUMBLE” / “SALE” / “Church Hall, Saturday 2.30” / “Admission 3d. Teas.”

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

- `film-tea` (film, 0.75 × 1 m): “NOW SHOWING” / “TEA FOR” / “FORTY” / “A comedy of rations” / “U”
- `film-carbon` (film, 0.75 × 1 m): “ALSO” / “THE THIRD” / “CARBON” / “Somebody filed it.” / “A”
- `film-ferry` (film, 0.75 × 1 m): “NEXT WEEK” / “NIGHT” / “FERRY” / “The last crossing is at 10.45” / “A”
- `cinema-name` (borough, 4.4 × 0.7 m, read in flight): “THE CINEMA”
- `cinema-times` (notice, 0.9 × 0.5 m): “CONTINUOUS FROM 2 P.M.” / “Stalls 2/6  Circle 3/6”

### The Russian, with its meaning

- ВОЕННАЯ КОМЕНДАТУРА: Military commandant’s office (the Kommandatura)
- ПРИКАЗ № 114: Order No. 114
- ПРИКАЗ № 117: Order No. 117
- ОБЪЯВЛЕНИЕ: Notice
- ВНИМАНИЕ: Attention
- СТОЙ: Halt
- КПП: Checkpoint (kontrolno-propusknoi punkt)
- ПЕРЕРЫВ: Closed for a break (the card on a shop door)
- ОЧЕРЕДЬ: Queue
- МИР: Peace
- ТРУД: Labour
- ЧАЙ: Tea
- НЕ КОРМИТЬ ЧАЕК: Do not feed the gulls
- БРАТСКАЯ ПОМОЩЬ: Fraternal assistance
- ДОБРО ПОЖАЛОВАТЬ: Welcome
- ПОРЯДОК · ПУНКТУАЛЬНОСТЬ · ЧАЙ: Order · Punctuality · Tea
