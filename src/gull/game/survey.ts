/**
 * Form 27G: the survey of the occupied town, played in free flight (free.ts hosts it).
 *
 * Section G's only map of Dartmouth is older than the occupation, and the garrison has impounded the Ordnance Survey's
 * sheets. A gull is the cheapest theodolite in the service. A station is fixed by landing on it and standing still for
 * a moment: a stamp, a sound, and a line or two from Mother about the place as it was in June 1967
 * (reports/Dartmouth and the Dart in 1967.md). A third, two thirds and the whole list each bring a memorandum and a
 * rank. There is no clock and no failure.
 *
 * Every station is a real place that stood in June 1967, named as it was then (places.ts), and a spot on it a gull can
 * stand on in the real town (tests/gull/survey.test.ts lands on each in the baked town). Nothing is named after a firm
 * or a person, and nothing built later is named.
 *
 * Deterministic and DOM-free: the survey is stepped with the mission and decides the same for the same flight.
 */
import { EMBRASURES, PASSAGES, passageAt } from './passages';

/** The districts of the logbook, in its order: the list teaches the map a district at a time. */
export const DISTRICTS = [
  { id: 'waterfront', name: 'The South Embankment and Bayard’s Cove' },
  { id: 'old-town', name: 'The old town' },
  { id: 'north', name: 'The North Embankment, Sandquay and the College' },
  { id: 'kingswear', name: 'Kingswear' },
  { id: 'river', name: 'The river and the mouth' },
] as const;
export type DistrictId = (typeof DISTRICTS)[number]['id'];

export interface Station {
  id: string;
  /** The name, as the logbook and the HUD write it. */
  name: string;
  district: DistrictId;
  /** The spot to stand on (m east and north of the yacht club); its height is the town's top there. */
  e: number;
  n: number;
  /**
   * The station is on something afloat that the survey adds to the world (free.ts): the Duke of Devonshire. Its height
   * then follows the tide, and is given above the water (m).
   */
  afloat?: { prop: string; up: number };
  /** Takes some flying: a tower, a boat, the College's cupola. Said in the logbook. */
  skill?: boolean;
  /** Mother's line, and a second if she has one: each under 140 characters, true to the research. */
  lines: readonly [string] | readonly [string, string];
  /**
   * (finder, D142) The station the pin shows once this one is fixed, while that one is open, before the nearest: the
   * survey's one walk along the shore, from Bayard's Cove Fort down the harbour to the castle and in at the Old Battery.
   */
  next?: string;
  /** (finder) Inside a room of the world (the Old Battery's middle casemate): the spot is its floor, reached by a gunport. */
  indoor?: boolean;
}

/** (finder) The Old Battery's station: on the middle casemate's floor, in line with its gunport (passages.ts passagePerches). */
const BATTERY_SPOT = passageAt((EMBRASURES[1]!.u0 + EMBRASURES[1]!.u1) / 2, PASSAGES.front + 0.8);

const r2 = (v: number) => Math.round(v * 100) / 100;

const S = (id: string, name: string, district: DistrictId, e: number, n: number, lines: Station['lines'], extra: Partial<Station> = {}): Station => ({ id, name, district, e, n, lines, ...extra });

/** The stations, nearest the free flight's start first within each district. */
export const STATIONS: readonly Station[] = [
  // The South Embankment and Bayard's Cove: the easy ones, near where free flight starts.
  // (landmarks4, D85) On the south rail of the station's jetty, over the bridge down to the pontoon
  // (src/gull/game/stationPier.ts). Between the rails a gull could not get up again.
  S('pontoon', 'The station jetty', 'waterfront', -266.6, 356.3, ['The station jetty, and below it the pontoon: roofed, of about 1889, its bridge of 1928. The Kingswear ferry calls. Trains do not.']),
  S('station', 'Dartmouth Station', 'waterfront', -277, 372, ['Dartmouth Station. Booking office, canopy, a balustrade with iron stars. It has never had a train.', 'You buy your ticket here and take the boat to the train. The railway calls this a station.']),
  S('lower-ferry', 'The Lower Ferry slip', 'waterfront', -298.75, 105, ['The Lower Ferry. Floats pushed across by the borough’s two new tugs, about six cars at a time. The borough has run it since 1946.']),
  S('custom-house', 'The Old Custom House', 'waterfront', -320.6, 59, ['The Old Custom House, Bayard’s Cove. Built 1737 to 1739; the date is painted under the door hood. Customs still use it.', 'Next door is the Custom House proper. Two custom houses side by side. The Crown likes to be sure.']),
  S('bayards-fort', 'Bayard’s Cove Fort', 'waterfront', -282.4, -14.7, ['Bayard’s Cove Fort. Limestone, eleven gunports and some of a parapet. It has not had guns for some time. Neither have we.'], { next: 'dartmouth-castle' }),
  // The old town.
  S('boat-float', 'The Boat Float', 'old-town', -290, 389, ['The Boat Float, enclosed about 1889 when the Embankment was joined up. The road crosses its mouth on two iron girders.']),
  S('royal-castle', 'The Royal Castle Hotel', 'old-town', -375, 390.5, ['The Royal Castle Hotel. Two merchants’ houses of 1639 behind a front of 1840. The battlements came with the front.']),
  S('butterwalk', 'The Butterwalk', 'old-town', -389.5, 422, ['The Butterwalk. Carved timber of the 1630s on eleven granite piers. Bombed in 1943, mended in the fifties.', 'The town museum is upstairs. Do not go in. They will want to keep you.']),
  S('st-saviours', 'St Saviour’s tower', 'old-town', -411.25, 346, ['St Saviour’s tower. The top stage is seventeenth century, battlements and pinnacles. The clock faces are Victorian.', 'Highest point in the old town. The parapet will do. Mind the pinnacles.'], { skill: true }),
  S('market', 'The Pannier Market', 'old-town', -473.75, 395.5, ['The Pannier Market, 1828. Brown stone and granite arcades round a cobbled square. Fruit and vegetables. Look, do not touch.']),
  // Gull Britannia (agent grounds): on the stack on the east gable, since the Guildhall's roof is pitched slate now
  // (src/render/landmarks.ts GUILDHALL_STACK); it stood on the old flat-topped block at (-655, 305).
  S('guildhall', 'The Guildhall', 'old-town', -630.4, 318.5, ['The Guildhall, Victoria Road, 1849. The borough council meets here. It has been meeting about the occupation since it began.']),
  S('bandstand', 'The bandstand', 'old-town', -306, 451.5, ['Royal Avenue Gardens and the bandstand: cast iron, eight columns, a lead roof. It is older than everybody now in charge.']),
  // (ninth, Z-8) It sends the pin up the Embankment past the park's battery, which wakes for a gull it can see: on the
  // nearest-first route no stranger was ever within its 330 m. From there the pin goes to St Saviour's tower, so that
  // the gull climbs in the radar's view (lower than three degrees over its horizon it is a rooftop).
  S('newcomen', 'The Memorial Engine', 'old-town', -361.75, 470.5, ['The Memorial Engine, put up in 1963 for a tercentenary. A steam engine that may not be started. The garrison has asked.'], { next: 'north-embankment' }),
  // The north end.
  S('north-embankment', 'The North Embankment', 'north', -253.5, 600, ['The North Embankment, built over Coombe Mud by 1932. The park behind it was the mud. It is now a battery, and looks up at gulls.'], { next: 'st-saviours' }),
  S('higher-ferry', 'The Higher Ferry slip', 'north', -272, 955.75, ['The Higher Ferry: a floating bridge on cables, driven by paddle wheels. Eighteen cars, nominally.']),
  S('sandquay', 'Sandquay', 'north', -307.5, 1150, ['Sandquay. A shipyard for a century, and still at work. The hotel has nineteen bedrooms.', 'The tankers alongside bring the College its fuel. Note them. Do not follow them.']),
  S('college', 'The College cupola', 'north', -640, 1001, ['Britannia Royal Naval College, 1899 to 1905. Brick, Portland stone, and a cupola with a clock. The highest station on the list.'], { skill: true }),
  // Kingswear.
  S('kingswear-station', 'Kingswear Station', 'kingswear', 45.25, 86.5, ['Kingswear Station, 1864: a timber train shed and a manned signal box. Green diesels from Paignton. The line ends here.']),
  S('royal-dart', 'The Royal Dart Hotel', 'kingswear', 15, 56.5, ['The Royal Dart Hotel, about 1850, with a clock tower. It belongs to the railway. The trains stop next door.']),
  // Gull Britannia (kingswear): on the roof of a stored van on the carriage sidings (src/render/layout67/plan.ts
  // WAGONS, carriage-1 at 18.4 m), where the chase camera sees the yard; it was on the turntable's girders.
  // Gull Britannia (kingswear6): the carriage sidings are spokes of the turntable now; the van at 20.4 m from its rim.
  S('goods-yard', 'The goods yard', 'kingswear', 242.9, 272.3, ['The goods yard. By the book it closed in 1965. The garrison reopened it for the paperwork, which comes by the wagon.']),
  // The river and the mouth.
  S('duke', 'PS Duke of Devonshire', 'river', 0, 0, ['PS Duke of Devonshire, of 1896. A paddle steamer from Weymouth, on a buoy below the Higher Ferry. The garrison has lit her boiler.', 'She sails when the form is stamped. Fixed, wherever she happens to be.'], { skill: true, afloat: { prop: 'duke', up: 3.9 } }),
  // Gull Britannia (ends): on the gun tower's leads inside its parapet, now that the tower is drawn
  // (src/render/landmarks67/castle.ts CASTLE.square), clear of the flagstaff on the stair turret to the south; it stood
  // on the Old Battery of 1861 at (542, -688), which File 6 keeps as its own perch.
  // (finder, D142) The fort's station sends the pin here next, down the harbour (`next`), and this one sends it into the
  // Old Battery below, whose three gunports a gull can fly in at.
  S('dartmouth-castle', 'Dartmouth Castle', 'river', 531, -635, ['Dartmouth Castle, at the harbour mouth, with St Petrox beside it. Every ship in or out passes under it. So do we.', 'The Old Battery under it has three gunports and no glass in them. A gull would fit.'], { next: 'old-battery' }),
  // (finder, D142) Inside the battery of 1861: in at the middle gunport from the sea. Going in finds File 8 (free.ts).
  S('old-battery', 'The Old Battery', 'river', r2(BATTERY_SPOT[0]), r2(BATTERY_SPOT[1]), ['The Old Battery of 1861. Three casemates for 64-pounders, and no guns but one. The garrison files paper where the powder was.'], { indoor: true }),
];

/** How near the station's spot the gull must stand (m in plan; m above or below). */
export const REACH = { plan: 3.2, up: 2.2 };
/** How long it must stand there (s). */
export const HOLD = 1.2;

/** The memoranda and ranks: at a third, two thirds and the whole list. */
export interface Threshold {
  id: 'third' | 'twothirds' | 'complete';
  /** How many stations fixed (worked out from the list's length). */
  at: number;
  rank: string;
  /** Mother's memorandum, as the card prints it. */
  memo: readonly string[];
  /** What she says on the radio when it is reached (under 140 characters). */
  radio: string;
}

export const RANK_NONE = 'Gull, survey (untried)';

/** The logbook's own words: its form, its preamble and its particulars (ui/Logbook.tsx prints them). */
export const FORM_27G = {
  form: 'SECTION G · FORM 27G · SURVEY (IMPROVISED)',
  title: 'Survey of the occupied town',
  preamble: [
    'Section G holds one map of Dartmouth, and it is older than the occupation. The garrison has impounded the Ordnance Survey’s sheets.',
    'A gull is the cheapest theodolite in the service. Land on each station and stand still for a moment. The station is then fixed.',
  ],
  /** Said once the campaign is over, when Section G has been dissolved. */
  afterCampaign: 'Section G has been dissolved. Form 27G was not cancelled: nobody could find the form for cancelling it.',
  method: 'Landing, and standing still',
  instruments: 'None issued',
  memoHead: 'To: Operative SCRUMPY. From: Mother. Subject: Form 27G.',
  /** On the title screen, once the survey is complete. */
  titleLine: 'The survey of the occupied town is complete. Form 27G is filed, in a tin, under the bandstand.',
  unfixed: 'Not yet fixed.',
};

export function thresholds(total = STATIONS.length): readonly Threshold[] {
  return [
    {
      id: 'third',
      at: Math.ceil(total / 3),
      rank: 'Chainman',
      memo: [`${Math.ceil(total / 3)} stations fixed. You are appointed Chainman, unpaid.`, 'A chainman holds the end of the surveyor’s chain. You have no chain. The appointment stands.', 'Carry on.'],
      radio: 'A third of the town fixed. Memorandum follows. You have been promoted. Do not let it go to your head.',
    },
    {
      id: 'twothirds',
      at: Math.ceil((total * 2) / 3),
      rank: 'Leveller',
      memo: [`${Math.ceil((total * 2) / 3)} stations fixed. You are now Leveller, which is a grade and not a description.`, 'The Committee has seen the map. It asked where the rest of the town has gone. I said: pending.', 'Carry on.'],
      radio: 'Two thirds. The Committee has noticed. Memorandum follows.',
    },
    {
      id: 'complete',
      at: total,
      rank: 'Surveyor of the Town, Second Class',
      memo: [
        `All ${total} stations fixed. The survey of the occupied town is complete, and there is one copy.`,
        'It is filed under 27G, in a tin. The tin is under the bandstand. Nobody else knows about the tin.',
        'You are Surveyor of the Town, Second Class. First Class requires a theodolite.',
        'Noted, with thanks.',
      ],
      radio: 'That is the last of them. The survey is complete. Memorandum follows.',
    },
  ];
}

/** The rank that `fixed` stations earn. */
export function rankFor(fixed: number, total = STATIONS.length): string {
  let rank = RANK_NONE;
  for (const t of thresholds(total)) if (fixed >= t.at) rank = t.rank;
  return rank;
}

export interface Point {
  e: number;
  n: number;
  h: number;
}

/** What the survey needs to know of the gull each step. */
export interface Stance {
  pos: Point;
  /** Standing on something (not flying, not swimming, not tumbling). */
  standing: boolean;
}

export type SurveyEvent = { type: 'fixed'; station: Station; count: number } | { type: 'threshold'; threshold: Threshold };

/** What is saved of the survey: the stations fixed, in the order they were, and the memoranda already sent. */
export interface SurveyRecord {
  fixed: string[];
  memos: Threshold['id'][];
}

export const EMPTY_SURVEY: SurveyRecord = { fixed: [], memos: [] };

/** A saved record made safe: known station ids once each, known memoranda once each (anything else is dropped). */
export function cleanSurvey(raw: unknown): SurveyRecord {
  const r = raw && typeof raw === 'object' ? (raw as Partial<Record<keyof SurveyRecord, unknown>>) : {};
  const ids = new Set(STATIONS.map((s) => s.id));
  const fixed: string[] = [];
  if (Array.isArray(r.fixed)) for (const x of r.fixed) if (typeof x === 'string' && ids.has(x) && !fixed.includes(x)) fixed.push(x);
  const known = new Set(thresholds().map((t) => t.id));
  const memos: Threshold['id'][] = [];
  if (Array.isArray(r.memos)) for (const x of r.memos) if (typeof x === 'string' && known.has(x as Threshold['id']) && !memos.includes(x as Threshold['id'])) memos.push(x as Threshold['id']);
  return { fixed, memos };
}

/**
 * The survey in progress. `at(station)` says where a station's spot is now (a station afloat moves with the tide);
 * `step` watches the gull, and returns what happened: a station fixed, a threshold reached. Each happens once only.
 */
export class Survey {
  readonly stations: readonly Station[];
  private readonly done = new Set<string>();
  /** The order they were fixed in. */
  readonly order: string[] = [];
  readonly memos: Threshold['id'][] = [];
  /** The station the gull is standing on, and for how long. */
  private on?: Station;
  private onFor = 0;

  constructor(
    readonly at: (s: Station) => Point,
    stations: readonly Station[] = STATIONS,
  ) {
    this.stations = stations;
  }

  get total(): number {
    return this.stations.length;
  }

  get count(): number {
    return this.order.length;
  }

  get complete(): boolean {
    return this.count >= this.total;
  }

  isFixed(id: string): boolean {
    return this.done.has(id);
  }

  /** Take up a saved survey (unknown stations are ignored). Memoranda already sent are not sent again. */
  load(r: SurveyRecord): void {
    for (const id of r.fixed) {
      if (this.done.has(id) || !this.stations.some((s) => s.id === id)) continue;
      this.done.add(id);
      this.order.push(id);
    }
    for (const m of r.memos) if (!this.memos.includes(m)) this.memos.push(m);
    // A save that passed a threshold before memoranda were kept: they count as sent.
    for (const t of thresholds(this.total)) if (this.count >= t.at && !this.memos.includes(t.id)) this.memos.push(t.id);
  }

  record(): SurveyRecord {
    return { fixed: [...this.order], memos: [...this.memos] };
  }

  /** The station the gull stands within reach of, if any (fixed or not). */
  stationAt(p: Point): Station | undefined {
    let best: Station | undefined;
    let bd = Infinity;
    for (const s of this.stations) {
      const q = this.at(s);
      const d = Math.hypot(q.e - p.e, q.n - p.n);
      if (d > REACH.plan || Math.abs(p.h - q.h) > REACH.up) continue;
      if (d < bd) {
        bd = d;
        best = s;
      }
    }
    return best;
  }

  /** The nearest station not yet fixed, from `p` (in plan and height alike), or undefined when all are. */
  nearestOpen(p: Point): Station | undefined {
    let best: Station | undefined;
    let bd = Infinity;
    for (const s of this.stations) {
      if (this.done.has(s.id)) continue;
      const q = this.at(s);
      const d = Math.hypot(q.e - p.e, q.n - p.n, q.h - p.h);
      if (d < bd) {
        bd = d;
        best = s;
      }
    }
    return best;
  }

  /**
   * (finder, D142) The station the pin shows: the one the station fixed last names as `next`, while it is open, and
   * otherwise the nearest open (`nearestOpen`).
   */
  nextFrom(p: Point): Station | undefined {
    const last = this.stations.find((s) => s.id === this.order[this.order.length - 1]);
    const then = last?.next ? this.stations.find((s) => s.id === last.next) : undefined;
    if (then && !this.done.has(then.id)) return then;
    return this.nearestOpen(p);
  }

  /** How far a station is from `p` (m). */
  distance(s: Station, p: Point): number {
    const q = this.at(s);
    return Math.hypot(q.e - p.e, q.n - p.n, q.h - p.h);
  }

  /** One step: a station stood on long enough is fixed, once; a threshold crossed is reached, once. */
  step(dt: number, g: Stance): SurveyEvent[] {
    const s = g.standing ? this.stationAt(g.pos) : undefined;
    if (s !== this.on) {
      this.on = s;
      this.onFor = 0;
    }
    if (!s || this.done.has(s.id)) return [];
    this.onFor += dt;
    if (this.onFor < HOLD) return [];
    this.done.add(s.id);
    this.order.push(s.id);
    const out: SurveyEvent[] = [{ type: 'fixed', station: s, count: this.count }];
    for (const t of thresholds(this.total)) {
      if (this.count < t.at || this.memos.includes(t.id)) continue;
      this.memos.push(t.id);
      out.push({ type: 'threshold', threshold: t });
    }
    return out;
  }
}
