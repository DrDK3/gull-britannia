/**
 * (soundstage) A moment of play for each state of the mix, made by hand, so that every state can be rendered and
 * measured the same way before and after a change (bench.ts, tools/measure-stage.cjs). Plain data.
 */
import type { SceneState, Source } from '../../../game/soundscape';
import type { JetFrom } from '../../../game/jets';
import type { V3 } from '../../../game/world';
import type { MixState } from './states';

export interface Shot {
  t: number;
  name: string;
  at?: V3;
  gainDb?: number;
}

export interface StageScene {
  /** The mix's states, each from its second on. */
  mix: [number, MixState][];
  note: string;
  secs: number;
  state?: SceneState;
  me: V3;
  yaw: number;
  shots: Shot[];
  /** A cue of the score at a rung, as the music's bus has it. */
  music?: { cue: string; rung: number };
  jets?: { shape: string; from: JetFrom };
}

const src = (kind: string, id: string, e: number, n: number, h: number, speed = 0, data: Record<string, unknown> = {}): Source => ({ kind, id, pos: { e, n, h }, speed, visible: true, data });

export const STILL: SceneState = { file: 'free', airborne: false, airSpeed: 0, diving: false, height: 3, windKn: 8, waterNear: 0, shore: 0, people: 0, built: 0, trees: 0, clear: 0, indoors: 'no', mist: 0, dark: 0, alert: 0, walkers: 0, over: false, sources: [] };
const ME: V3 = { e: 0, n: 0, h: 4 };
const flaps = (from: number, to: number): Shot[] => {
  const out: Shot[] = [];
  for (let t = from; t < to; t += 6.5) for (let i = 0; i < 5; i++) out.push({ t: t + i * 0.32, name: 'flap', gainDb: -8 });
  return out;
};
const steps = (name: string, from: number, to: number): Shot[] => {
  const out: Shot[] = [];
  for (let t = from; t < to; t += 5.3) for (let i = 0; i < 4; i++) out.push({ t: t + i * 0.27, name, gainDb: -10 });
  return out;
};
const QUAY: SceneState = { ...STILL, height: 4, windKn: 6, waterNear: 0.4, shore: 0.8, quay: 0.9, people: 40, built: 0.4, sources: [src('moorings', 'moorings', 25, 5, 1, 0, { boats: 9 }), src('road', 'car', -14, 12, 4.6, 8)] };

export const STAGE_SCENES: Record<string, StageScene> = {
  title: { mix: [[0, 'title']], note: 'The title: the theme and nothing else.', secs: 16, me: ME, yaw: 0, shots: [], music: { cue: 'title', rung: 0 } },
  briefing: { mix: [[0, 'briefing']], note: 'A file’s papers, the title’s music under them.', secs: 16, me: ME, yaw: 0, shots: [{ t: 3, name: 'orderstamp', gainDb: -2 }], music: { cue: 'title', rung: 0 } },
  calm: { mix: [[0, 'calm']], note: 'Over the river at 40 m in a breeze, the file’s music playing.', secs: 20, me: { ...ME, h: 40 }, yaw: 0, state: { ...STILL, airborne: true, airSpeed: 12, height: 40, clear: 40, windKn: 14, waterNear: 1 }, shots: [...flaps(1, 18), { t: 9, name: 'squawk', gainDb: -2 }], music: { cue: 'm1', rung: 0 } },
  street: { mix: [[0, 'street']], note: 'On foot in a street at midday: a dozen people, a car.', secs: 20, me: ME, yaw: 0, state: { ...STILL, height: 5, windKn: 5, people: 13, built: 0.8, trees: 0.05, sources: [src('road', 'car', -14, 12, 4.6, 8)] }, shots: steps('step_quay', 1, 18), music: { cue: 'm1', rung: 0 } },
  afloat: { mix: [[0, 'afloat']], note: 'Afloat among the moorings in a breeze.', secs: 20, me: { ...ME, h: 0.3 }, yaw: 0, state: { ...STILL, height: 0.3, windKn: 12, waterNear: 1, shore: 0.05, sources: [src('moorings', 'moorings', 20, 10, 1, 0, { boats: 9 })] }, shots: steps('paddle', 1, 18) },
  inside: { mix: [[0, 'inside']], note: 'Below decks in S-197, a sailor about.', secs: 20, me: { ...ME, h: 1 }, yaw: 0, state: { ...STILL, file: 'm4', height: 1, windKn: 10, waterNear: 0.6, indoors: 'steel', dark: 1, walkers: 1, sources: [src('submarine', 's197', 6, 0, 1)] }, shots: [...steps('step_steel', 1, 18), { t: 10, name: 'huh', at: { e: 4, n: 3, h: 1 } }] },
  carrying: { mix: [[0, 'carrying']], note: 'Over the roofs with what an order wants in the beak.', secs: 20, me: { ...ME, h: 25 }, yaw: 0, state: { ...STILL, airborne: true, airSpeed: 11, height: 25, clear: 14, windKn: 9, waterNear: 0.2, people: 14, built: 0.8 }, shots: [...flaps(2, 14), { t: 1, name: 'grab', gainDb: 0 }, { t: 15, name: 'deliver', gainDb: 0 }], music: { cue: 'm1', rung: 0 } },
  watched1: { mix: [[0, 'watched1']], note: 'On the Embankment, a man suspicious.', secs: 20, me: ME, yaw: 0, state: { ...QUAY, alert: 1, walkers: 1 }, shots: [{ t: 6, name: 'rung_up_1', gainDb: -4 }, { t: 6.2, name: 'huh', at: { e: 6, n: 8, h: 4 } }], music: { cue: 'm1', rung: 1 } },
  watched2: { mix: [[0, 'watched2']], note: 'The same, searching.', secs: 20, me: ME, yaw: 0, state: { ...QUAY, alert: 2, walkers: 2 }, shots: [{ t: 6, name: 'rung_up_2', gainDb: -4 }, { t: 9, name: 'whistle', at: { e: 20, n: 20, h: 4 } }], music: { cue: 'm1', rung: 2 } },
  watched3: { mix: [[0, 'watched3']], note: 'The same, alarmed.', secs: 20, me: ME, yaw: 0, state: { ...QUAY, alert: 3, walkers: 3 }, shots: [{ t: 6, name: 'rung_up_3', gainDb: -4 }, { t: 8, name: 'whistle', at: { e: 12, n: 14, h: 4 } }, { t: 12, name: 'oi', at: { e: 8, n: 5, h: 4 } }], music: { cue: 'm1', rung: 3 } },
  seen: { mix: [[0, 'watched1'], [5, 'seen'], [5.9, 'watched3']], note: 'The moment of being seen: the klaxon, a shout and a whistle at once.', secs: 14, me: ME, yaw: 0, state: { ...QUAY, alert: 3, walkers: 3 }, shots: [{ t: 5, name: 'rung_up_3', gainDb: -4 }, { t: 5, name: 'alert', gainDb: -4 }, { t: 5.1, name: 'oi', at: { e: 5, n: 4, h: 4 } }, { t: 5.4, name: 'whistle', at: { e: 9, n: 8, h: 4 } }], music: { cue: 'm1', rung: 3 } },
  warning: { mix: [[0, 'calm'], [4, 'warning']], note: 'The missiles’ test: the siren over the Embankment.', secs: 20, me: ME, yaw: 0, state: { ...QUAY }, shots: [{ t: 5, name: 'sam_siren', at: { e: 150, n: 260, h: 60 } }, { t: 10, name: 'sam_klaxon', at: { e: 150, n: 260, h: 60 } }], music: { cue: 'm1', rung: 0 } },
  pass: { mix: [[0, 'warning']], note: 'Five jets over the Embankment.', secs: 40, me: { e: -262, n: 420, h: 5.5 }, yaw: Math.PI / 2, state: { ...QUAY, sources: [] }, shots: [], jets: { shape: 'vic of five', from: 'river' }, music: { cue: 'm1', rung: 0 } },
  gun: { mix: [[0, 'warning'], [5, 'pass'], [6.5, 'calm']], note: 'The tank fires sixty metres off.', secs: 14, me: ME, yaw: 0, state: { ...QUAY }, shots: [{ t: 5, name: 'tank_gun', at: { e: 40, n: 45, h: 5 } }] },
  end: { mix: [[0, 'end']], note: 'An end sheet: a file done, and the review’s music.', secs: 20, me: ME, yaw: 0, shots: [{ t: 4, name: 'medal', gainDb: -4 }], music: { cue: 'results', rung: 0 } },
  paused: { mix: [[0, 'paused']], note: 'The pause menu: the music alone, low.', secs: 16, me: ME, yaw: 0, shots: [], music: { cue: 'm1', rung: 0 } },
};

/** The loudest a place can be with everything at once: what a cue must still be heard over. */
export const GALE: SceneState = { ...STILL, file: 'm6', airborne: true, airSpeed: 24, diving: true, height: 6, windKn: 34, waterNear: 0.8, dark: 1, alert: 3, walkers: 3, sources: ['submarine', 'launch', 'searchlight', 'boom', 'dmu'].map((k, i) => src(k, k, 10 + 6 * i, 8 - 9 * i, 2, 1, { on: true, under_way: true })) };
/** What must be heard in any state: the mission's cues, the ladder, a guard's shout, the siren. */
export const MUST_HEAR: readonly { name: string; gainDb: number }[] = [
  { name: 'objective', gainDb: 0 },
  { name: 'tag', gainDb: 0 },
  { name: 'deliver', gainDb: 0 },
  { name: 'rung_up_1', gainDb: -4 },
  { name: 'rung_up_2', gainDb: -4 },
  { name: 'alert', gainDb: -4 },
  // (earshot) A man about to turn: what a player times a snatch by. At the level a guard gives it (guard.ts).
  { name: 'tell', gainDb: -8 },
  { name: 'whistle', gainDb: 0 },
  { name: 'oi', gainDb: 0 },
  { name: 'sam_siren', gainDb: 0 },
];
