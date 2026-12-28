/**
 * (glass) The literal stranger with a telephone's glass in its hands: the buttons that are there and no others
 * (`glassButtons`, src/gull/app/touch.ts, told what the controller tells it), the words the glass says, the stick's rate
 * of turn, and one right thumb. That thumb is on one button at a time, takes THUMB_MOVE_S from one to the next, and
 * lets go of what it holds to press Beak; rolled from Go to Flap it has both: a keyboard's player holds two keys at once a tenth of a file or more.
 */
import { PAD_LOOK_RATE } from '../../src/gull/app/input';
import { GLASS, contextButton, glassButtons, glassWords, schooled, type GlassButtons } from '../../src/gull/app/touch';
import { ACTION_IDS, actionsIn, type ActionId } from '../../src/gull/game/actions';
import { tokenise } from '../../src/gull/game/coach';
import { Mode } from '../../src/gull/game/gull';
import type { Mission } from '../../src/gull/game/mission';
import { Stranger, layFile } from './stranger';

/** From one button to the next (s). */
export const THUMB_MOVE_S = 0.15;

export interface ThumbRun {
  m: Mission;
  s: Stranger;
  /** Actions the words asked for that the glass has not got. */
  asked: Set<string>;
  /** Presses the stranger wanted when no such button was on the glass, and the prompt asked for it, by that prompt. */
  missing: Map<string, number>;
  /** Presses made, by action. */
  presses: Partial<Record<ActionId, number>>;
  buttons: () => GlassButtons;
}

/** Every action a line names that the glass has no button for. */
export const lacks = (text: string): ActionId[] => actionsIn(text).filter((id) => !GLASS.has(id));

/**
 * One right thumb between the player and the game: whatever is asked of `m` from here on goes through the buttons
 * `there` says are on the glass, one at a time; what the glass has no button for (the brake, the dive) goes nowhere.
 */
export function glove(m: Mission, there: (a: ActionId) => boolean, presses: ThumbRun['presses'] = {}): void {
  let held: ActionId | undefined;
  let freeAt = 0;
  /** Rolled from Go on to Flap: both (ROLL_MS; the thumb is quicker than that). */
  let both = false;
  const count = (a: ActionId) => void (presses[a] = (presses[a] ?? 0) + 1);
  const { press, interact, eat, signal, step } = m;
  let within = false;
  const tap = (a: ActionId, go: () => void) => {
    if (within) return go();
    if (!there(a)) return;
    count(a);
    held = undefined;
    freeAt = m.elapsed + THUMB_MOVE_S;
    within = true;
    go();
    within = false;
  };
  m.interact = () => tap('interact', () => interact.call(m));
  m.eat = () => tap('eat', () => eat.call(m));
  m.signal = () => tap('signal', () => signal.call(m));
  m.press = (k) => tap(k, () => press.call(m, k));
  m.step = (dt, c, poop) => {
    const want: ActionId | undefined = poop ? 'poop' : c.flap ? 'flap' : c.land ? 'land' : c.scout ? 'scout' : c.forward ? 'forward' : undefined;
    if (held !== 'flap') both = held === 'forward' && want === 'flap' ? true : both && want === 'flap';
    else if (want !== 'flap') both = false;
    if (held && held !== want) {
      held = undefined;
      freeAt = m.elapsed + THUMB_MOVE_S;
    }
    // (A drop is asked for once: the stranger has had its reaction's time already.)
    if (want && !held && (m.elapsed >= freeAt || want === 'poop') && there(want)) {
      held = want;
      count(want);
    }
    const d = { ...c } as unknown as Record<string, unknown>;
    for (const k of ACTION_IDS) if (d[k] === true) d[k] = false;
    if (held && held !== 'poop') d[held] = true;
    if (held === 'flap' && both) d.forward = true;
    within = true;
    try {
      return step.call(m, dt, d as unknown as typeof c, held === 'poop');
    } finally {
      within = false;
    }
  };
}

export function layThumb(id: string, o: { seed: number; sitting?: 1 | 2 }): ThumbRun {
  const { m } = layFile(id, o);
  const s = new Stranger(m);
  s.turn = { yaw: PAD_LOOK_RATE, pitch: PAD_LOOK_RATE * 0.7 };
  s.coach.can = (a) => GLASS.has(a);
  const prompt = s.coach.prompt.bind(s.coach);
  const asked = new Set<string>();
  const missing = new Map<string, number>();
  const presses: ThumbRun['presses'] = {};
  const named = new Set<ActionId>();
  s.coach.prompt = () => {
    const p = prompt();
    if (!p) return undefined;
    const text = glassWords(tokenise(p.text));
    for (const a of lacks(text)) asked.add(`${a}: ${text}`);
    return text ? { ...p, text, actions: actionsIn(text) } : undefined;
  };

  let actAt = -Infinity;
  let heard = 0;
  const buttons = (): GlassButtons => {
    const text = s.coach.prompt()?.text;
    for (const a of actionsIn(text ?? '')) named.add(a);
    for (; heard < s.said.length; heard++) if (s.said[heard]!.type === 'radio') for (const a of actionsIn(glassWords(s.said[heard]!.text))) named.add(a);
    if (contextButton(text).live) actAt = m.elapsed;
    const mode = m.gull.mode;
    return glassButtons({ stance: mode === Mode.Ground ? 'feet' : mode === Mode.Water ? 'afloat' : 'air', prompt: text, named, schooled: schooled(m), since: m.elapsed - actAt });
  };
  const there = (a: ActionId): boolean => {
    const b = buttons();
    if (a === 'flap' || a === b.low || a === b.high?.id || (a === b.act.id && b.act.live)) return true;
    // (It holds {forward} whenever it is slow, asked or not: only what the screen asks for is a button missed.)
    const text = s.coach.prompt()?.text ?? '';
    if (!text.includes(`{${a}}`)) return false;
    const k = `${a}: ${text}`;
    missing.set(k, (missing.get(k) ?? 0) + 1);
    return false;
  };

  glove(m, there, presses);
  return { m, s, asked, missing, presses, buttons };
}

export interface ThumbResult {
  seed: number;
  outcome: string;
  /** The file's clock when it ended (s). */
  t: number;
  tail: number;
  asked: string[];
  missing: [string, number][];
  presses: ThumbRun['presses'];
  tumbles: number;
}

/** File `id` by thumb on one seed, to its end or to `cap` seconds. */
export function flyByThumb(id: string, seed: number, cap: number, sitting?: 1 | 2): ThumbResult {
  const r = layThumb(id, { seed, sitting });
  const { m, s } = r;
  m.start();
  while (m.running && !m.finished && m.elapsed < cap) s.play(Math.min(cap, m.elapsed + 5));
  const outcome = m.finished || m.completed ? m.outcome : 'running';
  return { seed, outcome, t: +m.elapsed.toFixed(1), tail: +s.tail.toFixed(1), asked: [...r.asked], missing: [...r.missing], presses: r.presses, tumbles: m.stats.tumbles };
}
