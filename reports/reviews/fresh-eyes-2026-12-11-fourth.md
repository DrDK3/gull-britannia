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
