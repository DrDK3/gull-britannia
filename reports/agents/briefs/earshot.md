# earshot: sound as geography (O-130, for O-127)

The owner, 29 December, in a list after user testing (the whole of it is in `o128-owner.md` beside this file; read Phase 3):

> Sound as geography: give the O-127 agents a list of what each place should sound like, which sounds should draw the player on, and which cues matter to play.

The list is written: **`docs/design/sound-geography.md`**, by agent `cove`, who is building the pilot district it is about (Bayard's Cove and the lower town; `docs/design/cove.md` on its branch says what happens there). You are the O-127 agent it is given to, for everything in it that is not music. The owner's request for the sound itself is `o127-owner.md` beside this file and binds you whole: read it, part 4 (free tools and licences) twice.

Nobody building this can hear, you included. Say of every claim which measurement it is.

## What is there today

- The mix, the interface's sounds and every effect are agent `mixdown`'s, live since 16.00 UTC 29 December: read `reports/agents/mixdown.md`, `docs/sound/audit.md` and `docs/sound/effects.md` before you make anything. The recorded score is agent `overture`'s (`reports/agents/overture.md`; its second stage may still be at work when you start: keep out of `public/music/` and the score's files).
- **Places that sound of themselves** are a short list with a place and a reach: `PLACES` in `src/gull/game/soundscape.ts` (a yard, a station, three posts, five towers). **The wireless** is four placed sets with a window to be heard from: `WIRELESSES`, `WIRELESS_NEAR` and `WIRELESS_EARSHOT` in `src/gull/app/sound/scoreWatch.ts`. The beds (`bed_town`, `bed_quay`, `bed_gardens` and the rest) are read from the ground under the gull in `soundscape.ts`: that is the list's first complaint.
- **What must be heard** is `MUST_HEAR` in `src/gull/app/sound/stage/scenes.ts` (nine cues), measured over the loudest bed by `overBed` in `stage/bench.ts`. `tell` (a man about to turn: `src/gull/app/sound/recipes.ts`) is not in it.
- The stage (`src/gull/app/sound/stage/`: one listener, sources in three dimensions, what stands between, the place's answer) and the engine's caps are `soundstage`'s and `mixdown`'s. Use them; do not build a second way to place a sound.

## What to build, surest first

### 1. The list's three rules

1. **A place sound has a place.** A teller of the list is one placed source, whole within about 5 m and gone by the distance the list gives, heard round the stage's corners: the mechanism of `PLACES` and `WIRELESSES`, extended, not a third one. The bed under the gull stays what a place is when nothing happens.
2. **One caller at a time.** Of the sounds that draw a player on, only the nearest one ahead speaks, once in 12 to 20 s, about 6 dB over the bed at half its reach. Who is "ahead" is decided in `src/gull/game/` from the gull's place and heading, on the mission's own random stream (no `Math.random`, no wall clock), so that the same seed gives the same callers; a test holds that two callers never speak in the same 3 s.
3. **Nothing needs ears.** Every caller has something seen beside it (the list says what). A caption is owed only where a sound tells the player something the screen does not.

### 2. The district's own sounds

In the list's order of worth. Each is made in code, or is a recording that is CC0 or public domain (CC BY 4.0 with its credit at need; never non-commercial, no-derivatives, share-alike or unlicensed), with its row in `src/gull/app/sound/ledger.ts` and `docs/sound/ledger.md`:

- **St Saviour's clock**: a quarter, and the hour, by the mission's own clock; "the lower town's compass", heard at 250 m over roofs. **The owner said on 22 December that bells "constantly dominat[ed] the soundtrack" (O-80, which still binds).** A clock that strikes by the file's clock is not that, but prove it: count how often a player hears it in ten minutes of free flight and in File 1, say how loud it stands over the bed at 50, 150 and 250 m, and keep it under the jets' and the band's approved levels (D162). If the count reads as a bell that will tire, strike the hour only and say so (a decision row).
- **Anything with a pitch** (the clock, and later the bugle and the bosun’s pipe) is tuned to the score where the score plays: `overture` has been asked to say in `reports/agents/overture.md` which keys its music is in at those places, and whether a piece of its plays in the district at all. You tune to it; it does not change for you.
- **The game on the dinghy**: a draughtsman set down on a board (one every 6 to 14 s, a double for a capture), and the ticket's flutter in a breeze. `cove` plays `tap` there until these exist: see "Where yours meets".
- **The fort**: the crease of a paper boat being folded in the yard; the river in the gunports, each port in its own time.
- **Cloth on a line**, by the wind's strength (the neighbour's washing; the list asks for cloth again at the castle's flag).
- **The Lower Ferry**: the ramp heard from the Embankment over the water (reach 140 m); two wheels over a steel lip; the slip's low-water version.
- **The lee of the cove**: about 6 dB off the town behind the houses, so that it is the quietest open place in the town. By what stands between, as the stage already reckons it, not by a number pinned to a place.
- **The lower town**: a lorry changing down on Newcomen Road; bottles in a crate; a rowlock in the Boat Float.

### 3. What must never be masked

- `tell` joins `MUST_HEAR`, and stands over every bed and the music as the others do (`overBed`, with the real score in: `mixdown`'s report says how to run it after the join).
- A caller or a teller gives way (about 3 dB down within a quarter of a second) to the list's first six families of cue. One rule in the mix, measured.
- The list's order is the order to check, top to bottom, on headphones, on speakers and through a telephone's band (350 Hz to 8 kHz in one channel).

### 4. The rest of the town, as far as it measures well

The list's second table names what is missing elsewhere: the inn's door, a bugle at the hour and the College front's echo, the market's patter with no words, a shop bell, a hand mower, the mill's overflow, a bosun's pipe. Take them in the order a stranger would meet them in free flight; stop when the cost (below) says so, and list what is left. By the hour and by the tide: the list's last paragraph of that section.

## What does not change

- No file's sound rule: File 4's `HEARD` (what Golubev hears), File 3's call, every guard's hearing. You make what a **player** hears; nothing you add is heard by a guard or changes the game.
- The music, the mix's loudness (about −20 LUFS in play, the true peak under −1 dBTP), the approved anchors (one jet's pass, the bandstand's band: D162), the join's rule (D612).
- The picture. If a caller wants something seen beside it that is not drawn, say so in your report; do not draw it.
- Cost: nothing new is fetched or made before the title is up; `measure-stage.cjs cost` before your first change and after your last, the worst case no more than a tenth dearer; the voices' and the beds' caps hold.

## Where yours meets `cove`

`src/gull/game/cove.ts` and the district's props and people are `cove`'s and may not be on `lead/b10` when you start. Give each new sound a name and a place in your own lists, and write in your report the one line `cove`'s code needs to ask for the click, the ticket and the crease (if `cove` has landed by then, make that line yourself and mark it `// handoff:`). The absence of the click while the red cloth is up is the district's one cue: nothing of yours may fill that gap.

## Proof

- Every new sound measured as `docs/sound/audit.md` measures the old (level, peak, length, attack, where its energy lies, how many takes); never the same twice running.
- A walk by script along "the line through it" (the list: from File 1's nest, the cabin's wireless, the ferry's ramp, the hush of the cove, wood on wood, boots going away, a crease): a table of what sounds at each of the seven places and how far each stands over the bed, and the callers' log for it (one at a time).
- `overBed` for `MUST_HEAR` with `tell`, score in, three ways of listening.
- Unit tests in `tests/gull/` for the callers' rule and for every placed source (it is where the list says, within its reach and silent beyond it); the ledger's test; `tests/e2e/sound.e2e.cjs` still passes.
- The sound board (`?soundboard`) has every new sound, and **a reel for the owner**, who is the only ear there is: the district's walk as it would be heard, about a minute, and each new sound alone, one file each, named for the sound. Say in your report where the files are.
- Type check, lint and the tests you touched, each with its exit code; your branch's own CI passed before you hand back.

## Decisions

D668 to D673 are yours. Build as you recommend and record each as open (the house rule: the owner keeps defaults, and is told with the reel). Likely ones: how often the clock strikes; whether callers can be turned off (a Setting, or "Even sound" does it); how far the cove's lee goes.

## Report

`reports/agents/earshot.md`: what changed, the names and places of every new sound, how each was made and its licence, the measurements above, the cost, what is left, the decisions, and anything a command refused you (say exactly what; do not work round it).
