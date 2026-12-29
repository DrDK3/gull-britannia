# vitrine: the shop windows

Branch `agent/vitrine`, from `lead/b10` at 3550024 and merged with it to 9eb8509. The owner, 28 December: "please improve shop windows, where they currently are poor quality."

## What a player now sees

- **Every trade has a window dressed with things.** Loaves on glass shelves, a pyramid of tins, hams on hooks, jumpers hung before pigeonholes of wool, a rail of coats, a row of waved heads at the hairdresser's. Fifty displays, each modelled in full and lit through its glass from the street, so every thing has a lit side, a shaded side and a shadow.
- **The window has depth.** Near to, on Balanced and Ultra, what stands in front hides what stands behind as you walk past. The bed is a floor, and the window has side cheeks and a ceiling.
- **The glass is clear by day.** Square on you see in. Aslant it mirrors the sky over a soft band of fronts, or the river. There are no blotches.
- **The doorway is a recess** 0.7 m deep, with a tiled floor, a boarded ceiling, a return of glass, and a door with sunk panels, brass kick plate, letter plate, pull and a card: OPEN, CLOSED (after dark, on an unlit shop) or, on one in five, ПЕРЕРЫВ.
- **Thirteen trades have their word on the glass**, in gilt or white.
- **By night a lit shop is lit by its own lamps**, best on the top shelf, with pools on the bed. The hard white disc is gone. An unlit one shows its goods faintly, and the street's lamp lies in its glass.
- **On Smooth** there is no depth, but the same displays, glass, doors and words.

## The windows, worst first, before a line was changed

Looked at: the old sheet as painted (`sheet-before.jpg`), and 68 eyes in place (`tools/vitrine/frames.json`). The first count is the town's shops of that trade.

| Rank | Window | Why it was poor |
| --- | --- | --- |
| 1 | JEWELLER (4) | A black band with a row of pale discs in it |
| 2 | BANK (5) | A flat board and a net; blotches in the glass on the Quay |
| 3 | The veiled glass of a cafe (part of 9), Victoria Road | The "blank grey sheets": the CAFE's tile was a net across the whole window, long bay after bay |
| 4 | CAFE (9), TEA ROOMS (8), HAIRDRESSER (5) | A curtain and little else |
| 5 | WOOL SHOP (6) | Flat ovals with three lines on each, and a jumper that was one pink polygon |
| 6 | POST OFFICE, TOBACCONIST (5) | Rows of rectangles; blotches in Duke Street |
| 7 | BOOTMAKER, DRAPER (8), ANTIQUES (8) | Outlines with no inside |
| 8 | GROCER (14), BUTCHER (11), GREENGROCER (9), BAKER, CONFECTIONER, the rest | The best of them, busy at 10 m, flat at 3 m |

No tile had form, shade or shadow, so none was left: all 48 are replaced and two added (a second CAFE and a second DRAPER). The lead's eight faults were all found to be true. Fault 4's cause is below.

## What drew the blotches

`paneLight` (`src/render/patina.ts`) mirrors the fronts over the way with their own windows, a grid of dark panes on a pale wall, seen through the old glass's unevenness. On a sash the image is small and is broken by the bars. On two metres of plate glass it is a few dark window shapes with torn edges. One term was taken out a run, at two eyes (`blotches-one-term-a-run.jpg`):

| Taken out | Result |
| --- | --- |
| Nothing | Dark torn patches |
| The unevenness | The patches are plain dark rectangles: the windows opposite |
| The panes' tilt | Patches |
| **The windows opposite** | **No patches** |
| The roofs opposite | Patches |

So a shop's glass has its own image (`shopPane`, `src/render/fabric/shopWindow.ts`). `patina.ts` is untouched, and no house's pane reads differently.

## How a display is made, and why (D573)

| Way | Weighed | Result |
| --- | --- | --- |
| Better paint on the canvas at the start | Time on the main thread before the title, and a painter's shading for 50 sets by hand | Not built |
| Layers at three depths | Three times the sheet, and still cards | Not built |
| Real shapes in the near pool | They would stand inside the solid wall, for hundreds of thousands of triangles | Not built |
| **Each display modelled, traced beforehand, and shipped as a picture that knows its depth** | One file, no canvas, no program, no triangle | **Chosen** |

- **The tool is ours** (`tools/vitrine/`): `scenes.py` sets the fifty displays out from `props.py`, `trace.cpp` traces them at 160 paths a pixel, `make.py` calms the grain and packs. About a minute a display on this machine. No outside asset and nothing installed. It is run by hand; the game and CI never run it.
- **The sheet:** `public/windows/displays.webp`, 3,840 by 3,840, 2.8 MB; on Smooth `displays-half.webp`, 1,920 by 1,920, 1.0 MB. Colour, and in the alpha how far back each point stands, in steps of 4 mm. (WebP's own saving on the alpha left twelve depths in all, and a price ticket came out twice: it is off.)
- **It is fetched after the town is first drawn**, and decoded off the main thread. Until then a window shows its display's colours, blurred, from 1.6 kB in the code. If the file never comes, it stays so.
- **The look** (`goodsLook`): a step at a time through the depth, up to 14, only where there is glass and only near to. A look aslant is held to 0.6 m along for each metre in, because the sheet has nothing behind a thing.
- **Two neighbouring bays never match:** each bay is 1.1 m further along its display, and turn about with the second one where the trade has it.
- **On the card** the sheet takes about 78 MB on Balanced and Ultra (32 MB before) and 20 MB on Smooth (8 MB before). This is worked out from the sizes, not measured.

@@FIGURES@@

## Pictures (`docs/screenshots/vitrine/`)

`sheet-before.jpg` and `sheet-after.jpg` are every display. `blotches-one-term-a-run.jpg` is the test above. The pairs are before on the left, after on the right, at one eye:

@@PICTURES@@

## The other shop windows

- **Fronts on pieces of long walls** (`tradeFronts.ts`): the same material, so the same windows. Nothing else was needed.
- **The Butterwalk:** poor (rows of coloured boxes). Its joinery is real and stays. Behind it each shop now has its trade's display (`Kit.display`, `DRESS.goods`): CHEMIST, BOOKSELLER, WOOL SHOP, CHINA SHOP, as its boxes had been. By night the two that were lit still are, with the goods seen.
- **The Pannier Market's window:** one small dark window with a mullion. Good enough, and left.
- **Kingswear:** no shops by rule. Nothing to do.

## The words

Every word is in `src/render/fabric/windowWords.json`, which the tool reads and the test holds: 363 lines, no name, no firm, no exclamation mark. The tool refuses to draw a word that is not listed. On the doors: OPEN, CLOSED, ПЕРЕРЫВ. On the glass: the trade's own word.

| Cyrillic | Meaning | Where |
| --- | --- | --- |
| ПЕРЕРЫВ | Break (closed for a short while) | A card in the thin grocer's; one door in five |
| ОЧЕРЕДЬ | Queue | A card at the newsagent's, over QUEUE HERE |
| ЧАЙ | Tea | A card in the tea rooms, over IT MEANS TEA |

<details><summary>Every word painted</summary>

**Prices and lots:** 1/- · 1/- lb · 1/1 · 1/10 · 1/11 oz · 1/2 lb · 1/2½ · 1/3 · 1/3 lb · 1/4 · 1/6 lb · 1/7 · 1/8 · 1/9 · 1/9 lb · 10d · 10d lb · 11 gns · 11d · 11½ gns · 12/6 · 14 gns · 18/6 · 19/11 · 2/- lb · 2/3 · 2/3 oz · 2/6 · 2/9 · 2/9 lb · 27/6 · 2d · 3/11 · 3/4 lb · 3/6 lb · 3/9 yd · 32/6 yd · 39/6 · 3d · 3d each · 4 for 1/- · 4 gns · 4/11 yd · 42/- · 49/6 · 4d · 4d lb · 5 gns · 5/6 lb · 59 gns · 59/11 · 5d each · 5½d · 6/2 lb · 6/6 yd · 62 gns · 69/11 · 6d · 7/11 · 7/6 · 79/6 · 7d · 8/6 · 8d · 8d lb · 9 gns · 9d · 9d fathom · £1,250 · £1,700 · £1,900 · £12 · £2,400 · £29 10s · £3 WK · £31 · £4 · £4,100 · £600 · £7 · £90.

**Words:** 14 DAYS, 11 STAMPS · 3d A WORD · 6d A QUARTER · A WASH 2/6 · ABOUT · ALL OTHER COLOURS · ALL THE NEWS · ALL-ELECTRIC · ALSO AVAILABLE · ALSO REMOVED · AND BACK, 2/6 · ANGLING · APPROXIMATELY · ARE CONFIDENTIAL · ARE COUNTED · ARE NOT AN ACCIDENT · AS TODAY · AS WORN IN EXETER · AT THE USUAL RATE · BACK DIRECTLY · BARLEY · BATH CUBES · BATHS · BEET · BEETROOT · BIDDERS WILL KEEP · BISCUITS · BOATS · BOOTS MENDED · BOTH ENDS INCLUDED · BOTH NEW BOOKS · BOTH STATIONS · BOY WITH BICYCLE · BREAD · BREAKAGES · BRING A BOOK · BROKEN 1/- lb · BROWSERS WELCOME · BUCKETS · BY APPOINTMENT · BY COACH · BY ORDER · BY SUBSCRIPTION · BY US FIRST · CANDLES · CHIPS · CHIPS EGG · CHOOSE WELL · CLOSED · COACHES · COD · COFFEE · COMRADES FORM A LINE · CONVERTED, EVENTUALLY · COTTAGE · COUGHS · CREAM TEAS · CURTAINS · CUSTARD · DATE ON REQUEST · DEVELOPED AND · DINNERS 8/6 · DITTISHAM · DO NOT SQUEEZE · DOGS 7/6 · DREDGING · EGG · EGG CHIPS · EGGS · EVERYBODY IS HAVING IT · EVERYTHING 6d · EXCEPT WHERE SHOWN · FERRIES · FERRY LATE · FITTED · FLAKE · FLOUR · FOR ANY OCCASION · FREE · FRENCH SPOKEN · FRESH TODAY · FRYING TONIGHT · FUDGE · GARDENS · GENUINE · GLUE · GULL SOUGHT · GULLS · GULLS REFUSED · HALF PRICE. AGAIN · HAS LISTENED TO YOU · HE NEED NOT KNOW · HENS · HOLIDAY SNAPS · HUMBUGS · HYMNS · IN 1961 · IN ORDER · IN PAIRS, OFTEN · IN PARTS · IN SEA AT TIMES · INK · INSPECTED · IT GOES · IT IS READ · IT MEANS TEA · JAM · JAM FIRST · JIGSAW · KNITTING · KNOTS · LARGE REGRETS · LAST YEAR · LEFT-HAND DRIVE · LICENCES · LINCTUS · LOCKS FITTED · LOT 14 · LOT 15 · LOT 16 · LOT 9 · LUDO · MATCHES · MEASURED TWICE · MEAT · MILK · MILL, NO WHEEL · MINTS · MIXED · MORE OR LESS · MORE TEA · MOSCOW · MOST EVENINGS · MOTHS · MUST BE DECLARED · MUST NOT TICK · NAMES ARE TAKEN · NEVER AGAIN · NO · NO DYEING · NO POINT ASKING · NO QUESTIONS · NO SUGAR · NOT EVEN RED · NOT FOR GULLS · NOT FOR SITTING ON · NOTHING HAS HAPPENED · NOW ABROAD · NOW IN · NUT · OATS · OFFICERS EXCEPTED · OIL · ONE FOR ONE · ONE GULL ADMITTED · ONE PACKET · ONE PER CUSTOMER · ONE PIANO. HEAVY · OPEN · OR BICYCLE · OR REGIME · ORANGES · OWLS · PAIGNTON · PAPERS READ · PARCELS · PATRIOTIC RED · PEACHES · PEAR DROPS · PEAS · PEGS · PER PATRIOT · PERMIT NEEDED · PIE · PIE LOOK · PINS · PIPES · PLAICE · PLUMS · POISON · POST EARLY · POWER CUTS · PRUNES · QUEUE FORMS · QUEUE HERE · RECEIVES · REMNANTS · REPAIRS WHILE · RETURNS DISCUSSED · RICE · RINGS · ROOM TO GROW · ROOMS · ROPE · ROSE · ROUBLES · RUST · SALE THURSDAY · SALT · SAME DAY, SILENTLY · SAUCE · SAVINGS · SCRAPS · SEA VIEW · SEA VIEWS · SENNA · SERVED WITH GRAVITY · SHAG · SHAMPOO AND SET · SHED · SINGLES ONLY · SLEEVES EXTRA · SMALL ADS · SMOKED ON APPROVAL · SNAP · SNUFF · SOAP · SOCKS RETURNED · SODA · SOME OF IT OURS · SOUP · SPADES ON FRIDAY · SPRATS · STAINS · STAMPS · STARCH · SUBJECT TO COD · SUDS · SUITS · SUITS 7/6 · SUN CREAM · SWEETS · TALC · TAR · TEA · TEA: LATEST · TELEGRAMS · THAT WAS APPROVED · THE 9.40 · THE EVENING PAPER · THE HEIGHTS · THE HOME · THE MORNING PAPER · THE MOSCOW BOB · THEIR HANDS STILL · THEY ARE THE SAME · THIS MEANS GULLS · THIS SET · TIDES · TIDES AS USUAL · TINNED LOAF · TO BE TOLD THERE IS NONE · TO MOSCOW TIME · TOAST · TODAY · TOFFEE · TONIC · TOTNES · TOURS · TRAINS · TUESDAY · TWO LEFT. NOT A PAIR · UNBROKEN: ASK · UNIFORMS · UNTIL OPEN · VACANCIES · VARNISH · VERY NEAR SEA · VILLA · VIOLETS · WALKS · WANTED · WATCHES SET · WEATHER HELD · WEYMOUTH · WHEN THERE ARE ANY · WHILE THEY LAST · WHILE YOU MARCH · WHITE, OR THE OTHER SORT · WIRELESS · YESTERDAY’S · YOU WAIT, TUESDAY.

</details>

**From memory, not from a source:** what each trade put in its window, the prices, which trades had lettering on the glass, the tiled doorway, the door's furniture, and how a shop was lit at night.

## Decisions for the owner (all built as recommended, all open)

| | Decision | Built |
| --- | --- | --- |
| D573 | A display is a traced picture with depth, shipped as a file, in place of paint made at the start | Yes: 2.8 MB more to fetch on Balanced and Ultra, 1.0 MB on Smooth, after the title |
| D574 | Which trades have their word on the glass | Bank, jeweller, chemist, tobacconist, bookseller, restaurant, private hotel, estate agent, outfitter and antiques in gilt; cafe, tea rooms and hairdresser in white |
| D575 | A card in every shop's door | OPEN by day, CLOSED after dark on an unlit shop, ПЕРЕРЫВ on one in five at any hour |
| D576 | How much the cards joke | About two a display, deadpan, small enough to be found and not to shout |
| D577 | A shop's glass is cleaner than a house's: 9 per cent mirrored square on, and no windows opposite in it | Yes |
| D578 | Which displays the Butterwalk's four shops have | The boxes' own trades. The directory gives only the chemist and the wool shop |

## What is left, in the order a player would notice it

1. Within about 2 m and well aslant, what stands behind a thing is a smear at its edge, and an edge is a little ragged. The sheet has nothing behind a thing.
2. A window's end can cut a hanging thing in half (a sleeve by the wool shop's cheek).
3. Nobody is inside a shop, and nobody is seen through a door.
4. The Butterwalk's displays are flat behind their real bars.
5. The words on the glass are small, and a gilt word over a busy shelf is hard to read.
6. On Smooth a window has no depth.

## Handoffs

- `src/render/landmarks.ts`: `Kit.display`, two derivatives and the sheet's uniform in the kit's shader. `src/render/landmarks67/surfaces.ts`: `DRESS.goods`. `src/render/landmarks67/butterwalk.ts`: the goods. Marked `(vitrine)`.
- Nothing solid changed. The Butterwalk's near shops are drawing only. A trial bake should change no cell and no list.

@@TESTS@@

## For `CLAUDE.md`

- **A shop window is a traced picture that knows its depth, and its glass is its own.** `tools/vitrine/` models fifty displays (`scenes.py`), traces them and packs them with their depth in the alpha into `public/windows/displays.webp` (half of it on Smooth); `windowSheet.json` is the layout, `goods.ts` deals the tiles and fetches the file after the town is first drawn (until then a window has its display's colours, blurred), and `shopWindow.ts` looks into it. To change a display, change its scene, then `python3 -I -B tools/vitrine/make.py draw <folder> <TRADE>` and `pack <folder>` (a pack needs all fifty in the folder); the packed alpha must stay lossless (`alpha_quality=100`), or a ticket comes out twice. Every word goes in `windowWords.json` first, or the tool refuses it. A shop's pane does not mirror the windows opposite (`shopPane`): on plate glass `paneLight`'s grid of them read as camouflage. Read the sheet inside a branch only with `goodsRead` or `goodsFeel`, whose footprints are taken outside. A window in a landmark's own joinery takes a display with `Kit.display`. The doorway's recess, its card and its brass are the shader's: drawing only, no bake. `tests/fabric/shopWindows.test.ts`.
