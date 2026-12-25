# Agent sitting2: a second sitting for File 2, The Inspection

Branch `agent/sitting2`. The brief is `reports/agents/briefs/sitting2.md` (C-12 of the eleventh review; decisions D327 to
D330). No bake, no scenery, no sound.

**In short.** The parade is held again, and the column has umbrellas: a strike that lands on them breaks nothing. They go
up when a sentry with the garrison's one pair of field glasses sees the Wing, so the player takes the glasses from a table
and drops them in the river, or comes in from the end nobody is looking at. The Order is tied by two hitches to the
halyard of the garrison's flag, and the Marshal's launch leaves at 18.34, with it if it is still there.

## 1. The figures

The review's twenty starts each, on the real town.

| File 2 | Finished | Time | Highest rung | Passes that missed | Longest stand |
| --- | --- | --- | --- | --- | --- |
| First sitting, stranger, before | 20 of 20 | 66 to 67 s | 0 | 0 | 13 to 14 s |
| First sitting, stranger, after | 20 of 20 | the same | the same | the same | the same |
| First sitting, pilot, before | 20 of 20 | 77 to 81 s on 18, 145 and 146 s on two | 1 on 14, 0 on 6 | 1 on the two slow ones | 18 to 22 s |
| First sitting, pilot, after | 20 of 20 | the same | the same | the same | the same |
| **Second, stranger** | 19 of 20 | 115 to 138 s on 18, 173 s on one | 1 on all | 0 to 2 (4 on the one lost) | 17 s, 25 s on one |
| **Second, pilot, glasses in the river** | 20 of 20 | 126 to 132 s | 1 on all | 0 | not measured |
| **Second, pilot, from behind the column** | 20 of 20 | 206 to 207 s | 0 | 0 | not measured |

- The first sitting's forty lines (time, rung, incidents, passes, stand, for the stranger and the pilot) are identical
  to those taken before any work: `diff` finds nothing.
- The one start the stranger loses is 103947, to the tide, 262 s in, after two broken parades and four misses. A gull
  that does nothing is lost at the same time.
- The sheet comes 21 to 23 s after the Order is aboard (`TAIL_S` is 25 s).
- The stranger's longest stand is the flight from the river to the hotel roof, with a marker and no prompt. The wait for
  the glasses is also 17 s, on the mooring pile, with the two men and the book to look at.
- The sitting takes the pilot 1.6 times as long as the first, and the stranger 1.8 times. With the glasses left alone it
  is 2.6 times, for a better grade (A+ against B).
- After the lead's bake of 25 December (the New Ground, St Saviour's apron) the second sitting was flown again on all
  twenty starts, by the stranger and by the quick pilot: the same results, start for start (19 and 20 of 20).
- The first sitting's own run, against the march, is answered: the umbrellas are called for and nothing breaks.

## 2. What was built (D327)

Each thing is seen before it is said.

- **The umbrellas.** The section is under them as the file opens, a drill of 14 s. After that they are called for by
  whoever has the glasses, and come down 9 s after the Wing was last seen. A strike on them has its own line and is not a
  miss.
- **The glasses.** Osipov looks south and Kulik north, 40 s each, 115 m, 42 degrees to a side. Between turns they are
  signed in and out at a table behind the stand and lie there alone for over 8 s. The mooring pile looks straight at it.
- **The hitches.** Two, one press each, and only while Lt Voronova is away from the lectern. If she is back first she ties
  them again and the parade must be broken once more. The second brings the flag down, and every man salutes it. Once the
  Order is aboard they run it up again, upside down.
- **The end.** The launch leaves 255 s in (`SECOND2.launch`, D330). At the top of the alert ladder she takes the Order
  indoors. The first sitting still cannot be lost.
- **What is owed.** The cabinet's button, the briefing's stamp, the end sheets, a best and grade of its own, the last
  carbon, the landing page and the press page (four second sittings now) follow Files 1, 3 and 5.
- **Mother's "how" after two misses and the ring after four are kept** (D328), and held by a test. **No medal** (D329).

Drawn, on both presets: umbrellas (up, furled at the slope, strapped to the band's backs), the glasses, the table with its
book, pencil, tray and card, the halyard with its hitches, the flag's fall. None of it is solid.

Code: `src/gull/game/m2second.ts` (the plan), `m2.ts`, `story/second.ts`, `src/gull/view/m2props.ts`.

### Tried and dropped

- **Kulik with the glasses first, and shorter turns.** The man looking faced away from the first sitting's run, so the
  umbrellas were never called for. Osipov starts and a turn is 40 s.
- **"Wait" beside Lt Voronova.** It held the stranger next to an alert officer, and the prompt was the trap (seed 48514).
  It now says to get out of her sight.
- **A longer closing line and a longer lap of the column.** The sheet came after 25 s.
- **A medal.** There are 32.

## 3. Faults found on the way

1. **The cabinet broke when Files 1, 2 and 3 all had a second sitting.** Their rows ran together on one line, each title
   a letter wide. Each file now keeps its own row (`gull.css`), and the `fold` suite fails if one is squeezed. With all four
   second sittings graded, File 7 ended 44 px under the card's foot at 1280×720: a closed file's hook now goes to the
   screen reader alone there, and the suite grades its files. The suite found my own mistake there on CI: room given to a
   grade put the second sitting's on a third line.
2. **The table and the two men stood 1.5 m down in the quay** in the browser and not in the tests, whose town has no
   terrain under its grids. They take the drawn quay's height (`quayFoot`).
3. **The carbon said the glasses were signed out by "nobody"** even when the player had left them alone. It is now true
   either way.

## 4. Every new line

**Cabinet and briefing.**

- “The Inspection again. The column has umbrellas, and somebody has been told to look up.”
- “The Inspection is to be held again. No. 4 Section has been issued with umbrellas, and a strike on an umbrella is a strike on an umbrella. They go up when a sentry with field glasses sees the Wing. There is one pair, between two sentries. The Order is tied down. The launch leaves at 18.34.”
- “Tag the sentry with the field glasses.”
- “Lose the glasses in the river, or come in behind him.”
- “Lead the Wing over the column, umbrellas down.”
- “Slip two hitches, and take the Order.”
- The dossier: “Operative SCRUMPY, / The Commandant has reported last time’s parade as weather. It is to be held again, with precautions against weather. / Three things have been learned. One: No. 4 Section has been issued with umbrellas, black, civilian pattern, from the lost property at Kingswear station. The band’s are strapped on. They have been drilled in it, and will drill as you arrive. Two: the umbrellas are called for by a sentry with field glasses. The garrison has one pair. Private Kulik looks north with it and Private Osipov looks south, turn and turn about, and between turns it is signed for at a table behind the stand. For as long as it takes one man to walk away and the other to arrive, the glasses are guarded by a book. / Three: Lieutenant Voronova has made the Order fast to the lectern with two hitches. She used the nearest rope. The nearest rope was the halyard of the garrison’s flag. I do not think anybody has told her. / You may come in from the end nobody is looking at. You may prefer that nobody looks at all. The river is ten yards from the table, and field glasses do not float. / The Marshal’s launch goes with the tide, at 18.34. The column will pass the stand four times before then. If the Order is still on that lectern when he leaves, it leaves with him.”

**Objectives.**

- “Find the sentry with the field glasses: tag him”
- “See to it that nobody calls for umbrellas: take the field glasses from the table, and lose them in the river”
- “Lead the Wing over the column as it passes the stand, with no umbrellas up”
- “Slip the two hitches, and take the Inspection Order”

**Prompts and plates.**

- “COLUMN AT THE STAND · %s% s · pass %n% of %of%”
- “Column at the stand in %s% s · pass %n% of %of%”
- “COLUMN AT THE STAND · UMBRELLAS UP”
- “Keep {scout} on %who% until he is tagged. He is the one with the glasses.”
- “{flap} off, and {land} at the marker: the mooring pile, behind the stand.”
- “Hold {land} at the marker: the mooring pile, behind the stand.”
- “Wait. %who% has the glasses. When his turn is up he signs them in at that table.”
- “Wait. %who% has the glasses in his hand, and a book to sign.”
- “Wait. The next man is coming for the glasses.”
- “The glasses are lying there. {flap} off, and {land} at the marker.”
- “The glasses are lying there. Hold {land} at the marker.”
- “Hold {flap} to take off. The glasses go in the river.”
- “Fly out over the river, to the marker, with the glasses.”
- “{interact} Let the glasses go. They do not float.”
- “The Order is under this roof. {flap} off over the river, and {land} at the marker, below it.”
- “Wait. Lt Voronova has her hand on the knots.”
- “Her hand is on the knots and her eye is on you. {flap} off, out of her sight.”
- “Not under her hand”
- “{interact} Slip the first hitch”
- “{interact} Slip the second hitch”
- “One hitch gone. One to go”
- “Fly on along the road, and hold your drop. The umbrellas are up.”
- “Fly round to the %end% end, by the marker. %who% has the glasses on this one.”

**Radio.**

- mother: “Bomber lead, Mother. Yes. Umbrellas. The Wing can’t break what it can’t hit. Somebody has to call for them, though.”
- mother: “He’ll be a sentry, with field glasses. The garrison owns one pair. Find him, and hold {scout} on him.”
- mother: “That’s one of the two. They share the glasses. Kulik looks north, Osipov looks south, and there is a book to sign in between.”
- mother: “The book is on a table behind the stand. So are the glasses, between turns. The mooring pile has a very good view of it.”
- mother: “You have the glasses. Out over the river with them, and open your beak.”
- mother: “Nobody on that Embankment can tell you from a cloud now. The Wing is on the hotel roof. Signal them from there.”
- mother: “He had you in the glasses. Under umbrellas it doesn’t count. They come down when he loses sight of you. Try the other end.”
- mother: “All on umbrellas. Hold your drop until they are furled. The Wing is coming round.”
- mother: “Formation broken, and she’s off. Two hitches on the Order, Scrumpy, {interact} for each. She won’t be long.”
- wimbush: “Umbrellas, dear. I had one once. It turned.”
- mother: “She tied it to their flag. It’s coming down, and they are all saluting it. Go. The Dorothy May.”
- mother: “She’s back, and tying it up again. We shall want the parade broken once more. The Wing is on its roof, loaded.”
- mother: “The Marshal has come back to see the end of it. He was offered an umbrella. He said he would rather not miss anything.”
- mother: “No. 4 Section again. The umbrellas are from the lost property at Kingswear. Two of them are Mr Widger’s.”
- mother: “Private Borovsky has his mop. He was offered an umbrella as well. He said it was a little late for him.”
- mother: “Mr Widger is in the crowd. He has seen his umbrella. He is writing down which.”
- mother: “The Order is aboard. They have run their flag up again. It is upside down. Nobody likes to say. Come home, Bomber lead.”
- nelson: “Second fleet action. Same enemy. More hats.”
- wimbush: “I aimed for the gaps, dear.”
- padre: “It falleth on the just and on the unjust. Chiefly on No. 4 Section.”
- mother: “The launch has gone, Scrumpy, and the Order with it, under the Marshal’s arm. The tide was punctual. Come home.”
- mother: “She has cut the rope and taken the Order indoors under her arm. Break off, Bomber lead. Mind the flag.”

**Said by the garrison.**

- kulik: “Gulls! Umbrellas! UMBRELLAS!”
- kulik: “Umbrellas! It’s them! I think it’s them!”
- kulik: “The book is here. The glasses… are signed for. By nobody.”
- osipov: “My arc. Regrettably. UMBRELLAS!”
- osipov: “Umbrellas up! By the drill!”
- osipov: “One book. No glasses. I will not be signing that.”
- voronova: “Who untied this? Two hitches. Again. With a third in spirit.”
- voronova: “The flag. …Everybody. The FLAG.”
- voronova: “Who tied this to the flag? …I tied this to the flag.”
- garrison: “Dry!”
- garrison: “Dry as a file, comrades!”
- garrison: “It works! It actually works!”

**The sheets.**

- “DEBRIEF. The Inspection has now been held twice and finished neither time. The Order was made fast to the garrison’s own flag, which came down to a general salute. The Marshal held his the longest. Twelve umbrellas have been returned to the lost property at Kingswear, where nobody will admit to them. The Adjutant has asked for a second pair of field glasses. She has been sent a form, and will need glasses to read it.”
- Lost: “DEBRIEF. The launch left at 18.34 with the Marshal, the Order and the tide. It is the first thing in Dartmouth to have left on time since March. The Order was handed up to him with the rope still on it. The umbrellas were reported a complete success, and the garrison is to be issued with galoshes.”
- “KOMMANDATURA · OFFICE OF THE ADJUTANT · THE INSPECTION, SECOND HOLDING · RECORD”
- “18.30 Umbrella drill, by numbers. Satisfactory. The bass drum stayed dry.”
- “Field glasses, one pair: signed for throughout. On at least one occasion, by a man who had them.”
- “The column was broken in front of the Marshal. Umbrellas: furled, by the drill. It was not raining.”
- “The flag of the garrison came down. All ranks saluted, including me. It took six seconds.”
- “When we had finished saluting there was no Order. I had tied it to the flag. I record that myself, before anyone else does. Lt I. P. Voronova”
- “In the Marshal’s hand: Best thing I have seen since 1945. Do it again. No. Do not.”
- Lost: “18.30 Umbrella drill, by numbers. Satisfactory. The bass drum stayed dry.”
- Lost: “Gulls: present. I have written gulls. I have not written wind.”
- Lost: “18.34 The Marshal’s launch left on the tide.”
- Lost: “The Inspection Order was in my hand throughout, or tied to something I could see.”
- Lost: “The hitches were my own idea. I record that they held. Lt I. P. Voronova”
- Lost: “In the Colonel’s hand: The umbrellas were MY idea.”
- “The Committee is asked to replace twelve umbrellas. It replies that they were not lost by the Section, but found by it.”
- “One pair of field glasses has been lost in tidal waters. The Committee asks for a receipt from the tidal waters.”
- “The umbrellas were not called for once. The Committee commends an operative who leaves things as he finds them.”
- Lost: “The operation was lost. The operative was not. Nothing is filed, and there is another tide tomorrow.”

**Elsewhere.**

- The review: “Formation broken before the Marshal”, “One pair of field glasses, put out of use”
- The beak's label: “Field glasses”. The clock's plate: “Launch leaves 18.34”. The card on the table: “SIGN HERE”
- The landing and press pages: “second sittings of four” where they said three

## 5. What was run and seen

- `npm run typecheck`, `npm run lint`, `npm run build`: exit 0, on the last code.
- Tests, each file alone, every one exit 0 (tests passed): secondStarts2 (5), second (28), m2 (6), m2pilot (5), m2real (3),
  m2banner (7), m2miss (2), m2occasion (7), m2samovar (5), m2strike (4), strangerFinishes2 (1), tails (3), openings (10),
  planprompt (1), planprompt34 (15), photographs (24), items (63), story (16), text (6), figuresView (9), figures2 (7),
  hangs (9), parade (6), m7walkin (12), medals (17), playbill (5), narrator (13), awards (14), lastCarbon (10), sitting (6),
  turns (7), delivery (6), coach (15), coachvoice (1), coachair (6), solids (24), camera (27): 405 tests in 37 files.
  After the merge with the lead's bake m2pilot, secondStarts2, strangerFinishes2, m2real, second, story, text and tails
  were run again: all pass.
- The full `npm test` and the browser suites were left to CI. On commit 9bdac17, after the merge
  with the bake, every job passed, `fold` and its graded cabinet among them. The next run, with nothing changed but papers, lost
  unit part 1 to its 20-minute limit on a slower machine. That was my weight for `secondStarts2` (190 s; CI takes 465)
  and for `second` (40; 212): both are put right in `tools/unit-parts.cjs`, with three others that CI showed to be out.
- Pictures, in `docs/screenshots/sitting2/`: 960×540 on Balanced (`_balanced`) and Smooth (`_performance`): the start, the
  umbrellas up, from above and furled, Osipov with the glasses, signing, the table, the view from the pile, the hitches,
  the halyard, the flag upside down; the flag falling and the briefing on Balanced; the carbon on Smooth. The cabinet at
  1280×720 and 960×540, with five files closed and with everything closed and graded. All were looked at, and all were
  posed by a script: the plates in them belong to a gull still on the station roof.

## 6. Handoffs

- `src/gull/game/coach.ts`: the `tag` lesson ("Keep {scout} on Lt Voronova") is not given in a second sitting, where a
  sentry is wanted.
- `src/gull/ui/gull.css`: a file's row in the cabinet, and the hooks at 1280×720 (fault 1).
- `tests/gull/m7walkin.test.ts`: the list of things a gull can carry has the glasses.

## 7. What is left

- The stranger loses one start of twenty. A later launch might save it (not tried); I left it, since the file is meant to be
  losable.
- The pilot's quick way always costs one rung, from Lt Voronova or Private Kulik as the glasses go.
- **An older fault, in the first sitting, not mended.** With the narrator on, as in the game, its sheet comes 28 to 41 s
  after the last order: over the 25 s of D192. `tails.test.ts` and `strangerFinishes2` fly without the narrator and see
  23 s. The first sitting was not to move, so this is the lead's to take up. The second sitting's 21 to 23 s is with the
  narrator on.
- Nobody has played it by hand. Every figure here is a script's.

## 8. For CLAUDE.md

- **File 2's second sitting is umbrellas, one pair of field glasses and a flag.** `UmbrellaPlan`
  (`src/gull/game/m2second.ts`; `Mission2.again`, undefined in the first sitting, which must not move by a hair) has who
  holds the glasses, when the umbrellas are up, the hitches and the flag. The umbrellas go up only when the man with the
  glasses has the Wing in them (`sees`, `GLASSES`); his turns are timed so that he looks the way the column marches, which
  is what answers the first sitting's run: change `turn`, `first` or the column's lap (`SECOND2`) and fly
  `tests/gull/secondStarts2.test.ts`. A pass on umbrellas is not a miss (`passesMissed`). "Go" for the glasses is
  `unattended()`, never with a man by them or looking. Behind the stand the drawn quay is 1.55 m over the terrain, so
  anything stood there takes `quayFoot` and a man a `groundOverride`: the tests' town has no terrain there and will not
  show it. It can be lost (18.34, or the top of the ladder); the first sitting cannot. The umbrellas, table, halyard and
  flag are drawing only (`src/gull/view/m2props.ts`). In the cabinet a file and its second sitting share one row by a
  stated width (`--again`, `gull.css`); the `fold` suite holds it.
