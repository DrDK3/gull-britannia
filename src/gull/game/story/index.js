/**
 * The campaign's words, and the small look-ups the game uses to read them. One source for each line: the missions
 * call `line('m1.start')` rather than keeping their own copy.
 */
import { CAST, CAST_IDS, GENERIC_BARKS, PERSONNEL_FILE, QUIET_VOICES, STANDING_ORDERS, castFor } from './cast';
import { COMMON_RADIO, COMMON_REMARKS } from './common';
import { M1_STORY } from './m1';
import { M2_STORY } from './m2';
import { M3_STORY } from './m3';
import { M4_STORY } from './m4';
import { M5_STORY } from './m5';
import { M6_STORY } from './m6';
import { REACTIVE } from './reactive';
export * from './types';
export { CAST, CAST_IDS, COMMON_RADIO, COMMON_REMARKS, GENERIC_BARKS, PERSONNEL_FILE, QUIET_VOICES, REACTIVE, STANDING_ORDERS, castFor };
export { M1_STORY, M2_STORY, M3_STORY, M4_STORY, M5_STORY, M6_STORY };
export const STORY = { m1: M1_STORY, m2: M2_STORY, m3: M3_STORY, m4: M4_STORY, m5: M5_STORY, m6: M6_STORY };
/** Every beat of the campaign by id, the base mission's included. */
const BEATS = new Map();
for (const b of [...Object.values(STORY).flatMap((f) => f.radio), ...COMMON_RADIO])
    BEATS.set(b.id, b);
export function beat(id) {
    const b = BEATS.get(id);
    if (!b)
        throw new Error(`story: no beat '${id}'`);
    return b;
}
export function hasBeat(id) {
    return BEATS.has(id);
}
/** The text of the `n`th line of a beat. */
export function line(id, n = 0) {
    const l = beat(id).lines[n];
    if (!l)
        throw new Error(`story: beat '${id}' has no line ${n}`);
    return l.text;
}
/** Every radio line in the campaign, with the beat it belongs to. */
export function allRadio() {
    return [...BEATS.values()].flatMap((b) => b.lines.map((l) => ({ beat: b.id, line: l })));
}
/** One character's bark pool in one file. */
export function pool(file, who) {
    const p = STORY[file].barks.find((b) => b.who === who);
    if (!p)
        throw new Error(`story: no barks for '${who}' in ${file}`);
    return p;
}
/** A named occasion's lines from a pool (`extra`), or a tier. */
export function barks(file, who, key) {
    const p = pool(file, who);
    const tier = p[key];
    const out = Array.isArray(tier) ? tier : p.extra?.[key];
    if (!out?.length)
        throw new Error(`story: no '${key}' barks for '${who}' in ${file}`);
    return out;
}
/** The first line of a named occasion. */
export function bark(file, who, key) {
    return barks(file, who, key)[0];
}
/**
 * The lines a guard says, by the kinds guard.ts knows: `suspicious` from the suspicious tier, `alert` from the alarmed
 * tier, `return` from afterwards, and any `extra` with a matching name (`search`, `lost`, `theft`, `again`…).
 * Spread it over the guard's own: `g.lines = { ...g.lines, ...guardLines(pool) }`.
 */
export function guardLines(p) {
    const out = { suspicious: p.suspicious, alert: p.alarmed, return: p.afterwards };
    const kinds = ['search', 'lost', 'theft', 'recover', 'again', 'purpose', 'noise', 'whistle', 'call'];
    for (const k of kinds) {
        const lines = p.extra?.[k];
        if (lines?.length)
            out[k] = lines;
    }
    return out;
}
export function objectiveText(file, id) {
    const o = STORY[file].objectives.find((x) => x.id === id);
    if (!o)
        throw new Error(`story: no objective '${id}' in ${file}`);
    return o.text;
}
export function perch(file, id) {
    const p = STORY[file].perches?.[id];
    if (!p)
        throw new Error(`story: no perch '${id}' in ${file}`);
    return p;
}
export function toast(file, key) {
    const t = STORY[file].toasts?.[key];
    if (t === undefined)
        throw new Error(`story: no toast '${key}' in ${file}`);
    return t;
}
/** A remark by the Committee, by its `when` (exact) in a file. */
export function remark(file, when) {
    const r = STORY[file].committee.find((c) => c.when === when);
    if (!r)
        throw new Error(`story: no remark '${when}' in ${file}`);
    return r.text;
}
/** Fill `%name%` holes: `fill(line('common.spotted'), { who: 'Pte. Borovsky' })`. */
export function fill(text, vars) {
    return text.replace(/%([a-z]+)%/g, (whole, k) => (k in vars ? String(vars[k]) : whole));
}
/** The radio label for a speaker. */
export function tagOf(who) {
    return CAST[who].tag;
}
