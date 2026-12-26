/**
 * The story's content, checked mechanically (src/gull/game/story/, docs/story/bible.md): who speaks, how long, in what
 * voice, with which tokens, and that every file has what a file must have. And that every line the game asks for by
 * id exists.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isAction } from '../../src/gull/game/actions';
import {
  CAST,
  CAST_IDS,
  COMMON_RADIO,
  COMMON_REMARKS,
  FILE_IDS,
  GENERIC_BARKS,
  PERSONNEL_FILE,
  QUIET_VOICES,
  REACTIVE,
  SECOND,
  STANDING_ORDERS,
  STORY,
  TIERS,
  allRadio,
  beat,
  guardLines,
  pool,
  type BarkPool,
  type CastId,
  type RadioLine,
} from '../../src/gull/game/story';

const ROOT = join(__dirname, '../..');
const words = (s: string) => s.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
/** A name filled in at play time counts as twelve characters. */
const shown = (s: string) => s.replace(/%[a-z]+%/g, 'x'.repeat(12));

/** The keys a piece of text names (the same detector as text.test.ts). */
function keyNames(text: string): string[] {
  const t = text
    .replace(/\{[a-zA-Z]+\}/g, ' ')
    .replace(/Section G\b/gi, 'Section')
    .replace(/\b[A-Z]\. (?=[A-Z][a-z])/g, '');
  const found: string[] = [];
  const all = (re: RegExp) => {
    for (const m of t.matchAll(re)) found.push(m[0].trim());
  };
  all(/\[(?:[A-Za-z]|Space|Shift|Esc|Tab|Enter|Ctrl|Alt)\]/g);
  all(/\b(?:Space ?bar|Space|Shift|Esc|Escape|Ctrl)\b/g);
  all(/\b(?:mouse|click|clicks|clicking|arrow keys?|keyboard|trackpad|gamepad)\b/gi);
  all(/(?<![\p{L}\p{N}’'.-])[B-HJ-Z](?![\p{L}\p{N}’'-])/gu);
  all(/\b(?:[Pp]ress|[Hh]old|[Tt]ap|[Hh]it)\s+(?:the\s+)?[AI]\b/g);
  return found;
}

/** Every piece of player-facing text in the story, with where it is and whose voice it is in. */
interface Text {
  at: string;
  text: string;
  voice?: CastId;
}

function everyText(): Text[] {
  const out: Text[] = [];
  const add = (at: string, text: string, voice?: CastId) => out.push({ at, text, voice });
  const pools = (at: string, p: BarkPool) => {
    for (const t of TIERS) p[t].forEach((s, i) => add(`${at}.${p.who}.${t}[${i}]`, s, p.who));
    for (const [k, v] of Object.entries(p.extra ?? {})) v.forEach((s, i) => add(`${at}.${p.who}.${k}[${i}]`, s, p.who));
  };
  for (const f of FILE_IDS) {
    const s = STORY[f];
    const b = s.briefing;
    for (const [k, v] of Object.entries({ brief: b.brief, dossier: b.dossier, dateline: b.dateline, signed: b.signed })) add(`${f}.briefing.${k}`, v, 'mother');
    b.orders.forEach((o, i) => add(`${f}.orders[${i}]`, o, 'mother'));
    s.objectives.forEach((o) => add(`${f}.objective.${o.id}`, o.text));
    for (const [k, p] of Object.entries(s.perches ?? {})) add(`${f}.perch.${k}`, `${p.name}. ${p.hint}`, 'mother');
    for (const [k, t] of Object.entries(s.toasts ?? {})) add(`${f}.toast.${k}`, t);
    for (const bt of s.radio) bt.lines.forEach((l, i) => add(`${bt.id}[${i}]`, l.text, l.speaker));
    s.barks.forEach((p) => pools(f, p));
    add(`${f}.debrief.standard`, s.debrief.standard, 'mother');
    add(`${f}.debrief.compromised`, s.debrief.compromised, 'mother');
    s.debrief.alt?.forEach((a, i) => add(`${f}.debrief.alt[${i}]`, a.text, 'mother'));
    add(`${f}.intercept.heading`, s.intercept.heading);
    s.intercept.body.forEach((l, i) => add(`${f}.intercept[${i}]`, l));
    if (s.intercept.footnote) add(`${f}.intercept.footnote`, s.intercept.footnote);
    s.intercept.alt?.forEach((a, j) => a.body.forEach((l, i) => add(`${f}.intercept.alt[${j}][${i}]`, l)));
    s.committee.forEach((c, i) => add(`${f}.committee[${i}]`, c.text, 'committee'));
    s.personnel.forEach((p) => add(`${f}.personnel.${p.id}`, `${p.title}. ${p.text}`, 'committee'));
    add(`${f}.mothersNote`, s.mothersNote, 'mother');
    add(`${f}.borovskyFile`, s.borovskyFile);
    add(`${f}.pot`, s.pot);
    add(`${f}.garrisonNote`, s.garrisonNote);
    add(`${f}.sectionOrders`, s.sectionOrders);
  }
  // (sitting, D174) The second sittings' words, held to every rule above.
  for (const [f, s] of Object.entries(SECOND)) {
    const at = `${f}.second`;
    for (const k of ['blurb', 'brief', 'dossier', 'lost'] as const) add(`${at}.${k}`, s[k], 'mother');
    s.orders.forEach((o, i) => add(`${at}.orders[${i}]`, o, 'mother'));
    s.objectives.forEach((o) => add(`${at}.objective.${o.id}`, o.text, 'mother'));
    for (const [k, t] of Object.entries(s.toasts ?? {})) add(`${at}.toast.${k}`, t, 'mother');
    for (const bt of s.radio) bt.lines.forEach((l, i) => add(`${bt.id}[${i}]`, l.text, l.speaker));
    for (const [who, keys] of Object.entries(s.barks)) for (const [k, v] of Object.entries(keys!)) v.forEach((x, i) => add(`${at}.${who}.${k}[${i}]`, x, who as CastId));
    [s.debrief.standard, s.debrief.compromised, ...(s.debrief.alt ?? []).map((a) => a.text)].forEach((x, i) => add(`${at}.debrief[${i}]`, x, 'mother'));
    [s.intercept.heading, ...s.intercept.body, s.intercept.footnote ?? '', ...(s.intercept.alt ?? []).flatMap((a) => [...a.body, a.footnote ?? ''])].forEach((x, i) => add(`${at}.intercept[${i}]`, x));
    s.committee.forEach((c, i) => add(`${at}.committee[${i}]`, c.text, 'committee'));
  }
  for (const b of COMMON_RADIO) b.lines.forEach((l, i) => add(`${b.id}[${i}]`, l.text, l.speaker));
  for (const [k, r] of Object.entries(COMMON_REMARKS)) add(`common.remark.${k}`, r.text, 'committee');
  for (const m of REACTIVE) m.variants.forEach((l, i) => add(`reactive.${m.id}[${i}]`, l.text, l.speaker));
  for (const p of Object.values(GENERIC_BARKS)) pools('generic', p);
  for (const c of CAST_IDS) CAST[c].samples.forEach((s, i) => add(`cast.${c}.samples[${i}]`, s, c));
  PERSONNEL_FILE.lines.forEach((l, i) => add(`personnel[${i}]`, l, 'mother'));
  STANDING_ORDERS.forEach((o) => add(`order.${o.n}`, o.text, 'mother'));
  return out;
}

const radioLines = (): { at: string; line: RadioLine }[] => [
  ...allRadio().map((r) => ({ at: r.beat, line: r.line })),
  ...REACTIVE.flatMap((m) => m.variants.map((l) => ({ at: `reactive.${m.id}`, line: l }))),
];

describe('the story', () => {
  it('has every member of the cast written up, with three lines of their own for those who speak', () => {
    for (const id of CAST_IDS) {
      const c = CAST[id];
      expect(c.id, id).toBe(id);
      for (const k of ['name', 'tag', 'role', 'wants', 'flaw', 'arc', 'voice'] as const) expect(c[k].length, `${id}.${k}`).toBeGreaterThan(2);
      if (id !== 'scrumpy' && id !== 'oberst') expect(c.samples.length, id).toBe(3);
    }
    // Scrumpy never speaks.
    expect(CAST.scrumpy.samples).toEqual([]);
  });

  it('has nobody speak who is not in the cast, or in a file they are not in', () => {
    const bad: string[] = [];
    for (const f of FILE_IDS) {
      for (const b of STORY[f].radio) for (const l of b.lines) if (!CAST[l.speaker] || !CAST[l.speaker].files.includes(f)) bad.push(`${b.id}: ${l.speaker}`);
      for (const p of STORY[f].barks) if (!CAST[p.who] || !CAST[p.who].files.includes(f)) bad.push(`${f} barks: ${p.who}`);
    }
    for (const r of radioLines()) if (!CAST[r.line.speaker]) bad.push(`${r.at}: ${r.line.speaker}`);
    for (const b of COMMON_RADIO) for (const l of b.lines) if (l.speaker !== 'mother') bad.push(`${b.id}: ${l.speaker}`);
    expect(bad).toEqual([]);
    expect(CAST_IDS).toContain('scrumpy');
  });

  it('never has Scrumpy say anything', () => {
    for (const r of radioLines()) expect(r.line.speaker, r.at).not.toBe('scrumpy');
    for (const f of FILE_IDS) for (const p of STORY[f].barks) expect(p.who, f).not.toBe('scrumpy');
  });

  it('keeps every radio line to 140 characters, and says something in each', () => {
    const long: string[] = [];
    for (const r of radioLines()) {
      const t = shown(r.line.text);
      if (t.length > 140) long.push(`${r.at} (${t.length}): ${t.slice(0, 50)}…`);
      expect(t.trim(), r.at).toBe(t);
      expect(t.length, r.at).toBeGreaterThan(1);
    }
    expect(long).toEqual([]);
    expect(radioLines().length).toBeGreaterThan(250);
  });

  it('names no key anywhere, and every {token} is one of the player’s actions', () => {
    const keys: string[] = [];
    const tokens: string[] = [];
    const texts = everyText();
    for (const t of texts) {
      const k = keyNames(t.text);
      if (k.length) keys.push(`${t.at} names ${k.join(', ')}: “${t.text.slice(0, 60)}”`);
      for (const m of t.text.matchAll(/\{([a-zA-Z]+)\}/g)) if (!isAction(m[1]!)) tokens.push(`${t.at}: {${m[1]}}`);
    }
    expect(texts.length).toBeGreaterThan(1500);
    expect(keys).toEqual([]);
    expect(tokens).toEqual([]);
  });

  it('gives Mother, the Committee, the Wing, the skipper and the Marshal no exclamation mark', () => {
    const loud = everyText().filter((t) => t.voice && QUIET_VOICES.includes(t.voice) && t.text.includes('!'));
    expect(loud.map((t) => `${t.at}: ${t.text}`)).toEqual([]);
    expect(QUIET_VOICES).toEqual(expect.arrayContaining(['mother', 'committee']));
  });

  it('gives every second sitting a briefing of the same size, and a change to say for each line it takes away', () => {
    for (const [f, s] of Object.entries(SECOND)) {
      expect(words(s.brief), f).toBeLessThanOrEqual(80);
      expect(words([s.brief, ...s.orders].join(' ')), f).toBeLessThanOrEqual(95);
      expect(words([s.brief, ...s.orders].join(' ')), f).toBeGreaterThanOrEqual(60);
      expect(s.orders.length, f).toBeGreaterThanOrEqual(3);
      for (const o of s.orders) expect(words(o), `${f}: ${o}`).toBeLessThanOrEqual(12);
      expect(words(s.dossier), f).toBeGreaterThan(words(s.brief) * 2);
      for (const id of s.silent) expect(STORY[f as keyof typeof STORY].radio.some((b) => b.id === id), id).toBe(true);
      // The review's remarks are chosen by their `when`: one is for every run.
      expect(s.committee.some((c) => c.when === 'Always.'), f).toBe(true);
    }
    expect(Object.keys(SECOND)).toContain('m1');
  });

  it('uses no Cyrillic in what is spoken or written: that belongs on signs', () => {
    const cyr = everyText().filter((t) => /[Ѐ-ӿ]/.test(t.text));
    expect(cyr.map((t) => t.at)).toEqual([]);
  });

  it('gives every file a short briefing with one-line orders, a dossier, a debrief both ways and an intercept', () => {
    for (const f of FILE_IDS) {
      const s = STORY[f];
      const b = s.briefing;
      expect(s.id).toBe(f);
      expect(s.number).toBe(FILE_IDS.indexOf(f) + 1);
      expect(words(b.brief), `${f} brief`).toBeLessThanOrEqual(80);
      expect(words([b.brief, ...b.orders].join(' ')), `${f} brief and orders`).toBeLessThanOrEqual(95);
      expect(words([b.brief, ...b.orders].join(' ')), `${f} brief and orders`).toBeGreaterThanOrEqual(60);
      expect(b.orders.length, f).toBeGreaterThanOrEqual(3);
      expect(b.orders.length, f).toBeLessThanOrEqual(5);
      for (const o of b.orders) {
        expect(o, f).not.toMatch(/\n/);
        expect(words(o), `${f}: ${o}`).toBeLessThanOrEqual(12);
      }
      expect(words(b.dossier), f).toBeGreaterThan(words(b.brief) * 2);
      // (File 9: the Section has been dissolved for nine days, and the briefing says so.)
      expect(b.file).toBe(f === 'm9' ? 'FILE 9 (THERE IS NO SECTION)' : `SECTION G / FILE ${s.number}`);
      expect(b.dateline, f).toMatch(/1967/);
      expect(words(s.debrief.standard), f).toBeGreaterThan(40);
      expect(words(s.debrief.compromised), f).toBeGreaterThan(30);
      expect(s.intercept.body.length, f).toBeGreaterThanOrEqual(3);
      expect(s.committee.length, f).toBeGreaterThanOrEqual(3);
      expect(s.personnel.filter((p) => p.kind === 'citation').length, f).toBeGreaterThanOrEqual(5);
      expect(s.personnel.filter((p) => p.kind === 'reprimand').length, f).toBeGreaterThanOrEqual(1);
      for (const k of ['borovskyFile', 'pot', 'mothersNote', 'garrisonNote', 'sectionOrders'] as const) expect(s[k].length, `${f}.${k}`).toBeGreaterThan(3);
    }
  });

  it('gives every file enough beats, a start and a Compromised line, and Mother in most of them', () => {
    for (const f of FILE_IDS) {
      const r = STORY[f].radio;
      expect(r.length, f).toBeGreaterThanOrEqual(15);
      expect(r.some((b) => b.id === `${f}.start`), f).toBe(true);
      expect(r.some((b) => b.id === `${f}.compromised`), f).toBe(true);
      for (const b of r) {
        expect(b.id.startsWith(`${f}.`), b.id).toBe(true);
        expect(b.when.length, b.id).toBeGreaterThan(5);
        expect(b.lines.length, b.id).toBeGreaterThan(0);
      }
      expect(r.filter((b) => b.lines.some((l) => l.speaker === 'mother')).length, f).toBeGreaterThan(r.length / 2);
    }
  });

  it('gives each named guard six lines a tier, and anyone else three', () => {
    for (const f of FILE_IDS) {
      const pools = STORY[f].barks;
      // (File 9 has lights for its watchers and one watchman, who guards a mug: nobody in it is a guard.)
      expect(pools.filter((p) => p.role === 'guard').length, f).toBeGreaterThanOrEqual(f === 'm9' ? 0 : 3);
      expect(pools.length, f).toBeGreaterThanOrEqual(f === 'm9' ? 3 : 5);
      for (const p of pools) {
        const least = p.role === 'guard' ? 6 : 3;
        for (const t of TIERS) {
          expect(p[t].length, `${f} ${p.who} ${t}`).toBeGreaterThanOrEqual(least);
          expect(new Set(p[t]).size, `${f} ${p.who} ${t} repeats a line`).toBe(p[t].length);
        }
      }
      expect(new Set(pools.map((p) => p.who)).size, f).toBe(pools.length);
    }
    for (const p of Object.values(GENERIC_BARKS)) for (const t of TIERS) expect(p[t].length).toBeGreaterThanOrEqual(6);
  });

  it('turns a guard’s pool into the kinds of line a guard says', () => {
    const l = guardLines(pool('m1', 'borovsky'));
    for (const k of ['suspicious', 'alert', 'return', 'search', 'lost', 'theft', 'recover', 'again', 'purpose']) expect(l[k]?.length, k).toBeGreaterThan(0);
    // The second hit is a question (stealth.test.ts listens for it).
    for (const s of l['again']!) expect(s).toMatch(/Again|Twice/);
    // Mrs Pascoe names what she has lost.
    for (const s of guardLines(pool('m1', 'pascoe'))['alert']!) expect(s).toMatch(/pasty|bird/i);
  });

  it('has no id twice', () => {
    const dup = (ids: string[]) => ids.filter((x, i) => ids.indexOf(x) !== i);
    expect(dup([...FILE_IDS.flatMap((f) => STORY[f].radio.map((b) => b.id)), ...COMMON_RADIO.map((b) => b.id)])).toEqual([]);
    expect(dup(FILE_IDS.flatMap((f) => STORY[f].personnel.map((p) => p.id)))).toEqual([]);
    expect(dup(FILE_IDS.map((f) => STORY[f].intercept.id))).toEqual([]);
    expect(dup(REACTIVE.map((m) => m.id))).toEqual([]);
    for (const f of FILE_IDS) expect(dup(STORY[f].objectives.map((o) => o.id)), f).toEqual([]);
  });

  it('has forty moments or more where Mother notices, each with two or three ways of saying it', () => {
    expect(REACTIVE.length).toBeGreaterThanOrEqual(40);
    for (const m of REACTIVE) {
      expect(m.variants.length, m.id).toBeGreaterThanOrEqual(2);
      expect(m.variants.length, m.id).toBeLessThanOrEqual(3);
      expect(m.event.length, m.id).toBeGreaterThan(2);
      expect(m.when.length, m.id).toBeGreaterThan(5);
      for (const f of m.files ?? []) expect(FILE_IDS, m.id).toContain(f);
      expect(new Set(m.variants.map((v) => v.text)).size, m.id).toBe(m.variants.length);
    }
    expect(REACTIVE.filter((m) => m.variants.some((v) => v.speaker === 'mother')).length).toBeGreaterThan(30);
    expect(REACTIVE.some((m) => m.variants.some((v) => CAST[v.speaker].side === 'wing'))).toBe(true);
  });

  it('has every line the game asks for by id', () => {
    const files = [...readdirSync(join(ROOT, 'src/gull/game')).filter((f) => f.endsWith('.ts')).map((f) => `src/gull/game/${f}`), 'src/gull/app/briefings.ts'];
    const missing: string[] = [];
    let asked = 0;
    for (const f of files) {
      const src = readFileSync(join(ROOT, f), 'utf8');
      for (const m of src.matchAll(/\bline\('([a-z0-9_.]+)'(?:,\s*(\d+))?\)/g)) {
        asked++;
        try {
          const b = beat(m[1]!);
          if (!b.lines[Number(m[2] ?? 0)]) missing.push(`${f}: ${m[1]} line ${m[2]}`);
        } catch {
          missing.push(`${f}: ${m[1]}`);
        }
      }
    }
    expect(missing).toEqual([]);
    expect(asked).toBeGreaterThanOrEqual(0);
  });

  // Review 6, W-8 and W-16: File 6 labelled four lines "wimbush", "gristle", "clerk" and "kulik", and two of Section
  // G's toasts shouted.
  it('names a speaker written in the code by the cast\u2019s tag, and shouts no toast', () => {
    const files = readdirSync(join(ROOT, 'src/gull/game')).filter((f) => f.endsWith('.ts')).map((f) => `src/gull/game/${f}`);
    const ids: string[] = [];
    const loud: string[] = [];
    let said = 0;
    let toasts = 0;
    for (const f of files) {
      const src = readFileSync(join(ROOT, f), 'utf8');
      for (const m of src.matchAll(/\.say\(\s*(tagOf\('([a-z]+)'\)|'([^']*)'|[A-Za-z_.]+)/g)) {
        said++;
        if (m[2] !== undefined) expect(CAST_IDS, `${f}: tagOf('${m[2]}')`).toContain(m[2]);
        // A name written out is a name as the radio shows it, never a cast id.
        if (m[3] !== undefined && (CAST_IDS as readonly string[]).includes(m[3])) ids.push(`${f}: say('${m[3]}')`);
      }
      for (const m of src.matchAll(/\.toast\(\s*(`[^`]*`|'[^']*'|"[^"]*")/g)) {
        toasts++;
        // (What is worked out inside ${…} is code, and its ! is TypeScript's.)
        if (m[1]!.replace(/\$\{[^}]*\}/g, '').includes('!')) loud.push(`${f}: ${m[1]}`);
      }
    }
    expect(ids).toEqual([]);
    expect(loud).toEqual([]);
    expect(said).toBeGreaterThan(4);
    expect(toasts).toBeGreaterThan(20);
  });
});
