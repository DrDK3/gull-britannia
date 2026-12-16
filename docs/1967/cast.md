# The cast in June 1967: what they wore

Research for the people the missions put on screen (drawn by `src/gull/view/figures.ts`, coloured from
`src/gull/view/palette.ts`). The anonymous townspeople in the streets are another agent's work and are researched in
`docs/1967/wheels.md`; this file is about the characters.

The garrison is invented: an occupation force of an alternate 1967. It is dressed in the general manner of the Soviet
forces of the 1960s so that it reads as "the 1960s", not as the war, but **nothing on it is a real unit's badge, a
real insignia copied exactly, or a real person**. Its badge is the game's own (a brass lozenge with a teal pip).

**How the research was done, and its limits.** Web search was available; fetching pages was not, except Wikipedia.
The hosts `undertheredstar.com`, `cia.gov` and `rmg.co.uk` did not resolve from this session (they would have to be
allowed in its network settings). Where a claim rests on a search engine's summary of a page rather than the page
itself, it says **(summary)**. Confidence: **high** (several agreeing sources, or a museum record), **medium** (one
good source, or summaries that agree), **low** (inference, or a single summary).

## 1. The garrison

### The ranks, summer field dress (before the 1969 reform)

| Claim | Source | Confidence |
| --- | --- | --- |
| The pullover field shirt with a stand collar (*gymnastyorka*, 1943 pattern) stayed in service until it was abolished in 1969; the 1969 uniform replaced it. So in 1967 the ranks still wear it. | [Wikipedia: Gymnastyorka](https://en.wikipedia.org/wiki/Gymnastyorka) (read); [Wikipedia: M69](https://en.wikipedia.org/wiki/73_Uniform) and russianwarrior.com M-1969 pages (summary) | High |
| The summer field uniform was light cotton, worn with the side cap (*pilotka*). | russianwarrior.com, "Enlisted Summer Work Uniform" (summary) | Medium |
| A white collar liner (*podvorotnichok*) was sewn inside the collar and changed daily; compulsory from 1935 and still sewn into the 1969 uniform. | safar-publishing.com, "White collar liner, an undying tradition"; museum-digital.org entry (summary) | Medium |
| Tall boots of *kirza* (artificial leather, from 1939), worn over footwraps. | core77 and CIA-document snippets (summary) | Medium |
| Shoulder boards of the everyday uniform were red for motor rifles, bands and medical troops, black for others; the field uniform was olive with coloured piping. | russianwarrior.com, Army Shoulder Boards (summary) | Medium |
| A rifle of the 1960s has a curved box magazine (the wartime rifles of 1944 do not). | General knowledge; not looked up | Medium |

**As drawn.** Khaki field shirt outside the breeches, brown belt with a brass buckle, tall black boots, side cap
worn to the right; the white collar liner along the top of the stand collar; red shoulder boards (plain); the slung
rifle has a curved magazine. Colours: khaki `#6b6638`, its shade `#524e2b`, breeches `#585430`, belt `#4a2e1a`,
boots `#1b1a19`, boards `#a3261b`, liner `#f4f2ea`. (The khakis are darker than the cloth: the game's sky lifts every
colour; see `palette.ts`.)

**People, not monsters.** Borovsky's cap is pushed back and his collar undone; Osipov's sleeves are rolled and his cap
pushed back; most of the ranks carry an enamel mug of tea.

**Two men in one uniform are two men** (reviews 6 and 7: "the garrison's men are still one man"). Each named man has
a head of his own and one thing that is seen from the chase camera. A look may give a nose's size, ears that stand
out, a narrow or a square jaw, a second chin, a day's beard, red cheeks and hair cropped to the skull (`nose`,
`ears`, `jaw`, `jowl`, `stubble`, `cheeks`, `cropped` in `FigureLook`, `src/gull/view/figures.ts`).

| Who | Told by |
| --- | --- |
| Pte Borovsky | the widest man in the garrison: a second chin, red cheeks, cap on the back of his head, collar undone |
| Cpl. Dunayev | the tallest and thinnest: a long nose, a narrow chin, and the **red armband** of the man on duty on his left arm |
| Pte Kulik | the smallest (1.66 m): cropped fair hair, ears that stand out, no moustache |
| Pte Osipov | a square jaw that has not been shaved today, sleeves rolled, cap pushed back, a tunic faded by more summers than the others' |
| Pte Lapin (and as the orderly, in whites) | red hair, red cheeks, his cap on the back of his head |
| Starshina Filin | grey hair, a heavy moustache, a sergeant-major's build, his map case |
| Sgt Sorokin | his **greatcoat rolled** across his body, left shoulder to right hip, the field glasses in his hand |
| The three privates nobody names | a fair long-nosed one, a ruddy cropped square-jawed one with a moustache, and the plain one |

*Assumptions* (low; from memory, not looked up): a plain red armband for the duty NCO, and the greatcoat carried in a
roll across the body (the wartime habit, kept here for a sergeant who stands on a church tower in a sea wind). Neither
carries any lettering or device.

### Officers

| Claim | Source | Confidence |
| --- | --- | --- |
| From the 1958 regulations officers had a single-breasted khaki tunic with an **open collar, shirt and tie**, replacing the double-breasted grey dress uniforms (a similar set from 1955). This is the clearest difference from a wartime officer, who wore a stand collar. | rbth.com "Soviet uniform after World War II"; safar-publishing.com "Soviet officer everyday parade uniform" (summary) | Medium |
| The shirt was khaki with a black tie, a white shirt for parade dress. | CIA reading-room document on Soviet uniforms, undated in the snippet (summary) | Low to medium |
| The peaked cap had a khaki crown; the band and piping were crimson for motor rifle officers (a cap dated 1965). The field cap was khaki throughout. | undertheredstar.com "Caps of the Soviet Army" (summary) | Medium |
| The grand, high-fronted crown came with the 1969 cap; the caps of the late 1950s and early 1960s were otherwise nearly the same. | undertheredstar.com (summary) | Medium |

**As drawn.** Col. Grushkov, Lt Voronova and the generic "staff" officer wear the open-collar tunic (`kitel`) with
four brass buttons, shirt and black tie, gold boards, a khaki peaked cap with a red band. Grushkov is in parade
dress for the inspection: a **white** shirt, six rows of plain ribbon bars, trousers with a red piped seam and black
shoes. Voronova is drawn as a servicewoman of the same years (below). The Marshal wears a grey
greatcoat with red-faced lapels "even in June", gold on the peak of his cap (generic leafwork, not a real pattern) and
a plain gold star. The older field officer (cross strap, blue breeches with a red stripe) is kept as `officer` for any
officer the story does not name.

### Lt Voronova

Reviews 6 and 7 could not find her among the officers on File 2's stand: she was one more khaki figure in a peaked
cap. **As drawn** now: the same open-collar khaki tunic, taken in at the waist, with shirt and tie and gold boards; a
**dark-blue skirt to the knee, stockings and black shoes** (not boots); a **dark-blue beret** pulled down to her
right with the garrison's invented badge at the front; fair hair in a bun under it; the map case and the clipboard.
The blue is the officers' breeches blue (`breechesBlue`), so that she belongs to the same army.

*Assumption* (low to medium; from memory, not looked up): servicewomen of the Soviet Army in the 1950s and 1960s wore
a beret and, with the khaki tunic, a dark-blue skirt for everyday and walking-out dress. The beret's badge is the
game's own lozenge, not a star.

### The band (File 2's parade)

Bandsmen in the army wore their branch's uniform with red boards (russianwarrior.com, summary; medium). **As drawn**:
the front rank of the column is the band, in the ranks' uniform: a side drum (white heads, red shell), a cornet, a
bass drum. They play as they march. This is a view-only change: the three are the same marchers to the game.

### Specialists

- **Despatch rider (L/Cpl. Utkin).** A black padded motorcyclist's helmet with ear pieces, goggles on its brow,
  gauntlets, the despatch case on its strap. *Assumption*: no source was found for a Soviet despatch rider's helmet of
  1967; the padded helmet is chosen because it reads at once as "motorcyclist" (low).
- **Cook (Starshina Pirogov) and orderly (Pte Lagutin).** White cotton jacket, white apron, a white cap (lower than a
  chef's toque); the orderly a white mess jacket over his breeches. *Assumption* (low): army cooks in white.
- **Sentry's kit.** Rifle slung, belt, map case for the corporal and the sergeant. Stripes run across a corporal's or
  sergeant's shoulder boards, in the Soviet manner, rather than on the sleeve (medium, from the general pattern of
  Soviet NCO boards; not looked up in detail).
- **Greatcoats and capes** for the misty dawn and the night: researched only in summary. The rain cape (*plashch-palatka*)
  doubled as a shelter half and groundsheet, closed with wooden buttons (webbingbabel blog, varusteleka; summary; medium).
  Not drawn: File 5 and File 6 are June, and the people in them are already drawn in summer dress (see what is left,
  in `reports/agents/cast.md`).

### The navy (S-197, Files 4 and 6)

| Claim | Source | Confidence |
| --- | --- | --- |
| The blue-and-white striped vest (*telnyashka*) dates from the Imperial Navy of the 19th century and was worn under the sailor's dark blue jumper. | Wikipedia "Telnyashka"; russianwarrior.com M-1969 Navy (summary) | High |
| The 1943-pattern jumper was navy blue flannel with a square collar and a V front. | Royal Museums Greenwich object records 72518/72519, "Russian Naval uniform: pattern 1943" (summary; page not reachable) | Medium |
| A summer uniform included a white-topped round cap (*beskozyrka*). | russianwarrior.com M-1969 Navy Enlisted Summer (summary) | Medium (1969 source used for 1967) |
| Naval officers wore an open-necked jacket with a tie; a white shirt and tie under a dark jacket. | search summaries of undertheredstar.com and russianwarrior.com | Medium |
| White summer covers on officers' caps. | Inference from the enlisted summer cap and general naval practice | Low |

**As drawn.** Capt. 3rd Rank Chaikin: navy double-breasted jacket with two rows of gilt buttons, white shirt and
black tie, gold boards, a white cap cover. Kptlt Krull (Volksmarine): the same cut in a greyer navy, silver boards, no
summer cover (to tell him apart), spectacles. Michman Golubev and Starshina Sokol: a dark blue work jumper with the
striped vest at the neck; Golubev's headphones round his neck. The ratings below: striped vests, navy trousers. The crew
on the casing in File 6: navy jumpers with the pale blue square collar and its three white stripes, the V of striped
vest, the round cap with a white top and two black ribbons. Navy `#1c2336`, collar `#2d4f8c`, stripe `#23336b`.

## 2. The town's people in the story

| Who | Claim | Source | Confidence |
| --- | --- | --- | --- |
| Fishermen (the skipper) | The navy fisherman's jersey (guernsey, gansey) was knitted for Devon fishermen into the 1960s: a record of one knitted in Appledore for Torridge fishermen, catalogued 1960–61, with moss-stitch shoulders where ropes were carried. | Museum of English Rural Life, Reading, object 10108 (summary) | High |
| Fishermen | Ganseys were worn all round the coasts, Cornwall included, with leather or rubber boots. | BBC Countryfile feature (summary) | Medium |
| Fishermen | Rubber sea boots; a canvas smock over the jersey. | Science Museum Group "Seafarer" fishing boots record (undated); general knowledge for the smock | Medium (boots), low (smock colour) |
| Railway staff (BR Western Region) | Porters wore a peaked cap with a totem badge, and a sleeved or sleeveless waistcoat (BR porter waistcoat c.1965). | Science Museum Group, BR (WR) porter cap co220780 (1948–59), sleeved waistcoat co220942 (c.1965) (summary) | Medium |
| Women at work | The 1960s nylon overall or housecoat, wrap-over or buttoned, is a museum object of the period. | Museum Wales, nylon overall, 1960s, Canton, Cardiff (summary) | Medium |
| Fashion of 1967 | 1967 is the year of the "Swinging Sixties" look; the short shift dress for a young woman. | V&A "An introduction to 1960s fashion"; UAL "1967 swinging sixties" (summary) | Medium |

**As drawn.**

- **Reuben Tozer, skipper.** Navy guernsey with a darker welt and neckband, knee-high black rubber sea boots over dark
  trousers, a soft navy peaked cap, a pipe, his flask.
- **Fisherman (the last ferry's queue).** A barked-canvas smock `#8a5b38` with a big front pocket, sea boots, flat cap.
- **Mrs Pascoe, baker.** A pale blue nylon overall to just below the knee, a white apron, sleeves rolled, a red
  headscarf knotted under the chin, her tea towel.
- **Mr Widger, clerk.** A grey suit, narrow tie, spectacles and a trilby.
- **The Colonel's photographer.** A sports jacket over a black polo neck: the most "1960s" garment in the cast.
- **Mr Pinhay, castle custodian.** A brown dust coat to the knee, sleeves rolled, flat cap, pipe.
- **Mother.** A grey tweed coat to the knee over a skirt just below it, a navy felt hat, one suitcase. (Grey rather
  than navy so that she can be seen on the quay at night.)
- **The last ferry's queue.** A man in a fawn raincoat with its belt and a flat cap; a young woman in a short mustard
  shift dress; a man in a grey suit and trilby with his paper; an older woman in a brown coat, green headscarf, with a
  shopping basket.

**Not in the game, researched lightly:** the constable, the padre (a gull in this story), the publican, the naval
college's cadets and staff, the harbour official, children, and the railwaymen do not appear as characters in any
file. Nothing was drawn for them.

## 3. Night, dusk and mist

What still reads against a dark ground (checked on the cast sheet with `?light=night`, which dims the studio's own
lights; the game's lighting was not changed): the naval cap covers and the sailors' white cap tops; the striped vests;
the white jackets of the cook and the orderly; Grushkov's white shirt front; the brass buckles; faces. The khaki ranks
are dark at night, as soldiers in khaki are: the white collar liner and the buckle are their only pale marks.

## 4. Every assumption, together

1. The garrison follows the general manner of the Soviet forces of the 1960s, simplified: no real badges or insignia.
2. Officers in 1967 wear the 1958 open-collar tunic with shirt and tie (medium); the ranks the stand-collar field shirt.
3. Grushkov is in parade dress (white shirt) in every file, because File 2's inspection is the scene he is best known for.
4. Bandsmen wear the ranks' uniform; the band is three men at the head of File 2's column (invented).
5. A despatch rider wears a black padded helmet (no source).
6. Army cooks and orderlies wear white jackets (low).
7. NCO rank is shown by stripes across the shoulder boards (medium); invisible at playing distance in any case.
8. Naval officers have white summer cap covers (low); Krull's has none, to tell him apart.
9. The sailors' summer round cap has a white top (medium, 1969 source).
10. The Devon fisherman's smock is barked brown canvas (low).
11. Mrs Pascoe's work dress is a 1960s nylon overall (medium for the garment, invented for her).
12. Skirts of older women end just below the knee in 1967; a young woman's above it (medium).
13. All colours are chosen as words first and then darkened for the game's bright sky light, as `palette.ts` explains.

## Sources

- [Wikipedia: Gymnastyorka](https://en.wikipedia.org/wiki/Gymnastyorka) (read)
- [Wikipedia: 73 Uniform / M69](https://en.wikipedia.org/wiki/73_Uniform) (summary)
- [Wikipedia: Telnyashka](https://en.wikipedia.com/wiki/Telnyashka) (summary)
- [russianwarrior.com: Enlisted Summer Work Uniform](https://russianwarrior.com/1969_pvt_wrk.htm); [Army Shoulder Boards](https://w.russianwarrior.com/1969_Armyrank2.htm); [Naval Uniforms](https://russianwarrior.com/1969_uni_index_navy.htm) (summaries)
- [undertheredstar.com: Caps of the Soviet Army (1958)](https://undertheredstar.com/army58.htm) (summary; not reachable from this session)
- [safar-publishing.com: White collar liner](https://safar-publishing.com/post/white-collar-liner-an-undying-tradition); [Soviet officer everyday parade uniform](https://www.safar-publishing.com/post/soviet-officer-everyday-parade-uniform) (summaries)
- [rbth.com: Soviet uniform after World War II](https://www.rbth.com/arts/2015/04/07/soviet_uniform_after_world_war_ii_42435) (summary)
- [CIA reading room: Soviet Military Uniforms](https://cia.gov/readingroom/node/1545333) (summary; not reachable)
- [Royal Museums Greenwich: Russian naval uniform, pattern 1943](https://rmg.co.uk/collections/objects/rmgc-object-72518) (summary; not reachable)
- [webbingbabel: Red Army plashch-palatka](https://webbingbabel.blogspot.com/2016/07/russian-red-army-plashch-palatka.html) (summary)
- [Science Museum Group: BR (Western Region) porter cap](https://collection.sciencemuseumgroup.org.uk/objects/co220780/british-railways-western-region-porter-cap); [Sleeved waistcoat, BR, porter](https://collection.sciencemuseumgroup.org.uk/objects/co220942/sleeved-waistcoat-br-porter); ["Seafarer" fishing boots](https://collection.sciencemuseumgroup.org.uk/objects/co145981/pair-of-seafarer-fishing-boots-boots) (summaries)
- [Museum of English Rural Life: Appledore fisherman's jersey](https://reading.ac.uk/adlib/Details/collect/10108) (summary)
- [BBC Countryfile: Fisherman's jumpers of the British Isles](https://www.pressreader.com/uk/bbccountryfile-magazine/20171027/283038349782756) (summary)
- [Museum Wales: nylon overall, 1960s](https://museum.wales/collections/online/object/7d6e5974-b37c-3d6f-b684-14f135a31252?page=29) (summary)
- [V&A: An introduction to 1960s fashion](https://www.vam.ac.uk/articles/an-introduction-to-1960s-fashion); [UAL: 1967 Swinging Sixties](https://fashionexhibitionmaking.arts.ac.uk/1967-swinging-sixties/) (summaries)
