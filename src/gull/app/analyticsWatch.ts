/**
 * The moments worth counting, read from the game's state as it changes, so that the game itself does not need to know
 * it is being counted: a file started, the first take-off, a file finished or abandoned, the pause menu's settings, and
 * a start that failed (no WebGL). Sends only through analytics.ts, which does nothing unless the owner switched it on.
 */
import { track as defaultTrack, type EventProps } from './analytics';
import type { GullGame } from './game';

type Track = (name: string, props?: EventProps) => void;

/** The facts the watcher reads: the game's state, and whether the gull is in the air. */
export interface Watched {
  state: GullGame['state'];
  mission?: { id: string; gull: { isAirborne(): boolean } };
}

/**
 * A watcher: call `look()` whenever the game publishes. Returns the function to call when the page is being left
 * (an operation in flight then counts as abandoned).
 */
export function makeWatcher(get: () => Watched, track: Track = defaultTrack) {
  let run: { mission: object; id: string } | undefined;
  let tookOff = false;
  let finished: unknown;
  let settings = false;
  let failed = false;
  const look = () => {
    const w = get();
    const s = w.state;
    const m = w.mission;
    // A file (or free flight) started: the first time control is taken in a newly built operation.
    if (s.screen === 'playing' && s.gate === 'flying' && m && m !== run?.mission) {
      run = { mission: m, id: m.id };
      track('file-started', { file: m.id });
    }
    // The first take-off of the visit, in whatever operation.
    if (!tookOff && run && m === run.mission && s.screen === 'playing' && m.gull.isAirborne()) {
      tookOff = true;
      track('first-take-off', { file: m.id });
    }
    if (s.screen === 'results' && s.results && s.results !== finished) {
      finished = s.results;
      const r = s.results;
      track('file-finished', { file: r.missionId, outcome: r.outcome, approach: r.approach?.id, grade: r.grade === '—' ? undefined : r.grade, seconds: Math.round(r.time) });
      run = undefined;
    }
    // Back to the title while an operation was under way, without finishing it.
    if (s.screen === 'title' && run) {
      track('file-abandoned', { file: run.id });
      run = undefined;
    }
    const inSettings = s.screen === 'playing' && s.gate === 'paused' && s.pauseTab === 'settings';
    if (inSettings && !settings) track('settings-opened', { file: 'pause' });
    settings = inSettings;
    if (s.screen === 'error' && !failed) {
      failed = true;
      track(/WebGL/.test(s.error ?? '') ? 'webgl-failed' : 'load-failed');
    }
  };
  const leaving = () => {
    if (run) track('file-abandoned', { file: run.id });
    run = undefined;
  };
  return { look, leaving };
}

/** Watch the game for as long as the page is open. */
export function watchGame(game: GullGame, track: Track = defaultTrack): void {
  const w = makeWatcher(() => ({ state: game.state, mission: game.mission }), track);
  game.subscribe(w.look);
  addEventListener('pagehide', w.leaving);
}
