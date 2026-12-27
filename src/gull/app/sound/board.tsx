/**
 * The sound board (`?soundboard`): every sound in the game, playable on its own, with none of the town loaded. For
 * the owner to listen through, and for tools/measure-sound.cjs and tests/e2e/sound.e2e.cjs (window.__sound).
 */
import { StrictMode, useEffect, useRef, useState } from 'react';
import type { Root } from 'react-dom/client';
import { bedsFor, type SceneState } from '../../game/soundscape';
import { GameAudio } from '../audio';
import { measureAll, type Measured } from './measure';
import { LADDER, LOOPS, RECIPES, type Group } from './recipes';
import { TRACKS } from './score';
import { STING_NAMES, type StingName } from './music/cues';
import './board.css';

const GROUPS: [Group, string][] = [
  ['gull', 'The gull'],
  ['people', 'People'],
  ['mission', 'Orders'],
  ['alert', 'The alert ladder'],
  ['world', 'The world'],
  ['file3', 'File 3: the Boat Float'],
  ['file4', 'File 4: S-197'],
  ['file5', 'File 5: the floating bridge and the 07.05'],
  ['file6', 'File 6: the gale and the last ferry'],
  ['music', 'Stings'],
];

const TRACK_LABEL: Record<string, string> = {
  title: 'Title',
  m1: 'File 1, morning on the quay',
  m2: 'File 2, the parade',
  m3: 'File 3, noon on the mud',
  m4: 'File 4, a submarine at night',
  m5: 'File 5, dawn in the mist',
  m6: 'File 6, the gale',
  m7: 'File 7, the Range',
  m8: 'File 8, the archive',
  m9: 'File 9, a periscope at dusk',
  m9out: 'File 9, outward bound',
  folk: 'The bandstand: balalaikas',
  free: 'Free flight',
  results: 'The review',
  results_lost: 'The review, compromised',
  epilogue: 'Epilogue',
};

/** The score's stings, and the recipe the game asks for that each answers. */
const STING_RECIPE: Record<StingName, string> = { objective: 'objective', deliver: 'deliver', medal: 'medal', complete: 'sting_complete', lost: 'sting_lost' };
const STING_LABEL: Record<StingName, string> = { objective: 'an order done', deliver: 'a delivery', medal: 'an award', complete: 'a file done', lost: 'a file lost' };

const WEATHER = ['bed_wind', 'bed_gale', 'bed_rigging'];

function Board({ audio }: { audio: GameAudio }) {
  const [beds, setBeds] = useState<Set<string>>(new Set());
  const [track, setTrack] = useState('');
  const [tension, setTension] = useState(0);
  const [wind, setWind] = useState(12);
  const [weather, setWeather] = useState(false);
  const [stats, setStats] = useState(audio.stats());
  const [rows, setRows] = useState<Measured[] | undefined>();
  const [busy, setBusy] = useState(false);
  const ladder = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const id = setInterval(() => setStats(audio.stats()), 500);
    return () => clearInterval(id);
  }, [audio]);

  // The weather: the soundscape's own wind beds for a gull 10 m over the river, at the wind on the slider.
  useEffect(() => {
    if (!weather) {
      audio.setScene([]);
      return;
    }
    const s: SceneState = { file: 'free', airborne: false, airSpeed: 0, diving: false, height: 10, windKn: wind, waterNear: 0.6, indoors: 'no', mist: 0, dark: 0, alert: 0, walkers: 0, over: false, sources: [] };
    audio.setScene(bedsFor(s).filter((b) => WEATHER.includes(b.name) || b.name === 'bed_water'));
  }, [audio, weather, wind]);

  const play = (name: string) => {
    audio.unlock();
    audio.play(name);
  };
  const toggleBed = (name: string) => {
    audio.unlock();
    const next = new Set(beds);
    if (next.has(name)) next.delete(name);
    else next.add(name);
    audio.loop(name, next.has(name), 0, 0.5);
    setBeds(next);
  };
  const toggleTrack = (name: string) => {
    audio.unlock();
    const on = track !== name;
    audio.music(on ? name : '');
    setTrack(on ? name : '');
  };
  const playLadder = () => {
    audio.unlock();
    for (const t of ladder.current) clearTimeout(t);
    ladder.current = LADDER.map((n, i) => setTimeout(() => audio.play(n, undefined, -4), i * 1500));
  };
  const measure = async () => {
    setBusy(true);
    try {
      setRows((await measureAll()).rows);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="sb">
      <header className="sb-head">
        <h1>Section G: sound board</h1>
        <p>
          Every sound in the game, made in code. Press a button to hear it. Beds and music run until pressed again. Nothing here is loaded from a file, and
          the town is not loaded at all.
        </p>
        <p className="sb-stats" aria-live="off">
          Sounding: {stats.voices} one-shots, {stats.beds} beds; {stats.nodes} audio nodes in use (most at once: {stats.peakNodes}). Baked: {stats.baked} ({(stats.bytes / 1e6).toFixed(1)} MB),{' '}
          {stats.waiting} waiting; longest bake {stats.longestBakeMs.toFixed(0)} ms, longest on the main thread {stats.longestMainMs.toFixed(1)} ms. Hall: {stats.room}.
        </p>
        <p className="sb-stats" aria-live="off" data-music-now>
          Music: {stats.music.playing.length ? stats.music.playing.join('; ') : 'silent'}. Held {(stats.music.bytes / 1048576).toFixed(1)} MB (most{' '}
          {(stats.music.peakBytes / 1048576).toFixed(1)} MB); longest bar {stats.music.longestBarMs.toFixed(0)} ms in the worker, longest slice here{' '}
          {stats.music.longestSliceMs.toFixed(1)} ms; {stats.music.late} bars late.
        </p>
      </header>

      <section aria-labelledby="sb-ladder">
        <h2 id="sb-ladder">The alert ladder, in order</h2>
        <p>Up is a handbell, two bells and a rattle, the alarm bell and a drum, then the alarm bell and the klaxon. Down is wood blocks, falling, and at calm a shuffle of paper.</p>
        <button type="button" onClick={playLadder}>
          Play the ladder: up to the top, then down to calm
        </button>
      </section>

      <section aria-labelledby="sb-weather">
        <h2 id="sb-weather">Weather</h2>
        <label className="sb-check">
          <input type="checkbox" checked={weather} onChange={(e) => {
              audio.unlock();
              setWeather(e.target.checked);
            }} /> Wind over the river
        </label>
        <label className="sb-range">
          Wind {Math.round(wind)} knots{' '}
          <input type="range" min={0} max={40} step={1} value={wind} aria-valuetext={`${Math.round(wind)} knots`} onChange={(e) => setWind(+e.target.value)} />
        </label>
      </section>

      <section aria-labelledby="sb-hall">
        <h2 id="sb-hall">The hall</h2>
        <p>Where the sounds are heard: one-shots and beds go into it, more of them the further off they are.</p>
        <div className="sb-grid">
          {(['open', 'street', 'hull', 'stone'] as const).map((r) => (
            <button key={r} type="button" aria-pressed={stats.room === r} data-room={r} onClick={() => {
                audio.unlock();
                audio.setRoom(r);
                setStats(audio.stats());
              }}>
              {{ open: 'The open harbour', street: 'A street', hull: 'Below decks', stone: 'A stone casemate' }[r]}
            </button>
          ))}
        </div>
      </section>

      <section aria-labelledby="sb-music">
        <h2 id="sb-music">Music</h2>
        <div className="sb-grid">
          {Object.keys(TRACKS).map((n) => (
            <button key={n} type="button" aria-pressed={track === n} data-track={n} onClick={() => toggleTrack(n)}>
              {TRACK_LABEL[n] ?? n}
            </button>
          ))}
        </div>
        <label className="sb-range">
          Tension (the alert rung) {tension}{' '}
          <input
            type="range"
            min={0}
            max={3}
            step={1}
            value={tension}
            aria-valuetext={['calm', 'suspicious', 'searching', 'alarmed'][tension]}
            onChange={(e) => {
              setTension(+e.target.value);
              audio.setTension(+e.target.value);
            }}
          />
        </label>
        <p>
          A file’s music plays its tune once and then keeps quiet; with the tension up its trouble comes in on the next bar line, and when it falls to calm
          the trouble resolves. The stings are in the key of the file chosen (the title’s when none is).
        </p>
        <div className="sb-grid">
          {STING_NAMES.map((n) => (
            <button
              key={n}
              type="button"
              data-sting={n}
              onClick={() => {
                audio.unlock();
                audio.setFile(track && TRACKS[track] ? track : '');
                audio.play(STING_RECIPE[n]);
              }}
            >
              Sting: {STING_LABEL[n]}
            </button>
          ))}
        </div>
      </section>

      <section aria-labelledby="sb-beds">
        <h2 id="sb-beds">Beds (loops)</h2>
        <div className="sb-grid">
          {Object.entries(LOOPS).map(([n, r]) => (
            <button key={n} type="button" aria-pressed={beds.has(n)} data-bed={n} title={r.note} onClick={() => toggleBed(n)}>
              <b>{n}</b>
              <span>{r.note}</span>
            </button>
          ))}
        </div>
      </section>

      {GROUPS.map(([g, label]) => (
        <section key={g} aria-labelledby={`sb-${g}`}>
          <h2 id={`sb-${g}`}>{label}</h2>
          <div className="sb-grid">
            {Object.entries(RECIPES)
              .filter(([, r]) => r.group === g)
              .map(([n, r]) => (
                <button key={n} type="button" data-sound={n} title={r.note} onClick={() => play(n)}>
                  <b>{n}</b>
                  <span>{r.note}</span>
                </button>
              ))}
          </div>
        </section>
      ))}

      <section aria-labelledby="sb-measure">
        <h2 id="sb-measure">Levels</h2>
        <p>Measures every sound: each effect's takes as baked, each bed as the engine plays it, the music, and the worst case through the master chain. Peak and RMS in dBFS, loudness in LUFS, and how long it sounds. A peak above −1 dBFS fails.</p>
        <button type="button" onClick={() => void measure()} disabled={busy}>
          {busy ? 'Measuring…' : 'Measure every sound'}
        </button>
        {rows && (
          <table className="sb-table">
            <thead>
              <tr>
                <th scope="col">Sound</th>
                <th scope="col">Peak</th>
                <th scope="col">RMS</th>
                <th scope="col">LUFS</th>
                <th scope="col">Sounds for</th>
                <th scope="col">Verdict</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.kind + r.name}>
                  <td>{r.name}</td>
                  <td>{r.peakDb.toFixed(1)}</td>
                  <td>{r.rmsDb.toFixed(1)}</td>
                  <td>{r.lufs === undefined ? '' : r.lufs.toFixed(1)}</td>
                  <td>{r.dur.toFixed(2)} s</td>
                  <td>{r.fail ?? 'ok'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}

declare global {
  interface Window {
    __sound?: { audio: GameAudio; measure: typeof measureAll; /** (soundstage) The stage's bench (tools/measure-stage.cjs). */ bench: () => Promise<typeof import('./stage/bench')>; oneShots: string[]; beds: string[]; tracks: string[] };
  }
}

/** Render the board into the page's root. */
export function mountBoard(root: Root): void {
  document.title = 'Gull Britannia: sound board';
  document.documentElement.classList.add('sb-page');
  const audio = new GameAudio();
  audio.setVolumes(0.8, 0.6, 0.9);
  window.__sound = { audio, measure: measureAll, bench: () => import('./stage/bench'), oneShots: Object.keys(RECIPES), beds: Object.keys(LOOPS), tracks: Object.keys(TRACKS) };
  root.render(
    <StrictMode>
      <Board audio={audio} />
    </StrictMode>,
  );
}
