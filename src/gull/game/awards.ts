/**
 * The end of a file, as the story writes it: the other side's account (the intercept), the citations and reprimands
 * for Form 7G, and the Committee's standing remarks. Decided from the mission's state and the run's chronicle
 * (chronicle.ts), by rules kept here by file id, so a new file adds its own without touching the others.
 *
 * A Compromised run is filed with nothing: no citation, no reprimand, no line in anybody's record.
 *
 * Also Form 7G itself: the operative's personnel file as the browser keeps it (versioned), and how a run is entered
 * on it. DOM-free.
 */
import type { RunFacts } from './chronicle';
import type { Mission, Results } from './mission';
import type { Mission1 } from './m1';
import type { Mission2 } from './m2';
import type { Mission3 } from './m3';
import type { Mission4 } from './m4';
import type { Mission5 } from './m5';
import type { Mission6 } from './m6';
import type { Mission7 } from './m7';
import type { Mission8 } from './m8';
import type { Mission9 } from './m9';
import { FILE_IDS, STORY, line, secondOf, type FileId, type PersonnelEntry } from './story';
import { HALF_PAST_SIX, troubleReport } from './story/trouble';

/** Decides one citation or reprimand. `null`: cannot be decided yet (the reason is in NOT_DECIDED). */
export type AwardRule = ((m: Mission, f: RunFacts) => boolean) | null;

/** What a file needs here: a rule for each of its personnel entries, and which intercept to show. */
export interface FileRules {
  awards: Record<string, AwardRule>;
  /** Which of the intercept's `alt` bodies to use (its index), or undefined for the main body. */
  intercept?: (m: Mission, f: RunFacts, r: Results) => number | undefined;
  /** (O-129) A report written from what the player did (trouble.ts), in place of the story's own when there was trouble. */
  report?: (m: Mission, f: RunFacts, r: Results) => { heading: string; body: string[]; footnote: string } | undefined;
  /** The Committee's standing remarks: put before and after the mission's own. */
  remarks?: (m: Mission, f: RunFacts, r: Results) => { first: string[]; last: string[] };
}

const committee = (file: FileId, when: string) => STORY[file].committee.find((c) => c.when === when)?.text;
const only = (...xs: (string | undefined | false)[]) => xs.filter((x): x is string => typeof x === 'string');
const num = (m: Mission, key: string) => (m as unknown as Record<string, number>)[key] ?? 0;
const guard = (m: Mission, id: string) => m.guards.find((g) => g.id === id);
/** File 3 keeps its own account of what was earned (Mission3.earned: the glass, the list, the Wing, the net). */
const earned3 = (id: string): AwardRule => (m) => (m as Mission3).earned().includes(id);
/** File 4 likewise (Mission4.earned: the plates, the captain's lead, the log, the vests, the wheel walked). */
const earned4 = (id: string): AwardRule => (m) => (m as Mission4).earned().includes(id);
/** File 5 likewise (Mission5.earned: the circle, how the film was taken, the service, the net). */
const earned5 = (id: string): AwardRule => (m) => (m as Mission5).earned().includes(id);

/** File 6 likewise (Mission6.earned: the warrant on time, asked, the glass, the key, the Wing, the fast, the chip). */
const earned6 = (id: string): AwardRule => (m) => (m as Mission6).earned().includes(id);

/** File 7 likewise (Mission7.earned: the tea, the first pass, the tub, the Wing, the chalk, the hose). */
const earned7 = (id: string): AwardRule => (m) => (m as Mission7).earned().includes(id);

/** File 8 likewise (Mission8.earned: the file home, the first window, never thanked, read to, the van, eaten). */
const earned8 = (id: string): AwardRule => (m) => (m as Mission8).earned().includes(id);

/** File 9 likewise (Mission9.earned: no light, the deep water, the tea, the ebb, the beach, the lights). */
const earned9 = (id: string): AwardRule => (m) => (m as Mission9).earned().includes(id);

/** The rules for each file built so far. */
export const RULES: Partial<Record<FileId, FileRules>> = {
  m1: {
    awards: {
      'm1.tea_leaf': (m) => (m.stats.hitsByTarget['tea:borovsky'] ?? 0) > 0,
      'm1.laundry_day': (_m, f) => !!f.distractions['borovsky']?.includes('uniform'),
      'm1.nothing_unusual': (_m, f) => f.deliveredUndiscovered,
      'm1.ghost': (m) => m.stats.spotted === 0 && m.stats.questions === 0,
      'm1.standing_order_4': (_m, f) => f.firstFood !== undefined && (f.firstGrab['dispatch'] === undefined || f.firstFood < f.firstGrab['dispatch']!),
      'm1.lunch_on_the_wing': (_m, f) => f.lunchOnTheWing,
      'm1.bakers_dozen': (m, f) => f.pastySeen && m.stats.food.some((x) => x.kind === 'pasty'),
      // Before his two-minute warning on his own clock, which starts when the lessons end (m1watch.ts).
      'm1.before_pudding': (m, f) => f.firstGrab['dispatch'] !== undefined && f.firstGrab['dispatch']! < (m as Mission1).watch.billAt,
      'm1.long_drop': (m) => m.stats.longestFall >= 25,
      // The friend's mackerel, taken from the pot (beat m1.mackerel).
      'm1.fish_received': (_m, f) => f.firstGrab['mackerel'] !== undefined,
      // Borovsky gone up the lane about the sugar (Design C1.3).
      'm1.without': (m) => (m as unknown as { sugarSent?: boolean }).sugarSent === true,
      'm1.seen': (m) => m.stats.spotted >= 3,
      'm1.paper': (_m, f) => f.paperBites.includes('dispatch'),
      'm1.hobby': (m) => (guard(m, 'borovsky')?.hitsTaken ?? 0) >= 3,
      'm1.passed_out': (m) => m.stats.tumbles === 0 && m.sitting !== 2, // basic training is passed out of once
    },
    intercept: (m, f, r) => {
      if (r.outcome === 'compromised') return 2;
      if (m.stats.carryingSeen) return 1;
      if (!f.distractions['borovsky']?.length && m.stats.teaHits === 0 && m.stats.guardHits === 0) return 0;
      return undefined;
    },
    report: (m) => {
      const x = (m as Mission1).trouble;
      return x && troubleReport(x.log, (m as Mission1).watch.clockFrom ?? 0);
    },
    remarks: (_m, _f, r) => ({
      first: r.outcome === 'complete' ? only(committee('m1', 'Always.')) : [],
      last: only(committee('m1', 'Always, last.')),
    }),
  },
  m2: {
    awards: {
      'm2.about_to_receive': (_m, f) => f.scramblesAtFirstBreak === 1,
      'm2.before_the_marshal': (m) => {
        const h = (m as unknown as { marshalHits?: { leader: number; wing: number } }).marshalHits;
        return !!h && h.leader + h.wing > 0;
      },
      'm2.contribution': (m) => m.stats.flockHits >= 12,
      'm2.bun_fight': (_m, f) => f.takenInChaos.includes('bun'),
      'm2.eyes_front': (_m, f) => f.paperBeforeStrike,
      // The Order taken while the Adjutant was off with the samovar for fresh tea (Design C2.2).
      'm2.fresh_tea': (m) => (m as unknown as { orderTakenDuring?: string }).orderTakenDuring === 'samovar',
      // The Order taken while the Adjutant was under the banner, or looking at its rope (Design C2.3).
      'm2.glory_to': (m) => (m as unknown as { orderTakenDuring?: string }).orderTakenDuring === 'banner',
      'm2.reform': (m) => num(m, 'brokenCount') >= 2,
      'm2.own_style': (m) => num(m, 'brokenCount') >= 1,
      'm2.embankment': (_m, f) => (f.said[line('m2.miss')] ?? 0) > 0,
      'm2.counted': (m) => (guard(m, 'voronova')?.spottedEvents ?? 0) >= 2,
    },
    intercept: (m) => (num(m, 'brokenCount') === 0 ? 0 : undefined),
    // (O-129) The Adjutant's return of gulls, when she had to make one.
    report: (m) => {
      const x = (m as Mission2).count;
      return x && troubleReport(x.log, 0, HALF_PAST_SIX);
    },
    remarks: (m, f, r) => ({
      first: [],
      last: only(
        r.outcome === 'complete' && f.scrambles > 0 && committee('m2', 'The Wing was signalled.'),
        r.outcome === 'complete' && num(m, 'brokenCount') === 0 && committee('m2', 'The Order was taken without a strike.'),
        r.outcome === 'complete' && num(m, 'brokenCount') > 0 && committee('m2', 'The parade re-formed after a break.'),
        committee('m2', 'Always, last.'),
      ),
    }),
  },
  m3: {
    awards: {
      'm3.under_the_wall': earned3('m3.under_the_wall'),
      'm3.different_legs': earned3('m3.different_legs'),
      'm3.carbon': earned3('m3.carbon'),
      'm3.magpie': earned3('m3.magpie'),
      'm3.not_on_the_list': earned3('m3.not_on_the_list'),
      'm3.wing_out': earned3('m3.wing_out'),
      'm3.let_go': earned3('m3.let_go'),
      'm3.read': earned3('m3.read'),
      // Private Lapin's speech on the mud, heard to the end (Gristle's review is its last line, on the radio).
      'm3.morale': (_m, f) => (f.said[line('m3.pep_talk', 7)] ?? 0) > 0,
    },
    // The OTLIV return as Grushkov files it: nil recovered, or, if the tin went up to the College, one tin.
    intercept: (m, _f, r) => (r.outcome === 'compromised' || (m as Mission3).watch?.tinTaken ? 0 : undefined),
    // The Committee's two standing remarks come first, won or lost; the mission adds what this run did.
    remarks: () => ({ first: STORY.m3.committee.filter((c) => c.when === 'Always.').map((c) => c.text), last: [] }),
  },
  m4: {
    awards: {
      ...Object.fromEntries(STORY.m4.personnel.map((p) => [p.id, earned4(p.id)])),
      // No. 4 Section's stores chain: aboard, and not one of them saw the gull.
      'm4.chain': (m) => m.objectiveState('aboard') === 'done' && m.guards.filter((g) => /^chain[0-9]$/.test(g.id)).every((g) => g.spottedEvents === 0),
    },
    // The deck log as written: the main body has the alarm in it; without the lever, the inspection instead.
    // Compromised: the hatch shut with the wheel aboard, and the log says so (it used to say the wheel was missing).
    intercept: (m, _f, r) => (r.outcome === 'compromised' ? 1 : (m as Mission4).alarmPulled ? undefined : 0),
    // The mission's own review carries the Committee's remarks for File 4 (Mission4.remarks).
    remarks: () => ({ first: [], last: [] }),
  },
  m5: {
    awards: {
      ...Object.fromEntries(STORY.m5.personnel.map((p) => [p.id, earned5(p.id)])),
      'm5.not_my_side': (m) => (guard(m, 'osipov')?.spottedEvents ?? 1) === 0,
    },
    // The Adjutant's record: as written, or, when the file was lost (the post went to Rostock intact), the short one.
    intercept: (m, _f, r) => (r.outcome === 'compromised' || (m as Mission5).lostTo ? 0 : undefined),
    // The mission's own review carries the Committee's remarks for File 5 (Mission5.remarks).
    remarks: () => ({ first: [], last: [] }),
  },
  m6: {
    awards: {
      ...Object.fromEntries(STORY.m6.personnel.map((p) => [p.id, earned6(p.id)])),
      // The warrant into Borovsky's hand, with the Starshina on the pontoon (beat m6.salute).
      'm6.saluted': (m) => m.objectiveState('given') === 'done',
    },
    // The Adjutant's last memorandum: as written, or, when the file went (the boat sailed with it), the short one.
    // (V-4) The last ferry gone without the warrant: the pontoon gate's return, in Dunayev's hand; (the lead) and its
    // other copy when the warrant had left the tray (taken, and not in Borovsky's hand in time).
    intercept: (m, _f, r) => ((m as Mission6).lostTo === 'ferry' ? ((m as Mission6).warrantAt >= 0 ? 2 : 1) : r.outcome === 'compromised' || (m as Mission6).lostTo ? 0 : undefined),
    // The mission's own review carries the Committee's remarks for File 6 (Mission6.remarks).
    remarks: () => ({ first: [], last: [] }),
  },
  m7: {
    awards: Object.fromEntries(STORY.m7.personnel.map((p) => [p.id, earned7(p.id)])),
    // The galley's log: as written, or, when the practice was fired, the other morning's.
    intercept: (_m, _f, r) => (r.outcome === 'compromised' ? 0 : undefined),
    // The mission's own review carries the Committee's remarks (Mission7.remarks).
    remarks: () => ({ first: [], last: [] }),
  },
  m9: {
    awards: Object.fromEntries(STORY.m9.personnel.map((p) => [p.id, earned9(p.id)])),
    // The other side's account: as written, or, when she never got her shot, the quiet evening's.
    intercept: (m, _f, r) => (r.outcome === 'compromised' && (m as Mission9).times.burst < 0 ? 0 : undefined),
    remarks: () => ({ first: [], last: [] }),
  },
  m8: {
    awards: Object.fromEntries(STORY.m8.personnel.map((p) => [p.id, earned8(p.id)])),
    // The archive's day book: as written, or, when the van took the file, the other afternoon's; (latefiles) or, the gun
    // shoved again behind his back, with both entries.
    intercept: (m, _f, r) => (r.outcome === 'compromised' ? 0 : (m as Mission8).secondShove ? 1 : undefined),
    // The mission's own review carries the Committee's remarks (Mission8.remarks).
    remarks: () => ({ first: [], last: [] }),
  },
};

/** Personnel entries whose condition the game cannot decide yet, and why. */
export const NOT_DECIDED: Record<string, string> = {
};

/** The other side's account of the run, as the intercept screen sets it. */
export interface InterceptView {
  heading: string;
  body: string[];
  footnote?: string;
}

/** Everything the end of a file shows, beyond the mission's own review. */
export interface FileRecord {
  file: FileId;
  title: string;
  number: number;
  outcome: 'complete' | 'compromised';
  intercept: InterceptView;
  debrief: string;
  /** Committee remarks to put before and after the review's own. */
  remarks: { first: string[]; last: string[] };
  /** Citations and reprimands earned this run (none when Compromised), in the story's order. */
  awarded: PersonnelEntry[];
  /** Entries this run could not be judged on (not yet built). */
  undecided: string[];
  /** (sitting) Absent for the first sitting. */
  sitting?: 2;
}

/** The story's account of a finished run: what the end-of-file screens show, and what goes on Form 7G. */
export function fileRecord(m: Mission, facts: RunFacts, r: Results): FileRecord | undefined {
  const file = (FILE_IDS as string[]).includes(m.id) ? (m.id as FileId) : undefined;
  if (!file) return undefined;
  const story = STORY[file];
  const rules = RULES[file];
  const lost = r.outcome === 'compromised';
  // (sitting) A second sitting has its own report: alternative 0 is the run lost (story/second.ts).
  const second = m.sitting === 2 ? secondOf(file) : undefined;
  const alt = second ? (lost ? 0 : undefined) : rules?.intercept?.(m, facts, r);
  const i = second?.intercept ?? story.intercept;
  const chosen = alt !== undefined ? i.alt?.[alt] : undefined;
  const body = chosen ? chosen.body : i.body;
  // The minute in another hand answers the report above it: an alternative body may bring its own (F-8).
  const footnote = chosen?.footnote ?? i.footnote;
  const own = second ? undefined : rules?.report?.(m, facts, r);
  const awarded: PersonnelEntry[] = [];
  const undecided: string[] = [];
  for (const p of story.personnel) {
    const rule = rules?.awards[p.id];
    if (!rule) {
      undecided.push(p.id);
      continue;
    }
    if (!lost && rule(m, facts)) awarded.push(p);
  }
  return {
    file,
    title: story.title,
    number: story.number,
    outcome: r.outcome,
    intercept: own ? { heading: own.heading, body: own.body, footnote: own.footnote } : { heading: i.heading, body, footnote },
    debrief: r.debrief,
    remarks: second ? { first: lost ? [] : second.committee.filter((c) => c.when === 'Always.').map((c) => c.text), last: [] } : (rules?.remarks?.(m, facts, r) ?? { first: [], last: [] }),
    ...(second ? { sitting: 2 as const } : {}),
    awarded,
    undecided,
  };
}

// ------------------------------------------------------------------ Form 7G

/** One file's page in Form 7G. */
export interface File7GEntry {
  /** Citations and reprimands ever earned on this file (ids, in the story's order). */
  awards: string[];
  /** Times the file has been completed. */
  filed: number;
}

/** The operative's personnel file, as kept between visits. */
export interface File7G {
  version: 1;
  files: Partial<Record<FileId, File7GEntry>>;
}

export const emptyFile7G = (): File7G => ({ version: 1, files: {} });

/** Read a stored Form 7G, or undefined if it is not one this version understands. */
export function readFile7G(raw: unknown): File7G | undefined {
  if (!raw || typeof raw !== 'object' || (raw as { version?: unknown }).version !== 1) return undefined;
  const files = (raw as { files?: unknown }).files;
  const out = emptyFile7G();
  if (!files || typeof files !== 'object') return out;
  for (const id of FILE_IDS) {
    const e = (files as Record<string, unknown>)[id] as Partial<File7GEntry> | undefined;
    if (!e || typeof e !== 'object') continue;
    const known = new Set(STORY[id].personnel.map((p) => p.id));
    out.files[id] = { awards: Array.isArray(e.awards) ? e.awards.filter((a): a is string => typeof a === 'string' && known.has(a)) : [], filed: typeof e.filed === 'number' && e.filed > 0 ? Math.floor(e.filed) : 0 };
  }
  return out;
}

/** Enter a run on Form 7G. A Compromised run changes nothing. Returns a new file; the old one is not touched. */
export function enterOnFile(f: File7G, rec: FileRecord): File7G {
  if (rec.outcome === 'compromised') return f;
  const was = f.files[rec.file] ?? { awards: [], filed: 0 };
  const have = new Set([...was.awards, ...rec.awarded.map((a) => a.id)]);
  const order = STORY[rec.file].personnel.map((p) => p.id);
  return { version: 1, files: { ...f.files, [rec.file]: { awards: order.filter((id) => have.has(id)), filed: was.filed + 1 } } };
}
