/**
 * The service record (O-117): one seniority for everything the operative has earned, the grades of the Section, what
 * would earn the next, and what each leaves at the nest. Worked out from the records there are (files, survey, medals,
 * field book, orders) and kept nowhere itself, so an old save has its seniority the first time it is opened, and
 * nothing in it can go down. Seniority is reckoned in days, as in any service, and none of them need be spent waiting.
 */
import { badgeCount, enteredCount, SELF, type FieldBook } from './fieldbook';
import { heldCount, MEDALS, titleOf, type MedalCase } from './medals';
import { gradeReaches, isDone, today, weekGot, weeklyFor, weekOf, type Opened, type OrdersBook } from './orders';
import { STATIONS, type SurveyRecord } from './survey';
import { QUALIFIED_RECORD, type Qualified } from './story/exercise';
import { SPECIES } from './wildlife';

/** What the player has, as saved. */
export interface Records {
  done: readonly string[];
  best: Readonly<Record<string, { grade: string } | undefined>>;
  second?: Readonly<Record<string, { grade: string } | undefined>>;
  survey: SurveyRecord;
  medals: MedalCase;
  book: FieldBook;
  orders: OrdersBook;
  /** handoff: (qualify) The exercise after File 2, once passed. */
  qualified?: { grade: Qualified };
}

/** Days of seniority for each thing. */
export const DAYS = {
  file: 30,
  again: 20,
  grade: { 'A+': 20, A: 15, B: 10, C: 5 } as Readonly<Record<string, number>>,
  station: 3,
  species: 2,
  badge: 5,
  medal: 5,
  /** An order of the day, times its weight; a standing order of the week. */
  order: 4,
  week: 20,
  /** The exercise, by its grade: once, and the better of any two. */
  qualified: { clean: 3, chalk: 2, route: 1 } as Readonly<Record<Qualified, number>>,
} as const;

/** One line of the reckoning, for the form. */
export interface Reckoned {
  what: string;
  n: number;
  days: number;
}

export function reckon(r: Records): Reckoned[] {
  const grades = (m: Records['second']) => Object.values(m ?? {}).reduce((a, b) => a + (DAYS.grade[b?.grade ?? ''] ?? 0), 0);
  const files = r.done.length;
  const again = Object.keys(r.second ?? {}).length;
  const classes = Object.values(r.medals.held).reduce((a, h) => a + h.cls, 0);
  const species = enteredCount(r.book) - (r.book.seen[SELF] ? 1 : 0);
  return [
    { what: 'Files closed', n: files, days: files * DAYS.file },
    { what: 'Second sittings', n: again, days: again * DAYS.again },
    { what: 'Grades, first and second sittings', n: Object.keys(r.best).length + again, days: grades(r.best) + grades(r.second) },
    { what: 'Survey stations', n: r.survey.fixed.length, days: r.survey.fixed.length * DAYS.station },
    { what: 'Creatures entered', n: species, days: species * DAYS.species },
    { what: 'Badges', n: badgeCount(r.book), days: badgeCount(r.book) * DAYS.badge },
    { what: 'Medals, by class', n: heldCount(r.medals), days: classes * DAYS.medal },
    { what: 'Orders of the day', n: r.orders.total, days: r.orders.weight * DAYS.order },
    { what: 'Standing orders of the week', n: r.orders.weeksDone, days: r.orders.weeksDone * DAYS.week },
    ...(r.qualified ? [{ what: QUALIFIED_RECORD[r.qualified.grade], n: 1, days: DAYS.qualified[r.qualified.grade] }] : []),
  ];
}
export const seniority = (r: Records): number => reckon(r).reduce((a, l) => a + l.days, 0);

/** The grades of the Section, and the seniority (days) each is given at. */
export const GRADES: readonly { at: number; name: string; note: string }[] = [
  { at: 0, name: 'Casual Gull', note: 'Engaged by the day. The day has not been specified.' },
  { at: 45, name: 'Gull, Temporary', note: 'Temporary since 1965, in most cases.' },
  { at: 90, name: 'Gull, Established', note: 'May not be dismissed without a form. There is no form.' },
  { at: 150, name: 'Gull, First Class', note: 'There is no second class. It was felt to be discouraging.' },
  { at: 225, name: 'Acting Senior Gull', note: 'Acting. The Committee wishes that understood.' },
  { at: 310, name: 'Senior Gull', note: 'Entitled to a teaspoon.' },
  { at: 410, name: 'Gull-in-Charge, Roofs', note: 'All roofs. Not what is under them.' },
  { at: 520, name: 'Inspector of Chimneys', note: 'By sight. Do not go in.' },
  { at: 650, name: 'Superintendent of Ledges', note: 'A desk goes with the post. It is on a ledge.' },
  { at: 800, name: 'Deputy Controller of Lunch', note: 'Deputises for a Controller who has not been appointed.' },
  { at: 1000, name: 'Controller of Lunch', note: 'The highest grade open to a bird. Order 4 is yours to interpret.' },
];
/** Past the last grade there is a bar for every so many days more. */
export const BAR_EVERY = 250;

export interface Standing {
  days: number;
  /** 0 for the first grade. */
  grade: number;
  name: string;
  note: string;
  /** Days this grade was given at, and the next rung: its name and where it stands. */
  from: number;
  next: { name: string; at: number };
}
const barred = (n: number) => (n === 0 ? '' : `, with ${n === 1 ? 'a bar' : `${n} bars`}`);

export function standingAt(days: number): Standing {
  let grade = 0;
  for (let i = 0; i < GRADES.length; i++) if (days >= GRADES[i]!.at) grade = i;
  const g = GRADES[grade]!;
  const up = GRADES[grade + 1];
  if (up) return { days, grade, name: g.name, note: g.note, from: g.at, next: { name: up.name, at: up.at } };
  const bars = Math.floor((days - g.at) / BAR_EVERY);
  return { days, grade, name: g.name + barred(bars), note: g.note, from: g.at + bars * BAR_EVERY, next: { name: g.name + barred(bars + 1), at: g.at + (bars + 1) * BAR_EVERY } };
}
export const standing = (r: Records): Standing => standingAt(seniority(r));

/** One thing that would earn days, for the list under the next grade. */
export interface Nearest {
  what: string;
  days: number;
}

/**
 * The three nearest things that would earn seniority: one of a sort, the least trouble first. Today's lightest open
 * order; the next file, or a better grade in one; a station, a creature or the week's order, whichever is open.
 */
export function nearest(r: Records, o: Opened, day: number): Nearest[] {
  const out: Nearest[] = [];
  const open = today(r.orders, day).find((x) => !isDone(r.orders, day, x.key));
  // (An order that closes a file for the first time earns the file's days as well, and is not said twice.)
  const both = open?.kind.id === 'next';
  if (open) out.push({ what: open.kind.title(open.param), days: open.kind.weight * DAYS.order + (both ? DAYS.file : 0) });
  const w = weeklyFor(weekOf(day));
  const got = weekGot(r.orders, day);
  if (r.orders.days[day] && got < w.need) out.push({ what: `The week’s standing order: ${w.title.toLowerCase()} (${got} of ${w.need})`, days: DAYS.week });
  const file = o.files.find((f) => !r.done.includes(f));
  const poor = o.files.find((f) => r.done.includes(f) && !gradeReaches(r.best[f]?.grade ?? 'D', 'A'));
  if (file && !both) out.push({ what: `Close File ${file.slice(1)}`, days: DAYS.file });
  else if (!file && poor) out.push({ what: `Close File ${poor.slice(1)} at an A`, days: DAYS.grade['A']! - (DAYS.grade[r.best[poor]?.grade ?? ''] ?? 0) });
  const st = STATIONS.find((s) => !s.indoor && !r.survey.fixed.includes(s.id));
  if (st) out.push({ what: `Fix a survey station: ${st.name.replace(/^The /, 'the ')}`, days: DAYS.station });
  const sp = SPECIES.find((s) => s.rarity === 'common' && !r.book.seen[s.id]);
  if (sp) out.push({ what: `Enter a creature in the field book: ${sp.name.toLowerCase()}`, days: DAYS.species });
  const m = MEDALS.find((x) => !r.medals.held[x.id] && x.issuer === 'section' && x.where?.includes('free'));
  if (m) out.push({ what: `Earn a medal: ${titleOf(m, 1)}`, days: DAYS.medal });
  return out.slice(0, 3);
}

// ------------------------------------------------------------------ the nest

/** What a grade, or every tenth order, leaves at the nest: one small thing each, with nobody's permission. */
export interface Keepsake {
  id: string;
  name: string;
  /** The form's remark on it. */
  note: string;
  /** Given with this grade (its place in GRADES), or for this many orders done. */
  grade?: number;
  orders?: number;
}
export const KEEPSAKES: readonly Keepsake[] = [
  { id: 'ticket', name: 'Ferry ticket, single', note: 'Punched twice. He came back.', grade: 1 },
  { id: 'button', name: 'Regimental button, brass', note: 'Found on a tunic.', grade: 2 },
  { id: 'cork', name: 'Champagne cork', note: 'From the Liberation Day luncheon. There was one bottle.', grade: 3 },
  { id: 'marble', name: 'Glass marble, green', note: 'Given up without a struggle.', orders: 10 },
  { id: 'pencil', name: 'Indelible pencil, red', note: 'The Kommandatura’s. It has not corrected anything since.', grade: 4 },
  { id: 'teaspoon', name: 'Teaspoon, garrison issue', note: 'One of a set of eleven.', grade: 5 },
  { id: 'pawn', name: 'Black pawn', note: 'The game was resigned.', orders: 20 },
  { id: 'key', name: 'Key, chimney door', note: 'It is not known which chimney.', grade: 6 },
  { id: 'whistle', name: 'Sentry’s whistle', note: 'He has been waving.', grade: 7 },
  { id: 'medal', name: 'Medal, somebody else’s', note: 'For Exemplary Punctuality. It was late.', orders: 30 },
  { id: 'inkwell', name: 'Inkwell, half full', note: 'For the desk.', grade: 8 },
  { id: 'eggcup', name: 'Egg cup, blue and white', note: 'Not discussed.', grade: 9 },
  { id: 'watch', name: 'Pocket watch, stopped', note: 'It says lunch.', grade: 10 },
];
export function keepsakes(s: Pick<Standing, 'grade'>, ordersDone: number): Keepsake[] {
  return KEEPSAKES.filter((k) => (k.grade !== undefined ? s.grade >= k.grade : ordersDone >= k.orders!));
}

/** The Committee on the pantry's total: a query, by how much it has come to. It never approves. */
export function pantryQuery(pence: number, orders: number): string {
  if (pence <= 0) return 'Nothing issued. The Committee has no questions, for once.';
  const q = [
    'The Committee makes it a halfpenny less and would like the halfpenny.',
    'The Committee asks whether the batter was invoiced separately.',
    'The Committee notes that a gull is weighed at six guineas a year and this is not a year.',
    'The Committee has added it up twice and got lunch both times.',
    'The Committee queries the crab. The crab has not replied.',
  ];
  return q[orders % q.length]!;
}
