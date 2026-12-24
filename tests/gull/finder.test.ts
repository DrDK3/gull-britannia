/**
 * (finder, Y-1, Y-17, D142) File 8 is found by a stranger who is doing the survey: Bayard's Cove Fort's station sends
 * the pin down the harbour to the castle (`next`), the castle's sends it into the Old Battery, whose station is inside
 * a casemate and is reached in at a gunport from the sea (the marker off the gunport first, then in). Seen and said on
 * the way: the castle's line about the gunports, Mother's line within 40 m of one, the place's name, the medal's hint,
 * the archivist at the middle gunport and the gull of the town that goes in and out of the north-east one. The find is
 * one line, said first (Y-17).
 */
import { describe, expect, it } from 'vitest';
import { FOUND_OFFER_S, FOUND_PROMPT, FreeFlight, GUNPORT_LINE, GUNPORT_SAID_M, GUNPORT_WAY, WAY_OUT_PROMPT } from '../../src/gull/game/free';
import { gunportGull, GUNPORT_GULL_ROUND } from '../../src/gull/game/gunportGull';
import { Mode, NO_CONTROLS } from '../../src/gull/game/gull';
import { MEDALS } from '../../src/gull/game/medals';
import { EMBRASURES, PASSAGES, PASSAGE_MOUTHS, inPassages, passageAt, passageUI } from '../../src/gull/game/passages';
import { placeAt } from '../../src/gull/game/places';
import { line } from '../../src/gull/game/story';
import { STATIONS, Survey } from '../../src/gull/game/survey';
import { v3 } from '../../src/gull/game/world';
import { DT } from './pilot';
import { realTown } from './realtown';

const flat = (s: { e: number; n: number }) => ({ e: s.e, n: s.n, h: 0 });

describe('the survey leads to the Old Battery', () => {
  it('sends the pin from the fort to the castle and from the castle into the battery, then the nearest again', () => {
    const sv = new Survey(flat);
    const fort = STATIONS.find((s) => s.id === 'bayards-fort')!;
    sv.load({ fixed: ['pontoon', 'bayards-fort'], memos: [] });
    expect(sv.nextFrom(flat(fort))?.id).toBe('dartmouth-castle');
    sv.load({ fixed: ['dartmouth-castle'], memos: [] });
    expect(sv.nextFrom(flat(fort))?.id).toBe('old-battery');
    sv.load({ fixed: ['old-battery'], memos: [] });
    // Its own `next` gone, the nearest open.
    expect(sv.nextFrom(flat(fort))?.id).toBe(sv.nearestOpen(flat(fort))?.id);
    // A fort fixed after the castle sends the pin nowhere in particular.
    const late = new Survey(flat);
    late.load({ fixed: ['dartmouth-castle', 'old-battery', 'bayards-fort'], memos: [] });
    expect(late.nextFrom(flat(fort))?.id).toBe(late.nearestOpen(flat(fort))?.id);
  });

  it('has the battery’s station inside the middle casemate, and the castle’s line names the gunports', () => {
    const s = STATIONS.find((x) => x.id === 'old-battery')!;
    expect(s.indoor).toBe(true);
    expect(inPassages(s.e, s.n, PASSAGES.floor + 0.3)?.id).toBe('casemate-2');
    const castle = STATIONS.find((x) => x.id === 'dartmouth-castle')!;
    expect(castle.lines.join(' ')).toMatch(/Old Battery.*gunports/);
    expect(castle.next).toBe('old-battery');
  });

  it('names the place, and the medal’s hint names it too', () => {
    const [e, n] = passageAt(7, -3);
    expect(placeAt(e, n)?.name).toBe('The Old Battery');
    expect(placeAt(535, -670)?.id).toBe('dartmouth-castle');
    expect(MEDALS.find((m) => m.id === 'g.battery')!.hint).toMatch(/Old Battery/);
  });
});

describe('free flight, at the battery', () => {
  const world = realTown();

  it('leads the marker off the gunport first, then in at it, and says what to do at each', () => {
    const m = new FreeFlight(world, 'calm').init();
    m.loadSurvey({ fixed: STATIONS.filter((s) => s.id !== 'old-battery').map((s) => s.id), memos: ['third', 'twothirds'] });
    m.start();
    const g = m.gull;
    // On the castle's station: off the gunport, and the prompt says to take off.
    const castle = m.survey.at(STATIONS.find((s) => s.id === 'dartmouth-castle')!);
    g.spawn(v3(castle.e, castle.n, castle.h + 0.31), 0);
    g.setMode(Mode.Ground);
    m.step(DT, NO_CONTROLS);
    const off = m.currentTarget()!;
    const [, iOff] = passageUI(off.e, off.n);
    expect(iOff).toBeCloseTo(GUNPORT_WAY.i, 1);
    expect(m.prompt()).toMatch(/inside the Old Battery.*\{flap\}/);
    // In the air off the gunport, low: in at it, with {land}.
    const [e, n] = passageAt((EMBRASURES[1]!.u0 + EMBRASURES[1]!.u1) / 2, -10);
    g.spawn(v3(e, n, PASSAGES.sill + 2), 0);
    g.setMode(Mode.Air);
    m.step(DT, NO_CONTROLS);
    expect(m.prompt()).toMatch(/^In at the gunport: hold \{land\}/);
    const t = m.currentTarget()!;
    expect(inPassages(t.e, t.n, t.h + 0.3)).toBeDefined();
    // High over the battery: out to the marker again ("Fly", no {land}: holding it never climbs).
    g.spawn(v3(e, n, PASSAGES.top + 15), 0);
    g.setMode(Mode.Air);
    m.step(DT, NO_CONTROLS);
    m.step(DT, NO_CONTROLS);
    expect(m.prompt()).toMatch(/^Fly out to the marker/);
  });

  it('says the gunports’ line once within 40 m of one, and not once the gull is in; the find is one line, said first', () => {
    const m = new FreeFlight(world, 'calm').init();
    m.start();
    m.takeEvents();
    const g = m.gull;
    const x = PASSAGE_MOUTHS[1]!;
    const [e, n] = passageAt((EMBRASURES[1]!.u0 + EMBRASURES[1]!.u1) / 2, -(GUNPORT_SAID_M - 5));
    g.spawn(v3(e, n, PASSAGES.sill + 6), 0);
    g.setMode(Mode.Air);
    const radio: string[] = [];
    for (let k = 0; k < 30; k++) {
      m.step(DT, NO_CONTROLS);
      for (const ev of m.takeEvents()) if (ev.type === 'radio') radio.push(ev.text);
    }
    expect(radio.filter((r) => r === GUNPORT_LINE).length).toBe(1);
    // In: the find, one line, and nothing more of the place.
    const [ie, inn] = passageAt(6.4, 2.6);
    g.spawn(v3(ie, inn, PASSAGES.floor + 0.35), 0);
    g.setMode(Mode.Ground);
    const after: string[] = [];
    for (let k = 0; k < 4 / DT; k++) {
      m.step(DT, NO_CONTROLS);
      for (const ev of m.takeEvents()) if (ev.type === 'radio') after.push(ev.text);
    }
    expect(m.passagesFound).toBe(true);
    expect(after[0]).toBe(line('m8.found'));
    expect(line('m8.found')).toMatch(/^The Old Battery/);
    expect(after.filter((r) => r === GUNPORT_LINE).length).toBe(0);
    expect(x.id).toBe('embrasure-2');
  });

  it('says the way out once the offer has lapsed: nobody is left in the casemate with no prompt (the ninth review, Z-3)', () => {
    const m = new FreeFlight(world, 'calm').init();
    m.start();
    m.takeEvents();
    const g = m.gull;
    const [ie, inn] = passageAt(6.4, 2.6);
    g.spawn(v3(ie, inn, PASSAGES.floor + 0.35), 0);
    g.setMode(Mode.Ground);
    m.step(DT, NO_CONTROLS);
    expect(m.passagesFound).toBe(true);
    expect(m.prompt()).toBe(FOUND_PROMPT);
    for (let k = 0; k < (FOUND_OFFER_S + 1) / DT; k++) m.step(DT, NO_CONTROLS);
    expect(m.offering).toBe(false);
    // The next station is not in here (a new survey's first is the fort's): the prompt is the way out, by name of action.
    expect(m.nextStation()?.indoor ?? false).toBe(false);
    expect(m.prompt()).toBe(WAY_OUT_PROMPT);
    expect(WAY_OUT_PROMPT).toMatch(/\{flap\}.*gunport/);
    // Out over the sea it is not said.
    const [e, n] = passageAt((EMBRASURES[1]!.u0 + EMBRASURES[1]!.u1) / 2, -12);
    g.spawn(v3(e, n, PASSAGES.sill + 3), 0);
    g.setMode(Mode.Air);
    m.step(DT, NO_CONTROLS);
    expect(m.prompt()).not.toBe(WAY_OUT_PROMPT);
  });

  it('has the archivist at the middle gunport, and the gunport’s gull goes in and out of the north-east one by the opening', () => {
    const m = new FreeFlight(world, 'calm').init();
    const a = m.npcs.find((p) => p.id === 'archivist')!;
    expect(inPassages(a.pos.e, a.pos.n, a.pos.h + 0.3)?.id).toBe('casemate-2');
    // He stands clear of the casemate's perch and the landing's line in at the gunport (u 6.4).
    const [u] = passageUI(a.pos.e, a.pos.n);
    expect(Math.abs(u - 6.4)).toBeGreaterThan(0.8);
    const x = EMBRASURES[2]!;
    let inside = 0;
    for (let t = 0; t < GUNPORT_GULL_ROUND; t += 0.05) {
      const b = gunportGull(t);
      const [bu, bi] = passageUI(b.pos.e, b.pos.n);
      // Where it is within the front wall's thickness, it is in the gunport's opening.
      if (bi > -0.2 && bi < PASSAGES.front + 0.2) {
        expect(bu, `t ${t.toFixed(2)}`).toBeGreaterThan(x.u0 + 0.3);
        expect(bu, `t ${t.toFixed(2)}`).toBeLessThan(x.u1 - 0.3);
        expect(b.pos.h, `t ${t.toFixed(2)}`).toBeGreaterThan(PASSAGES.sill + 0.15);
        expect(b.pos.h, `t ${t.toFixed(2)}`).toBeLessThan(PASSAGES.head - 0.25);
      }
      if (inPassages(b.pos.e, b.pos.n, b.pos.h)) inside++;
      // Outside, it is in the air over what is drawn.
      else if (bi < -1) expect(b.pos.h, `t ${t.toFixed(2)}`).toBeGreaterThan(world.cellTop(b.pos.e, b.pos.n) + 0.5);
    }
    expect(inside * 0.05).toBeGreaterThan(6);
    // In free flight within sight of the battery, it is the first of the town's gulls (the view draws sixteen).
    m.start();
    m.gull.spawn(v3(PASSAGE_MOUTHS[1]!.e + 60, PASSAGE_MOUTHS[1]!.n - 60, 30), 0);
    m.step(DT, NO_CONTROLS);
    expect(m.ambient[0]?.id).toBe('gunport-gull');
  });
});
