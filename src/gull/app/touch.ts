/**
 * A finger that can fly (review 11, C-1): the glass's own rules, pure, so that they are tested without a finger. The
 * picture is played on its side: the left thumb's stick turns the view (touchStick, at the pad's rate), the right has
 * Flap, Land, Scout and one button that is whatever the prompt names (contextButton). File 1 and free flight need no
 * more; the other files want walking, dropping, signalling and calling, which the glass does not have.
 *
 * To put another action on the glass: name it in GLASS, give it a label in TOUCH_LABELS (input.ts) and a button in
 * ui/Thumbs.tsx (one line of HELD, or a verb the context button knows). Its lessons and lines then come back by
 * themselves: whatever names an action that is not on the glass is reworded or left out here (glassWords) and by the
 * coach (Coach.can).
 */
import { actionsIn, isAction, type ActionId } from '../game/actions';
import { shapeAxis } from './input';

/** What a thumb can do. */
export const GLASS: ReadonlySet<ActionId> = new Set<ActionId>(['look', 'flap', 'land', 'scout', 'interact', 'eat', 'pause', 'accept', 'cancel', 'smooth']);

/** The files a thumb can finish (measured: the stranger with these buttons, tests/gull/touch.test.ts). */
export const GLASS_FILES: ReadonlySet<string> = new Set(['m1', 'free']);

/** How far the thumb goes from the middle of its stick for a full turn (CSS px). */
export const STICK_R = 56;
/** The middle of the stick that turns nothing, as a share of its reach (the pad's own dead zone). */
export const STICK_DEAD = 0.15;

/**
 * The stick that appears under the left thumb: `dx`, `dy` from where the thumb came down, in CSS pixels (down is
 * positive, as the page has it). Returns a deflection (x to the right, y up, −1 to 1) shaped as a gamepad's stick is;
 * the controller turns the view by it at PAD_LOOK_RATE. Nothing here remembers a tap: no thumb, no turn.
 */
export function touchStick(dx: number, dy: number, r = STICK_R): { x: number; y: number } {
  const d = Math.hypot(dx, dy);
  const k = d > r ? 1 / d : 1 / r;
  return { x: shapeAxis(dx * k, STICK_DEAD), y: 0 - shapeAxis(dy * k, STICK_DEAD) };
}

/**
 * Where the stick's middle stands once the thumb has gone past its edge: it is drawn along behind, so that turning back
 * is felt at once and not after the whole way home.
 */
export function followStick(origin: { x: number; y: number }, at: { x: number; y: number }, r = STICK_R): { x: number; y: number } {
  const dx = at.x - origin.x;
  const dy = at.y - origin.y;
  const d = Math.hypot(dx, dy);
  if (d <= r) return origin;
  return { x: at.x - (dx / d) * r, y: at.y - (dy / d) * r };
}

/** The one button that changes: which action it is, what it would do (from the prompt's own words), and whether there is anything to do. */
export interface ContextButton {
  id: 'interact' | 'eat';
  /** The prompt's verb for it, a word or two: "Snatch", "Deliver", "Set down". Empty when it is idle. */
  does: string;
  live: boolean;
}

const VERBS: readonly ContextButton['id'][] = ['interact', 'eat'];

/**
 * What the prompt gives the context button to do: the first of take (or deliver, or set down) and eat that it names.
 * "Look closer" is not one of them: {scout} has a button of its own, which lights instead (ui/Thumbs.tsx), or there
 * would be two buttons of one name on the glass.
 */
export function contextButton(prompt: string | undefined): ContextButton {
  const id = actionsIn(prompt ?? '').find((a): a is ContextButton['id'] => (VERBS as readonly string[]).includes(a));
  if (!id) return { id: 'interact', does: '', live: false };
  // The verb is the word after the token: "{interact} Snatch the chip", "then {interact} to take the dispatch".
  const after = prompt!.slice(prompt!.indexOf(`{${id}}`) + id.length + 2);
  const word = /^\s+(?:to\s+)?([A-Za-z]+)(\s+down\b)?/.exec(after);
  const verb = word && !/^(for|on|until|and|or|then|now|twice)$/i.test(word[1]!) ? word[1]! + (word[2] ? ' down' : '') : '';
  const does = id === 'interact' ? verb || 'Take' : '';
  return { id, does: does.charAt(0).toUpperCase() + does.slice(1), live: true };
}

/**
 * Lines the glass says in its own way, where leaving out the sentence that names a missing action would leave out the
 * use of it as well. Each is held to its source by tests/gull/touch.test.ts.
 */
const REWORDED: readonly [RegExp, string][] = [
  // Beside where a delivery goes, on its feet: a thumb cannot walk, so it hops.
  [/^Hold \{forward\} to walk to (.+), then \{interact\}\.$/, 'Hold {flap} to take off, then {land} at $1.'],
  // Lunch in the beak: one button, and it eats.
  [/^(\{eat\} Eat .+?)\s+\{interact\} Set down\s+\(or stash it at the nest\)$/, '$1 (or stash it at the nest)'],
  [/^Steady\. Brake with \{back\} before you touch down, or hold \{land\} and let the wings do the work\.$/, 'Steady. Hold {land} before you touch down and let the wings do the work.'],
  [/^File 8 found: \{signal\} to open it now\. Or fly on: it keeps in the cabinet\.$/, 'File 8 found. Fly on: it keeps in the cabinet.'],
];

/**
 * A line as a thumb is told it: a sentence that names an action the glass does not have is left out (the whole line,
 * if that is all of it), unless it has words of its own above.
 */
export function glassWords(text: string, has: ReadonlySet<ActionId> = GLASS): string {
  const lacks = (s: string) => [...s.matchAll(/\{([a-zA-Z]+)\}/g)].some((m) => isAction(m[1]!) && !has.has(m[1]));
  if (!lacks(text) && !/^\{eat\}.*\{interact\}/.test(text)) return text;
  for (const [re, to] of REWORDED) if (re.test(text)) return text.replace(re, to);
  if (!lacks(text)) return text;
  return text
    .split(/(?<=[.?])\s+/)
    .filter((s) => !lacks(s))
    .join(' ');
}
