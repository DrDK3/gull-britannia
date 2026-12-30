/**
 * How the first steering lesson is said to somebody on a trackpad (review 11, C-7). The coach's words are the same for
 * every hand ("Steer with {look}"), and a hand that strokes a trackpad as it would to scroll, spins: the pointer's place
 * is a tiller (input.ts trackpadSteer), and nothing said so. The Ready card's line on it is here too, so that the two say
 * one thing.
 */
import type { InputProfile } from './input';

export const TRACKPAD_LESSON = 'Point to steer: further from the middle turns faster, until you bring it back.';
export const TRACKPAD_NUDGE = 'Point at the yellow marker, then come back to the middle to fly straight.';
/** What a finger and two do there is the bindings' defaults (left button, right button). */
export const TRACKPAD_NOTE = 'Trackpad: the further the pointer is from the middle, the faster you turn, until you bring it back. A tap drops; two fingers look closer.';
/** (shakedown) The Ready card with a pad in hand: it told a pad's player to click, and how the mouse and a trackpad steer. */
export const PAD_NOTE = '{look} steers. The rest is said as you need it. {pause} pauses.'; // (the lead) true of both styles of flight
/** The Ready card's one action, by what is in hand. */
export const goWords = (pad: boolean, refused: boolean): string => (refused ? 'Click again to fly' : pad ? 'Fly' : 'Click to fly');

/** The lesson's text for this way of flying; any other prompt as it is. */
export function steerWords(id: string, text: string, nudged: boolean, profile: InputProfile): string {
  if (profile !== 'trackpad' || id !== 'steer') return text;
  return nudged ? TRACKPAD_NUDGE : TRACKPAD_LESSON;
}
