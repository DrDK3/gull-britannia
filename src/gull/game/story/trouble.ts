/**
 * Trouble on purpose (O-129): what people say when the player's trick reaches them, and the reports written from the
 * log (../trouble.ts). A report is by the man who had the worst of it, one line an entry, with its time on the file's
 * clock. An entry a man has no words for is left out: he did not see it.
 */
import type { TroubleLog } from '../trouble';

/** Said in the scene (speech bubbles), by who says them. The first is for the first time, the next for the next. */
export const TROUBLE_SAID = {
  pascoe: {
    chase: 'Come back here with that!',
    statement: 'It was a gull. How many gulls have you got?',
    bird: 'That’s him! That’s the one, there!',
    returned: 'Well. It’s been on the floor. It’ll do for the officers.',
    colander: 'There. Let it get its beak through that.',
    again: 'And my colander!',
  },
  borovsky: {
    statement: 'One gull. Yes. Which way up?',
    again: 'I have already done that form, madam.',
    bird: 'That is the bird! With the evidence!',
    noise: 'What is that noise?',
    water: 'Water. Yes, Starshina. I am a sentry, but yes.',
    poured: 'One bucket. May I go back to my table?',
    mob: 'That is not one gull.',
    table: 'Off! Off the table! It is an official table!',
    twice: 'You again. It is you, yes?',
    notice: 'There. It is forbidden now. In writing.',
    chair: 'I will sit here. I will look at you, and you will not come.',
    minute: 'I do not turn my back now. Not for one minute. I will count it.',
    corporal: 'Corporal! It has been eight times! I counted!',
  },
  dunayev: {
    statement: 'Item. Pasty. One. Colour?',
    again: 'Same form. Same gull. I am at tea.',
    bird: 'Bird. Pasty. Match.',
  },
  filin: {
    kerb: 'Lapin. The kerb.',
    water: 'Borovsky. A bucket, if you are not busy. You are not busy.',
    roof: 'Not the kerb. The roof. Look up, Borovsky.',
    prints: 'Those are feet. Many feet.',
    own: 'He is busy. Fetch it yourself. Walk.',
    board: 'Put up the board. Let them read it.',
  },
  lapin: {
    kerb: 'Our feathered friend has contributed.',
    empty: 'No water, Starshina. Tragic.',
    own: 'A stroll to the pump. Lovely.',
    board: 'Wet paint. In two languages. They will be so pleased.',
  },
  cook: {
    mob: 'Out of my kitchen! All of you!',
    again: 'I know you! I know every one of you!',
    lid: 'The lid is on. Eat the lid.',
    served: 'So. We begin lunch again.',
  },
  utkin: {
    mob: 'My plate! The gulls are at my plate!',
    served: 'Another portion? You are too kind. I shall sit.',
  },
  // File 2: the count (../m2count.ts).
  kulik: {
    gulls: 'Lieutenant! Gulls! Five! …No. Four. Some gulls.',
    total: 'I had four. The second time, I had four.',
    again: 'One. Two. …It moved. One.',
    listed: 'They are on the list. I am not to shout.',
    lectern: 'I have it, Lieutenant! It has not moved!',
  },
  osipov: {
    gulls: 'Gulls, Lieutenant. Not mine.',
    again: 'I make it the same gulls. I make it always the same gulls.',
    listed: 'Gulls. They are on the list now.',
    lectern: 'I am watching it. It is a lectern.',
  },
  voronova: {
    went: 'I will count them MYSELF. Osipov! The lectern!',
    wentSouth: 'I will count them MYSELF. Kulik! The lectern!',
    count: 'One. Two. Three.',
    notYou: 'Not YOU! The BIRDS!',
    recount: 'One. Two. Three. Four. Four.',
    five: 'Five. The fifth one is not eating!',
    none: 'There are no gulls here. I have counted.',
    again: 'It was four last time. It is four.',
    stand: 'Off! This is a saluting base! You do not salute!',
  },
  /** The company numbers off, from where the Lieutenant had got to. */
  ranks: ['Four!', 'Five!', 'Six!', 'Seven!', 'Eight!', 'Nine!', 'Ten!', 'Eleven!', 'Twelve!', 'Thirteen!'],
} as const;

type Lines = Record<string, string | readonly string[]>;
/** Who writes a report, and his words for each thing in the log (`%n%` in one is the entry's own number). */
export interface Author {
  heading: string;
  lines: Lines;
  end: (log: TroubleLog) => string;
  footnote: string;
  /** This one's times are to the second. */
  seconds?: true;
  /** The minute for a run its own would not be true of. */
  otherwise?: { unless: string; footnote: string };
}

const DAY = '3.6.67';

/** What went on besides, in Private Borovsky's words: the ones he shares with nobody. */
const BOROVSKY: Lines = {
  'visit.2': 'Gull at table. Same gull as before, or its brother.',
  'visit.3': 'Erected notice. Gulls are forbidden to sit. Gull has not read it.',
  'visit.4': 'Took courier’s chair, to watch table without turning my back on it. It is a low chair.',
  'visit.5': 'Placed mug on dispatch. I have now no mug.',
  'visit.6': 'Sixth visit. Did not turn back on table for one minute. Counted it. It is longer than people think.',
  'visit.8': 'Eighth visit. Sent for corporal. Corporal asked if I had counted. I had counted.',
  'pasty.robbed': 'Baker robbed of pasty. Baker audible.',
  'pasty.gulls': 'Baker robbed of pasty by gulls (4). Baker audible.',
  'pasty.statement': 'Assisted corporal to take statement. Corporal took the gull’s description. I held the pencil.',
  'pasty.bird': 'Gull came back during statement, with pasty. Baker identified gull. Gull did not deny it.',
  'pasty.returned': 'Pasty recovered from quay and returned to baker. Baker did not thank the quay.',
  'pasty.again': ['', 'Baker robbed again. Colander also down. Declined to take statement. It would be the same statement.'],
  'kerb.water': 'Ordered by Starshina to fetch water for kerb. The kerb was not on fire.',
  'kerb.nowater': 'Asked for by Starshina. Was not there to be asked.',
  'kerb.roof': 'Starshina told me to look up. Looked up. Gull looked down.',
  'kerb.prints': 'Kerb walked on by gulls. Fetched water for that also.',
  'mob.kitchen': ['Went to look at field kitchen. It was full of gulls. Courier’s lunch served a second time.', 'Field kitchen full of gulls again. Did not go. I could hear it.'],
  'mob.table': 'Gulls (4) came to table. Remained with table. Nobody can say I did not.',
  'mob.lid': 'Gulls came to field kitchen. Lid was on. Gulls disappointed, as we all are.',
  tea: 'Tea compromised by gull.',
  tunic: 'Tunic compromised by gull. Proceeded to pump.',
  sugar: 'Tea without sugar. Reported this up the lane.',
  seen: 'Observed gull. Gull observed me. Threw what I had.',
  'dispatch.gone': 'Table present. Dispatch absent.',
  'dispatch.seen': 'Dispatch left with gull. I saw it go. It is a large dispatch for a gull.',
  'courier.recalled': 'Courier sent for. Courier ran.',
};

const REPORTS: Record<'borovsky' | 'dunayev' | 'cook' | 'filin' | 'voronova', Author> = {
  borovsky: {
    heading: `KOMMANDATURA DARTMOUTH · INCIDENT REPORT · Pte G. Borovsky · ${DAY}`,
    lines: BOROVSKY,
    end: (log) => (log.chains().length > 1 ? 'RECOMMENDATION: That these are written down as one incident. I believe it was one gull.' : 'RECOMMENDATION: Fewer gulls. A higher chair.'),
    footnote: 'Minute by Lt Voronova: I believe so too. Nobody is to laugh at this report. See me.',
  },
  dunayev: {
    heading: `NO. 4 SECTION · STATEMENT OF LOSS (CIVILIAN) · Cpl Y. Dunayev · ${DAY}`,
    lines: {
      'pasty.robbed': 'Off duty. Tea. Shouting, one. Left tea.',
      'pasty.gulls': 'Off duty. Tea. Shouting, one. Gulls, four. Left tea.',
      'pasty.statement': ['Item: pasty. Number: one. Value: one shilling and threepence. Suspect: gull. Address of suspect: roofs.', ''],
      'pasty.bird': 'Suspect attended interview, carrying item. Suspect left before signing.',
      'pasty.returned': 'Item recovered from quay. Condition: quay. Statement closed.',
      'pasty.again': ['', 'Shouting, one. Items: pasty, colander. Finished tea.'],
      'pasty.watch': 'Table watched. River. Roofs. Pump. Nothing on the list.',
      'visit.3': 'Notice on table. Not issued by me.',
      seen: 'Sentry shouting. Gull, one.',
      'dispatch.gone': 'Table: one. Dispatch: none. This was not on my form.',
      'dispatch.seen': 'Gull: one. Dispatch: one. Both leaving.',
      'courier.recalled': 'Courier: one, running.',
    },
    end: () => 'TEA: cold. Third stripe: see previous correspondence.',
    footnote: 'Minute by Lt Voronova: Two men took one statement about one pasty. Who was watching the table? See me, both.',
    otherwise: { unless: 'pasty.statement', footnote: 'Minute by Lt Voronova: This is a statement without a statement. See me.' },
  },
  cook: {
    heading: `FIELD KITCHEN, BAYARD’S COVE · RETURN OF STORES · Starshina Pirogov, cook · ${DAY}`,
    lines: {
      'mob.kitchen': ['Lunch, portions served: 1 (courier). Portions eaten by courier: 0. Gulls: 4. I have counted them, as I count everything.', 'Gulls again. Two. Portion served for the third time. He says he is in no hurry. I believe him.'],
      'mob.served': ['Lunch, second portion, same courier. He asked for bread.', ''],
      'mob.lid': 'Lid on. Gulls stood on lid. A lid is not a victory.',
      sugar: 'Sugar, bowls: 1. Then sugar, bowls: 0. I say nothing.',
      tea: 'Tea issued to sentry, second mug. A man who loses one tea will lose two.',
      'visit.3': 'Lent sentry a pencil, for a notice. Not returned.',
      'dispatch.gone': 'I hear there is no dispatch now. There was also no soup. Nobody wrote a report about the soup.',
      'dispatch.seen': 'I hear a gull has the dispatch. It had a good lunch first.',
      'courier.recalled': 'Courier called away running, on a full stomach. This I cannot be blamed for.',
    },
    end: () => 'REQUISITION: ladles, 1. Lids, all sizes. Sugar.',
    footnote: 'Minute by Lt Voronova: The courier was to be back at half past one. He had lunch twice because of a gull. See me.',
    otherwise: { unless: 'mob.kitchen', footnote: 'Minute by Lt Voronova: The lid is noted. It is the only success this afternoon. See me.' },
  },
  filin: {
    heading: `NO. 4 SECTION · DEFAULTERS’ BOOK · Starshina M. Filin (off duty) · ${DAY}`,
    lines: {
      'kerb.hit': ['Pte Lapin at whitewash. Kerb finished. A bird altered it.', 'Kerb finished again. Altered again, same place. That is not weather.', 'A third time. I have begun to respect it.'],
      'kerb.prints': 'Kerb finished. Four gulls walked along it. They kept in step, which is more than the section does.',
      'kerb.water': 'Sent Pte Borovsky for water. I am off duty. I should have asked who had the table.',
      'kerb.nowater': 'Asked for Pte Borovsky. He was elsewhere. So was everybody.',
      'kerb.roof': 'Did not look at the kerb. Looked at the roof. There was the bird, waiting to see what I would do.',
      'kerb.own': 'Pte Lapin fetched his own water. He was gone some time. He says it was a nice walk.',
      'kerb.board': 'Board put up: WET PAINT. The bird has moved on. It can read, or it has finished.',
      'visit.4': 'Pte Borovsky sitting down on sentry. Said nothing. He looked comfortable.',
      seen: 'Pte Borovsky ran after a gull. I did not.',
      'dispatch.gone': ['The dispatch went while the sentry was carrying a bucket. Those two facts are one fact.', 'The dispatch went. Pte Borovsky had no bucket at the time. I cannot blame the bucket.'],
      'dispatch.seen': 'The bird left with the dispatch. In no hurry.',
      'courier.recalled': 'Courier sent for. A little late, I think.',
    },
    end: () => 'PUNISHMENT: Pte Lapin, whitewash, one further day. He thanked me.',
    footnote: 'Minute by Lt Voronova: Starshina. You are the only one who writes down what happened. What does it want? See me.',
  },
  voronova: {
    heading: 'KOMMANDATURA · OFFICE OF THE ADJUTANT · RETURN OF GULLS, NO. 1 · Lt I. P. Voronova · 7.6.67',
    seconds: true,
    lines: {
      'count.gulls': 'Pte Kulik reported gulls. Number: five, then four. I do not accept a number with ‘then’ in it.',
      'count.south': 'Pte Osipov reported gulls. He reported that they were not his.',
      'count.went': 'Left lectern to count them. There was nobody to send who can count.',
      'count.numbered': 'Reached three. The company then numbered off, from four. Nobody had ordered it. It was very well done.',
      'count.watched': 'The other sentry, told to watch the lectern, turned round and watched it. That took him some time.',
      'count.late': 'The other sentry, told to watch the lectern, turned round. There was a lectern.',
      'count.total': 'Counted again. Gulls: four.',
      'count.five': 'Counted again. Gulls: five. Four were eating. The fifth was looking at me.',
      'count.none': 'Arrived. Gulls: none. Counted them twice.',
      'count.again': ['', 'Gulls reported again. Did not go. Wrote down four.'],
      'count.listed': 'Gulls. They are on the list. The list did not discourage them.',
      'count.stand': 'Gulls on the saluting base. Removed them with one hand. The other was on the Order.',
      broken: ['Parade broken by gulls in formation. The gulls were in formation. The parade was not.', 'Parade broken again. I had only just finished writing the first one.'],
      samovar: 'Absent for tea. Something had got into the samovar. I know what.',
      banner: 'Banner came down on me. Knots found on peg: none. Knots signed for: one.',
      marshal: 'The Marshal was hit, and laughed. I record it because nobody else will.',
      seen: 'Observed gull. It was observing the Order.',
      'order.gone': 'Orders on lectern: none. I had not counted those.',
      'order.seen': 'Order left lectern with a gull. That gull is not on this return. It would not wait.',
    },
    end: (log) => (log.has('count.five') ? 'TOTAL: four gulls, and one other.' : 'TOTAL: gulls, four. Certified correct. That is the only thing here that is.'),
    footnote: 'Minute by Col. Grushkov: There were no gulls. There was wind. I was on the stand and I saw it.',
  },
};

export type ReportAuthor = keyof typeof REPORTS;

/** Who writes it: whoever had the one chain that ran; Borovsky if there were more, or only visits. */
export function reportAuthor(log: TroubleLog): ReportAuthor {
  const c = log.chains();
  if (c.includes('count')) return 'voronova';
  if (c.length !== 1) return 'borovsky';
  // Gulls at the table are the sentry's: the cook never saw them.
  if (c[0] === 'mob' && !log.has('mob.kitchen') && !log.has('mob.lid')) return 'borovsky';
  return c[0] === 'pasty' ? 'dunayev' : c[0] === 'mob' ? 'cook' : c[0] === 'kerb' ? 'filin' : 'borovsky';
}

/** The minutes of the day at which File 1's clock starts (the courier's, 13.20) and File 2's (18.30); and the most lines a report has between its heading and end. */
const TWENTY_PAST_ONE = 13 * 60 + 20;
export const HALF_PAST_SIX = 18 * 60 + 30;
const MOST_LINES = 11;

/** A report as it is read: its heading, one line an entry and the end, and what somebody else wrote under it. */
export interface Report {
  heading: string;
  body: string[];
  footnote: string;
}

/** The log in one man's words: `from` is the mission second at which his clock stood at `start` (minutes of the day). */
export function writeReport(a: Author, log: TroubleLog, from: number, start: number): Report {
  const out: string[] = [];
  let said = '';
  let last = -1;
  let same = 0;
  for (const x of log.entries) {
    const l = a.lines[x.what];
    const text = l === undefined || typeof l === 'string' ? l : l[Math.min(x.n, l.length) - 1];
    if (!text || text === said) continue;
    said = text;
    const min = start + Math.max(0, Math.floor((x.t - from) / 60));
    // It all happens very fast, and a report has only minutes. (The Adjutant's has seconds.)
    // (A log with seconds is a service one: 09.40.02.)
    const clock = `${String(Math.floor(min / 60)).padStart(a.seconds ? 2 : 1, '0')}.${String(min % 60).padStart(2, '0')}`;
    same = min === last ? same + 1 : 0;
    last = min;
    if (a.seconds) out.push(`${clock}.${String(Math.floor(Math.max(0, x.t - from) % 60)).padStart(2, '0')} ${text.replace('%n%', String(x.n))}`);
    else out.push(`${same === 0 ? clock : same % 2 ? 'Same minute.' : `Still ${clock}.`} ${text}`);
  }
  const body = out.length > MOST_LINES ? [...out.slice(0, MOST_LINES - 1), out[out.length - 1]!] : out;
  const footnote = a.otherwise && !log.has(a.otherwise.unless) ? a.otherwise.footnote : a.footnote;
  return { heading: a.heading, body: [...body, a.end(log)], footnote };
}

/**
 * The report on a run with trouble in it, or undefined when nothing happened that the file's own carbon does not
 * cover. `from`: the mission second at which the file's clock stood at `clock` (minutes of the day).
 */
export function troubleReport(log: TroubleLog, from: number, start = TWENTY_PAST_ONE): { heading: string; body: string[]; footnote: string; author: ReportAuthor } | undefined {
  if (!log.chains().length && !log.has('visit.3')) return undefined;
  const author = reportAuthor(log);
  return { ...writeReport(REPORTS[author], log, from, start), author };
}

/** Every line of it, for the tests of the words. */
export const TROUBLE_WORDS: readonly { who: string; text: string }[] = [
  ...Object.entries(TROUBLE_SAID).flatMap(([who, l]) => Object.values(l).map((text) => ({ who, text }))),
  ...Object.entries(REPORTS).flatMap(([who, a]) => Object.values(a.lines).flatMap((l) => (typeof l === 'string' ? [l] : l)).map((text) => ({ who, text }))),
];
