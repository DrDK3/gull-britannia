# The film

A minute of the real game for sharing: `tools/promo/` makes it from the game as built, with nothing recorded and
nothing brought in. Every picture is a frame the game drew; every sound is the game's own synthesiser and score; the
type, paper and stamp of the cards are the game's.

## How it is made

| Step | Tool | What it does |
| --- | --- | --- |
| Frames | `shoot.sh <shots file> [shot ...]` (a trial) or `final.sh <shots file> <plan>` (full size; a plan's line is a shot, the second it begins at and its length) → `capture.cjs` | Opens the built game (`dist/`) with the page's clock replaced, so each film frame is exactly two steps of the game however long the drawing takes. A shot (`shots/*.js`) says where the camera is and what the gull's own controls do; `page.js` is its hands in the page (`S`). Each named shot is taken in a page of its own, so it begins from a first sitting and comes out the same every time. |
| The cut | `cut.json` | The shots in order with their lengths (on the bars of the two tunes), the cards, the lines laid over the picture, and each clip's sounds. |
| Sound | `film.py - - cues.json --cues`, then `sound.sh cues.json film.wav` → `sound.cjs` | The cue sheet from the cut, rendered offline through the game's master chain on a dev server. It prints the loudness by the second, because nobody here can hear it. |
| The film | `film.py <frames dir> film.wav film.mp4` | Grades the frames a little, lays the cards and lines, and gives ffmpeg the lot (H.264, AAC, 1920×1080 at 30 a second, loudness brought to −16 LUFS by one measured gain and a limiter 3 dB under full scale, so that the quiet stays quiet). |
| A new mix | `film.py <frames dir> - silent.mp4`, then `film.py silent.mp4 film.wav film.mp4 --sound [kbit/s]` | The picture alone, and a soundtrack laid on it afterwards: a change to the sound costs seconds, not the twenty minutes of the picture. A smaller film for sharing is given its sound the same way (`--sound 192`, `--sound 128`), from the mix and not from the master's coded sound. |
| Flaws | `glitch.py <frames dir>` | Lists frames with a solid patch that is black in that frame alone (the water's mirror dropped a piece now and then until E-29 was cured; the check stays for whatever comes next). The cut names the ones to mend (`repair`: shot, frames), and `film.py` takes the patch from the frames either side. |

**The film's music is the old score.** The cut (its lengths on the bars of the two tunes) and the film's soundtrack were made with the score at `ff86827`. Since the new score (agent maestro, `src/gull/app/sound/music/`, `docs/sound/music.md`), `sound.cjs` renders the cue of the same name from the new score, whose tempos and lengths differ: to remake the film's sound as it was, check out `ff86827`'s `src/gull/app/sound/score.ts` and `tools/promo/sound.cjs`; to lay the new score, cut the music's lines of the cue sheet to the new cues' bars (`tools/music/measure.ts` prints their seconds). Whether to lay the film's sound again is decision D150.
| For a telephone | `vertical.py film.mp4 tall.mp4` | The same film at 1080×1920: the wide picture between two panels of the game's paper, the name above and where to find it below. |
| A still for the post | `poster.py <frames dir> <shot> <frame> poster.jpg` | One frame graded as the film is, with the game's name on its ink plate, what it is and where to find it, and the stamp (`--top`, `--right`, `--stamp=br`, `--plain`). |

A trial at a quarter of the size and every second frame: `W=640 H=360 EVERY=2 tools/promo/shoot.sh film <shot>`, then
`EVERY=2 python3 tools/promo/film.py <frames> - still.jpg --still 12.5`.

The still as sent with the film and the words written for the post are kept in `docs/promo/` (`poster.jpg`,
`words-for-the-post.txt`); the films themselves are too large for the repository and are made again from here.

## Rules it keeps

- A software renderer takes five seconds over a full frame: a minute of film is some two and a half hours of drawing.
  Never beside another browser (`shoot.sh` and `sound.sh` wait for none).
- The game's aids are out of the picture (the HUD, the drop's ring, the perches' rings): `S.hide()`.
- Nothing is placed for the camera. The tank, the steamer, the aircraft, the battery and the parade are where the game
  has them at that second of that file; the gull is flown through the player's own controls (`S.route`, `S.ctl`). The
  one liberty is said where it is taken (File 2's Wing answers from further off than a first call allows).
- The lines are the game's voice: no exclamation marks, no key letters, nobody real, nobody's tune but the game's.
