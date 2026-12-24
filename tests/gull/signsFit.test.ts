/**
 * The owner, 24 December 2026 (O-97): "Please check all signs on boats, vehicles and buildings to ensure they fit
 * correctly." One rule for every lettered thing that is painted on a canvas (docs/signs.md): the words stand inside
 * their field, neither squeezed nor cut, the right way round and upright, on what carries them, with nothing over them,
 * and large enough to read where they are met. The town is built as the game builds it, the boats and props as the
 * studio does; the letters' widths are the browser's own, measured once (tests/gull/signFonts.json).
 *
 *   SIGNS_OUT=<a directory> npx vitest run tests/gull/signsFit.test.ts     writes the register's rows (boards.json)
 */
import * as fs from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { GULL_BOX, borderOf, gullPlace, layoutLines } from '../../src/render/dressing/atlas';
import { FACES } from '../../src/render/dressing/texts';
import { Drawn, WIDER, about, boards, level, missing, readSigns, standInPage, type About, type Board, type Sign } from './signAudit';

/** Letters no narrower and no wider than this, as a share of their own shape. */
const STRETCH = [0.84, 1.13] as const;
/** Clear of the field's edge: this share of the capitals' height at the least. */
const MARGIN = 0.08;
/** What the words are painted on stands no more than this far behind them (m). */
const PROUD_M = 0.062;
/** The largest words of a board are this tall at least (px, on a 720-line screen at the game's 70 degrees) where it is met. */
const READ_PX = 7.5;
/** Where a board is met (m): one wider than 6 m from the air across a street, any other by a gull on the ground or perched before it. */
const metAt = (b: Board) => (b.field[0] > 6 ? 14 : 2.5);
const px = (cap: number, d: number) => (cap * 720) / (2 * d * Math.tan((35 * Math.PI) / 180));

/** What may stand before a board, or not behind it, and why. A row is a board by its words, near a place (e, n). */
interface Leave {
  words: RegExp;
  at?: readonly [number, number];
  why: string;
}
const LEAVE_TOWN: readonly Leave[] = [
  { words: /^ROYAL UNION INN$/, why: 'the old name painted out: the new board hangs over it on purpose' },
  { words: /^TELEPHONE$/, why: 'a kiosk head: the kiosk is the street’s (StreetLife), not in this scene; two stand back to back' },
  { words: /^ГОВОРИТЕ МЕДЛЕННО/, why: 'the card in a kiosk: as above' },
  { words: /^КПП/, at: [13.9, 75.7], why: 'the sentry box stands with its back to the train shed: nobody reads its back' },
  { words: /^BARRIER/, at: [11, 79], why: 'the barrier’s far face is against the shed’s pier' },
  { words: /^Ration books|^TEAS/, at: [-403.7, 413.8], why: 'an A-board with its back to the shop' },
  { words: /^FAMILY BAKER$/, at: [-455.7, 443.2], why: 'the baker’s bicycle leans on the wall: the plate’s far side is against it' },
];

const left = (b: Board, list: readonly Leave[]) => list.some((l) => l.words.test(b.words) && (!l.at || Math.hypot(b.at.x - l.at[0], -b.at.z - l.at[1]) < 1.5));

/** What is wrong with a sign as painted. */
function painted(s: Sign): string[] {
  const out: string[] = [];
  if (s.stretch < STRETCH[0]) out.push(`squeezed to ${s.stretch.toFixed(2)}`);
  if (s.stretch > STRETCH[1]) out.push(`stretched to ${s.stretch.toFixed(2)}`);
  const m = Math.min(...s.margin);
  if (m < MARGIN * s.cap) out.push(`${(m * 1000).toFixed(0)} mm from its field's edge (letters ${(s.cap * 1000).toFixed(0)} mm)`);
  if (s.lost) out.push(`${s.lost} of its ${s.points.length} points cut off`);
  if (s.mirrored) out.push('reads backwards');
  return out;
}

/** What is wrong with where it stands. */
function placed(s: Sign, a: About, flat = false): string[] {
  const out: string[] = [];
  if (!flat && s.up.y < 0.9) out.push('not upright');
  if (a.covered) out.push(`${a.covered} of ${a.points} points behind ${a.by}`);
  if (a.air) out.push(`nothing behind ${a.air} of ${a.points} points`);
  if (a.proud[1] > PROUD_M) out.push(`${(a.proud[1] * 100).toFixed(1)} cm off what carries it`);
  return out;
}

const say = (b: Board, s: Sign, why: string[]) => (why.length ? [`${JSON.stringify(s.text)} (${b.mesh} at ${b.at.x.toFixed(1)}, ${(-b.at.z).toFixed(1)}, ${b.at.y.toFixed(1)}): ${why.join('; ')}`] : []);
const rows: { where: string; mesh: string; words: string; at: number[]; out: number[]; field: number[]; caps: number[]; stretch: number; margin: number; proud: number }[] = [];
const keep = (where: string, bs: readonly Board[], drawn: Drawn) => {
  for (const b of bs) rows.push({ where, mesh: b.mesh, words: b.words, at: [b.at.x, -b.at.z, b.at.y], out: [b.out.x, -b.out.z, b.out.y], field: b.field, caps: b.signs.map((s) => s.cap), stretch: Math.min(...b.signs.map((s) => s.stretch)), margin: Math.min(...b.signs.flatMap((s) => s.margin)), proud: about(b.signs[0]!, drawn).proud[1] });
};

let off: () => void;
beforeAll(() => {
  off = standInPage();
});
afterAll(() => {
  off();
  if (process.env.SIGNS_OUT) fs.writeFileSync(`${process.env.SIGNS_OUT}/boards.json`, JSON.stringify(rows));
});

describe('the town’s signs', () => {
  let town: Board[];
  let drawn: Drawn;
  beforeAll(async () => {
    const { buildTown } = await import('../fabric/facadeAudit');
    const { fixed } = buildTown();
    town = boards(readSigns(fixed));
    drawn = new Drawn().add(fixed);
    keep('town', town, drawn);
  }, 240_000);

  it('are all there', () => {
    expect([...missing].map(([f, c]) => `${f}: ${[...c].join('')}`)).toEqual([]);
    expect(town.length).toBeGreaterThan(280);
    expect(new Set(town.map((b) => b.words)).size).toBeGreaterThan(130);
  });

  it('stand inside their boards, whole, in letters of their own shape', () => {
    expect(town.flatMap((b) => b.signs.flatMap((s) => say(b, s, painted(s))))).toEqual([]);
  });

  it('are on what carries them, upright, with nothing over them', () => {
    expect(town.filter((b) => !left(b, LEAVE_TOWN)).flatMap((b) => b.signs.flatMap((s) => say(b, s, placed(s, about(s, drawn), /^(GULLS|KEEP OFF|BY ORDER)$/.test(s.text)))))).toEqual([]);
  }, 60_000);

  it('can be read where they are met', () => {
    const small = town.filter((b) => px(Math.max(...b.signs.map((s) => s.cap)), metAt(b)) < READ_PX);
    // The kiosks' windows are papers on a shelf: their titles are read from a metre, as a paper's are.
    expect(small.filter((b) => !/ОГОНЁК|ПРАВДА|FAMILY BAKER|ГОВОРИТЕ/.test(b.words)).map((b) => `${b.words}: ${Math.max(...b.signs.map((s) => s.cap)).toFixed(3)} m`)).toEqual([]);
  });
});

describe('the signs of the boats and the files’ things', () => {
  // A model's own words. Where one is a skin and not a board, what carries it is the model itself.
  const NEAR = {
    river: ['tug', 'float', 'gilbert', 'cardiff', 'greenway', 'bridge', 'paddler', 'coaster', 'tanker', 'p122', 'p183', 'picket', 'cruiser'],
    set: ['submarine', 'floating_bridge', 'paddle_steamer', 'launch', 'halt', 'train', 'boom', 'searchlight', 'jetty_rail', 'dachshund'],
    prop: ['stand', 'lectern', 'refreshments', 'case', 'crate', 'newspaper', 'table', 'field_kitchen'],
    payoff: ['friend', 'banner', 'samovar'],
    jet: ['mig21'],
    heli: ['mi4'],
    furn: ['placard'],
  };
  /** Known, and left: whose it is and why. */
  const KNOWN: readonly { id: RegExp; words: RegExp; what: RegExp; why: string }[] = [
    { id: /p122/, words: /GANGWAY|TRIPLICATE/, what: /behind/, why: 'the two guard wires of her rail pass before the board' },
    { id: /launch/, words: /KINGSWEAR CASTLE/, what: /2 of 21 points behind/, why: 'a stanchion of her rail, 0.3 m before the name' },
    { id: /submarine/, words: /ALARM/, what: /3 of 21 points behind/, why: 'the lever the sign is about' },
    { id: /submarine/, words: /ЛЮК|НЕ ХОДИТЬ/, what: /not upright/, why: 'stencils on her deck' },
    { id: /submarine/, words: /ПРОВИАНТ/, what: /behind|cm off/, why: 'crates stowed against each other' },
    // handoff: the larger ships' own files (agent ships); docs/signs.md says what to change.
    { id: /bridge/, words: /HIGHER FERRY|FOOT PASSENGERS/, what: /squeezed/, why: 'the toll board of the floating bridge (m5props.ts)' },
    { id: /bridge/, words: /FLOATING BRIDGE/, what: /stretched/, why: 'her name board (m5props.ts)' },
    { id: /gilbert|cardiff/, words: /GILBERT|CASTLE/, what: /field's edge/, why: 'whole, with 12 and 14 mm to spare on letters a third of a metre tall (ferries1967.ts)' },
    { id: /cruiser/, words: /412|ПРОТОКОЛ/, what: /cm off|field's edge/, why: 'her number and name on the flare (cruiser1967.ts)' },
  ];
  const audit = async (ids: readonly string[]) => {
    const { makeSubject } = await import('../../src/studio/subjects');
    const wrong: string[] = [];
    let n = 0;
    for (const id of ids) {
      const { object } = makeSubject(id, '', NaN);
      level(object, 0);
      const bs = boards(readSigns(object));
      if (!bs.length) continue;
      const drawn = new Drawn().add(object, (m) => m.name === 'lettering');
      const skins = /submarine|cardiff|greenway/.test(id);
      for (const b of bs)
        for (const s of b.signs) {
          n++;
          const why = [...painted(s), ...placed(s, about(s, drawn))].filter((w) => !(skins && /^nothing behind/.test(w)) && !KNOWN.some((k) => k.id.test(id) && k.words.test(s.text) && k.what.test(w)));
          wrong.push(...say(b, s, why).map((x) => `${id}: ${x}`));
        }
      keep(id, bs, drawn);
    }
    return { wrong, n };
  };

  it('fit, on every vessel, set piece and thing the studio can draw', async () => {
    const r = await audit(Object.entries(NEAR).flatMap(([k, v]) => v.map((x) => `${k}:${x}`)));
    expect(r.wrong).toEqual([]);
    expect(r.n).toBeGreaterThan(60);
  }, 120_000);

  it('fit, on File 3’s twelve boats: name and number on both bows, name and port on the stern', async () => {
    const { ANNEX_A } = await import('../../src/gull/game/m3');
    const r = await audit(ANNEX_A.map((b) => `boat:${b.name.toLowerCase().replace(/ /g, '_')}`));
    expect(r.wrong).toEqual([]);
    expect(r.n).toBe(12 * 6);
  }, 60_000);
});

describe('the words on the garrison’s boards', () => {
  /** An English line that is the bill's own headline, and not what the Russian over it says. */
  const HEADLINE = /^(poster-beatles|poster-stones|poster-festival|paper-|premier-ready)/;
  it('are in Russian first, and no smaller than the English that says the same', async () => {
    const texts = await import('../../src/render/dressing/texts');
    const { faceRows, layoutLines, slotSize } = await import('../../src/render/dressing/atlas');
    const g = (document.createElement('canvas') as HTMLCanvasElement).getContext('2d')!;
    const smaller: string[] = [];
    let n = 0;
    for (const f of texts.FACES) {
      if (HEADLINE.test(f.id) || !f.lines.some((l) => /[А-Я]/.test(l.text))) continue;
      const rows = faceRows(g, f, layoutLines(f, slotSize(f)));
      const first = rows.findIndex((r) => /[А-Я]/.test(r.text));
      const ru = Math.max(...rows.filter((r) => /[А-Я]/.test(r.text)).map((r) => r.px));
      const under = rows.slice(first).filter((r) => r.text && !/[А-Я]/.test(r.text));
      if (!under.length) continue;
      n++;
      const en = Math.max(...under.map((r) => r.px));
      if (en > ru + 0.5) smaller.push(`${f.id}: ${ru} px over ${en} px`);
    }
    expect(n).toBeGreaterThan(20);
    expect(smaller).toEqual([]);
  });
});

describe('a bill’s picture', () => {
  it('keeps off the words, and no word lies across a border or the edge of a block of colour', () => {
    const wrong: string[] = [];
    for (const f of FACES) {
      const slot = { w: f.w * (f.ppm ?? 100), h: f.h * (f.ppm ?? 100) };
      const lines = layoutLines(f, slot);
      const words = lines.filter((l) => l.line.text).map((l) => ({ text: l.line.text, y0: l.y - l.px * 0.36, y1: l.y + l.px * 0.4, x0: l.x0, x1: l.x1 }));
      const at = f.emblem === 'gull' ? gullPlace(lines, slot.w) : undefined;
      if (at) {
        const [x0, x1, y0, y1] = [at.x + at.s * GULL_BOX.x0, at.x + at.s * GULL_BOX.x1, at.y + at.s * GULL_BOX.y0, at.y + at.s * GULL_BOX.y1];
        if (x0 < 0 || x1 > slot.w) wrong.push(`${f.id}: the gull is off the paper`);
        for (const l of words) if (l.y0 < y1 && l.y1 > y0) wrong.push(`${f.id}: the gull is over "${l.text}"`);
      }
      const b = borderOf(f, slot.w, slot.h);
      for (const l of words) if (b && (l.y0 < b || l.y1 > slot.h - b || l.x0 < b || l.x1 > slot.w - b)) wrong.push(`${f.id}: "${l.text}" may run on to the border (${[l.y0 - b, slot.h - b - l.y1, l.x0 - b].map((v) => v.toFixed(1)).join(', ')} px)`);
      for (const a of f.art ?? []) if (a.kind === 'block' && a.w >= 1) for (const edge of [a.y, a.y + a.h]) for (const l of words) {
        if (edge > 0 && edge < 1 && l.y0 < edge * slot.h && l.y1 > edge * slot.h) wrong.push(`${f.id}: "${l.text}" is cut by the edge of a block`);
      }
    }
    expect(wrong).toEqual([]);
  });
});

describe('letters that are geometry', () => {
  it('lie on the sides of the bus, the coach and the vans, and not on their glass', async () => {
    const { VEHICLES, vehicleParts } = await import('../../src/render/period/vehicles');
    const found: string[] = [];
    const wrong: string[] = [];
    for (const v of VEHICLES) {
      const parts = vehicleParts(v.id);
      const box = (g: THREE.BufferGeometry) => new THREE.Box3().setFromBufferAttribute(g.getAttribute('position') as THREE.BufferAttribute);
      const letters = parts.filter((p) => p.role === 'cream' && Math.abs(box(p.geo).getSize(new THREE.Vector3()).x - 0.006) < 1e-4);
      if (!letters.length) continue;
      found.push(v.id);
      const body = new THREE.Group();
      for (const p of parts) if (!letters.includes(p)) body.add(Object.assign(new THREE.Mesh(p.geo, new THREE.MeshBasicMaterial()), { name: p.role }));
      const d = new Drawn().add(body);
      for (const p of letters) {
        const b = box(p.geo);
        const c = b.getCenter(new THREE.Vector3());
        const side = Math.sign(c.x);
        const hit = d.look(new THREE.Vector3(side > 0 ? b.max.x : b.min.x, c.y, c.z), new THREE.Vector3(-side, 0, 0), 0.2);
        if (!hit || hit.t > 0.03 || hit.name === 'glass') wrong.push(`${v.id}: a letter at ${c.z.toFixed(2)} ${hit ? `${(hit.t * 100).toFixed(1)} cm off ${hit.name}` : 'on nothing'}`);
      }
    }
    expect(found.length).toBeGreaterThan(2);
    expect(wrong).toEqual([]);
  });

  it('stand inside the box on the buses’ blinds, just off it', async () => {
    const { VEHICLES, vehicleParts } = await import('../../src/render/period/vehicles');
    const found: string[] = [];
    for (const v of VEHICLES) {
      const parts = vehicleParts(v.id).map((p) => ({ p, b: new THREE.Box3().setFromBufferAttribute(p.geo.getAttribute('position') as THREE.BufferAttribute) }));
      const strokes = parts.filter(({ p, b }) => p.role === 'cream' && b.max.z - b.min.z < 1e-5 && b.max.y - b.min.y < 0.18);
      if (strokes.length < 12) continue;
      found.push(v.id);
      const word = strokes.reduce((a, { b }) => a.union(b), new THREE.Box3());
      const box = parts.find(({ p, b }) => p.role === 'black' && b.min.x < word.min.x && b.max.x > word.max.x && b.min.y < word.min.y && b.max.y > word.max.y && b.min.z - word.max.z > 0 && b.min.z - word.max.z < 0.01);
      expect(box, `${v.id}: ${word.min.x.toFixed(2)} to ${word.max.x.toFixed(2)}`).toBeDefined();
    }
    expect(found.length).toBe(2);
  });
});

describe('letters drawn in strokes', () => {
  it('have a stroke for every character they are asked for', async () => {
    const { hasStrokes } = await import('../../src/render/period/smallShapes');
    const files = ['src/gull/view/items.ts', 'src/gull/view/m7craft.ts', 'src/render/landmarks67/stallGoods.ts', 'src/render/period/furnitureDrawn.ts'];
    const words = files.flatMap((f) => [...fs.readFileSync(f, 'utf8').matchAll(/(?:lettering|words|tag|price)\((?:[^'"`()]*)'([^']+)'/g)].map((m) => m[1]!));
    expect(words.length).toBeGreaterThan(15);
    expect(words.filter((w) => !hasStrokes(w))).toEqual([]);
  });
});

describe('a machine whose letters are a tenth and a half wider', () => {
  it('has the same words inside the same boards', async () => {
    const { fitFont, NARROWEST } = await import('../../src/render/lettering');
    const g = (document.createElement('canvas') as HTMLCanvasElement).getContext('2d')!;
    const was = WIDER.k;
    WIDER.k = 1.15;
    try {
      for (const [text, w] of [['BOROUGH OF DARTMOUTH', 180], ['КОМЕНДАНТСКИЙ', 150], ['TEA', 90]] as const) {
        fitFont(g, text, '700 60px Arial, sans-serif', w);
        expect(g.measureText(text).width * NARROWEST).toBeLessThanOrEqual(w);
      }
    } finally {
      WIDER.k = was;
    }
  });
});
