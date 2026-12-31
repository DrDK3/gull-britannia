/**
 * A finger that can fly (review 11, C-1): the glass's own rules, pure, so that they are tested without a finger. The
 * picture is played on its side: the left thumb's stick turns the view (touchStick, at the pad's rate), and the right
 * has five buttons, Pause among them (glassButtons, the one place that says which button is where, now):
 *
 *   Flap    always, in the corner.
 *   Land    in the air; on its feet the same place is Scout. (Never Go there: a thumb still holding Land as the gull
 *           comes down, and pressing again, would walk it off the perch.)
 *   Go      {forward}: faster in the air, a walk on its feet, a paddle afloat. It comes with the file's own lesson, and
 *           in the air it gives its place to Scout while the prompt asks for a closer look.
 *           Rolled from Go on to Flap, the thumb has them both (ROLL_MS): up a stair, or up the hill into a gale.
 *   Beak    what the prompt names: Beak, Eat, Drop, Signal or Call. With nothing asked it is Drop on the wing and the
 *           Wing's Signal (or a Call) on its feet, once the player has been told of them; dashed otherwise.
 *
 * Not on the glass: the brake (Land brakes), the dive (look down with Go held), walking backwards, and what is not
 * flying (the orders, the log, the camera, the sound), which is behind Pause.
 *
 * To put another action on the glass: name it in GLASS, give it a label in TOUCH_LABELS (input.ts) and a place in
 * glassButtons. Its lessons and lines then come back by themselves: whatever names an action that is not on the glass is
 * reworded or left out here (glassWords) and by the coach (Coach.can).
 */
import { actionsIn, isAction, type ActionId } from '../game/actions';
import { shapeAxis } from './input';

/** What a thumb can do. */
export const GLASS: ReadonlySet<ActionId> = new Set<ActionId>(['look', 'flap', 'land', 'scout', 'forward', 'interact', 'eat', 'poop', 'signal', 'call', 'pause', 'accept', 'cancel', 'smooth']);

/**
 * The files a thumb can finish, in either sitting (measured: the stranger with these buttons on twenty starts of each,
 * tests/gull/touchFiles*.test.ts). A new file is not offered to a thumb until it is flown there and named here.
 */
export const GLASS_FILES: ReadonlySet<string> = new Set(['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'free', 'q1']);

/**
 * One thumb cannot hold two buttons, and a keyboard's player holds {forward} and {flap} together whenever there is a
 * climb ahead: File 6's gale blew one thumb in ten back down the same hill until the file was lost. So Flap pressed
 * within this of letting go of Go (ms) keeps Go with it, until Flap is let go.
 */
export const ROLL_MS = 350;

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
  id: 'interact' | 'eat' | 'poop' | 'signal' | 'call';
  /** The prompt's verb for it, a word or two: "Snatch", "Deliver", "Set down". Empty when it is idle. */
  does: string;
  live: boolean;
}

const VERBS: readonly ContextButton['id'][] = ['interact', 'eat', 'poop', 'signal', 'call'];

/**
 * What the prompt gives the context button to do: the first of take (or deliver, or set down), eat, drop, signal
 * and call that it names.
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
  // "{interact}: the gun again." is not a thing to take: a bare Beak will do.
  const does = id === 'interact' ? verb || (/^\s*[:.]/.test(after) ? '' : 'Take') : '';
  return { id, does: does.charAt(0).toUpperCase() + does.slice(1), live: true };
}

/** What the glass is told of the moment: how the gull stands, what the screen says, and what the player has been told. */
export interface GlassMoment {
  stance: 'air' | 'feet' | 'afloat';
  /** The prompt as the glass words it. */
  prompt: string | undefined;
  /** Every action a prompt or a line of this file has named so far. */
  named: ReadonlySet<ActionId>;
  /** The lessons are over, or were never given: the buttons File 1 teaches are known. */
  schooled: boolean;
  /** How long since the prompt last gave the context button something to do (s). */
  since: number;
}

export interface GlassButtons {
  /** The place beside Flap. */
  low: 'land' | 'scout';
  /** The place over it, and what Go would do; undefined until it has been taught. */
  high: { id: 'forward' | 'scout'; does: string } | undefined;
  /** The place over Flap. `rest`: nothing is asked for, and it is what it is between times. */
  act: ContextButton & { rest?: boolean };
}

/** The context button does not become Drop the instant "Snatch" goes from the screen: a thumb may be on its way down (s). */
export const ACT_REST_S = 0.7;

/** Whether the buttons File 1 teaches are known: after its own lessons, and in every other file from the start. */
export const schooled = (m: { id: string; inLessons(): boolean }): boolean => m.id !== 'm1' || !m.inLessons();

/** Which buttons are on the glass now, besides Flap and Pause, which always are. */
export function glassButtons(m: GlassMoment): GlassButtons {
  const asks = (id: ActionId) => !!m.prompt?.includes(`{${id}}`);
  const air = m.stance === 'air';
  const low = air || asks('land') ? 'land' : 'scout';
  const look = low === 'land' && asks('scout') && !asks('forward');
  const go = m.schooled || m.named.has('forward');
  const does = air ? 'faster' : m.stance === 'feet' ? 'walk' : 'paddle';
  const high: GlassButtons['high'] = look ? { id: 'scout', does: '' } : go ? { id: 'forward', does } : undefined;
  const asked = contextButton(m.prompt);
  if (asked.live || m.since < ACT_REST_S) return { low, high, act: asked };
  const rest: ContextButton['id'] | undefined = air ? (m.schooled || m.named.has('poop') ? 'poop' : undefined) : m.named.has('signal') ? 'signal' : m.named.has('call') ? 'call' : undefined;
  return { low, high, act: rest ? { id: rest, does: '', live: true, rest: true } : asked };
}

/**
 * Lines the glass says in its own way, where leaving out the sentence that names a missing action would leave out the
 * use of it as well. Each is held to its source by tests/gull/touch.test.ts.
 */
const REWORDED: readonly [RegExp, string][] = [
  // Lunch in the beak: one button, and it eats.
  [/^(\{eat\} Eat .+?)\s+\{interact\} Set down\s+\(or stash it at the nest\)$/, '$1 (or stash it at the nest)'],
  [/^Steady\. Brake with \{back\} before you touch down, or hold \{land\} and let the wings do the work\.$/, 'Steady. Hold {land} before you touch down and let the wings do the work.'],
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
