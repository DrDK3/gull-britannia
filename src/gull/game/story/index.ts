/**
 * The campaign's words, and the small look-ups the game uses to read them. One source for each line: the missions
 * call `line('m1.start')` rather than keeping their own copy.
 */
import { CAST, CAST_IDS, GENERIC_BARKS, PERSONNEL_FILE, QUIET_VOICES, STANDING_ORDERS, castFor } from './cast';
import { COMMON_RADIO, COMMON_REMARKS } from './common';
import { EXERCISE_RADIO } from './exercise';
import { M1_STORY } from './m1';
import { M2_STORY } from './m2';
import { M3_STORY } from './m3';
import { M4_STORY } from './m4';
import { M5_STORY } from './m5';
import { M6_STORY } from './m6';
import { M7_STORY } from './m7';
import { M8_STORY } from './m8';
import { M9_STORY } from './m9';
import { REACTIVE } from './reactive';
import { SECOND } from './second';
import type { BarkPool, CastId, FileId, FileStory, RadioBeat, RadioLine, SecondSitting, Sitting } from './types';

export * from './types';
export { CAST, CAST_IDS, COMMON_RADIO, COMMON_REMARKS, GENERIC_BARKS, PERSONNEL_FILE, QUIET_VOICES, REACTIVE, SECOND, STANDING_ORDERS, castFor };
export { M1_STORY, M2_STORY, M3_STORY, M4_STORY, M5_STORY, M6_STORY, M7_STORY, M8_STORY, M9_STORY };

export const STORY: Record<FileId, FileStory> = { m1: M1_STORY, m2: M2_STORY, m3: M3_STORY, m4: M4_STORY, m5: M5_STORY, m6: M6_STORY, m7: M7_STORY, m8: M8_STORY, m9: M9_STORY };

/** Every beat of the campaign by id, the base mission's and the exercise's included. */
const BEATS = new Map<string, RadioBeat>();
for (const b of [...Object.values(STORY).flatMap((f) => f.radio), ...Object.values(SECOND).flatMap((f) => f.radio), ...COMMON_RADIO, ...EXERCISE_RADIO]) BEATS.set(b.id, b);

export function beat(id: string): RadioBeat {
  const b = BEATS.get(id);
  if (!b) throw new Error(`story: no beat '${id}'`);
  return b;
}

export function hasBeat(id: string): boolean {
  return BEATS.has(id);
}

/** (sitting, D174) The second sitting's words for a file, if it has one. */
export function secondOf(file: string): SecondSitting | undefined {
  return (SECOND as Record<string, SecondSitting | undefined>)[file];
}

/**
 * (sitting, D174) The beat said for `id` in this sitting: in a second sitting its own (`m1.second.x` for `m1.x`), or
 * none (undefined) where the second sitting is silent; otherwise the beat itself.
 */
export function sittingBeat(id: string, sitting: Sitting): RadioBeat | undefined {
  if (sitting === 1) return beat(id);
  const dot = id.indexOf('.');
  const file = id.slice(0, dot);
  const s = secondOf(file);
  if (!s) return beat(id);
  if (s.silent.includes(id)) return undefined;
  return BEATS.get(`${file}.second.${id.slice(dot + 1)}`) ?? beat(id);
}

/** (sitting) A named occasion's first line in a second sitting. */
export function secondBark(file: FileId, who: CastId, key: string, n = 0): string {
  const l = secondOf(file)?.barks[who]?.[key]?.[n];
  if (!l) throw new Error(`story: no second-sitting bark '${key}' for '${who}' in ${file}`);
  return l;
}

/** (sitting) An objective as the sitting words it. */
export function sittingObjective(file: FileId, id: string, sitting: Sitting): string {
  return (sitting === 2 ? secondOf(file)?.objectives.find((x) => x.id === id)?.text : undefined) ?? objectiveText(file, id);
}

/** The text of the `n`th line of a beat. */
export function line(id: string, n = 0): string {
  const l = beat(id).lines[n];
  if (!l) throw new Error(`story: beat '${id}' has no line ${n}`);
  return l.text;
}

/** Every radio line in the campaign, with the beat it belongs to. */
export function allRadio(): { beat: string; line: RadioLine }[] {
  return [...BEATS.values()].flatMap((b) => b.lines.map((l) => ({ beat: b.id, line: l })));
}

/** One character's bark pool in one file. */
export function pool(file: FileId, who: CastId): BarkPool {
  const p = STORY[file].barks.find((b) => b.who === who);
  if (!p) throw new Error(`story: no barks for '${who}' in ${file}`);
  return p;
}

/** A named occasion's lines from a pool (`extra`), or a tier. */
export function barks(file: FileId, who: CastId, key: string): string[] {
  const p = pool(file, who);
  const tier = (p as unknown as Record<string, unknown>)[key];
  const out = Array.isArray(tier) ? (tier as string[]) : p.extra?.[key];
  if (!out?.length) throw new Error(`story: no '${key}' barks for '${who}' in ${file}`);
  return out;
}

/** The first line of a named occasion. */
export function bark(file: FileId, who: CastId, key: string): string {
  return barks(file, who, key)[0]!;
}

/**
 * The lines a guard says, by the kinds guard.ts knows: `suspicious` from the suspicious tier, `alert` from the alarmed
 * tier, `return` from afterwards, and any `extra` with a matching name (`search`, `lost`, `theft`, `again`…).
 * Spread it over the guard's own: `g.lines = { ...g.lines, ...guardLines(pool) }`.
 */
export function guardLines(p: BarkPool): Record<string, string[]> {
  const out: Record<string, string[]> = { suspicious: p.suspicious, alert: p.alarmed, return: p.afterwards };
  const kinds = ['search', 'lost', 'theft', 'recover', 'again', 'purpose', 'noise', 'whistle', 'call'];
  for (const k of kinds) {
    const lines = p.extra?.[k];
    if (lines?.length) out[k] = lines;
  }
  return out;
}

export function objectiveText(file: FileId, id: string): string {
  const o = STORY[file].objectives.find((x) => x.id === id);
  if (!o) throw new Error(`story: no objective '${id}' in ${file}`);
  return o.text;
}

export function perch(file: FileId, id: string): { name: string; hint: string } {
  const p = STORY[file].perches?.[id];
  if (!p) throw new Error(`story: no perch '${id}' in ${file}`);
  return p;
}

export function toast(file: FileId, key: string): string {
  const t = STORY[file].toasts?.[key];
  if (t === undefined) throw new Error(`story: no toast '${key}' in ${file}`);
  return t;
}

/** A remark by the Committee, by its `when` (exact) in a file. */
export function remark(file: FileId, when: string): string {
  const r = STORY[file].committee.find((c) => c.when === when);
  if (!r) throw new Error(`story: no remark '${when}' in ${file}`);
  return r.text;
}

/** Fill `%name%` holes: `fill(line('common.spotted'), { who: 'Pte. Borovsky' })`. */
export function fill(text: string, vars: Record<string, string | number>): string {
  return text.replace(/%([a-z]+)%/g, (whole, k: string) => (k in vars ? String(vars[k]) : whole));
}

/** The radio label for a speaker. */
export function tagOf(who: CastId): string {
  return CAST[who].tag;
}
