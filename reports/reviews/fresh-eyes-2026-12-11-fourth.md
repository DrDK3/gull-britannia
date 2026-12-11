# The fourth fresh-eyes review, 11 December 2026 (agent critic4)

Pictures are in `docs/screenshots/review-4/` (960×540 JPEG). Their steps are `tools/review4/` (`mk.cjs` writes them,
`run.sh` runs them one browser at a time, `helper.js` is the page helper). Every picture was taken on this machine's
software renderer (SwiftShader), on the default preset unless its name begins `h_` (the balanced preset,
`?quality=high`).

How the "stranger" plays (all the first-minutes runs): the game is held still and stepped at 60 Hz from the page, with
the message bus stepped beside it, so lines are read for as long as a player at 60 frames a second would read them.
Keys go to the window as keyboard events (the game's own listeners take them); the view is turned through `Gull.look`
at a mouse's rate, as `tests/gull/pilot.ts` turns it. The stranger reads only the coach's prompt and the HUD's marker:
it takes off when on its feet, steers at the marker, holds {land} when within 20 m of it, holds {scout} when a prompt
names it, presses {interact}, {eat} or {signal} when a prompt names them. Nothing is placed. It is a dull, literal
player: it does what the screen says, and nothing clever.

## 1. First impressions (written before reading the three earlier reviews or any agent's report)

Pictures: `a01_loading`, `a02_title`, `a03_briefing_m1`, `a04_ready_m1`, `a05_first_second`, `a06_m1_010s` to
`a06_m1_180s`. The text on screen every five seconds was read from the game (log in the run's output; summarised here).

**The title** (`a02_title`) is good: a paper card stamped MOST SECRET, a deadpan strapline ("The town is under
occupation. The gulls are not."), six files and free flight, and the town and a gull behind it. File 1 is highlighted
and carries a one-line hook; the others do not, so a stranger knows only File 1 by more than its name. The licence line
at the foot is long and set in the same weight as the menu; it reads as part of the menu.

**The briefing** (`a03_briefing_m1`) is the best writing a stranger meets in the first minute: the courier, his
dispatch, Private Borovsky "punctual, homesick and devoted to his tea", and "To them you are just a gull. Behave like
one, right up until you don't." The orders list is cut off at the fourth line by the card's foot, faded, so the stranger
sees three orders and half a fourth and must scroll to learn there are more. Begin is plain.

**The Ready gate** (`a04_ready_m1`): the nest on a roof above the South Embankment, the river, the station pontoon and
its ferries, a busy street, the hills. It is a handsome first view, and it says where we are. The card says "Take off
from the nest" and offers four ways in; "Click to fly" is lit. A stranger on a laptop will understand it.

**The first second** (`a05_first_second`): one plate, "Hold Space to take off.", and Mother's first line. Nothing else
on screen. This is right.

**The lesson** (`a06_m1_010s`, `a06_m1_020s`): off the nest at 3.5 s, the gull flies itself north to the station roof,
the prompt changes to "Hold R and look at the roof to land." and the gull is down on the station roof at 13 s. The
orders plate holds one line. Two radio lines (Mother, then Gristle's "Airborne. Untidy. Airborne, though.") in 13 s.
It is clear and quick. The picture from the station roof (`a06_m1_010s`) is lovely: the Boat Float, the boats, the
tower of St Saviour's, people on the quay.

**After the lesson the screen fills at once** (`a06_m1_020s`): the status plate (beak, height, place), the courier's
clock (9:52 left), the orders (Lunch, with "+2 more"), a distance on the marker, and two radio lines from Mother in the
same second (21.9 s: "Standing Order 4…" and "Mrs Pascoe in the cove has a pasty…"). It goes from one thing to five in
a step. It is not confusing, but it is a jump.

**Lunch among the people** (`a06_m1_030s`) is the liveliest minute the game has given me. The marker takes the gull
to the clerk on his bench on the South Embankment, in a crowd. Within ten seconds: a photograph pinned up ("Subject:
WIDGER, Mr. Finance Section. Lunch in progress." with "I shall minute this."), a man waving his arms at the gull,
someone shooing, a sandal thrown and hitting ("Hit by a sandal. A gull that keeps moving is a poor target. Be one."), a
civilian throwing a crust ("Accept it. The Section does not refuse rations."), another gull stealing it ("There will be
a form."), the chip snatched and eaten, lunch done at 43.5 s. Eighteen voices and fourteen shoo sounds between 28 and 52 s (read from the game's sound queue). It is funny, it is the town answering the gull, and it is a lot: a stranger on
their first landing among people is hit, shooed, fed and robbed in fifteen seconds and does not know which of these
was their doing.

**Bayard's Cove** (`a06_m1_060s` to `a06_m1_180s`): the marker leads south along the Embankment (Mother: "The courier is
Lance-Corporal Utkin…") to the Quay lamp. Prompted, the stranger holds {scout} and tags Borovsky at 71 s; then four
radio lines in eight seconds about No. 4 Section, the whitewash, the mug, the Marshal. Borovsky's routine plate ("post ·
9 s / then tea / Watching · 13 s") is clear and useful. The Custom House front at the gull's eye (`a06_m1_090s`) is
flat: big pale walls, square windows, no depth. The stranger then cannot work out what to do: the marker is on the
table under the sentry, and a literal player who lands "by the marker" hops between the Quay lamp and the Custom House
gutter every 2.6 s for a minute and a half ("Perched: Quay lamp", "Perched: Custom House gutter", 42 toasts). That
is this stranger's dullness, but it shows that after the tag nothing on screen says "wait for his back, then go": the
prompt is the perch's description, and the plan is in Mother's radio line at 77 s, which went by among three others.

**The jets** came at 140.5 s: Mother's line ("Aircraft coming down the river…"), and the courier's plate grew a second
line, "Jets up-river: go low · 2 s" (`a06_m1_150s`). The stranger was on a gutter and the pass at 165 s did nothing to
it. I could not see the aircraft in any picture (they were up the river behind the camera).

**What I felt.** The town is the star: wherever the gull is, there is something to look at, and the people make the
street feel inhabited for the first time. The writing is consistently good and Mother never explains a joke. The first
fifteen seconds are a model. What hurts a stranger is quantity at the wrong moments: five things on screen the moment
the lesson ends, four radio lines in eight seconds at the cove, and a lunch that becomes a brawl. Nothing in three
minutes was broken, nothing floated, and nothing looked modern. The Custom House at the gull's eye and the stranger's
loss of the thread after the tag are the two places I would look first.

Numbers for File 1's first three minutes (this run, read from the game): radio lines 22 (Mother 19, Gristle 3);
toasts 51, of which 42 were the perch hops; photographs pinned 3; people: fed 1, pelted 1, shooed 0, swatted 0, gull's
food stolen 1, 18 voices; one jet pass (warning at 140.5 s, no strike, no wash); the tank not seen; one train's brakes
heard (137 s). Alert: calm throughout.

## 2. Each file's first three minutes, as a stranger, with the new life in it

Pictures: `b_<file>_000s`, `_060s`, `_120s`, `_180s` for Files 2 to 6 and free flight (`b_free_…`, breeze), and
File 1's from section 1. Each file was begun from its Ready gate with the keyboard and played by the stranger described
at the head for 180 s of the game; what was on screen was read every 5 s and everything the file said or played was
logged with its time (`tools/review4/summarise.py` turns a run's log into the tables below). Counts are from the game's
own queues, so they are exact for this one run of each file; they are not averages.

### What interrupted the stranger, file by file (one run each, 180 s of the game)

| File | Radio lines (most in any 10 s) | Alert banners | Toasts (+ pick-up and perch toasts) | Photographs | People | Jets | Tank | Trains heard | Alert at 180 s |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 22 (5) | 0 | 8 (+43) | 3 | fed 1, pelted 1, food stolen 1; 18 voices, 15 shoo sounds | 1 warning, 1 pass | not met | 1 | calm |
| 2 | 19 (9) | 11 | 10 (+16) | 2 | swatted 10, shooed 1; 14 voices, **12 heard by soldiers** | none (by design) | not met | 1 | searching (alarmed from 60 to 155 s) |
| 3 | 11 (6) | 6 | 2 (+28) | 1 | none | 1 warning | not met | 1 | alarmed |
| 4 | 7 (3) | 8 | 2 (+1) | 1 | none | 1 warning, 1 pass | not met | 1 (a horn) | searching (spotted at 13 s) |
| 5 | 10 (6) | 0 | 2 (+76) | 2 | none | none (by design) | not met | 0 | calm |
| 6 | 6 (3) | 0 | 1 | 0 | none | none (by design) | not met | 1 (a horn) | searching (from the first second) |
| Free | 5 (2) | 0 | 0 | 0 | none | 1 warning, 1 pass | not met | 1 | calm |

The "pick-up and perch" toasts are mostly the stranger's own doing: a literal player who lands by the marker over and
over, or presses {interact} whenever a prompt names it, picks up and sets down the same thing (File 5: the cipher wheel
38 times) and is told "Perched: …" on each landing. They are not a fault of the game as such, but they show that the
same perch toast repeats on every landing on the same perch, every 2.5 to 5 s, for as long as a confused player hops.

What the table says:

- **Too much radio at the openings of Files 1 and 2.** File 2 queues nine lines inside ten seconds at its start: two
  from Mother at 1.0 s, then Gristle, Mrs Wimbush, Old Nelson and the Padre all at 16.0 s, then three more from Mother
  at 20.4 s. At about 15 characters a second that is a minute of reading queued in twenty seconds, while the gull is
  being taught to signal and strike. File 1 has the same shape at a smaller size: two lines at 21.9 s the moment the
  lesson ends, two at 43.5 s, four in eight seconds at the cove (63 to 70 s). Each line is good; their arrival is not.
- **The people are where the new noise comes from, and it is only in the busy places.** In File 1 the clerk's bench
  for lunch sits in the South Embankment's crowd: every stranger meets the people there. In File 2 the stranger who
  goes down near the stand lands on heads (the landing assist takes a head for a perch: "That was a head, Scrumpy. Not
  a perch.") and is swatted ten times; each swat's cry is heard by a soldier, so the people alone gave twelve incidents
  on the alert ladder in about a minute, and File 2 went to ALARMED at about 60 s (read from the game's counters:
  `people.stats.heard` is raised exactly where an incident is). Files 3 to 6 and free flight had no answer from the
  people at all in three minutes.
- **The jets are well judged.** One warning in Files 1, 3 and 4 and free flight, each after the file's opening (127 to
  141 s), with Mother's line, a plate under the clock ("Jets up-river: go low · 2 s", `a06_m1_150s`), and nothing
  struck. None in Files 2, 5 and 6, as the policy says. In twenty seeded starts of File 1 (below) every one had exactly
  one pass in its first three minutes and none struck or washed the gull.
- **The tank was never met.** In seven files' first three minutes and in twenty seeded starts of File 1 the tank's
  "seen" flag never rose and it never whistled. It goes out 40 to 90 s after the start from the top of the main road
  among the trees (`c01_tank_behind_low`: the chase camera behind it sees only trees). Mother's line about it ("Tank,
  medium, one, with L-plates. The garrison is learning to drive. Ride it if you like. Mind the commander.") is one of
  the best in the game and most strangers will not hear it.
- **The trains are heard, not seen**, from every file but File 5: a horn or brakes across the river once in three
  minutes. Right.
- **The first beat of each file still comes first.** Nothing new arrived on top of a lesson: the jets never in
  lessons, the people not near any file's nest. The one collision is File 2 above (the people's fuss at the parade).

### File 1 in twenty seeded starts (measured in a test)

A scratch Vitest on the real town (`realTown()`) with the game's road traffic, people, tank and jets laid as the game
lays them for File 1 (`missionGround('m1', m)`), flown by `tests/gull/pilot.ts` with the player's inputs only: take off,
land on the station roof (the lesson), scout three seconds, then straight at the HUD's marker and down by it with
{land}, and on to the next, for 180 s. The pilot does not snatch, so after the lesson it hangs about the clerk's bench
for two and a half minutes: the worst case for the people.

| Of 20 starts | Count |
| --- | --- |
| On the station roof (the lesson) | 20, every one at 15 s |
| Struck by a jet / washed | 0 / 0 (one pass in every start) |
| Kicked | 0 |
| Shooed | 26 (in 14 starts; most 5) |
| Swatted (on a head) | 39 (in 18 starts) |
| Pelted (hit by a thrown thing) | 74 (in every start; 1 to 8) |
| Fed a crust or chip | 135 (in every start; 3 to 12) |
| Food stolen by another gull | 78 |
| Tank seen / whistled | 0 / 0 (it waited for traffic up to 11 s) |
| Radio lines, toasts and banners | 330 (14 to 19 a start) |

So a stranger who hangs about the bench is hit by something three or four times in two and a half minutes and fed
seven times, and never held up in a way that stops the file. Nothing new makes File 1's first objective harder to
find; the bench makes lunch busier than it needs to be for the first thing a stranger does after the lesson.

## 3. The eight new things, from where a player sees them

Pictures: `c01` to `c26` (default preset), `h_c…` (the same poses on the balanced preset), `j01` to `j13` (second
looks). These poses were placed from the page (the gull put at a spot and the chase camera behind it), so this part,
unlike section 2, uses teleports. The place plate in a picture taken just after a teleport can name where the gull
was a moment before (`j07` says "Devon" on the North Embankment, `j09` "The North Embankment" over Kingswear's
station); that is my placing, not a fault.

**1. Everything that moves is solid and carries the gull.** On the balanced preset the gull rode Tank 217's turret
(`h_c03`, the numbers 217 at the gull's feet, and the toast "Tank 217 reports a gull aboard. Form 36-T, in
triplicate." in `h_c05`). On the default preset the same steps left the gull on the road beside the tank (`c03`): the
tank had moved on in the extra seconds the slower preset took to settle; not a fault (inferred). Traffic on the
Embankments (`c04`, `c16`, `j07`) is period cars parked nose-in and moving, nothing through anything in any picture.
The moored boats lie to the stream with a short wake at the bow (`j02`, `j03`), which reads as a running tide.

**2. The street's people, solid and answering.** At the gull's eye on the South Embankment (`c15`, `h_c15`) the
people stand on the pavement, at a sensible size, and the station's canopy behind them reads. I saw nobody floating
or in a wall in any picture. Their answers are best told in section 2: in File 1 they are the liveliest minute of the
game; at File 2's parade they are a trap (U-1). The feet, measured (pieces `f`, `hf` and `f2`; every person's feet
against `World.footAt` under them, read from the game at 0, 60, 120 and 181 s of free flight; 938 people active, 16 on
pontoons left out because they float with them):

| Moment | More than 0.15 m above `footAt` (all walkers) | of which on the half-metre grids | worst on the half-metre grids | More than 0.5 m below `footAt` | of which on the half-metre grids |
| --- | --- | --- | --- | --- | --- |
| 0 s | 48 | 7 | 0.50 m at (84, −63) on a 2 m cell; 0.44 m at (41, 1) | 49 | 39 |
| 60 s | 57 | 4 | 0.69 m at (343, −56), 2 m cell | 55 | 46 |
| 120 s | 43 | 2 | 0.52 m at (−307, −5) | 48 | 36 |
| 181 s | 46 | 3 | 0.32 m at (−308, −5) | 55 | 45 |

The counts were the same on both presets (pieces `f` and `hf`). Of the people above their ground, nine in ten are
walkers far out of the files' ground, where no grid reaches and the ground is the terrain in 2 m squares: the worst
were 1.42 m at (205, −817) and 1.09 m at (−1784, 3921), on the lanes south of Kingswear and up-river. Inside the
town's fine grids there are two to seven at any moment, none more than 0.7 m. The people "below" `footAt` are, by
the game's own rule, people under something: `footAt` is the top that is drawn (a canopy, a tree, an eave) and
`groundAt` takes the cell's lower level when that is more than a step above the bare ground. The steady 6.01 m below
at (−266, 436) is one person standing still under the same thing all three minutes. I did not look at each one, so
"under a tree or a canopy" is inferred from the rule and from pictures in which nobody was seen inside anything.
So: the owner's "walking in mid-air" is cured where a player goes; a few walkers in the far lanes walk up to a metre
and a half up (U-14).

**3. Kingswear's trains.** A green three-car unit at the platform at the gull's eye (`c09`, `h_c09`) reads as a
branch-line train of the time. From the air (`j09`) the through train's maroon coaches lie along the platform under
the long canopy. Britannia Crossing (`c10`, `j10`, `h_c10`): white gates with a red disc across the road, a terrace of
cottages behind; it reads as a level crossing, though from 15 m up the gates are small. I did not catch a train going
through the gates or the engine running round (a run of minutes; I did not have the time on this machine).

**4. The Air Regiment's jets.** The warning reads (`j01`): a plate under the clock, "Jets up-river: go low · 10 s",
and Mother's line, then "Jets passing: stay low" in green (`j02`). The aircraft themselves (`j03`, `j04`) are small
and pale against a pale sky until they are almost overhead, and then their exhaust is drawn as two or three long,
straight, grey rods with hard edges that hang in the sky behind them: they read as sticks, not smoke (U-10). I staged
a strike twice (`j05`, `j06`) and missed both times: a pass came and went over the gull at 22 to 44 m without touching
it, so I have not seen a strike. In section 2's runs nothing was ever struck (one pass in each of Files 1, 3 and 4 and
free flight, and in twenty seeds of File 1).

**5. Tank 217, the posts, the boom.** The tank among the Embankment's parked cars (`j07`) is right: green, square,
in the traffic lane beside the parked cars, with Mother's line about the L-plates under it. From behind at the start of a file (`c01`,
`h_c01`) it is hidden among the trees at the top of the main road, and in three minutes of seven files and twenty
seeds of File 1 nobody met it (U-6). The posts: Dartmouth station's watchtower, flags and sandbags read from the water
and from the air (`c04`, `c05`, `h_c05`). The watchtower and the boom off S-197 (`c07`, `h_c07`) are striped red and
white like a modern road barrier or a racing lane; the boom especially reads as a float line from a swimming baths,
not a 1967 harbour boom (U-9). The picket boat is a small grey shape beyond it. Kingswear's post (`c08`) is hidden
from the air behind the houses; I did not find a view of it.

**6. The moored fleet and Sandquay.** The harbour from 20 to 40 m (`j02`, `j03`, `c18`) is a mixed fleet of period
boats, hulls of several colours, gaff and bermudan rigs, launches, no two alike side by side. A moored yacht close to
(`j13`) has her dinghy on a painter and her ensign, and is a lovely thing to fly past. Sandquay from the air (`j11`)
is a boatyard: a yacht with a red bottom on her legs, boats laid up on the hard, timber, a crane by the shed; on foot
(`j12`) the gull stands under the yacht's turn of the bilge. The car park the third review found is gone. My earlier
pictures `c17`, `c19`, `c20` missed (the boat was not where I aimed; the yard was behind the camera).

**7. Churches and flags.** St Saviour's from the air (`c21`, `h_c21`) and at the gull's eye (`c22`): the traceried
windows, the tower and its staff, the stone; St Clement's at Townstal (`c24`) with its red flag and a churchyard of
headstones; St Thomas's over Kingswear (`c26`). These are among the best buildings in the game now and they read as
themselves. St Petrox (`c23`) is lost behind the castle's box from the air. The flags (`t26`, `c16`, `c05`): the red
flag with the Union Flag in the canton, everywhere I looked; nothing reads as another country's flag.

**8. The herring gull's flight.** I cannot judge feel from stills. Measured in tests (section 4, T-8): hands off, the
steady style holds its height until it meets the shore; the natural style glides at about 11:1. One thing I found by
measuring is a fault, not feel: held {land} in a breeze climbs without end (U-2).

## 4. The third review's T-1 to T-15, retaken

Every one of the third review's views was taken again from its own steps (`tools/review3/` read by
`tools/review4/mk.cjs`, piece `t`), under its own name in `docs/screenshots/review-4/`, so `t04_ready_m1.jpg` there is
the same pose as `docs/screenshots/review-3/t04_ready_m1.jpg`. I laid each pair side by side and judged it by eye.
Where the game's state at the moment of the picture was not the same (a different radio line, a station already
fixed), I say so; the pose is the same in every pair but two (x02 and n02, below).

| # | What the third review said | Verdict | How judged |
| --- | --- | --- | --- |
| T-1 | Files 1, 3 and 4 open on a flat grey roof, the subject a speck | **Done for Files 1 and 4; same for File 3** | t04: the gull large on its nest at the roof's edge, the South Embankment, the station pontoon and the ferries below; the old view was a grey roof. t22: the gull large on the quay wall with S-197 and the boom across the water. t21: the nest is now visible, but the view is still a field of roofs; nothing in it says "low tide" or shows the mud the file is about. |
| T-2 | The HUD floods at the moments that matter | **Done** | t49, the busiest state: the third review counted about twelve boxes; I count six (clock and alert, orders, the routine plate, the banner, Mother, the marker). t48, cruising: the bill is gone, a one-line order and "+2 more". o01 to o03, File 6's climax: only the clock, the alert, Mother and the marker. But see U-4: the lesson's end still goes from one plate to five in a step. |
| T-3 | At the gull's eye the ground is one flat grey; kerbs are white blocks; people stiff | **Better** | t42, k03, k04: the road is tar with grain and patches; kerbs have a face and a shadow. The people at 4 m in t42 are still simple figures, but they stand where they should and read as a 1967 crowd. |
| T-4 | The camera in tight streets: the gull's wing fills the screen | **Same** (and the backlog's "a false alarm" holds) | k05: at 5 m over Lower Street the gull's wings still fill the lower half of the screen; x01 is the same picture as before. The backlog says the review's poses put the gull inside the grid's buildings; I did not check that further. x02 did not retake: the same steps now leave the camera looking down at a pavement by the Boat Float with the gull small against a wall, so I cannot compare it. |
| T-5 | Hills and woods low-poly; mushroom pines above Kingswear; trees dotted on the College's lawn | **Same** | k06, t40, t41: the same umbrella pines on the hill above the Royal Dart, the same dotted lawn, the same lumpy wooded hill by the castle. |
| T-6 | Named landmarks away from the waterfront are boxes | **Same** | m02 (the Guildhall), m03 (the Pannier Market): one roof among many, no different from the houses. m07: Dartmouth Castle is still a crenellated box from the air; its round tower and St Petrox do not read. m08: the Duke of Devonshire is unchanged. k11: the College's banner is not legible from 151 m. The churches are the exception (section 3). |
| T-7 | The Boat Float's station on an invisible tree | **Done** | x09c: the gull at 2 m on the Embankment's pavement by the railing, the people and the buses beside it. n02 did not retake as it was: the same steps now leave the gull 4 m over the water, not standing on the rail, so the station's pose has moved (inferred: the tree's removal moved the station). |
| T-8 | The steady flight never comes down hands off | **Same** (measured) | A scratch test flew free flight hands off from 30 m: the steady style held its height until it met the shore and left the air at 19.7 s in calm air and 14.9 s in the breeze; the natural style glided at about 11:1. That is what the third review found. It may now be meant (O-8 kept the steady flight as the default assist); if so, the review's row should say so and close. |
| T-9 | Moorings of identical white sloops; Sandquay a car park | **Done on the water; see section 3 for the yard** | t38, j02, j03: a mixed fleet of 1967, hulls of several colours, no two neighbours alike; it reads as a harbour. t39: the boom off Sandquay is new. |
| T-10 | The Seven Stars' board on a plain white front; one block among many from the air | **Same** | k01: the same picture (a red car is new in the street). x02 could not be compared (above). |
| T-11 | Kingswear: plain yard, glazed new shed, a modern block over the goods yard | **Better; the block remains** | m06: the yard is now dark cinders and ash with the tracks bedded in. m04: the shed's roof reads as timber framing over sheets, though from the air it still looks light and new beside the station's slate. The long white block with a red roof over the goods yard (m06) is still the biggest thing in the picture. |
| T-12 | The parade's banner reads as Vietnam's flag | **Done** | t26: the red flag with the Union Flag in its canton on the stand's staff, the banners with their marks; nothing reads as another country's flag. |
| T-13 | The Boat Float's wall smeared and wavy | **Done** | t45: coursed stone with straight joints; the old dark U-shape is gone. |
| T-14 | File 6's sky hardly changes from 22.15 to 22.45; the alert meets a stranger at the first climb | **Same** | o01 (22.15) and o02 (22.44) are the same sky, gold on the horizon and blue above; o03 is from a different bearing and so shows more orange, not a later sky. The file still opens SEARCHING (`b_m6_000s`, and the clock plate at the first second). The town's lit windows (t47) are good. |
| T-15 | The end sheet's photograph says DEVELOPING for a minute on a slow machine | **Cannot judge** | This machine is the slow machine: on it the photograph is taken under the sheet by design (`END_PRINT_MIN_FPS`). I did not reach an end sheet in this review's runs. |

**Kingswear, in one paragraph.** From the air (m04, `c26`) Kingswear now reads as a railway village on a hill:
St Thomas's tower above, the station's long canopy and the timber shed, the yard in cinders, the garrison's post by the
booking office with its flags, a train at the platform (c09). What still does not read is the hill itself: the same
umbrella pines (T-5) and the long white block over the goods yard (T-11). It is a fair picture of the place to a
stranger; I am not able to judge it against 1967, and did not try.

## 5. The owner's sentences, one by one

Is each now plainly true in a picture a stranger would take?

| # | The owner's words | Plainly true? | The picture, and what is missing |
| --- | --- | --- | --- |
| O-1 | "Kingswear is still very inaccurate … correct for 1967" | **Cannot judge accuracy** | m04, c26, c09: it reads as a railway village of the time. I cannot tell 1967 from 1990 for Kingswear's houses, and another agent is at work there now. |
| O-2 | "train movement for a provincial station" | **Yes, if the player looks** | c09 and j09: a train at the platform; c10 and j10: the crossing's gates shut. A stranger hears a train once in three minutes from every file but File 5 (section 2) and sees one only by flying over. |
| O-3 | "Any Flag should be Russian with a Union Jack in the top left quadrant"; "banners clearly Russian" | **Yes** | t26 (the stand), c05 (the watchtower), c16 (the Embankment), c24 (St Clement's): the red flag with the Union Flag in the canton, everywhere. |
| O-4 | "Moving traffic, walkers and ferries under way should be solid"; "Moorings, boats should change with the stream" | **Yes** | h_c03 (riding the tank, with the garrison's form), j07 (traffic), j02 and j03 (the moored fleet lying to the stream, a wake at each bow). |
| O-5 | "People are walking in mid-air at times"; walkers solid; people answering a gull | **Yes where a player goes; not quite everywhere** | c15, h_c15, c16: nobody floats. Measured: two to seven people more than 0.15 m above what is drawn under them inside the town's fine grids at any moment (none over 0.7 m); 40 to 50 walkers up to 1.4 m up on the far lanes (section 3). The answers are plainly there (`a06_m1_030s`: a man waving, a sandal, a crust, a thief). |
| O-6 | "occasional Russian tanks patrolling the streets"; "the station and submarine to be well defended" | **Half** | The defences, yes: c04, c05, c07 (Dartmouth station's tower, sandbags and wire; the boom and the picket boat). The tank, only if sought: j07 shows it on the Embankment, but no stranger met it in three minutes of any file (U-6). |
| O-7 | "Churches need greater detail" | **Yes** | c21, c22, c24, c26. |
| O-8 | "replicate real flight characteristics … of a Herring Gull" | **Cannot judge from pictures** | The figures are pinned in tests and I measured the glide (section 4, T-8). Feel needs a person at a real frame rate. |
| O-9 | "boats in the marina are inappropriate" | **Yes** | j02, j03, j11, j13: a period fleet and a boatyard. |
| O-10 | "random Russian jets … on a low pass"; "the risk of bird strikes" | **The jets and the warning, yes; the risk, not seen** | j01 to j04: the warning plate, Mother, the aircraft overhead. Nobody was struck in any run, so the risk is a line on a plate; that may be right for a stranger. The exhaust reads as rods (U-10). |

## 6. Findings, ranked

In order of how much each matters to a stranger finishing and enjoying a file. "Seen" is in a picture, "state" is read
from the game in the browser, "test" is measured in a scratch Vitest on the real town (deleted before commit; kept in
the scratch directory).

| # | What | Where | How known | Size | What I would do |
| --- | --- | --- | --- | --- | --- |
| U-1 | **The landing assist lands the gull on people's heads, and each swat is an incident.** "That was a head, Scrumpy. Not a perch." In File 2 a stranger who comes down near the stand was swatted 10 times; 12 of the people's cries were heard by soldiers; the alert went to ALARMED at about 60 s and stayed there to 155 s. In twenty starts of File 1, 39 swats in 18 starts. | File 2, the stand on the South Embankment (Lt Voronova at −281, 305); File 1, the clerk's bench | State (`people.stats.swatted`, `.heard`, `alert.log`); test (20 seeds); `b_m2_060s` | S | Leave people's heads out of the landing assist's choice of spot; a gull that lands on a head on purpose can still be swatted. Consider whether a swat at the parade, where the whole town is shouting, should be heard as an incident at all. |
| U-2 | **Holding {land} in a breeze makes the gull climb without end.** With the view on a station 30 to 40 m off and below, the gull rose at about 1.5 m/s from 15 m to 150 m in 90 s, in both flight styles; in calm air it landed at once. The free-flight stranger hung at 85 m and rose to 230 m. | Free flight, breeze; inferred for File 6's gale | Test (scratch `_probe3`); `b_free_060s` | S–M | The landing hold should never climb: cap its lift at zero, or let go of the wind's lift while {land} is held. A test: hold {land} over a station in each of the free-flight winds and expect the ground within 20 s. |
| U-3 | **Radio lines arrive in bursts at the openings.** File 2: nine lines in ten seconds at its start, four speakers at once at 16.0 s. File 1: two at 21.9 s (the lesson's end), two at 43.5 s, four in eight seconds at the cove. | Files 1 and 2 | State (the radio queue, timed) | S | Space a file's opening lines by their reading time (about 15 characters a second), and let the cast's welcome to File 2 wait until the gull has done its first strike. |
| U-4 | **The HUD goes from one plate to five in a step when File 1's lesson ends**, with two radio lines in the same second. | File 1, 21.9 s | Seen (`a06_m1_010s` then `a06_m1_020s`); state | S | Bring the plates in one at a time over the next ten seconds, the courier's clock last. |
| U-5 | **After the tag in File 1, nothing on screen says "wait for his back, then go".** The plan is in one radio line among four; the prompt is the perch's description. A literal stranger hopped between two perches for a minute and a half. | File 1, Bayard's Cove (Quay lamp, Custom House gutter) | State (prompt and toasts every 5 s) | S | When Borovsky is tagged and the dispatch is the next order, the prompt says it: "His back is your chance. Take it when he turns to the tea." |
| U-6 | **The tank is never met.** Seen 0 times and whistled 0 times in seven files' first three minutes and in twenty starts of File 1. It sets out among the trees at the top of the main road (−494, 731) and its round does not pass where a stranger is in the first minutes. Mother's line about it is one of the best in the game and few will hear it. | All files; the tank's round | State (`garrison.stats.seen`); test (20 seeds); `c01` | S–M | Start its round, in Files 1 and 3 and free flight, so that it crosses the South Embankment inside the first two minutes; say the line then. |
| U-7 | **Lunch at the clerk's bench is a brawl.** In twenty starts: pelted 74 times, fed 135, food stolen 78, shooed 26, in about two and a half minutes each. It is funny once; it is the first thing a stranger does after the lesson. | File 1, the South Embankment | Test (20 seeds); seen (`a06_m1_030s`) | S | Thin the crowd round the bench, or calm the answers for the first lunch of the game; leave the brawl for later files. |
| U-8 | **File 2's "Beak full" prompt invites the player to set down the Order.** With the inspection order taken, the prompt offers "{interact} set down the inspection order to take the saffron bun". | File 2 | State (prompt) | S | Do not offer to swap the file's key item for food; say "Beak full: the Order first." |
| U-9 | **The boom off S-197 and the posts' watchtowers are striped red and white like a modern barrier.** The boom reads as a swimming bath's lane line. | Off Sandquay (about −245, 1005); Dartmouth station's tower | Seen (`c05`, `c07`, `h_c07`) | S | A boom of 1967: dark timber or steel floats with a net; leave the stripes to the knife rests if anything. |
| U-10 | **The jets' exhaust is drawn as hard grey rods**, and the aircraft are small pale shapes until overhead. | The river, any pass | Seen (`j03`, `j04`) | S | Soften the exhaust (fade along its length and at its edges); darken the aircraft a little against the sky. |
| U-11 | **File 6 opens SEARCHING and its sky does not change** from 22.15 to 22.44 (T-14). | File 6 | Seen (`b_m6_000s`, `o01`, `o02`) | S | Open the file calm and let the after-dark rule begin at the first warning; darken the sky by the clock. |
| U-12 | **Named landmarks away from the water are still boxes** (T-6): Dartmouth Castle without its round tower, the Guildhall and the Pannier Market one roof among many, the College's banner illegible. | m02, m03, m07, k11 | Seen | L | The castle first: it is a File 6 place and the mouth of the harbour, and St Petrox is drawn beside it already. |
| U-13 | **Hills and woods are low-poly; the umbrella pines above Kingswear** (T-5). | Kingswear's hill, the castle's wood, the College's lawn | Seen (`k06`, `t40`, `t41`, `c26`) | M–L | Replace the pines' shape first; it is in every view across the river. |
| U-14 | **A few walkers far out walk up to 1.4 m in the air**; in the town, two to seven up to 0.7 m. | The lanes south of Kingswear (205, −817), up-river (−1784, 3921); in town (343, −56), (−307, −5) | State (every person's feet against `footAt`, four moments, both presets) | S | Walkers beyond the grids stand on the terrain function as drawn, not on its 2 m samples. |
| U-15 | **The perch toast repeats on every landing on the same perch**, every 2.5 to 5 s for a player who hops. | Every file | State (toasts) | S | Say a perch's name once a minute at most. |
| U-16 | **File 3's Ready view shows a field of roofs; nothing says low tide.** | File 3's nest | Seen (`t21`) | S | Turn the opening camera to the mud and the moorings lying on it. |
| U-17 | **The title gives a hook only to File 1, and the briefing's orders are cut off at the fourth line.** | Title, File 1's briefing | Seen (`a02_title`, `a03_briefing_m1`) | S | A one-line hook under each file; show the whole list or say "four orders". |
| U-18 | **The Custom House front at the gull's eye is flat**: big pale walls, square windows, no depth, where File 1's tag and theft happen. | File 1, Bayard's Cove | Seen (`a06_m1_090s`) | M | Give it the reveals, sills and door case that the churches have. |
| U-19 | **T-8 is unchanged and may be meant**: the steady flight holds its height hands off. | All files | Test | S | The owner decides; if meant, close T-8. |

### My five for the next round

1. U-1: people out of the landing assist, and the parade's swats not incidents. Small, and it is the worst thing a
   stranger meets in File 2.
2. U-3 and U-4 together: the openings paced, the radio spaced by reading time and the HUD brought in a plate at a time.
3. U-2: the landing hold that climbs. Small, certain, and a player stuck rising at 150 m will quit.
4. U-6: bring Tank 217 past the player in the first two minutes. Everything about it is good except that nobody sees it.
5. U-12: Dartmouth Castle drawn as itself, with the round tower: the largest thing still a box, at a file's climax.

### The three best things in the game as it stands

1. **The writing.** Mother, Gristle, the garrison's forms ("Form 36-T, in triplicate"), the briefing's Borovsky.
   Every line I read was in voice and none explained its joke.
2. **The living waterfront.** The people on the Embankments, the period fleet lying to the stream, Sandquay's
   boatyard, the churches, the red flag on every staff: from the water at 20 m it is a place, not a model.
3. **The first fifteen seconds of File 1.** One plate, one line, off the nest at 3.5 s, on the station roof at 13 s,
   the same in twenty starts out of twenty.

### What I could not judge

Sound (I read the sound queue but heard nothing); the feel of flight at a real frame rate, and of the mouse, a
trackpad or a controller; how anything looks on a real graphics card (every picture here is software-rendered); the
end sheets and their photographs (none reached); a strike by a jet (two staged attempts missed); a train running
through the crossing and the engine running round; Kingswear against 1967; whether the "below" people in section 3
are each under something, as the rule says.
