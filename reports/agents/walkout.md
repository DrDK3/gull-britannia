# Agent walkout: File 3's way home and File 4's walk out (D108, D109)

Branch `agent/walkout`, from `lead/homeward` at a51c5dd (`main` is the same commit; nothing to merge at hand-back).
Items 1 and 2 of the brief are built, tested and pushed. **Item 3 (X-4's hazards, X-16's medal figures) is not
built.** No bake, no scenery, no `// handoff:`.

## 1. File 3's way home (D108)

With the tobacco tin in the beak the gull carries something that shines, and Sgt Sorokin's glass on St Saviour's
tower goes to it.

- **The glint** (`Spotter.lookForGlint`, `followGlint`, `src/gull/game/spotter.ts`). The glass catches the flying tin
  within 7.5° of its aim (in range and in plain sight), then follows it at four times its pan rate for up to 15 s. It
  lets go 1.5 s after the tin is out of sight and rests 4 s before it can catch it again. A glint is no sighting:
  nothing is read and no rung is climbed. Lost behind the bank, Sorokin watches the bank's roof for 12 s
  (`Spotter.holdOn`, `BANK_WATCH_S`); that hold reads a standing gull, as the sweep does.
- **The nest will not take the tin under his eye** (`Mission3.interact`, `glassOnTin`). The tin stays in the beak, the
  toast says so, and nothing else happens. File 3 is still the soft one: there is no new way to lose it.
- **The hiding place** is the back of the bank's roof, where it falls away from the tower (`HIDE` (-315, 346.5), perch
  `bankroof`, about 6 m from the nest). Out of the glass from 0.1 to 1 m over it. With the tin in the beak, `{land}`
  looking within 10° of it comes down there rather than on the nest (`Mission3.findPerch`).
- **The plan's prompt** (`Mission3.homeKey`, `homeOff`/`homeLow`/`homeSeen`/`homeWait`/`homeGo`/`homeGoAir`/`homeRefused`).
  Behind the roof it says wait, and go only when the glass's next aims keep at least 8.5° off every point of the way to
  the nest for as long as that flight takes (`homeClear`, from `Spotter.aimsAhead`, the same aims the glass will have).
  In the air, "go" is kept once given. The order's marker is on the hiding place until "go". The `glass` lesson gives
  way whenever the tin is in the beak.

Every new player-facing line:

- homeOff: "Hold {flap} to take off, then behind the bank’s roof. The tin shines, and his glass goes to anything that shines."
- homeLow: "Behind the bank’s roof, where it falls away from the tower: hold {land} at the marker. The tin shines in his glass."
- homeSeen: "His glass is on the tin. Behind the bank’s roof, out of his sight: hold {land} at the marker."
- homeWait: "Wait behind the bank’s roof. Home to the nest when his glass is off it."
- homeGo: "His glass is off the nest. Hold {flap} to take off, and home."
- homeGoAir: "Home to the nest while his glass is off it. Hold {land} at the marker."
- homeRefused: "His glass is on you, and he would have the nest. Hold {flap}, then down behind the bank’s roof: {land} at the marker."
- Toasts: "Not under the glass. He would have the nest" and "The tin shines. The tower’s glass is on it".
- Mother, once (`m3.glinted`, urgent): "That tin shines, and he has it in his glass. Not to the nest with him watching: behind the bank’s roof he cannot see it."
- Sorokin aloud: "Shiny again. Flying. Land, little magpie. Land where I can see." (the second glint) and "Gone behind the bank. I will wait. Magpies come back."
- Perch: "Back of the bank’s roof", hint "The roof falls away from the tower here. He cannot see you."

`m3.wall` and `m3.nets` are moot once the tin is taken, since the way home has its own line.

### Figures, File 3

| | before | after |
| --- | --- | --- |
| Stranger, 20 seeds | 20/20 complete | 20/20 complete |
| Tin taken | 10.4 s | 10.4 s |
| Tin home | 21.0 s | 31.5–31.6 s (+10.6 s) |
| File ends | 60.6 s | 71.3–71.4 s |
| Spotted, read | 0, 0 | 0, 0 |
| Incidents | 1 (an old one, before the tin) | 1 (the same one) |
| Worst reading waiting | 10.3 s | 11.1 s |
| Most lines in 10 s | 3 | 3 |
| Longest stretch without a prompt, whole file | 19.6–35.5 s | 13.5–27.8 s |
| Same, with the tin in the beak | 0 | 0 |

The stranger meets the glint at once, lands behind the roof, waits about 14 s and goes home on "go".

Pilot (`m3pilot.ts`), 20 seeds per route:

- Under the wall: 20/20 A+, ends 93.8–94.7 s, the same as before. It never meets the glint, because it comes in low
  by the river wall.
- In company: 20/20 A+.
- The glint route: 20/20, grades, outcomes and times the same as before on every seed (the glass caught the tin 27
  times over the 20). Two seeds there are Hooligan, as they were before.

`home()` now goes behind the roof and waits for "go" when the glass is on the way.

The gain is only about 10 s, under the brief's 20 to 40. More would need either a longer wait for "go" or a second
thing on the way.

## 2. File 4's walk out (D109)

Matros Ilyin writes home at the mess table, under the pipe run.

- **His round** (`LETTER`, `LETTER_AT`, `M4Watch.ilyin`, `sealLeft`, `ilyinAtTable`, `src/gull/game/m4watch.ts`):
  he writes for 24 s, reads it back for 6 s, then seals it for 10 s. The tell, aloud as he finishes reading, is
  "There. Now the envelope."
- **He looks up.** With the wheel on the pipe within 3.2 m along of him, while he writes or reads back but not while
  he seals, after 0.3 s: a question, one rung, never the end of the file (`Mission4.tickLetter`). It happens once a
  pass (12 s). A gull with an empty beak is still nobody's business overhead.
- **The plan's prompt** (`Mission4.letterKey`, `letterAlong`/`letterWait`/`letterGo`/`letterBack`/`letterOn`):
  - Walk along the pipe to the wardroom's end (`LETTER_WAIT_A`, a 3.2), then wait there.
  - "Go" only while he has 5.6 s or more of sealing left (`LETTER_GO`: the walk over him at the wheel's 2 m/s is
    about 4.2 s) and is wondering about nothing.
  - Past the waiting place, "go" holds while he seals.
  - With the tea or the alarm taking him off his table, there is no letter beat.
- Ilyin joins the cast (`ilyin`, game id `mess`, `story/cast.ts`, `types.ts`), with six lines a tier and three samples.

Every new player-facing line:

- letterAlong: "Back along the pipe run, short of the crew space: hold {forward} to walk. Don’t flap."
- letterWait: "Ilyin is writing home under the pipe. He looks up at anything. Wait until he seals it."
- letterGo: "He is sealing his letter, his eyes on the flap. Walk along the pipe over him with {forward}."
- letterBack: "He will look up. Walk back along the pipe, short of the crew space, with {forward}."
- letterOn: "He has seen you. On along the pipe to the hatch: hold {forward} to walk."
- Mother, once (`m4.letter`, with a moot): "The man at the mess table is writing home. He looks up at anything, except while he seals it. Wait for that."
- Mother, once (`m4.letter_seen`): "He has seen you. He won’t put it in the letter. Nobody would believe it. Keep walking."
- Ilyin aloud:
  - The tell: "There. Now the envelope."
  - Looking up: "A gull. On the pipes. With a wheel. No. She will think I drink." Then: "Again. With the wheel. I am not writing this down."
- Ilyin's lines by tier, `story/m4.ts`:
  - calm:
    - "Dear Mama. The river is very green. Again."
    - "Dear Mama. The potatoes are in the tubes. Do not tell anyone."
    - "What rhymes with Dartmouth? Nothing. Good."
    - "Dear Mama. I have a hammock. Two men share it. Not at once."
    - "Dear Mama. The English drink tea also. We are not so different."
    - "Page four. Mama reads page four first. It must be good."
  - suspicious:
    - "Hm? Feet. Somebody on the plates."
    - "Who is there? I am writing to my mother."
    - "Something walked past. I will not put it in."
    - "Kotov? Is that you? Kotov has big feet. These are small."
    - "Dear Mama. Something is in the boat. Crossed out."
    - "If it is the Captain, I am writing the log. Very neatly."
  - alarmed:
    - "Bird! On the plates! With feet!"
    - "Not on my letter! Not on Mama!"
    - "Captain! A bird! I am writing it down!"
    - "It walked over the envelope! There is a footprint!"
    - "Get it out! Mama will smell it on the paper!"
    - "Alarm! Or not. Captain? Which?"
  - afterwards:
    - "Dear Mama. A gull came aboard. Crossed out."
    - "I will say it was a quiet evening. It was, mostly."
    - "Mama will not believe this. I do not believe this."
    - "Page five. Nothing happened. Then a gull."
    - "The envelope is sealed. Whatever it saw, it stays in."
    - "Tomorrow I write about the weather. Safer."
- Cast entry, `story/cast.ts`:
  - role: "A rating of S-197 who writes home to his mother at the mess table every evening, and reads it back."
  - Plus wants, flaw, arc and voice.
  - Samples:
    - "Dear Mama. The river is very green. Again."
    - "A gull. On the pipes. With a wheel. No. She will think I drink."
    - "There. Now the envelope."

Two fixes the longer walk out brought:

- **`PADDLE_TO_A` is 47 m, not 40.** Out of the water past her bow, the gull with the wheel turns wide on the wing.
  From 40 m its turn for Mrs Wimbush's roof came back within 12 m of the hatch, where the wheel's clatter is heard.
  This happened on 2 of 20 starts once the way out took longer; it was luck before.
- **No landing lesson once the wheel is home** (`Mission4.tumbleTip`). A first tumble after the delivery said
  "Steady. Brake with {back}…" over the relay and the leave, and the sheet went up before the leave was read
  (`keptcolour`, File 4's scene).

### Figures, File 4

| | before | after |
| --- | --- | --- |
| Stranger, 20 seeds | 20/20 complete | 20/20 complete |
| Wheel taken | 30.7 s | 30.7 s |
| Wheel home | 103.7–108.7 s | 127.4–134.9 s (about +25 s) |
| File ends | 136.2–141.2 s | 159.9–167.5 s |
| Incidents, spotted | 0, 0 | 0, 0 |
| Ilyin looked up | none | none |
| Worst reading waiting | 10.3 s | 10.3 s |
| Most lines in 10 s | 5 | 5 |
| Longest stretch without a prompt, whole file | 14.8–23.4 s | 16.6–23.5 s |
| Same, wheel in the beak | 0–16.8 s | 0–16.7 s |

These are the twenty seeds after the paddle change. The end times are from before the `tumbleTip` change, which
changes nothing before the delivery.

Pilot (`m4pilot.ts`), 20 seeds per route, after compared with before: identical on all 60 flights. With the stores,
18/20, A+, delivered 114.2–118.1 s. The samovar, 18/20. Down the tower, 16/20. The failures are on the same seeds
before and after: 48514 and 80190 lose the stores or the tower route, and 16838 and 88109 lose the samovar. **The
pilot walks out on the plates, behind Ilyin's back, not on the pipes, so it never meets the letter.** The stranger
and the new unit tests are what play it.

## Tests run

- New: `tests/gull/wayhome3.test.ts`, 4 tests.
  - The hiding place.
  - The glint and Mother once.
  - The refusal, with the file not lost.
  - The literal stranger on all twenty seeds: complete, behind the roof first, "go" never with the glass on the tin, never spotted, waiting at most 12 s, under 30 s without a prompt with the tin.
  - Passed, about 4.5 minutes.
- New: `tests/gull/wayout4.test.ts`, 5 tests.
  - The round.
  - The look-up, as one question and one rung.
  - None while sealing, and none with an empty beak.
  - Wait and go on the pipe.
  - The stranger on twenty seeds: complete, Ilyin never looks up, no incident, "go" only while he would not, waiting at most 12 s, under 30 s without a prompt.
  - Passed.
- Changed: `tests/gull/delivery.test.ts`. File 3's prompt in the air with the tin is now the way home's line: it names the nest or the bank's roof, and how to come down.
- `story`, `text`, `m3`, `m3pilot`, `planprompt34`, `delivery`, `m4`, `m4pilot`, `strangerFinishes34`: passed. On the first run `story` failed: Ilyin had three lines a tier and a guard needs six. Fixed.
- `analytics`, `awards`, `camera`, `campaign`, `carried`, `incident`, `jetsFiles`, `keptcolour`, `landhold`, `lastwords`, `medals`, `narrator`, `openings`, `photographs`, `sound`, `stealth`, `tankGun`, `turns`, `m5`, `m6`, `strangerFinishes34`: 22 files, 325 tests, with item 1. With item 2: 16 files, 241 tests, one failure (`keptcolour`'s File 4 scene), fixed by `tumbleTip`; `keptcolour` then passed (8/8).
- `npm run typecheck` exit 0. `npm run lint` exit 0.
- The last batch after the `tumbleTip` change: 12 files, 107 tests, all passed (exit 0).
  - `wayout4`, `wayhome3`, `strangerFinishes34`, `m4pilot`, `m3pilot`, `planprompt34`, `lastwords`, `delivery`, `m3`, `story`, `text`, `turns`.
- Not run: the full `npm test`, and the browser suites (CI runs them).

Pictures: built, `vite preview` on 4277, 960×540, both presets, chase camera; the scene was posed by script and the
files are in scratch only.

- File 3:
  - The tin over the Boat Float with "His glass is on the tin…" and Mother's glint line.
  - The gull on the back of the bank's roof with "Wait behind the bank’s roof…".
  - The same roof on "go".
- File 4, on the pipe run:
  - "Ilyin is writing home…" (wait).
  - "He is sealing his letter…" (go), with his tell "There. Now the envelope." over him.
  - The look-up: his line, the "?" and ALERT: SUSPICIOUS, and Mother's "He has seen you…".
- Text sits on its plates and reads at both presets.
- One fault was found and fixed in the pictures: his look-up line was overwritten by the question's own bark. It is now said 0.25 s after.

No bake (nothing fixed changed). No budget run, since nothing new is drawn.

## Not built

- **Item 3**: a hazard met in each of Files 1, 3 and 4, told before it bites. **X-16's medal figures** were not taken
  either. Both are left whole for the next agent.
- File 3's beat adds about 10 s, not 20 to 40.
- The pilots do not play the new beats: File 3's under-the-wall route never meets the glint, and File 4's walks out on
  the plates.

## For the owner

- **D108.** File 3's tin shines.
  - The tower's glass follows it in the air, and the nest refuses it under his eye.
  - The way home is behind the bank's roof, then home on "go".
  - Soft: no rung, no loss, only a wait of about 14 s for the stranger.
  - Is a refusal at the nest acceptable, or should a delivery under the glass go through and cost a rung?
- **D109.** File 4's walk out passes over Ilyin's letter.
  - Seen, it is one question (one rung): the same price as any question below.
  - It only applies on the pipe run with the wheel. The pilot's way out on the plates, behind his back, does not meet it.
  - Should the plates' way out meet him too?
- **D110.** File 4's take-off for Mrs Wimbush moved from 40 m to 47 m past her bow, about 6 s more paddling, so the
  wheel's clatter is never heard at the hatch. The old figure only worked by timing.
- **D111.** File 4 says no landing lesson after the wheel is home, so the last words are read before the sheet.
