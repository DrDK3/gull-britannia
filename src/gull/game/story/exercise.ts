/**
 * The exercise after File 2: Qualification, Low Flying (Vessels) (../exercise.ts; docs/design/exercise.md). The Range,
 * Thursday 8 June 1967, 09.40: the morning after the parade.
 *
 * It is flown down File 7's lane under File 7's guns, by somebody who may be five files short of File 7. So nothing
 * here may tell what File 7 is about: tests/gull/exerciseWords.test.ts keeps the list. The cruiser is in the Range for
 * the day, and chalk is what she does about gulls.
 *
 * The result is the ship's: her gunnery log, by an acting officer with a ledger of chalk to balance, written from what
 * the gull did (../trouble.ts, `writeReport`). Then the form, and one remark by Mother.
 */
import type { TroubleLog } from '../trouble';
import { say, type RadioBeat } from './types';
import { writeReport, type Author, type Report } from './trouble';

/** The grades on the form, best first. */
export const QUALIFIED = ['clean', 'chalk', 'route'] as const;
export type Qualified = (typeof QUALIFIED)[number];

export const EXERCISE = {
  id: 'q1',
  title: 'Qualification, Low Flying (Vessels)',
  /** The title screen's row, and its line. */
  row: 'Exercise: Low Flying (Vessels)',
  blurb: 'two minutes, one cruiser, one form; it cannot be lost',
  briefing: {
    file: 'SECTION G / EXERCISE',
    dateline: 'THE RANGE, OFF DARTMOUTH · THURSDAY 8 JUNE 1967 · 09.40 HRS',
    brief:
      'Every year each operative qualifies in low flying past a vessel. There is a form.\n\n' +
      'The Section has no vessel. The garrison’s cruiser is in the Range for the day. The Navy has not been asked.\n\n' +
      'The Examiner is the Chairman of the Committee. He does not go afloat. He has sent his chair. It is on a raft, astern of her.\n\n' +
      'She fires chalk at gulls.',
    orders: ['In over her bows, under seven metres.', 'Down her port side, below her deck, under both boat booms.', 'Out past her stern. Land on the chair.'],
    signed: 'MOTHER, for the Committee',
  },
  objectives: {
    bows: 'Fly in over the cruiser’s bows, under seven metres',
    lane: 'Go down her port side, under both boat booms',
    mark: 'Land on the Examiner’s chair, astern of her',
  },
  perches: {
    'dorothy:wheelhouse': { name: 'Dorothy May’s wheelhouse', hint: 'At anchor, dead ahead of the cruiser. Time is taken from here.' },
    chair: { name: 'The Examiner’s chair', hint: 'On loan from the Committee. It is a good chair.' },
  },
  toasts: {
    time: 'Time is being taken',
    chalked: 'Chalk on the form: %n%. Your breath is gone, and comes back',
    near: 'Chalk, close by. Get out of her sight',
    offForm: 'Not the route on the form. The chair will still do',
    onForm: 'Back on the route on the form',
    done: 'The chair: occupied',
  },
  /** What the screen names, by where the gull is (Exercise.key). Each begins with the thing to do. */
  prompts: {
    off: 'Take off: {flap}. Then straight at her bows, low.',
    up: 'Take off: {flap}. Then low, for the marker.',
    bows: 'Fly straight at her bows, low: under seven metres.',
    round: 'Fly low, close round her bow, and down the side with the lighters.',
    lane: 'Fly low, between her and the lighters, under both booms.',
    stern: 'Fly lower still, close along her side, and out past her stern.',
    back: 'Fly low, for the marker: the chair is astern of her.',
    land: 'Land on the chair: hold {land} at the marker.',
    seenAhead: 'Fly low. She can see you: under seven metres, dead ahead of her.',
    seenHigh: 'Fly lower. She can see you: down, below her deck.',
    seenWide: 'Fly close in. She can see you: up against her side, below her deck.',
  },
} as const;

export const EXERCISE_RADIO: RadioBeat[] = [
  {
    id: 'q1.start',
    when: 'On the wheelhouse, at the start.',
    lines: [
      say('mother', 'Good morning, Scrumpy. The examination begins when you leave the wheelhouse. Straight at her bows, under seven metres.'),
      say('mother', 'She cannot fire over her own bows, or down her own side. Anywhere else, it is chalk.'),
    ],
  },
  { id: 'q1.idle', when: 'Half a minute on the wheelhouse.', lines: [say('mother', 'The Examiner is a chair. It can wait all day, and it is being paid to. Off you go, with {flap}.')] },
  { id: 'q1.arc', when: 'In the blind arc ahead of her.', lines: [say('mother', 'Good. Now her port side. She is facing you, so that is on your right.')] },
  { id: 'q1.lane', when: 'Close under her port bow, or by her stem in the arc.', lines: [say('mother', 'Between her and the lighters. There are two booms across it. Under both, please. The form is particular.')] },
  { id: 'q1.stern', when: 'Past the second boom.', lines: [say('mother', 'That is the difficult part. Her deck is lower from here, so you must be. Close to her, past her stern: the red flag is the chair.')] },
  { id: 'q1.seen', when: 'First time her guns have the gull.', lines: [say('mother', 'A whistle means her guns have you. Then it is chalk. Down, out of their sight, before they finish.', 'urgent')] },
  { id: 'q1.chalkHigh', when: 'First chalked above her deck, or ahead of her and too high.', lines: [say('mother', 'Chalk. It brushes off. You were too high: her guns do not point down. Get below her deck.', 'urgent')] },
  { id: 'q1.chalkWide', when: 'First chalked out in the open, clear of her side.', lines: [say('mother', 'Chalk. It brushes off. You were out in the open. Right up against her side, they cannot see you.', 'urgent')] },
  { id: 'q1.offForm', when: 'Abaft the lighters without having been down the lane.', lines: [say('mother', 'That is not the route on the form. Land on the chair all the same. I shall see if there is a box for it.')] },
  { id: 'q1.away', when: 'A long way from both the cruiser and the Dorothy May.', lines: [say('mother', 'You have left the examination. It has not left you. The marker is on it whenever you like.')] },
  { id: 'q1.passed', when: 'On the chair.', lines: [say('mother', 'That is the chair. Sit still a moment. He likes people to sit still.')] },
];

/** The acting gunnery officer over his ledger, from the port wing as the gull goes by (speech bubbles). */
export const MELKOV_SAYS = {
  seen: ['Gull. Port light guns, stand by the chalk.', 'The gull again. Stand by.', 'Yes. I see it. Stand by.'],
  fire: ['Chalk! One round! Count it!', 'Again! And count it!', 'Carry on! I am counting!'],
  under: ['Below us. Leave it. That is free.', 'It is under the deck. Nobody lean out.'],
  chalked: ['A hit. That one I can account for.', 'A hit. Write it down.'],
} as const;

/** Mother's one remark, on the form, by the grade. */
export const EXERCISE_REMARK: Readonly<Record<Qualified, string>> = {
  clean: 'Qualified. It is good for one year. I have looked for the reason we need it and there is another form.',
  chalk: 'Qualified, with chalk. The form has a box for chalk, so somebody has done this before you.',
  route: 'Qualified. You went round the outside. There was no box for that. I have ruled one.',
};
export const QUALIFIED_AS: Readonly<Record<Qualified, string>> = {
  clean: 'Qualified',
  chalk: 'Qualified, with chalk',
  route: 'Qualified, by a route not on the form',
};

/** Its one line on the service record. */
export const QUALIFIED_RECORD: Readonly<Record<Qualified, string>> = {
  clean: 'Qualified: low flying, vessels',
  chalk: 'Qualified: low flying, vessels, with chalk',
  route: 'Qualified: low flying, vessels, by a route not on the form',
};

/** Section G's form, the last page: what each line is called, and what is written on it by hand. */
export const EXERCISE_FORM = {
  stamp: 'SECTION G / FORM 12L (VESSELS)',
  heading: 'Certificate of Qualification, Low Flying',
  rows: { vessel: 'Vessel', route: 'Route', booms: 'Boat booms passed under', chalk: 'Chalk on the candidate', time: 'Time, wheelhouse to chair', before: 'Best before it', examiner: 'Examiner' },
  vessel: 'One cruiser. Not asked.',
  onForm: 'On the form',
  offForm: 'Not on the form',
  nil: 'Nil',
  noBefore: 'None. This is the first.',
  examiner: 'One chair. Present throughout. Did not comment.',
  kept: 'Entered on the service record.',
  better: 'Better than the last. The service record has been corrected.',
  notBetter: 'Not better than the last. The service record keeps the last, and says nothing.',
  signed: 'MOTHER, for the Examiner',
} as const;
/** What File 7's briefing says first to somebody who has qualified, and to nobody else (D698). */
export const EXERCISE_KNOWN = 'You have qualified for this. That is not the same as being ready.';
/** File 2's results, the first time it is done. */
export const EXERCISE_OFFERED = 'Added to your folder: an exercise. It is on the title, beside the files. It has no number and cannot be lost.';

// ------------------------------------------------------------------ the gunnery log

/** 09.40 by the ship's clock at the start (minutes of the day). */
export const TWENTY_TO_TEN = 9 * 60 + 40;

const GUNNERY: Author = {
  heading: 'CRUISER PROTOKOL · THE RANGE · GUNNERY LOG (LIGHT GUNS, CHALK) · Lt Melkov, acting · 8.6.67',
  seconds: true,
  lines: {
    'gun.watch': 'Took over the light guns. Guns: correct. Chalk: in its box. Targets: none. This is usual.',
    'gun.idle': ['Crabber at anchor, right ahead. Gull on its wheelhouse. Neither has moved.', 'The same gull. I have stopped looking at it. It has not stopped looking at us.'],
    'gun.gull': 'Gull has left the crabber. Something is happening.',
    'gun.arc': ['Gull, one, right ahead, very low. No gun bears over the bows. I have written to the builders about this.', 'Gull right ahead again, very low. The builders have not replied.'],
    'gun.lost': ['Gull in sight. Trained on it. Gull gone before the order. It was going to be a good order.', 'Gull in sight, and gone again.'],
    'gun.open.ahead': ['Gull ahead, but high enough to see. Engaged with chalk.', 'Gull ahead and high again. Engaged.'],
    'gun.open.port': ['Gull to port, where the guns can see it. Engaged with chalk.', 'Gull to port, where the guns can see it. Again. Nobody has told it.'],
    'gun.open.outside': ['Gull outside the store lighters, in plain view. Engaged with chalk. It did not seem to be hiding.', 'Gull still outside the lighters. Engaged.'],
    'gun.open.starboard': ['Gull to starboard. The starboard guns were surprised to be asked. Engaged with chalk.', 'Gull to starboard. Engaged.'],
    'gun.open.over': ['Gull over the ship. Engaged with chalk. Some of the chalk came down on us.', 'Gull over the ship. Engaged. Swept up afterwards.'],
    'gun.open.astern': ['Gull astern, going away. Engaged with chalk, for form’s sake.', 'Gull astern again. Engaged.'],
    'gun.chalked': ['Gull chalked. It fell a little way, thought about it, and went on.', 'Gull chalked a second time. It is the same gull. It is whiter.', 'Third time. I begin to feel I know it.', 'Chalked. See above.'],
    'gun.ceased': 'Gull out of sight. Ceased. Chalk expended, rounds: %n%.',
    'gun.under.port': 'Gull close to port, below the deck. Not engaged: the guns do not look down. Nor, by order, do we.',
    'gun.under.starboard': 'Gull close to starboard, below the deck. Not engaged. There is nothing on that side to look at.',
    'gun.lane': ['Gull between the ship and the store lighters. That space is for stores.', 'Gull between the ship and the lighters again. It has no stores.'],
    'gun.boom': ['Gull passed under the forward boat boom. Painters report wind.', 'Gull passed under the after boat boom also. That is not chance. That is a route.'],
    'gun.overboom': 'Gull passed over a boat boom. The boom is for boats. No regulation.',
    'gun.met': ['A noise to port. The gull has met part of the ship. No damage to the ship.', 'A second noise to port. No damage to the ship.'],
    'gun.lighter': 'Gull sitting on a store lighter. A gull that sits is not a target. It is stores.',
    'gun.deck': 'Gull sitting on our deck. The guns do not bear on our deck. This is considered a good feature.',
    'gun.water': 'Gull on the water. Not engaged. It is allowed to swim.',
    'gun.away': 'Gull left, towards the land. Guns secured.',
    'gun.back': ['Gull came back. I think the same gull.', 'Gull came back. I know it by the chalk.'],
    'gun.chair': ['Found, made fast to our stern: raft, one. On the raft: chair, one. On the chair: the gull. Nobody has signed for the chair.', ''],
  },
  end: (log) => {
    const n = rounds(log);
    const hits = log.times('gun.chalked');
    if (n === 0) return 'CHALK: expended, nil. To be accounted for, nil. I have ruled a line under it. It is a very straight line.';
    return `CHALK: expended, ${n === 1 ? '1 round' : `${n} rounds`}. On the gull, ${hits === 0 ? 'nil' : hits}. In the sea, ${n - hits}. All of it to be accounted for by noon.`;
  },
  footnote: 'Minute by the Supply Officer: Chalk is issued for exercises. Was this an exercise? Lt Melkov: Not one of ours.',
  otherwise: { unless: 'gun.ceased', footnote: 'Minute by the Supply Officer: If nothing was fired, why is there a page? Lt Melkov: It was a good gull.' },
};

const rounds = (log: TroubleLog): number => log.entries.filter((x) => x.what === 'gun.ceased').reduce((a, x) => a + x.n, 0);

/** The extract, from the run's log (whose zero is the start of the file's clock). */
export const gunneryLog = (log: TroubleLog): Report => writeReport(GUNNERY, log, 0, TWENTY_TO_TEN);

/** Every line a player may read or hear in it, for the tests of the words. */
export function exerciseWords(): { at: string; text: string }[] {
  const out: { at: string; text: string }[] = [];
  const add = (at: string, v: unknown): void => {
    if (typeof v === 'string') out.push({ at, text: v });
    else if (Array.isArray(v)) v.forEach((x, i) => add(`${at}[${i}]`, x));
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) add(`${at}.${k}`, x);
  };
  add('exercise', EXERCISE);
  for (const b of EXERCISE_RADIO) add(b.id, b.lines.map((l) => l.text));
  add('melkov', MELKOV_SAYS);
  add('remark', EXERCISE_REMARK);
  add('as', QUALIFIED_AS);
  add('record', QUALIFIED_RECORD);
  add('form', EXERCISE_FORM);
  add('offered', EXERCISE_OFFERED);
  add('log', { heading: GUNNERY.heading, lines: GUNNERY.lines, footnote: GUNNERY.footnote, otherwise: GUNNERY.otherwise!.footnote });
  return out;
}
