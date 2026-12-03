/**
 * Gull Britannia: every word the set-dressing puts in the world (docs/1967/dressing.md). Pure data: no three.js, no
 * DOM, so the tests can read every line.
 *
 * Who speaks: the Kommandatura (the garrison: it may shout), the Borough of Dartmouth, the Harbour Master, Kingswear
 * parish, British Railways, the town's trades and The Cinema. British officials never shout. No real person, firm or
 * mark; no key letters. Russian appears only as a heading, on a banner or a sign, and only from `RUSSIAN` below.
 */

/** A painted face's look (see atlas.ts for each): the ground, the letters and the furniture of the face. */
export type FaceStyle =
  | 'order' // the Kommandatura's printed order: cream paper, a red band with the Russian heading
  | 'banner' // red cloth, gold letters, the garrison's lozenge
  | 'flag' // red cloth, the lozenge, no words
  | 'card' // a hanging card on a sentry box
  | 'checkpoint' // a striped checkpoint board: white with a red edge
  | 'borough' // white on black, a white edge (the borough's boards, as src/render/landmarks67/signs.ts)
  | 'notice' // black on white, a black edge (the Harbour Master, the railway)
  | 'parish' // cream on dark green
  | 'poster' // a printed bill: its own colours
  | 'chalk' // chalk on a blackboard
  | 'enamel' // an enamel plate: white letters on a colour, a white rim
  | 'paint' // letters alone, painted on a roof
  | 'film'; // a cinema bill

export type Voice = 'garrison' | 'borough' | 'harbour' | 'parish' | 'railway' | 'trade' | 'cinema';

export interface FaceLine {
  text: string;
  /** Share of the face's height for this line. */
  size: number;
  font?: 'sans' | 'serif' | 'slab' | 'hand' | 'condensed';
  bold?: boolean;
  align?: 'left' | 'center';
  /** Colour of this line, where it is not the face's. */
  fg?: string;
}

export interface Face {
  id: string;
  voice: Voice;
  style: FaceStyle;
  /** Size in metres. */
  w: number;
  h: number;
  lines: FaceLine[];
  /** Ground and letters, where the style leaves them open (posters, enamel, film bills). */
  bg?: string;
  fg?: string;
  /** A picture on the face: the garrison's lozenge, or a gull's silhouette. */
  emblem?: 'lozenge' | 'gull';
  /** Meant to be read from the air or across the river: kept short (60 characters a line or fewer). */
  flight?: boolean;
  /** Pixels per metre on the atlas: about 256 for what is read at arm's length, less for what is read from afar. */
  ppm?: number;
}

/**
 * The Russian the dressing uses, with what it says. Short, common, official phrases only (checked against standard
 * usage: these are the words on real notices and banners of the period, not translations of the game's jokes).
 */
export const RUSSIAN: Readonly<Record<string, string>> = {
  'ВОЕННАЯ КОМЕНДАТУРА': 'Military commandant’s office (the Kommandatura)',
  'ПРИКАЗ № 114': 'Order No. 114',
  'ПРИКАЗ № 117': 'Order No. 117',
  'ОБЪЯВЛЕНИЕ': 'Notice',
  'ВНИМАНИЕ': 'Attention',
  'СТОЙ': 'Halt',
  'КПП': 'Checkpoint (kontrolno-propusknoi punkt)',
  'ПЕРЕРЫВ': 'Closed for a break (the card on a shop door)',
  'ОЧЕРЕДЬ': 'Queue',
  'МИР': 'Peace',
  'ТРУД': 'Labour',
  'ЧАЙ': 'Tea',
  'НЕ КОРМИТЬ ЧАЕК': 'Do not feed the gulls',
  'БРАТСКАЯ ПОМОЩЬ': 'Fraternal assistance',
  'ДОБРО ПОЖАЛОВАТЬ': 'Welcome',
  'ПОРЯДОК · ПУНКТУАЛЬНОСТЬ · ЧАЙ': 'Order · Punctuality · Tea',
};

const RED = '#a3261b';
const GOLD = '#e8c25a';

// ------------------------------------------------------------------------------------------ the Kommandatura

/** The Kommandatura's orders: a Russian heading, an English title, four numbered items, a signature. */
function order(id: string, ru: string, title: string, items: string[], signed: string): Face {
  return {
    id,
    voice: 'garrison',
    style: 'order',
    w: 1.3,
    h: 1.0,
    ppm: 300,
    lines: [
      { text: ru, size: 1.25, font: 'sans' },
      { text: title, size: 0.95, font: 'serif' },
      ...items.map((t, i) => ({ text: `${i + 1}.  ${t}`, size: 0.62, font: 'serif' as const, bold: false, align: 'left' as const })),
      { text: signed, size: 0.55, font: 'serif', bold: false },
    ],
  };
}

export const ORDERS: readonly Face[] = [
  order(
    'order-guildhall',
    'ПРИКАЗ № 114',
    'KOMMANDATURA DARTMOUTH · ORDER No. 114',
    [
      'Tea is served at 11.00 and at 16.00. Not before.',
      'Queues will form on the left.',
      'Gulls are not to be fed, encouraged or addressed.',
      'All forms are to be completed in triplicate, in ink.',
    ],
    'For the Commandant: A. GRUSHKOV, Colonel',
  ),
  order(
    'order-market',
    'ОБЪЯВЛЕНИЕ',
    'NOTICE TO TRADERS · THE MARKET',
    [
      'Market days are Tuesday and Friday, as before.',
      'The pasty is not a controlled item.',
      'Fish will be weighed. Gulls will be counted.',
      'Complaints on Form 9, at Room 2, the Guildhall.',
    ],
    'For the Commandant: Finance Section',
  ),
  order(
    'order-ferry',
    'ПРИКАЗ № 117',
    'THE LOWER FERRY · ORDER No. 117',
    [
      'Passengers will show their permits on request.',
      'Vehicles wait in line. A horn is not a request.',
      'The barrier is raised. This is not an invitation.',
      'Gulls travel at their own risk.',
    ],
    'For the Commandant: A. GRUSHKOV, Colonel',
  ),
  order(
    'order-kingswear',
    'ОБЪЯВЛЕНИЕ',
    'TRAVEL BEYOND NEWTON ABBOT',
    [
      'A permit is needed. Apply on Form 17.',
      'A lost permit is reported on Form 17A.',
      'A lost Form 17A is reported in person.',
      'Room 2, the Guildhall. Not on Wednesdays.',
    ],
    'For the Commandant: Movements Section',
  ),
  order(
    'order-antigull',
    'ВНИМАНИЕ',
    'THE ANTI-GULL SECTION',
    [
      'The Section is open from 09.00 to 17.00.',
      'Report any gull seen acting with purpose.',
      'Do not approach the gull.',
      'Do not argue with the gull.',
    ],
    'G. BOROVSKY, Private, the Anti-Gull Section',
  ),
];

/** Banners: red cloth, gold letters, read across the river. */
export const BANNERS: readonly Face[] = [
  {
    id: 'banner-college',
    voice: 'garrison',
    style: 'banner',
    w: 36,
    h: 3.6,
    ppm: 44,
    flight: true,
    emblem: 'lozenge',
    lines: [
      { text: 'KOMMANDATURA OF THE SOUTH-WESTERN DISTRICT', size: 1.3, font: 'condensed' },
      { text: 'ВОЕННАЯ КОМЕНДАТУРА', size: 0.8, font: 'condensed' },
    ],
  },
  {
    id: 'banner-tea',
    voice: 'garrison',
    style: 'banner',
    w: 3.4,
    h: 10,
    ppm: 40,
    flight: true,
    emblem: 'lozenge',
    lines: [
      { text: 'МИР', size: 1.4, font: 'condensed' },
      { text: 'ТРУД', size: 1.4, font: 'condensed' },
      { text: 'ЧАЙ', size: 1.4, font: 'condensed' },
      { text: 'PEACE · LABOUR · TEA', size: 0.42, font: 'condensed' },
    ],
  },
  {
    id: 'banner-guildhall',
    voice: 'garrison',
    style: 'banner',
    w: 15,
    h: 1.8,
    ppm: 64,
    flight: true,
    emblem: 'lozenge',
    lines: [
      { text: 'FRATERNAL ASSISTANCE · NOW IN ITS FIFTH YEAR', size: 1.2, font: 'condensed' },
      { text: 'БРАТСКАЯ ПОМОЩЬ', size: 0.8, font: 'condensed' },
    ],
  },
  {
    id: 'banner-embankment',
    voice: 'garrison',
    style: 'banner',
    w: 13,
    h: 1.9,
    ppm: 60,
    flight: true,
    emblem: 'lozenge',
    lines: [
      { text: 'ORDER · PUNCTUALITY · TEA', size: 1.3, font: 'condensed' },
      { text: 'ПОРЯДОК · ПУНКТУАЛЬНОСТЬ · ЧАЙ', size: 0.75, font: 'condensed' },
    ],
  },
  {
    id: 'banner-kingswear',
    voice: 'garrison',
    style: 'banner',
    w: 7.2,
    h: 2.4,
    ppm: 64,
    flight: true,
    emblem: 'lozenge',
    lines: [
      { text: 'ДОБРО ПОЖАЛОВАТЬ', size: 0.75, font: 'condensed' },
      { text: 'WELCOME TO THE', size: 1, font: 'condensed' },
      { text: 'SOUTH-WESTERN DISTRICT', size: 1, font: 'condensed' },
    ],
  },
];

export const FLAG: Face = { id: 'flag', voice: 'garrison', style: 'flag', w: 1.8, h: 1.2, ppm: 64, emblem: 'lozenge', lines: [] };

/** At the checkpoints. The boxes are empty: the card says why. */
export const CHECKPOINT: readonly Face[] = [
  {
    id: 'checkpoint',
    voice: 'garrison',
    style: 'checkpoint',
    w: 1.1,
    h: 0.8,
    ppm: 220,
    lines: [
      { text: 'КПП', size: 1.3, font: 'sans' },
      { text: 'CHECKPOINT', size: 0.9, font: 'sans' },
      { text: 'HALT! PERMITS, PLEASE.', size: 0.7, font: 'sans' },
    ],
  },
  {
    id: 'card-tea',
    voice: 'garrison',
    style: 'card',
    w: 0.42,
    h: 0.3,
    ppm: 360,
    lines: [
      { text: 'ПЕРЕРЫВ', size: 1.2, font: 'sans' },
      { text: 'AT TEA', size: 1, font: 'hand' },
    ],
  },
  {
    id: 'barrier-hours',
    voice: 'garrison',
    style: 'checkpoint',
    w: 0.7,
    h: 0.42,
    ppm: 260,
    lines: [
      { text: 'BARRIER', size: 1, font: 'sans' },
      { text: 'LOWERED 23.00 TO 06.00', size: 0.7, font: 'sans', bold: false },
    ],
  },
  {
    id: 'queue',
    voice: 'garrison',
    style: 'checkpoint',
    w: 0.9,
    h: 0.6,
    ppm: 240,
    lines: [
      { text: 'ОЧЕРЕДЬ', size: 1, font: 'sans' },
      { text: 'QUEUE HERE', size: 1, font: 'sans' },
      { text: 'FOR TEA COUPONS', size: 0.7, font: 'sans', bold: false },
    ],
  },
];

/** Posters pasted on walls: the garrison's, and the Anti-Gull Section's. */
export const POSTERS: readonly Face[] = [
  {
    id: 'poster-seen',
    voice: 'garrison',
    style: 'poster',
    bg: '#efe6cc',
    fg: '#1b1b1b',
    w: 0.6,
    h: 0.86,
    ppm: 300,
    emblem: 'gull',
    lines: [
      { text: 'HAVE YOU SEEN', size: 0.9, font: 'slab' },
      { text: 'THIS GULL?', size: 1.1, font: 'slab', fg: RED },
      { text: '', size: 3.2 },
      { text: 'Report all sightings to', size: 0.5, font: 'serif', bold: false },
      { text: 'THE ANTI-GULL SECTION', size: 0.62, font: 'sans' },
    ],
  },
  {
    id: 'poster-feed',
    voice: 'garrison',
    style: 'poster',
    bg: RED,
    fg: '#f4ecd6',
    w: 0.62,
    h: 0.86,
    ppm: 300,
    flight: true,
    lines: [
      { text: 'НЕ КОРМИТЬ ЧАЕК', size: 0.7, font: 'condensed', fg: GOLD },
      { text: 'DO NOT', size: 1.2, font: 'condensed' },
      { text: 'FEED', size: 1.2, font: 'condensed' },
      { text: 'THE GULLS', size: 1.2, font: 'condensed' },
      { text: 'BY ORDER', size: 0.7, font: 'condensed', fg: GOLD },
    ],
  },
  {
    id: 'poster-crumbs',
    voice: 'garrison',
    style: 'poster',
    bg: '#2f4a6b',
    fg: '#f3ead2',
    w: 0.6,
    h: 0.86,
    ppm: 300,
    emblem: 'gull',
    lines: [
      { text: 'CARELESS', size: 1, font: 'slab' },
      { text: 'CRUMBS', size: 1, font: 'slab' },
      { text: '', size: 2.6 },
      { text: 'FEED GULLS', size: 1, font: 'slab', fg: GOLD },
    ],
  },
  {
    id: 'poster-ration',
    voice: 'garrison',
    style: 'poster',
    bg: '#f1ead6',
    fg: '#1b1b1b',
    w: 0.6,
    h: 0.84,
    ppm: 300,
    lines: [
      { text: 'TEA', size: 1.6, font: 'slab', fg: RED },
      { text: 'Ration: 2 oz. a head', size: 0.6, font: 'serif' },
      { text: 'a week', size: 0.6, font: 'serif' },
      { text: 'Coupons at the Guildhall', size: 0.48, font: 'serif', bold: false },
      { text: 'Chips are not rationed.', size: 0.48, font: 'serif', bold: false },
      { text: 'Yet.', size: 0.48, font: 'serif', bold: false },
    ],
  },
  {
    id: 'poster-queue',
    voice: 'garrison',
    style: 'poster',
    bg: '#e9c96a',
    fg: '#1e1e1e',
    w: 0.6,
    h: 0.84,
    ppm: 300,
    lines: [
      { text: 'THE', size: 0.6, font: 'condensed' },
      { text: 'KOMMANDATURA', size: 0.8, font: 'condensed' },
      { text: 'THANKS YOU', size: 1, font: 'condensed', fg: RED },
      { text: 'FOR', size: 0.6, font: 'condensed' },
      { text: 'QUEUEING', size: 1.2, font: 'condensed', fg: RED },
    ],
  },
  {
    id: 'poster-carbon',
    voice: 'garrison',
    style: 'poster',
    bg: '#f4f1e8',
    fg: '#202020',
    w: 0.5,
    h: 0.62,
    ppm: 300,
    lines: [
      { text: 'LOST', size: 1.4, font: 'slab' },
      { text: 'One carbon copy.', size: 0.6, font: 'serif', bold: false },
      { text: 'Of no interest.', size: 0.6, font: 'serif', bold: false },
      { text: 'Return to Finance Section.', size: 0.5, font: 'serif', bold: false },
      { text: 'Reward: 6d.', size: 0.6, font: 'serif' },
    ],
  },
  {
    id: 'poster-lights',
    voice: 'garrison',
    style: 'poster',
    bg: '#22262b',
    fg: '#f0e7cf',
    w: 0.6,
    h: 0.84,
    ppm: 300,
    lines: [
      { text: 'LIGHTS OUT', size: 1.2, font: 'condensed', fg: GOLD },
      { text: 'AT 23.00', size: 1.1, font: 'condensed' },
      { text: 'Wireless sets included.', size: 0.48, font: 'serif', bold: false },
      { text: 'Gulls are presumed', size: 0.48, font: 'serif', bold: false },
      { text: 'to be asleep.', size: 0.48, font: 'serif', bold: false },
    ],
  },
];

// ------------------------------------------------------------------------------------- British officialdom

export const BRITISH: readonly Face[] = [
  {
    id: 'gardens-byelaws',
    voice: 'borough',
    style: 'borough',
    w: 1.5,
    h: 1.15,
    ppm: 240,
    lines: [
      { text: 'BOROUGH OF DARTMOUTH', size: 0.9, font: 'serif' },
      { text: 'ROYAL AVENUE GARDENS', size: 1.1, font: 'serif' },
      { text: 'No ball games. No cycling.', size: 0.6, font: 'serif', bold: false },
      { text: 'Dogs to be kept on a lead.', size: 0.6, font: 'serif', bold: false },
      { text: 'Persons will keep off the grass.', size: 0.6, font: 'serif', bold: false },
      { text: 'BY ORDER  ·  TOWN CLERK', size: 0.5, font: 'serif', bold: false },
    ],
  },
  {
    id: 'grass',
    voice: 'borough',
    style: 'borough',
    w: 0.62,
    h: 0.26,
    ppm: 300,
    lines: [{ text: 'KEEP OFF THE GRASS', size: 1, font: 'serif' }],
  },
  {
    id: 'deckchairs',
    voice: 'borough',
    style: 'borough',
    w: 1.0,
    h: 0.7,
    ppm: 260,
    lines: [
      { text: 'DECK CHAIRS', size: 1.2, font: 'serif' },
      { text: '6d a session', size: 0.8, font: 'serif', bold: false },
      { text: 'Tickets from the attendant', size: 0.55, font: 'serif', bold: false },
      { text: 'BOROUGH OF DARTMOUTH', size: 0.5, font: 'serif', bold: false },
    ],
  },
  {
    id: 'dog-licence',
    voice: 'borough',
    style: 'poster',
    bg: '#f2efe4',
    fg: '#1b1b1b',
    w: 0.56,
    h: 0.78,
    ppm: 300,
    lines: [
      { text: 'BOROUGH OF DARTMOUTH', size: 0.5, font: 'serif' },
      { text: 'DOG', size: 1.1, font: 'serif' },
      { text: 'LICENCES', size: 1.1, font: 'serif' },
      { text: 'are now due. 7s. 6d.', size: 0.55, font: 'serif', bold: false },
      { text: 'At the Guildhall, 10 till 4.', size: 0.48, font: 'serif', bold: false },
    ],
  },
  {
    id: 'harbour-speed',
    voice: 'harbour',
    style: 'notice',
    w: 1.4,
    h: 1.0,
    ppm: 240,
    lines: [
      { text: 'NOTICE', size: 1.2, font: 'serif' },
      { text: 'SPEED LIMIT IN THE HARBOUR', size: 0.7, font: 'serif' },
      { text: '6 KNOTS', size: 1.1, font: 'serif' },
      { text: 'Persons feeding gulls from the quay', size: 0.5, font: 'serif', bold: false },
      { text: 'will be spoken to.', size: 0.5, font: 'serif', bold: false },
      { text: 'BY ORDER  ·  HARBOUR MASTER', size: 0.5, font: 'serif', bold: false },
    ],
  },
  {
    id: 'tide-tables',
    voice: 'harbour',
    style: 'notice',
    w: 0.9,
    h: 0.55,
    ppm: 260,
    lines: [
      { text: 'TIDE TABLES 1967', size: 1, font: 'serif' },
      { text: 'Sixpence, at the Harbour Office', size: 0.6, font: 'serif', bold: false },
    ],
  },
  {
    id: 'regatta',
    voice: 'borough',
    style: 'poster',
    bg: '#1f3a6b',
    fg: '#f4efe0',
    w: 0.66,
    h: 0.9,
    ppm: 300,
    lines: [
      { text: 'DARTMOUTH', size: 0.8, font: 'serif' },
      { text: 'ROYAL REGATTA', size: 1.1, font: 'serif', fg: GOLD },
      { text: '24, 25, 26 AUGUST', size: 0.8, font: 'serif' },
      { text: 'Rowing · Sailing · Fireworks', size: 0.5, font: 'serif', bold: false },
      { text: 'Subject to permit', size: 0.45, font: 'serif', bold: false },
      { text: '(Form 12, in triplicate)', size: 0.45, font: 'serif', bold: false },
    ],
  },
  {
    id: 'parish',
    voice: 'parish',
    style: 'parish',
    w: 1.3,
    h: 1.0,
    ppm: 260,
    lines: [
      { text: 'KINGSWEAR PARISH', size: 0.9, font: 'serif' },
      { text: 'FLOWER SHOW', size: 1.0, font: 'serif' },
      { text: 'Saturday 22nd July, in the Square', size: 0.55, font: 'serif', bold: false },
      { text: 'Marrows to be entered by 10 a.m.', size: 0.55, font: 'serif', bold: false },
      { text: 'The garrison’s officer will judge the jam.', size: 0.5, font: 'serif', bold: false },
      { text: 'His decision is final.', size: 0.5, font: 'serif', bold: false },
      { text: 'Whist drive, Tuesdays, 7.30.', size: 0.5, font: 'serif', bold: false },
    ],
  },
  {
    id: 'jumble',
    voice: 'parish',
    style: 'poster',
    bg: '#f6efd9',
    fg: '#2a2a2a',
    w: 0.5,
    h: 0.66,
    ppm: 300,
    lines: [
      { text: 'JUMBLE', size: 1.1, font: 'slab', fg: '#2f5a3a' },
      { text: 'SALE', size: 1.1, font: 'slab', fg: '#2f5a3a' },
      { text: 'Church Hall, Saturday 2.30', size: 0.5, font: 'serif', bold: false },
      { text: 'Admission 3d. Teas.', size: 0.5, font: 'serif', bold: false },
    ],
  },
  {
    id: 'railway-fares',
    voice: 'railway',
    style: 'notice',
    w: 1.2,
    h: 0.9,
    ppm: 260,
    lines: [
      { text: 'BRITISH RAILWAYS', size: 0.9, font: 'sans' },
      { text: 'CHEAP DAY RETURN TICKETS', size: 0.75, font: 'sans' },
      { text: 'Paignton 3s. 9d.   Torquay 4s. 3d.', size: 0.6, font: 'sans', bold: false },
      { text: 'Newton Abbot 6s. 0d.', size: 0.6, font: 'sans', bold: false },
      { text: 'Passengers must show tickets', size: 0.5, font: 'sans', bold: false },
      { text: 'and travel permits on demand.', size: 0.5, font: 'sans', bold: false },
    ],
  },
  {
    id: 'railway-ferry',
    voice: 'railway',
    style: 'notice',
    w: 1.1,
    h: 0.6,
    ppm: 260,
    lines: [
      { text: 'TO THE FERRY', size: 1, font: 'sans' },
      { text: 'for Dartmouth', size: 0.7, font: 'sans', bold: false },
    ],
  },
];

// ------------------------------------------------------------------------------------------- 1967, at street level

export const TRADE: readonly Face[] = [
  { id: 'chalk-teas', voice: 'trade', style: 'chalk', w: 0.56, h: 0.78, ppm: 300, lines: [{ text: 'TEAS', size: 1.3, font: 'hand' }, { text: '4d a cup', size: 0.8, font: 'hand' }, { text: 'Toasted teacake 6d', size: 0.6, font: 'hand' }, { text: 'Ration books', size: 0.55, font: 'hand' }, { text: 'please', size: 0.55, font: 'hand' }] },
  { id: 'chalk-crab', voice: 'trade', style: 'chalk', w: 0.56, h: 0.78, ppm: 300, lines: [{ text: 'FRESH', size: 1, font: 'hand' }, { text: 'CRAB', size: 1.3, font: 'hand' }, { text: 'Sandwiches 1/6', size: 0.7, font: 'hand' }, { text: 'Dressed crab 3/-', size: 0.7, font: 'hand' }] },
  { id: 'chalk-chips', voice: 'trade', style: 'chalk', w: 0.56, h: 0.78, ppm: 300, lines: [{ text: 'FISH', size: 1.1, font: 'hand' }, { text: '& CHIPS', size: 1.1, font: 'hand' }, { text: 'Cod 1/9  Chips 6d', size: 0.65, font: 'hand' }, { text: 'Chips not rationed', size: 0.55, font: 'hand' }] },
  { id: 'chalk-trips', voice: 'trade', style: 'chalk', w: 0.6, h: 0.82, ppm: 300, lines: [{ text: 'RIVER TRIPS', size: 1, font: 'hand' }, { text: 'to Totnes', size: 0.8, font: 'hand' }, { text: '5/- return', size: 0.8, font: 'hand' }, { text: 'Next boat 2.30', size: 0.6, font: 'hand' }, { text: 'Permits on board', size: 0.55, font: 'hand' }] },
  { id: 'chalk-ices', voice: 'trade', style: 'chalk', w: 0.5, h: 0.7, ppm: 300, lines: [{ text: 'ICES', size: 1.4, font: 'hand' }, { text: 'Cornets 6d', size: 0.7, font: 'hand' }, { text: 'Wafers 4d', size: 0.7, font: 'hand' }] },
  { id: 'chalk-mackerel', voice: 'trade', style: 'chalk', w: 0.56, h: 0.78, ppm: 300, lines: [{ text: 'MACKEREL', size: 1, font: 'hand' }, { text: 'fresh today', size: 0.7, font: 'hand' }, { text: '1/- a pound', size: 0.7, font: 'hand' }, { text: 'No gulls', size: 0.6, font: 'hand' }] },
  { id: 'enamel-tea', voice: 'trade', style: 'enamel', bg: '#1f4f8f', fg: '#ffffff', w: 0.9, h: 0.32, ppm: 260, lines: [{ text: 'TEA', size: 1, font: 'serif' }] },
  { id: 'enamel-tobacco', voice: 'trade', style: 'enamel', bg: '#7a1e1e', fg: '#f6e7b0', w: 1.0, h: 0.3, ppm: 260, lines: [{ text: 'TOBACCO', size: 1, font: 'serif' }] },
  { id: 'enamel-cycles', voice: 'trade', style: 'enamel', bg: '#21502f', fg: '#ffffff', w: 1.0, h: 0.3, ppm: 260, lines: [{ text: 'CYCLES · REPAIRS', size: 1, font: 'sans' }] },
  { id: 'enamel-ices', voice: 'trade', style: 'enamel', bg: '#f3f0e6', fg: '#a3261b', w: 0.7, h: 0.32, ppm: 260, lines: [{ text: 'ICES', size: 1, font: 'sans' }] },
  { id: 'enamel-stamps', voice: 'trade', style: 'enamel', bg: '#a3261b', fg: '#ffffff', w: 0.8, h: 0.28, ppm: 260, lines: [{ text: 'STAMPS', size: 1, font: 'sans' }] },
  { id: 'enamel-billeted', voice: 'trade', style: 'enamel', bg: '#f3f0e6', fg: '#1b1b1b', w: 0.8, h: 0.34, ppm: 260, lines: [{ text: 'NO VACANCIES', size: 1, font: 'serif' }, { text: '(billeted)', size: 0.7, font: 'serif', bold: false }] },
  { id: 'bike-plate', voice: 'trade', style: 'enamel', bg: '#f3f0e6', fg: '#21502f', w: 0.5, h: 0.14, ppm: 300, lines: [{ text: 'FAMILY BAKER', size: 1, font: 'serif' }] },
];

/** The Cinema's bills: invented films (no real film, studio or star). */
export const FILMS: readonly Face[] = [
  { id: 'film-tea', voice: 'cinema', style: 'film', bg: '#e9b93a', fg: '#1d1d1d', w: 0.75, h: 1.0, ppm: 260, lines: [{ text: 'NOW SHOWING', size: 0.5, font: 'sans' }, { text: 'TEA FOR', size: 1.2, font: 'condensed', fg: '#a3261b' }, { text: 'FORTY', size: 1.6, font: 'condensed', fg: '#a3261b' }, { text: 'A comedy of rations', size: 0.5, font: 'serif', bold: false }, { text: 'U', size: 0.8, font: 'sans' }] },
  { id: 'film-carbon', voice: 'cinema', style: 'film', bg: '#1b2433', fg: '#f2e9d2', w: 0.75, h: 1.0, ppm: 260, lines: [{ text: 'ALSO', size: 0.5, font: 'sans' }, { text: 'THE THIRD', size: 1.1, font: 'condensed', fg: '#e8c25a' }, { text: 'CARBON', size: 1.6, font: 'condensed', fg: '#e8c25a' }, { text: 'Somebody filed it.', size: 0.5, font: 'serif', bold: false }, { text: 'A', size: 0.8, font: 'sans' }] },
  { id: 'film-ferry', voice: 'cinema', style: 'film', bg: '#2a5d58', fg: '#f4efe0', w: 0.75, h: 1.0, ppm: 260, lines: [{ text: 'NEXT WEEK', size: 0.5, font: 'sans' }, { text: 'NIGHT', size: 1.3, font: 'condensed' }, { text: 'FERRY', size: 1.5, font: 'condensed' }, { text: 'The last crossing is at 10.45', size: 0.45, font: 'serif', bold: false }, { text: 'A', size: 0.8, font: 'sans' }] },
  { id: 'cinema-name', voice: 'cinema', style: 'borough', w: 4.4, h: 0.7, ppm: 120, flight: true, lines: [{ text: 'THE CINEMA', size: 1, font: 'serif' }] },
  { id: 'cinema-times', voice: 'cinema', style: 'notice', w: 0.9, h: 0.5, ppm: 260, lines: [{ text: 'CONTINUOUS FROM 2 P.M.', size: 0.9, font: 'sans' }, { text: 'Stalls 2/6  Circle 3/6', size: 0.7, font: 'sans', bold: false }] },
];

// --------------------------------------------------------------------------------------------- from the air

export const ROOF: Face = {
  id: 'roof-gulls',
  voice: 'garrison',
  style: 'paint',
  w: 13,
  h: 14,
  ppm: 26,
  flight: true,
  lines: [
    { text: 'GULLS', size: 1.3, font: 'condensed' },
    { text: 'KEEP OFF', size: 1.3, font: 'condensed' },
    { text: 'BY ORDER', size: 0.7, font: 'condensed' },
  ],
};

/** Every face, once. */
export const FACES: readonly Face[] = [...ORDERS, ...BANNERS, FLAG, ...CHECKPOINT, ...POSTERS, ...BRITISH, ...TRADE, ...FILMS, ROOF];

export const faceById = (id: string): Face => {
  const f = FACES.find((x) => x.id === id);
  if (!f) throw new Error(`dressing: no face ${id}`);
  return f;
};
