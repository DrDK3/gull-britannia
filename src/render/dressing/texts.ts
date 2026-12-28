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
  | 'banner' // red cloth, gold letters, the hammer and sickle
  | 'flag' // the red flag with the Union Flag in its canton (render/occupationEnsigns.ts), no words
  | 'card' // a hanging card on a sentry box
  | 'checkpoint' // a striped checkpoint board: white with a red edge
  | 'borough' // white on black, a white edge (the borough's boards, as src/render/landmarks67/signs.ts)
  | 'notice' // black on white, a black edge (the Harbour Master, the railway)
  | 'parish' // cream on dark green
  | 'poster' // a printed bill: its own colours
  | 'chalk' // chalk on a blackboard
  | 'enamel' // an enamel plate: white letters on a colour, a white rim
  | 'paint' // letters alone, painted on a roof
  | 'film' // a cinema bill
  | 'window'; // a kiosk's window: the papers pegged in a row (drawn from `papers`), no lines

/**
 * Who speaks. `press` is the papers in the garrison's kiosks (real Soviet titles of 1967 as plain words, and the
 * occupation's own); `kino` is the Kommandatura's Film Section (its picture at The Cinema).
 */
export type Voice = 'garrison' | 'borough' | 'harbour' | 'parish' | 'railway' | 'trade' | 'cinema' | 'press' | 'kino';

/** Voices that may write Russian (from `RUSSIAN` only). */
export const RUSSIAN_VOICES: ReadonlySet<Voice> = new Set(['garrison', 'press', 'kino']);

/**
 * A picture painted on a face, in a box given as shares of the face (x, y its top-left corner), behind the lines.
 * - `premier`: the Premier's portrait (invented: see PREMIER); `v` 0 looks to the reader's left and up, 1 straight up
 *   (vigilant), 2 raises his glass. `ink` the dark ink, `ink2` the second (hat band, tea); `skin` the flat face.
 * - `inspector`: the film's hero in silhouette (hat, coat, the rubber stamp held up), in `ink`.
 * - `sun`: rays from the box's bottom middle, in `ink` on the face's ground; `samovar`: a samovar in `ink`.
 * - `oval`: a plain oval of `ink` (a portrait's ground); `band`: a slanting band of `ink` across the box.
 * - `gull`: the Anti-Gull Section's gull, in `ink`; `block`: a plain rectangle of `ink`; `print`: columns of grey
 *   lines standing for a paper's small print, in `ink`.
 */
export interface Art {
  kind: 'premier' | 'inspector' | 'sun' | 'samovar' | 'oval' | 'band' | 'gull' | 'block' | 'print';
  x: number;
  y: number;
  w: number;
  h: number;
  ink?: string;
  ink2?: string;
  skin?: string;
  v?: number;
}

/** A newspaper or magazine in a kiosk's window: its title, date line and one headline (Russian from `RUSSIAN`). */
export interface Paper {
  title: string;
  date: string;
  headline?: string;
  /** A magazine: a coloured cover with a picture (`pic`) instead of columns of print. */
  cover?: string;
  pic?: 'samovar' | 'gull' | 'sun';
  /** The title's ink (a plain period face; never a real masthead's lettering). */
  ink?: string;
}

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
  /** A picture on the face: the garrison's lozenge, a gull's silhouette, or the hammer and sickle. */
  emblem?: 'lozenge' | 'gull' | 'sickle';
  /** Meant to be read from the air or across the river: kept short (60 characters a line or fewer). */
  flight?: boolean;
  /** Pixels per metre on the atlas: about 256 for what is read at arm's length, less for what is read from afar. */
  ppm?: number;
  /** Pictures behind the lines (the Premier, the film's inspector, rays, a samovar). */
  art?: Art[];
  /** The share of the face kept clear round the lines, where the style's own (atlas.ts insets) will not do. */
  pad?: { top: number; bottom: number; left: number; right: number };
  /** A kiosk window's papers, left to right. */
  papers?: Paper[];
}

/**
 * The Russian the dressing uses, with what it says. Short, common, official phrases only (checked against standard
 * usage: these are the words on real notices and banners of the period, not translations of the game's jokes).
 */
export const RUSSIAN: Readonly<Record<string, string>> = {
  'ВОЕННАЯ КОМЕНДАТУРА': 'Military commandant’s office (the Kommandatura)',
  'КОМЕНДАТУРА': 'Commandant’s office (the Kommandatura)',
  'ПРИКАЗ № 114': 'Order No. 114',
  'ПРИКАЗ № 117': 'Order No. 117',
  'ОБЪЯВЛЕНИЕ': 'Notice',
  'ВНИМАНИЕ': 'Attention',
  'СТОЙ': 'Halt',
  'КПП': 'Checkpoint (kontrolno-propusknoi punkt)',
  'ПЕРЕРЫВ': 'Closed for a break (the card on a shop door)',
  'ОЧЕРЕДЬ': 'Queue',
  'МИР': 'Peace',
  'ТРУД': 'Labour (and Trud, the trade unions’ daily, in the kiosks)',
  'ЧАЙ': 'Tea',
  // Gull Britannia: (trains) the garrison's timetable board at Kingswear station.
  'РАСПИСАНИЕ': 'Timetable',
  'ВОВРЕМЯ · ПРЕДВАРИТЕЛЬНО': 'On time · provisionally',
  // Gull Britannia (agent garrison): the guards' posts' notice.
  'ОХРАНЯЕМЫЙ ОБЪЕКТ': 'Guarded site (literally, a guarded object)',
  'НЕ КОРМИТЬ': 'Do not feed (the poster’s first line)',
  ЧАЕК: 'the gulls (its second)',
  // Gull Britannia (agent battery): the missile batteries' gates. The usual words on a military site's fence.
  'ЗАПРЕТНАЯ ЗОНА': 'Prohibited zone',
  'БРАТСКАЯ ПОМОЩЬ': 'Fraternal assistance',
  'ДОБРО ПОЖАЛОВАТЬ': 'Welcome',
  'ПОРЯДОК · ПУНКТУАЛЬНОСТЬ · ЧАЙ': 'Order · Punctuality · Tea',
  // Gull Britannia (station67): the garrison's name board at Kingswear station's front (src/render/landmarks67/kingswear.ts).
  'СТАНЦИЯ': 'Station',
  'КИНГСУИР': 'Kingswear, in Russian letters',
  // The Premier's posters: standard slogans of the period, each as it stood on posters and banners.
  'СЛАВА ТРУДУ': 'Glory to labour',
  'МИРУ — МИР': 'Peace to the world',
  'НЕ БОЛТАЙ': 'Don’t gossip (the wartime poster’s words)',
  'БУДЬ БДИТЕЛЕН': 'Be vigilant',
  'ПЯТИЛЕТКУ — В ЧЕТЫРЕ ГОДА': 'The five-year plan in four years',
  'ДОГНАТЬ И ПЕРЕГНАТЬ': 'Catch up and overtake',
  'ВСЕГДА ГОТОВ': 'Always ready (the Pioneers’ answer)',
  'ПЯТИЛЕТКУ —': 'The five-year plan… (the slogan below, set on two lines)',
  'В ЧЕТЫРЕ ГОДА': '…in four years (the slogan’s second line)',
  'ПРИКАЗ № 118': 'Order No. 118',
  // The kiosks: their sign, and the papers of 1967 as plain words (titles only: no masthead, emblem or layout).
  'ГАЗЕТЫ · ЖУРНАЛЫ': 'Newspapers · Magazines',
  'ПРАВДА': 'Pravda (“Truth”), the Party’s daily',
  'ИЗВЕСТИЯ': 'Izvestia (“News”), the government’s daily',
  'КРАСНАЯ ЗВЕЗДА': 'Red Star, the army’s daily',
  'СОВЕТСКИЙ СПОРТ': 'Soviet Sport, a daily',
  'ОГОНЁК': 'Ogonyok (“Little flame”), a weekly magazine',
  'КРОКОДИЛ': 'Krokodil (“Crocodile”), the satirical magazine',
  '17 июня 1967 г.': '17 June 1967 (a Saturday)',
  'ИЮНЬ 1967': 'June 1967',
  // The occupation's own papers (invented): the Kommandatura's bulletin, and Fraternal Assistance (above).
  'ВЕСТНИК КОМЕНДАТУРЫ': 'The Kommandatura’s Bulletin (invented)',
  // The Cinema: the Film Section's picture. "You only wait twice": one word from the 1967 film's Russian title.
  'ЖДЁШЬ ТОЛЬКО': 'You only wait (the Film Section’s picture, its title on two rows: invented)',
  ДВАЖДЫ: 'twice',
  // Gull Britannia (the lead; the owner's list of 15 December 2026): the gulls' curfew and travel restriction, the
  // Cultural Section's two bills and next year's festival.
  'ПРИКАЗ № 119': 'Order No. 119',
  КОМЕНДАНТСКИЙ: 'Curfew: the commandant’s… (the bill’s first line)',
  'ЧАС ДЛЯ ЧАЕК': '…hour, for gulls (its second)',
  'ТОЛЬКО ДЛЯ ДАРТМУТСКИХ ЧАЕК': 'For Dartmouth gulls only',
  'ТОЛЬКО ДЛЯ': 'Only for… (the line above, set on two lines)',
  'ДАРТМУТСКИХ ЧАЕК': '…Dartmouth gulls (its second line)',
  'НОВАЯ ПЛАСТИНКА': 'A new record (a gramophone record)',
  'ПОЗОР': 'Shame (the word at the head of a board of shame)',
  'В БУДУЩЕМ ГОДУ': 'Next year',
  'НАРОДНЫЙ МОРСКОЙ ПРАЗДНИК': 'People’s maritime festival',
  // Gull Britannia: (flotilla) the board at a patrol vessel's gangway (src/render/afloat/patrol1967.ts): standard words.
  // Gull Britannia: (waterside, D178) the card in the glass of Kingswear's telephone kiosk: ordinary words.
  'ГОВОРИТЕ МЕДЛЕННО': 'Speak slowly',
  'ТРАП': 'Gangway (a ship’s ladder or brow)',
  'ПОСТОРОННИМ ВХОД ВОСПРЕЩЁН': 'No entry to unauthorised persons (the standard notice)',
};

/**
 * The Premier of the occupation: invented, a man nobody was (no real leader's name or likeness). Kipyatok is the
 * boiling water from the samovar. Checked against the Soviet Union's premiers, general secretaries and heads of state
 * and the Politburo of 1967, and Russia's leaders since: none is called anything like it.
 */
export const PREMIER = { en: 'K. K. KIPYATKOV', title: 'PREMIER K. K. KIPYATKOV' } as const;

/** The film's hero (invented): an inspector of the Kommandatura's forms, armed with a rubber stamp and a thermos. */
export const INSPECTOR = 'INSPECTOR V. V. SHTAMPOV';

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
    ppm: 260,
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
  // Gull Britannia (agent garrison): on the guards' posts at the stations and S-197's berth.
  // (At 240 pixels a metre, not 260: the atlas is full at 2048 px, and this is read from the pavement.)
  {
    ...order(
      'order-post',
      'ОХРАНЯЕМЫЙ ОБЪЕКТ',
      'A GUARDED PLACE · THE GUARD COMPANY',
      [
        'Do not loiter. Loitering is for the garrison.',
        'Do not feed the sentry. He has his tea.',
        'Photographs on Form 22, in advance.',
        'Gulls: see Form 36-T, in triplicate.',
      ],
      'For the Commandant: the Guard Company',
    ),
    ppm: 240,
  },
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
  // Gull Britannia: (trains) the garrison's timetable at Kingswear station, in two languages. Every train on the
  // branch is the 10.15 (src/gull/game/trains.ts), and every one of them is on time, provisionally.
  {
    id: 'timetable-kingswear',
    voice: 'garrison',
    style: 'order',
    w: 1.3,
    h: 1.0,
    ppm: 260,
    lines: [
      { text: 'РАСПИСАНИЕ', size: 1.25, font: 'sans' },
      { text: 'KINGSWEAR · TRAINS', size: 0.95, font: 'serif' },
      { text: '10.15  Paignton      ON TIME (PROVISIONAL)', size: 0.6, font: 'serif', bold: false, align: 'left' },
      { text: '10.15  Newton Abbot  ON TIME (PROVISIONAL)', size: 0.6, font: 'serif', bold: false, align: 'left' },
      { text: '10.15  Paddington    ON TIME (PROVISIONAL)', size: 0.6, font: 'serif', bold: false, align: 'left' },
      { text: 'ВОВРЕМЯ · ПРЕДВАРИТЕЛЬНО', size: 0.62, font: 'sans' },
      { text: 'For the Commandant: Movements Section', size: 0.55, font: 'serif', bold: false },
    ],
  },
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
  // Gull Britannia: (goods) by the wharf's line in Kingswear's goods yard.
  order(
    'order-goods',
    'ВНИМАНИЕ',
    'KINGSWEAR GOODS · TRANSPORT SECTION',
    [
      'Forms, blank, travel in open wagons.',
      'Forms, completed, travel sheeted.',
      'A wagon marked RETURN EMPTY will be returned.',
      'It will be counted first. It counts as one.',
    ],
    'For the Commandant: the Transport Section',
  ),
  // Gull Britannia (agent battery, O-54): at the gates of the missile batteries (src/gull/game/battery.ts).
  {
    ...order(
      'order-battery',
      'ЗАПРЕТНАЯ ЗОНА',
      'A MISSILE BATTERY · THE AIR DEFENCE TROOP',
      [
        'Engages bombers. Lesser aircraft: Form 9-PVO.',
        'Gulls are not aircraft, pending a ruling.',
        'Do not lean on the missiles.',
        'The samovar is not part of the battery.',
      ],
      'For the Commandant: the Air Defence Troop',
    ),
    ppm: 200,
  },
  // Gull Britannia (agent ramparts, O-72): the Kommandatura's gate at the foot of the College's drive (./kommandatura.ts).
  {
    ...order(
      'order-kpp',
      'КОМЕНДАТУРА',
      'THE KOMMANDATURA · THE GATE',
      [
        'Passes are shown before asking, not after.',
        'No pass: Form 3-K, at the hut, in triplicate.',
        'A cup of tea is not a pass.',
        'The lawns are closed to gulls until further notice.',
      ],
      'For the Commandant: the Guard Company',
    ),
    ppm: 180,
  },
];

/**
 * Banners: red cloth, gold letters, read across the river. The owner, 10 December 2026: "I want banners to be clearly
 * Russian": each carries the hammer and sickle and leads with its Russian line, the English under it for the town.
 */
export const BANNERS: readonly Face[] = [
  {
    id: 'banner-college',
    voice: 'garrison',
    style: 'banner',
    w: 36,
    // handoff: (landmarks3) U-12, k11: the occupation's largest sign read from the river: deeper cloth (3.6 m to 6 m)
    // and fewer words, still Russian first (the owner's rule), in place of a district's full title,
    // which could not be read from 150 m.
    // (The lead) Two lines of the same size gave capitals of 1.3 m: five pixels at 111 m. One Russian word takes
    // three-quarters of the cloth (capitals of about 2 m), with the English small under it for the town.
    h: 6,
    ppm: 28,
    flight: true,
    emblem: 'sickle',
    lines: [
      { text: 'КОМЕНДАТУРА', size: 3, font: 'condensed' },
      { text: 'KOMMANDATURA', size: 1, font: 'condensed' },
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
    emblem: 'sickle',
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
    emblem: 'sickle',
    lines: [
      { text: 'БРАТСКАЯ ПОМОЩЬ', size: 1.2, font: 'condensed' },
      { text: 'FRATERNAL ASSISTANCE · NOW IN ITS FIFTH YEAR', size: 0.85, font: 'condensed' },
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
    emblem: 'sickle',
    lines: [
      { text: 'ПОРЯДОК · ПУНКТУАЛЬНОСТЬ · ЧАЙ', size: 1.2, font: 'condensed' },
      { text: 'ORDER · PUNCTUALITY · TEA', size: 0.9, font: 'condensed' },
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
    emblem: 'sickle',
    lines: [
      { text: 'ДОБРО ПОЖАЛОВАТЬ', size: 1.15, font: 'condensed' },
      { text: 'WELCOME TO THE', size: 0.8, font: 'condensed' },
      { text: 'SOUTH-WESTERN DISTRICT', size: 0.8, font: 'condensed' },
    ],
  },
  // Gull Britannia (the lead; the owner, 15 December 2026, O-55): "travel restrictions 'Dartmouth Gulls Only'", where
  // a gull coming over from Kingswear reads it.
  {
    id: 'banner-gulls',
    voice: 'garrison',
    style: 'banner',
    w: 11,
    h: 1.9,
    ppm: 60,
    flight: true,
    emblem: 'sickle',
    lines: [
      { text: 'ТОЛЬКО ДЛЯ ДАРТМУТСКИХ ЧАЕК', size: 1.1, font: 'condensed' },
      { text: 'DARTMOUTH GULLS ONLY', size: 1.1, font: 'condensed' },
    ],
  },
  // (O-58) "signs for Coming next year 'Dartmouth People's Maritime Festival'": the Regatta, under new management.
  {
    id: 'banner-festival',
    voice: 'garrison',
    style: 'banner',
    w: 16,
    h: 2.8,
    ppm: 46,
    flight: true,
    emblem: 'sickle',
    lines: [
      { text: 'НАРОДНЫЙ МОРСКОЙ ПРАЗДНИК', size: 1.05, font: 'condensed' },
      { text: 'COMING NEXT YEAR', size: 0.62, font: 'condensed' },
      { text: 'DARTMOUTH PEOPLE’S MARITIME FESTIVAL', size: 1.0, font: 'condensed' },
    ],
  },
];

export const FLAG: Face = { id: 'flag', voice: 'garrison', style: 'flag', w: 1.8, h: 1.2, ppm: 120, lines: [] };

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
      // (signs) The Russian on two rows, as large as the English under it.
      { text: 'НЕ КОРМИТЬ', size: 1.1, font: 'condensed', fg: GOLD },
      { text: 'ЧАЕК', size: 1.1, font: 'condensed', fg: GOLD },
      { text: 'DO NOT FEED', size: 1.1, font: 'condensed' },
      { text: 'THE GULLS', size: 1.1, font: 'condensed' },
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

// ------------------------------------------------------------------------- the owner's list of 15 December

const CREAM = '#f1e7cc';
const INK_DARK = '#1c1f26';
const SKIN = '#efd2a8';
const NIGHT = '#1f2a3c';
const MOON = '#e9dfb4';

/**
 * Gull Britannia (the lead; the owner, 15 December 2026, O-55): "Bilingual English and Russian notices announcing
 * curfews for Gulls and travel restrictions 'Dartmouth Gulls Only'". Order No. 119 in the cases, the curfew as a
 * bill, and the restriction as a plate at the ferries and the stations (and as a banner over the river: BANNERS).
 * Form 17 is the townspeople's travel permit (order-kingswear); 17-G is the gulls'.
 */
export const GULL_NOTICES: readonly Face[] = [
  {
    ...order(
      'order-gulls',
      'ПРИКАЗ № 119',
      'CURFEW FOR GULLS · ORDER No. 119',
      [
        'Gulls will be at roost from 21.00 to 06.00.',
        'The harbour is for Dartmouth gulls only.',
        'Visiting gulls apply on Form 17-G, in person.',
        'A gull cannot read. This is no excuse.',
      ],
      'For the Commandant: the Anti-Gull Section',
    ),
    ppm: 240,
  },
  {
    id: 'gulls-curfew',
    voice: 'garrison',
    style: 'poster',
    bg: NIGHT,
    fg: '#f0e7cf',
    w: 0.62,
    h: 0.88,
    ppm: 300,
    // A moon, and a gull across it that should be at roost.
    art: [
      { kind: 'oval', x: 0.32, y: 0.378, w: 0.36, h: 0.254, ink: MOON },
      { kind: 'gull', x: 0.16, y: 0.41, w: 0.68, h: 0.19, ink: NIGHT },
    ],
    lines: [
      { text: 'КОМЕНДАНТСКИЙ', size: 0.85, font: 'condensed', fg: GOLD },
      { text: 'ЧАС ДЛЯ ЧАЕК', size: 0.85, font: 'condensed', fg: GOLD },
      { text: 'CURFEW', size: 0.85, font: 'condensed' },
      { text: '', size: 2.3 },
      { text: 'FOR GULLS', size: 0.85, font: 'condensed' },
      { text: '21.00 TO 06.00', size: 0.8, font: 'condensed', fg: GOLD },
      { text: 'ORDER No. 119', size: 0.56, font: 'condensed' },
    ],
  },
  {
    id: 'gulls-only',
    voice: 'garrison',
    style: 'checkpoint',
    w: 1.3,
    h: 0.86,
    ppm: 220,
    // Four heavy lines and no small print (the permit is in Order No. 119): thin letters on the first plate went
    // pale at the height it hangs at.
    lines: [
      // (signs) All of one size: the English was the larger, and stood under the Russian.
      { text: 'ТОЛЬКО ДЛЯ', size: 0.95, font: 'sans' },
      { text: 'ДАРТМУТСКИХ ЧАЕК', size: 0.95, font: 'sans' },
      { text: 'DARTMOUTH', size: 0.95, font: 'sans', fg: INK_DARK },
      { text: 'GULLS ONLY', size: 0.95, font: 'sans', fg: INK_DARK },
    ],
  },
];

/**
 * (O-56) The Cultural Section's two bills, at the owner's asking: "promotional posters announcing new albums by the
 * Comrade Beatles: 'Comrade Pepper's Happy Queue Club Band'" and "posters denouncing the Rolling Stones". Words
 * only, in the garrison's own plain poster letters: no likeness, no lettering or device of either band, no member's
 * name and nothing of any record's sleeve (decision D74; the test holds it). Thirty-two and six was a long-player's
 * price in 1967.
 */
export const RECORD_BILLS: readonly Face[] = [
  {
    id: 'poster-beatles',
    voice: 'garrison',
    style: 'poster',
    bg: '#e8b93c',
    fg: '#1c1f26',
    // A quad crown sheet (30 by 40 inches), as a record's bill was: the first, smaller one could not be read from
    // the pavement.
    w: 0.76,
    h: 1.02,
    ppm: 270,
    art: [{ kind: 'sun', x: 0, y: 0.1, w: 1, h: 0.42, ink: '#f3d477' }],
    lines: [
      { text: 'НОВАЯ ПЛАСТИНКА', size: 0.62, font: 'condensed', fg: RED },
      { text: 'THE COMRADE', size: 0.9, font: 'slab' },
      { text: 'BEATLES', size: 1.5, font: 'slab', fg: RED },
      { text: '“COMRADE PEPPER’S', size: 0.66, font: 'serif' },
      { text: 'HAPPY QUEUE', size: 0.66, font: 'serif' },
      { text: 'CLUB BAND”', size: 0.66, font: 'serif' },
      { text: 'A new long-player. 32s. 6d.', size: 0.46, font: 'serif', bold: false },
      { text: 'Thirteen songs. Twelve approved.', size: 0.46, font: 'serif', bold: false },
      { text: 'THE CULTURAL SECTION', size: 0.46, font: 'sans' },
    ],
  },
  {
    id: 'poster-stones',
    voice: 'garrison',
    style: 'poster',
    bg: '#efe9da',
    fg: '#1b1b1b',
    w: 0.76,
    h: 1.02,
    ppm: 270,
    art: [
      { kind: 'block', x: 0, y: 0, w: 1, h: 0.28, ink: '#1b1b1b' },
      { kind: 'band', x: 0, y: 0.3, w: 1, h: 0.36, ink: '#e3c9bf' },
    ],
    lines: [
      { text: 'ПОЗОР', size: 1.35, font: 'condensed', fg: '#efe9da' },
      { text: 'THE ROLLING STONES', size: 0.72, font: 'slab' },
      { text: 'ARE', size: 0.5, font: 'slab' },
      { text: 'DENOUNCED', size: 1.2, font: 'slab', fg: RED },
      { text: 'Not on the approved list.', size: 0.48, font: 'serif', bold: false },
      { text: 'Satisfaction has not been authorised.', size: 0.48, font: 'serif', bold: false },
      { text: 'A rolling stone gathers no coupons.', size: 0.48, font: 'serif', bold: false },
      { text: 'THE CULTURAL SECTION', size: 0.46, font: 'sans' },
    ],
  },
];

/** (O-58) Next year's festival: the bill for walls and columns (the banner is in BANNERS). */
export const FESTIVAL: readonly Face[] = [
  {
    id: 'poster-festival',
    voice: 'garrison',
    style: 'poster',
    bg: '#23507a',
    fg: '#f3ead2',
    w: 0.66,
    h: 0.9,
    ppm: 300,
    art: [{ kind: 'sun', x: 0, y: 0.5, w: 1, h: 0.5, ink: '#2c5f8e' }],
    lines: [
      { text: 'В БУДУЩЕМ ГОДУ', size: 0.62, font: 'condensed', fg: GOLD },
      { text: 'COMING NEXT YEAR', size: 0.62, font: 'condensed' },
      { text: 'DARTMOUTH', size: 0.95, font: 'slab' },
      { text: 'PEOPLE’S MARITIME', size: 0.8, font: 'slab' },
      { text: 'FESTIVAL', size: 1.4, font: 'slab', fg: GOLD },
      { text: 'Formerly the Royal Regatta.', size: 0.48, font: 'serif', bold: false },
      { text: 'Rowing · Sailing · Queueing', size: 0.48, font: 'serif', bold: false },
      { text: 'Fireworks subject to Form 12.', size: 0.48, font: 'serif', bold: false },
    ],
  },
];

// ------------------------------------------------------------------------------------------- the Premier


/** The Premier's portrait in a box (shares of the face). */
const premier = (x: number, y: number, w: number, h: number, v = 0, ink = INK_DARK, ink2 = RED): Art => ({ kind: 'premier', x, y, w, h, v, ink, ink2, skin: SKIN });

/**
 * The Premier's posters: a Russian heading from the standard slogans of the period, the English underneath carrying
 * the joke. Lithographed in two or three inks; no two laid out alike. Each is 0.66 × 0.94 m (a column's two facets).
 */
export const PREMIER_POSTERS: readonly Face[] = [
  {
    // Heading at the top, the Premier in the sun's rays, two English lines.
    id: 'premier-labour',
    voice: 'garrison',
    style: 'poster',
    bg: RED,
    fg: CREAM,
    w: 0.66,
    h: 0.94,
    ppm: 240,
    flight: true,
    pad: { top: 0.04, bottom: 0.05, left: 0.06, right: 0.06 },
    art: [{ kind: 'sun', x: 0, y: 0.1, w: 1, h: 0.62, ink: '#8c1f16' }, premier(0.12, 0.15, 0.76, 0.56)],
    lines: [
      { text: 'СЛАВА ТРУДУ', size: 1.1, font: 'condensed', fg: GOLD },
      { text: '', size: 5.0 },
      { text: 'GLORY TO LABOUR.', size: 0.8, font: 'condensed' },
      { text: 'LUNCH IS AT ONE.', size: 0.8, font: 'condensed', fg: GOLD },
    ],
  },
  {
    // The Premier in a red oval at the top, the Russian large beneath.
    id: 'premier-peace',
    voice: 'garrison',
    style: 'poster',
    bg: '#efe6cc',
    fg: INK_DARK,
    w: 0.66,
    h: 0.94,
    ppm: 240,
    flight: true,
    pad: { top: 0.03, bottom: 0.05, left: 0.06, right: 0.06 },
    art: [{ kind: 'oval', x: 0.1, y: 0.04, w: 0.8, h: 0.56, ink: RED }, premier(0.16, 0.08, 0.68, 0.5, 0, INK_DARK, '#2f4a6b')],
    lines: [
      { text: '', size: 4.6 },
      { text: 'МИРУ — МИР', size: 1.5, font: 'condensed', fg: RED },
      { text: 'PEACE TO THE WORLD.', size: 0.62, font: 'sans' },
      { text: 'AND QUIET AFTER LUNCH.', size: 0.62, font: 'sans' },
    ],
  },
  {
    // Words above and below, the Premier between them, and a gull who has heard every word.
    id: 'premier-gossip',
    voice: 'garrison',
    style: 'poster',
    bg: '#1d2430',
    fg: CREAM,
    w: 0.66,
    h: 0.94,
    ppm: 240,
    flight: true,
    pad: { top: 0.04, bottom: 0.05, left: 0.06, right: 0.06 },
    art: [premier(0.1, 0.3, 0.62, 0.45, 0, '#0d1014', '#6b2a22'), { kind: 'gull', x: 0.64, y: 0.47, w: 0.32, h: 0.22, ink: CREAM }],
    lines: [
      { text: 'НЕ БОЛТАЙ', size: 1.4, font: 'condensed', fg: GOLD },
      { text: 'DO NOT GOSSIP.', size: 0.8, font: 'condensed' },
      { text: '', size: 4.0 },
      { text: 'THE GULLS ARE', size: 0.75, font: 'slab' },
      { text: 'LISTENING.', size: 0.9, font: 'slab', fg: GOLD },
    ],
  },
  {
    // The Premier looking up, a gull overhead; the words at the foot.
    id: 'premier-vigilant',
    voice: 'garrison',
    style: 'poster',
    bg: '#e9c96a',
    fg: '#1e1e1e',
    w: 0.66,
    h: 0.94,
    ppm: 240,
    flight: true,
    pad: { top: 0.04, bottom: 0.05, left: 0.06, right: 0.06 },
    art: [premier(0.08, 0.08, 0.74, 0.52, 1), { kind: 'gull', x: 0.62, y: 0.03, w: 0.34, h: 0.16, ink: '#1e1e1e' }],
    lines: [
      { text: '', size: 5.0 },
      { text: 'БУДЬ БДИТЕЛЕН', size: 1.0, font: 'condensed', fg: RED },
      { text: 'BE VIGILANT.', size: 0.9, font: 'condensed' },
      { text: 'LOOK UP.', size: 1.0, font: 'condensed', fg: RED },
    ],
  },
  {
    // A column of words on the left, the Premier standing tall on the right, his glass raised.
    id: 'premier-plan',
    voice: 'garrison',
    style: 'poster',
    bg: '#2f4a6b',
    fg: CREAM,
    w: 0.66,
    h: 0.94,
    ppm: 240,
    flight: true,
    pad: { top: 0.05, bottom: 0.05, left: 0.06, right: 0.42 },
    art: [premier(0.44, 0.3, 0.56, 0.56, 2, '#121821', RED)],
    lines: [
      { text: 'ПЯТИЛЕТКУ —', size: 0.75, font: 'condensed', fg: GOLD, align: 'left' },
      { text: 'В ЧЕТЫРЕ ГОДА', size: 0.75, font: 'condensed', fg: GOLD, align: 'left' },
      { text: '', size: 0.4 },
      { text: 'THE FIVE-', size: 0.75, font: 'condensed', align: 'left' },
      { text: 'YEAR PLAN', size: 0.75, font: 'condensed', align: 'left' },
      { text: 'IN FOUR', size: 0.75, font: 'condensed', align: 'left' },
      { text: 'YEARS.', size: 0.75, font: 'condensed', align: 'left' },
      { text: '', size: 0.65 },
      // (signs) On three rows: BREAKS ran on to the Premier's sleeve.
      { text: 'TEA', size: 0.75, font: 'condensed', fg: GOLD, align: 'left' },
      { text: 'BREAKS', size: 0.75, font: 'condensed', fg: GOLD, align: 'left' },
      { text: 'IN FULL.', size: 0.75, font: 'condensed', fg: GOLD, align: 'left' },
    ],
  },
  {
    // A red band racing up across the sheet, the Premier left of it, small print at the foot.
    id: 'premier-overtake',
    voice: 'garrison',
    style: 'poster',
    bg: '#f2ead4',
    fg: INK_DARK,
    w: 0.66,
    h: 0.94,
    ppm: 240,
    flight: true,
    pad: { top: 0.04, bottom: 0.04, left: 0.06, right: 0.06 },
    art: [{ kind: 'band', x: 0, y: 0.18, w: 1, h: 0.56, ink: RED }, { kind: 'oval', x: 0.04, y: 0.24, w: 0.56, h: 0.42, ink: GOLD }, premier(0.08, 0.26, 0.5, 0.39)],
    lines: [
      { text: 'ДОГНАТЬ И ПЕРЕГНАТЬ', size: 0.75, font: 'condensed', fg: RED },
      { text: 'CATCH UP AND OVERTAKE.', size: 0.75, font: 'condensed' },
      { text: '', size: 4.3 },
      { text: 'Queue in single file.', size: 0.62, font: 'serif' },
      { text: PREMIER.title, size: 0.5, font: 'sans' },
    ],
  },
  {
    // The English huge at the top, the Premier in a cream medallion, the Russian and the hours at the foot.
    id: 'premier-ready',
    voice: 'garrison',
    style: 'poster',
    bg: '#2c4a35',
    fg: CREAM,
    w: 0.66,
    h: 0.94,
    ppm: 240,
    flight: true,
    pad: { top: 0.04, bottom: 0.05, left: 0.06, right: 0.06 },
    art: [{ kind: 'oval', x: 0.2, y: 0.33, w: 0.6, h: 0.38, ink: CREAM }, premier(0.25, 0.35, 0.5, 0.35, 0, INK_DARK, '#2c4a35')],
    lines: [
      { text: 'ALWAYS', size: 1.25, font: 'condensed' },
      { text: 'READY.', size: 1.25, font: 'condensed', fg: GOLD },
      { text: '', size: 3.5 },
      { text: 'ВСЕГДА ГОТОВ', size: 0.85, font: 'condensed', fg: GOLD },
      { text: '09.00 to 17.00. Closed for lunch.', size: 0.6, font: 'serif', bold: false },
    ],
  },
  {
    // The large portrait, hung from the College's parapet: read across the river.
    id: 'premier-banner',
    voice: 'garrison',
    style: 'banner',
    w: 7,
    h: 10,
    ppm: 34,
    flight: true,
    pad: { top: 0.06, bottom: 0.06, left: 0.1, right: 0.1 },
    art: [{ kind: 'oval', x: 0.12, y: 0.07, w: 0.76, h: 0.56, ink: CREAM }, premier(0.17, 0.1, 0.66, 0.5)],
    lines: [
      { text: '', size: 6.2 },
      { text: 'МИРУ — МИР', size: 1.5, font: 'condensed' },
      { text: 'PEACE TO THE WORLD', size: 0.75, font: 'condensed' },
      { text: PREMIER.title, size: 0.6, font: 'condensed' },
    ],
  },
  {
    // The column's own Order, cut to its facets.
    id: 'order-column',
    voice: 'garrison',
    style: 'order',
    w: 0.66,
    h: 0.94,
    ppm: 240,
    lines: [
      { text: 'ПРИКАЗ № 118', size: 1.2, font: 'sans' },
      { text: 'THE POSTER COLUMN', size: 0.8, font: 'serif' },
      { text: '1.  The column is a gift', size: 0.55, font: 'serif', bold: false, align: 'left' },
      { text: '     to the town.', size: 0.55, font: 'serif', bold: false, align: 'left' },
      { text: '2.  Bills are pasted by', size: 0.55, font: 'serif', bold: false, align: 'left' },
      { text: '     the Section only.', size: 0.55, font: 'serif', bold: false, align: 'left' },
      { text: '3.  Gulls will not perch', size: 0.55, font: 'serif', bold: false, align: 'left' },
      { text: '     on the column.', size: 0.55, font: 'serif', bold: false, align: 'left' },
      { text: 'For the Commandant:', size: 0.5, font: 'serif', bold: false },
      { text: 'A. GRUSHKOV, Colonel', size: 0.5, font: 'serif', bold: false },
    ],
  },
];

// ------------------------------------------------------------------------------------------- the kiosks

/** The newsagents' placards' new bills (src/render/period/furniture.ts HEADLINES adds them): under 40 characters. */
export const KIOSK_HEADLINES = ['PREMIER’S PORTRAIT: MORE TO FOLLOW', 'QUEUE FOR NEWS LONGER THAN NEWS', 'CINEMA: SECOND QUEUE “A SUCCESS”'] as const;

const NEWSPRINT = '#ece6d6';

export const KIOSK: readonly Face[] = [
  {
    id: 'kiosk-sign',
    voice: 'garrison',
    style: 'poster',
    bg: '#24406b',
    fg: '#f2ead2',
    w: 2.3,
    h: 0.32,
    ppm: 110,
    flight: true,
    lines: [{ text: 'ГАЗЕТЫ · ЖУРНАЛЫ', size: 1, font: 'condensed' }],
  },
  {
    id: 'kiosk-plate',
    voice: 'garrison',
    style: 'notice',
    w: 0.8,
    h: 0.32,
    ppm: 240,
    lines: [
      { text: 'NEWSPAPERS AND PERIODICALS', size: 1, font: 'sans' },
      { text: 'English editions Thursdays, if passed.', size: 0.8, font: 'serif', bold: false },
    ],
  },
  {
    // The dailies, pegged in a row (titles in a plain face: no paper's masthead, emblem or layout).
    id: 'kiosk-dailies',
    voice: 'press',
    style: 'window',
    w: 1.7,
    h: 0.42,
    ppm: 260,
    lines: [],
    papers: [
      { title: 'ПРАВДА', date: '17 июня 1967 г.', headline: 'МИРУ — МИР' },
      { title: 'ИЗВЕСТИЯ', date: '17 июня 1967 г.', headline: 'ПОРЯДОК · ПУНКТУАЛЬНОСТЬ · ЧАЙ' },
      { title: 'ТРУД', date: '17 июня 1967 г.', headline: 'СЛАВА ТРУДУ' },
      { title: 'КРАСНАЯ ЗВЕЗДА', date: '17 июня 1967 г.', headline: 'ВСЕГДА ГОТОВ', ink: '#8c1f16' },
      { title: 'СОВЕТСКИЙ СПОРТ', date: '17 июня 1967 г.', headline: 'ДОГНАТЬ И ПЕРЕГНАТЬ', ink: '#24406b' },
    ],
  },
  {
    // The magazines on the shelf: covers with a picture, and the occupation's own papers.
    id: 'kiosk-magazines',
    voice: 'press',
    style: 'window',
    w: 1.7,
    h: 0.42,
    ppm: 260,
    lines: [],
    papers: [
      { title: 'ОГОНЁК', date: 'ИЮНЬ 1967', cover: '#b8402a', pic: 'samovar' },
      { title: 'ВЕСТНИК КОМЕНДАТУРЫ', date: '17 июня 1967 г.', headline: 'ЧАЙ' },
      { title: 'КРОКОДИЛ', date: 'ИЮНЬ 1967', cover: '#3f7a4a', pic: 'gull' },
      { title: 'БРАТСКАЯ ПОМОЩЬ', date: '17 июня 1967 г.', headline: 'МИР' },
      { title: 'ОГОНЁК', date: 'ИЮНЬ 1967', cover: '#2f5d8a', pic: 'sun' },
    ],
  },
  {
    // The garrison's daily for Dartmouth, pinned up full size on the kiosk's side.
    id: 'paper-bulletin',
    voice: 'press',
    style: 'poster',
    bg: NEWSPRINT,
    fg: '#151515',
    w: 0.52,
    h: 0.74,
    ppm: 260,
    pad: { top: 0.03, bottom: 0.04, left: 0.05, right: 0.05 },
    art: [{ kind: 'print', x: 0.06, y: 0.79, w: 0.88, h: 0.16, ink: '#9c968a' }],
    lines: [
      { text: 'ВЕСТНИК КОМЕНДАТУРЫ', size: 0.8, font: 'serif' },
      { text: 'THE KOMMANDATURA BULLETIN', size: 0.55, font: 'serif' },
      { text: 'Dartmouth · Saturday 17 June 1967 · 1d.', size: 0.55, font: 'serif', bold: false },
      { text: 'TEA RATION', size: 1.1, font: 'condensed' },
      { text: 'UNCHANGED', size: 1.1, font: 'condensed' },
      { text: 'Town takes the news calmly', size: 0.6, font: 'serif', bold: false },
      { text: '', size: 1.1 },
    ],
  },
  {
    id: 'paper-fraternal',
    voice: 'press',
    style: 'poster',
    bg: NEWSPRINT,
    fg: '#151515',
    w: 0.52,
    h: 0.74,
    ppm: 260,
    pad: { top: 0.03, bottom: 0.04, left: 0.05, right: 0.05 },
    art: [{ kind: 'print', x: 0.06, y: 0.79, w: 0.88, h: 0.16, ink: '#9c968a' }],
    lines: [
      { text: 'БРАТСКАЯ ПОМОЩЬ', size: 0.8, font: 'serif', fg: RED },
      { text: 'THE FRATERNAL ASSISTANT', size: 0.55, font: 'serif' },
      { text: 'Organ of the Kommandatura · 2d.', size: 0.55, font: 'serif', bold: false },
      { text: 'GULL NUMBERS:', size: 1.1, font: 'condensed' },
      { text: 'FIGURES TO FOLLOW', size: 0.9, font: 'condensed' },
      { text: 'Section “confident”', size: 0.6, font: 'serif', bold: false },
      { text: '', size: 1.1 },
    ],
  },
  ...KIOSK_HEADLINES.map(
    (h, i): Face => ({
      id: `kiosk-placard-${i}`,
      voice: 'trade',
      style: 'poster',
      bg: '#f2efe4',
      fg: '#121212',
      w: 0.46,
      h: 0.66,
      ppm: 240,
      pad: { top: 0.03, bottom: 0.06, left: 0.06, right: 0.06 },
      art: [{ kind: 'block', x: 0, y: 0, w: 1, h: 0.03 + (0.91 * 0.7) / (0.7 + placardWords(h).length), ink: '#121212' }],
      lines: [{ text: 'LATEST NEWS', size: 0.7, font: 'serif', fg: '#f2efe4' }, ...placardWords(h).map((t) => ({ text: t, size: 1, font: 'condensed' as const }))],
    }),
  ),
];

/** A headline broken into short lines for a placard (about twelve letters a line). */
function placardWords(h: string): string[] {
  const out: string[] = [];
  let line = '';
  for (const w of h.split(' ')) {
    const t = line ? `${line} ${w}` : w;
    if (t.length > 12 && line) {
      out.push(line);
      line = w;
    } else line = t;
  }
  if (line) out.push(line);
  return out;
}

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
  // Gull Britannia (the lead, for the owner, 11 December: "Add the parish notice"): St Saviour's board in its
  // churchyard, under the tower and the garrison's flag (src/render/landmarks.ts SAVIOURS_STAFF).
  {
    id: 'parish-flagstaff',
    voice: 'parish',
    style: 'parish',
    w: 1.3,
    h: 1.0,
    ppm: 260,
    lines: [
      { text: 'ST SAVIOUR’S PARISH', size: 0.9, font: 'serif' },
      { text: 'NOTICE', size: 1.0, font: 'serif' },
      { text: 'The flag on the tower is the garrison’s.', size: 0.55, font: 'serif', bold: false },
      { text: 'The flagstaff remains the parish’s,', size: 0.55, font: 'serif', bold: false },
      { text: 'and is to be returned.', size: 0.55, font: 'serif', bold: false },
      { text: 'The Churchwardens', size: 0.5, font: 'serif', bold: false },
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
      { text: 'Parish Hall, Saturday 2.30', size: 0.5, font: 'serif', bold: false },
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
    // Gull Britannia: (goods) by the weighbridge.
    id: 'railway-goods',
    voice: 'railway',
    style: 'notice',
    w: 1.3,
    h: 0.8,
    ppm: 260,
    lines: [
      { text: 'GOODS YARD', size: 1, font: 'sans' },
      { text: 'All loads to be weighed.', size: 0.6, font: 'sans', bold: false },
      { text: 'Drivers to stay off the plate.', size: 0.6, font: 'sans', bold: false },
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

/**
 * The Cinema's week: the Kommandatura Film Section's picture, a parody of the year's spy film with everything
 * invented (its hero a forms inspector with a rubber stamp and a thermos), and two invented British films as the
 * supporting programme and next week's. No real film, title, studio, star, character, song or tag line.
 */
const SHOWING: Face = {
  // The bill in the frame by the door: the small print is where the jokes are.
  id: 'film-twice',
  voice: 'kino',
  style: 'film',
  bg: '#efe3c4',
  fg: '#1d1d1d',
  w: 0.75,
  h: 1.0,
  ppm: 350,
  pad: { top: 0.05, bottom: 0.05, left: 0.07, right: 0.07 },
  art: [
    { kind: 'sun', x: 0.04, y: 0.41, w: 0.92, h: 0.21, ink: '#e0a24a' },
    { kind: 'samovar', x: 0.66, y: 0.46, w: 0.22, h: 0.155, ink: '#7d1a12' },
    { kind: 'inspector', x: 0.22, y: 0.415, w: 0.4, h: 0.205, ink: '#1d1d1d' },
  ],
  lines: [
    { text: 'NOW SHOWING · ALL WEEK', size: 0.42, font: 'sans' },
    // (signs) The title is in Russian first and as large.
    { text: 'ЖДЁШЬ ТОЛЬКО', size: 0.57, font: 'condensed', fg: '#a3261b' },
    { text: 'ДВАЖДЫ', size: 0.57, font: 'condensed', fg: '#a3261b' },
    { text: 'YOU ONLY', size: 0.57, font: 'condensed' },
    { text: 'QUEUE TWICE', size: 0.57, font: 'condensed', fg: '#a3261b' },
    { text: '', size: 1.55 },
    { text: 'He stamps. He files. He waits.', size: 0.4, font: 'serif' },
    { text: `with ${INSPECTOR}`, size: 0.34, font: 'serif', bold: false },
    { text: 'and THE THERMOS as itself', size: 0.34, font: 'serif', bold: false },
    { text: 'A Kommandatura Film Section picture', size: 0.355, font: 'serif', bold: false },
    { text: 'In SEPIACOLOUR · Certificate A', size: 0.355, font: 'serif', bold: false },
    { text: '3 hrs 10 mins, with an interval for tea', size: 0.355, font: 'serif', bold: false },
    { text: 'By permission of the Kommandatura', size: 0.355, font: 'serif', bold: false },
  ],
};

export const FILMS: readonly Face[] = [
  SHOWING,
  {
    // Over the entrance, read from low flight.
    id: 'cinema-hoarding',
    voice: 'kino',
    style: 'film',
    bg: '#efe3c4',
    fg: '#1d1d1d',
    w: 6.4,
    h: 2.6,
    ppm: 56,
    flight: true,
    pad: { top: 0.08, bottom: 0.08, left: 0.415, right: 0.04 },
    art: [
      { kind: 'sun', x: 0.02, y: 0.06, w: 0.38, h: 0.88, ink: '#e0a24a' },
      { kind: 'inspector', x: 0.07, y: 0.08, w: 0.28, h: 0.86, ink: '#1d1d1d' },
    ],
    lines: [
      { text: 'ЖДЁШЬ ТОЛЬКО', size: 0.66, font: 'condensed', fg: '#a3261b' },
      { text: 'ДВАЖДЫ', size: 0.66, font: 'condensed', fg: '#a3261b' },
      { text: 'YOU ONLY', size: 0.66, font: 'condensed' },
      { text: 'QUEUE TWICE', size: 0.66, font: 'condensed', fg: '#a3261b' },
      { text: 'HE STAMPS. HE FILES. HE WAITS.', size: 0.6, font: 'condensed' },
      { text: 'IN SEPIACOLOUR · CERTIFICATE A', size: 0.5, font: 'condensed' },
    ],
  },
  {
    // The column's copy of the bill has a slip pasted across its top.
    id: 'slip-now',
    voice: 'cinema',
    style: 'poster',
    bg: '#a3261b',
    fg: '#f4efe0',
    w: 0.62,
    h: 0.12,
    ppm: 300,
    lines: [{ text: 'NOW SHOWING · THE CINEMA', size: 1, font: 'condensed' }],
  },
  { id: 'film-carbon', voice: 'cinema', style: 'film', bg: '#1b2433', fg: '#f2e9d2', w: 0.75, h: 1.0, ppm: 260, lines: [{ text: 'SUPPORTING PROGRAMME', size: 0.5, font: 'sans' }, { text: 'THE THIRD', size: 1.1, font: 'condensed', fg: '#e8c25a' }, { text: 'CARBON', size: 1.6, font: 'condensed', fg: '#e8c25a' }, { text: 'Somebody filed it.', size: 0.5, font: 'serif', bold: false }, { text: 'A', size: 0.8, font: 'sans' }] },
  { id: 'film-ferry', voice: 'cinema', style: 'film', bg: '#2a5d58', fg: '#f4efe0', w: 0.75, h: 1.0, ppm: 260, lines: [{ text: 'NEXT WEEK', size: 0.5, font: 'sans' }, { text: 'NIGHT', size: 1.3, font: 'condensed' }, { text: 'FERRY', size: 1.5, font: 'condensed' }, { text: 'The last crossing is at 10.45', size: 0.45, font: 'serif', bold: false }, { text: 'A', size: 0.8, font: 'sans' }] },
  { id: 'cinema-name', voice: 'cinema', style: 'borough', w: 4.4, h: 0.7, ppm: 120, flight: true, lines: [{ text: 'THE CINEMA', size: 1, font: 'serif' }] },
  { id: 'cinema-times', voice: 'cinema', style: 'notice', w: 0.9, h: 0.5, ppm: 260, lines: [{ text: 'CONTINUOUS FROM 2 P.M.', size: 0.8, font: 'sans' }, { text: 'Stalls 2/6  Circle 3/6', size: 0.65, font: 'sans', bold: false }, { text: 'Second queue for the Circle.', size: 0.55, font: 'sans', bold: false }] },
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

/**
 * Gull Britannia: (agent waterside, O-41, D178) the head of a telephone kiosk of 1967, on all four sides of each of the
 * six the list has here; and the one thing the garrison has done to Kingswear's: a small card in the glass.
 */
export const KIOSK_FACES: readonly Face[] = [
  { id: 'kiosk-head', voice: 'borough', style: 'poster', bg: '#f1ead2', fg: '#17181a', w: 0.6, h: 0.1, ppm: 260, pad: { top: 0.08, bottom: 0.08, left: 0.05, right: 0.05 }, lines: [{ text: 'TELEPHONE', size: 1, font: 'sans' }] },
  {
    id: 'kiosk-card',
    voice: 'garrison',
    style: 'poster',
    bg: '#f3ecd8',
    fg: '#1b1c1f',
    // Within one pane of the glazing.
    w: 0.44,
    h: 0.19,
    ppm: 640,
    pad: { top: 0.06, bottom: 0.06, left: 0.04, right: 0.04 },
    lines: [
      { text: 'ГОВОРИТЕ МЕДЛЕННО', size: 1.05, font: 'condensed', fg: RED },
      { text: 'SPEAK SLOWLY', size: 1.05, font: 'condensed' },
      { text: 'It is being written down.', size: 0.85, font: 'sans' },
    ],
  },
];

/** Every face, once. */
export const FACES: readonly Face[] = [...KIOSK_FACES, ...ORDERS, ...BANNERS, FLAG, ...CHECKPOINT, ...POSTERS, ...GULL_NOTICES, ...RECORD_BILLS, ...FESTIVAL, ...PREMIER_POSTERS, ...KIOSK, ...BRITISH, ...TRADE, ...FILMS, ROOF];

export const faceById = (id: string): Face => {
  const f = FACES.find((x) => x.id === id);
  if (!f) throw new Error(`dressing: no face ${id}`);
  return f;
};
