# Agent maestro: a new score

The owner, 22 December: "The soundtrack is irritating and may put people off playing the game." Branch `agent/maestro`. The detail is in `docs/sound/music.md`: palette, motifs, every cue, the measured table and each cue's first sixteen bars. Nobody here can hear, so every judgement in it was made by measurement and by the score's own rules.

## What changed

- **The player** (`src/gull/app/sound/music/player.ts`). First commit: the music's methods moved out of `audio.ts` with nothing changed. Since then it is a new player. It decides what sounds, asks a Web Worker for each bar a little ahead of time, and starts that bar's buffer on its bar line.
- **The instruments** (`music/instruments.ts`, `dsp.ts`). Twenty-four models of four kinds: modal, plucked string, wind and bowed section, plus noise and a pure tone.
- **The score** (`music/cues.ts`, written in note names through `notation.ts` and `arrange.ts`). Fourteen cues:
  - the title, the eight files, free flight, the two reviews and the epilogue;
  - File 2's band and the bandstand's balalaikas;
  - a trouble figure and a cadence for each file;
  - five stings in each file's key.
- **The plan** (`score.ts`). `barSounds` now says a file's tune plays once. After that, music plays only while the ladder is up or a band is in the scene. The title plays once, then rests for 120 s.
- **The engine** (`audio.ts`, the hooks only):
  - `play()` gives `objective`, `deliver`, `medal`, `sting_complete` and `sting_lost` to the score's stings. When the music is off it plays foley's recipe instead.
  - `stats()` now includes the music's nodes, plus a `music` record: what is playing, bytes, the longest slice, the longest bar and late bars.
- **The board** (`board.tsx`):
  - a line saying what is sounding, with its memory and timings;
  - a sting button for each sting;
  - the bandstand's cue in the list.
- **Tools** (`tools/music/`):
  - `measure.ts` prints the table;
  - `render.ts` writes a WAV and an MP3 for each cue;
  - `reel.ts` writes the two-minute reel;
  - `print.ts` prints each cue's first bars;
  - `audition.sh` runs all of them.
- **Kept working:** `measure.ts` (the board's measurements), `tools/promo/sound.cjs` (renders the new score's cue of the same name), and `tools/promo/README.md`, which now says the film used the score at `ff86827`.

## The player's interface (`music/player.ts`)

```ts
class MusicPlayer {
  attach(host: { ctx: BaseAudioContext; bus: AudioNode }): void; // at unlock; makes the renderer (worker)
  setLevels(master: number, music: number): void;
  setPaused(paused: boolean): void;
  music(name: string): void;          // 'title' | 'results' | 'results_lost' | 'epilogue' | 'mission' | 'chase' | a cue | ''
  setFile(file: string): void;        // the operation: its cue and its stings' key
  setTension(rung: number): void;     // the alert ladder
  setMusicSource(near?: number): void;// File 2's band in the scene
  setFolkBand(near: number): void;    // the bandstand
  bandFalter(): void;
  sting(recipe: string, gainDb?: number): boolean; // false: play the recipe instead
  finish(outcome: 'complete' | 'compromised', missionId: string): void;
  schedule(now: number): void;        // the engine's clock
  stats(): MusicStats;
  onCaption?: (text: string) => void;
  dispose(): void;
}
export const FOLK_CAPTION, MUSIC_BUS_SHARE = 0.5, SCORE_TRIM_DB = -7;
```

**For foley:**
- The music still goes into `musicBus` only.
- The stings no longer reach the effects' voices while the music is on.
- Send the music to the hall at about −14 dB against its dry level; the bands in the scene can take −10 dB.

## Measured

The full table is in `docs/sound/music.md`.

| Measure | Result |
| --- | --- |
| Own loudness, with the short room | −21.9 to −25 LUFS |
| Trouble rungs 1/2/3 | about −29.4 / −29.1 / −27.0 LUFS |
| True peak | −5 to −14 dBTP |
| 2–5 kHz share | 0.3 to 2.5 %; the balalaikas 7.7 % |
| Slope above 500 Hz | −5.7 to −10.9 dB an octave (with brushes about −6; without them it falls faster: m3, m4, m5 and m8 at about −10) |
| Tune notes a second | 0.5 to 1.7; the bands in the scene more |

In the browser (`tools/measure-sound.cjs`), the music's RMS is −36.7 to −43.3 dBFS. The objective is −26.0 and the delivery −24.3.

**Compute:**
- The longest piece of work on the main thread is 1.1 ms.
- The longest bar in the worker is 93 ms (the first, with a cold cache; 11 to 31 ms warm).
- No bar was late.
- Nothing is computed before the first gesture.

**Memory:** at most 21.6 MB at once, against a budget of 24 MB. This was the worker's 6 MB note cache, the bars in flight and the three in-play stings kept ready. The first run showed 27 MB. I brought it down by rendering the end stings only when they are asked for and by cutting each bar's silent tail.

## How it was verified

- `npm run typecheck`, and ESLint on everything I touched: clean.
- `npm run build`: the worker is bundled.
- `tests/gull/music.test.ts`: 11 tests, 10 s. `sound.test.ts`, `story.test.ts` and `text.test.ts` pass, 55 tests in all with `music.test.ts`, after merging `main` at 55f2fab.
- The `sound` e2e suite: 14 of 14, run twice (the second time after the memory fix).
- `tools/measure-sound.cjs`: every sound clean.
- `tools/music/audition.sh`: about 70 s.
- I did not run the full `npm test`. My changes are inside the sound's files, and `music.test.ts` is light, so it is not in the heavy list.

## Brief items

All five items are built:
1. the instruments and the player;
2. the score;
3. the punctuation;
4. the board and the checks;
5. the audition and the documentation.

**Not built or not done:**
- Stings are aligned to the beat but not timed into the trouble figure's bar.
- The bands are panned, not placed in space.
- There is one tune per file.
- I have not looked at the player's rest-of-the-game behaviour in the full game (only on the board, in unit tests and in the e2e suite). A file's opening, the ladder's figure and the end sheets should be heard in a real run.
- I may have broken the one-browser rule once: early on, `measure-sound` started while the wait loop's last reading was not clear. Every later run waited for seven clear readings.

## Decisions

D148 palette and style, D149 how much music, and D150 level and film: all in `reports/backlog.md`.
