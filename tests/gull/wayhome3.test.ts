/**
 * (walkout, D108) File 3's way home. With the tobacco tin in the beak the gull is carrying something that shines, and
 * Sgt Sorokin's glass on St Saviour's tower goes to it (the glint, `Spotter.lookForGlint`): he follows the flying tin
 * and will not let it be put into the nest under his eye (`Mission3.interact` refuses, the `homeRefused` prompt). Behind
 * the bank's roof, where it falls away from the tower (`HIDE`, the `bankroof` perch), he loses it, watches the roof a
 * while and goes back to his sweep; the plan's prompt then says wait, or go when the glass's sweep keeps off the way to
 * the nest for as long as the flight takes (`homeClear`, from the same aims the glass will have). "Go" is never shown
 * while the glass is on the tin. Nothing new loses the file: the glint is not a sighting and asks no question.
 */
import { describe, expect, it } from 'vitest';
import { Coach } from '../../src/gull/game/coach';
import { Mode, NO_CONTROLS, type GullControls } from '../../src/gull/game/gull';
import { HIDE, M3_WATER, Mission3 } from '../../src/gull/game/m3';
import type { Mission } from '../../src/gull/game/mission';
import { v3, type V3 } from '../../src/gull/game/world';
import { realTown } from './realtown';
import { REVIEW_SEEDS, Stranger, layFile } from './stranger';

const DT = 1 / 60;

function step(m: Mission, n: number, c: Partial<GullControls> = {}): string[] {
  const said: string[] = [];
  for (let i = 0; i < n; i++) {
    m.step(DT, { ...NO_CONTROLS, ...c });
    for (const e of m.takeEvents()) if (e.type === 'radio') said.push(e.text);
  }
  return said;
}

function file3(): Mission3 {
  const m = new Mission3(realTown(M3_WATER), 7).init();
  m.start();
  m.skipTutorial();
  m.lessonsSkipped = true;
  return m;
}

function withTin(m: Mission3): void {
  // (play10, B-5) Looked through already, under the wall: what is tried here is the way home after it.
  m.counted = true;
  m.tin.locked = false;
  m.tin.hold();
  m.beak = m.tin;
  (m as unknown as { onItemGrabbed(i: unknown): void }).onItemGrabbed(m.tin);
}

function airborneAt(m: Mission, from: V3, yaw: number): void {
  const g = m.gull;
  g.spawn(from, yaw, 0);
  g.setMode(Mode.Air);
  g.launched = true;
  g.airSpeed = 9;
  g.flyDir = { e: Math.sin(yaw), n: Math.cos(yaw), h: 0 };
  g.vel = { e: g.flyDir.e * 9, n: g.flyDir.n * 9, h: 0 };
}

describe("File 3's way home (D108)", () => {
  it('the hiding place behind the bank’s roof is a perch out of the glass, close by the nest', () => {
    const m = file3();
    const h = m.hidePerch.pos;
    expect(Math.hypot(h.e - HIDE.e, h.n - HIDE.n)).toBeLessThan(0.01);
    const nest = m.home.pos;
    expect(Math.hypot(h.e - nest.e, h.n - nest.n), 'a short hop to the nest').toBeLessThan(8);
    for (const up of [0.1, 0.5, 1.0]) expect(m.spotter.sees(v3(h.e, h.n, h.h + up)), `${up} m over the hide`).toBe(false);
    // Standing there with the tin, the plan says wait or go, never "take off and hide".
    withTin(m);
    m.gull.spawn(v3(h.e, h.n, h.h + 0.35), 0);
    step(m, 60);
    expect(m.gull.mode).toBe(Mode.Ground);
    expect(m.outOfGlass()).toBe(true);
    expect(['homeWait', 'homeGo']).toContain(m.homeKey());
  });

  it('the glass catches the flying tin, follows it and Mother says so once', () => {
    const m = file3();
    withTin(m);
    // Out over the Boat Float, in the tower's plain view, with the glass turned to the gull's bearing.
    const at = v3(-340, 395, 14);
    airborneAt(m, at, Math.PI / 2);
    const a = m.spotter.aimOf(at);
    m.spotter.yaw = a.yaw;
    m.spotter.pitch = a.pitch;
    m.spotter.holding = undefined;
    const said = step(m, 30);
    expect((m.spotter.holding as { why: string } | undefined)?.why).toBe('glint');
    expect(m.glints).toBe(1);
    expect(m.glassOnTin()).toBe(true);
    expect(['homeSeen', 'homeLow']).toContain(m.homeKey());
    expect(said.filter((t) => /shines, and he has it in his glass/.test(t)).length).toBe(1);
    // The glint is no sighting: nothing is read and no rung is climbed for it.
    said.push(...step(m, 120));
    expect(said.filter((t) => /shines, and he has it in his glass/.test(t)).length).toBe(1);
    expect(m.alert.incidents).toBe(0);
    expect(m.stats.spotted).toBe(0);
  });

  it('under the glass the nest refuses the tin, and the file is not lost for it', () => {
    const m = file3();
    withTin(m);
    const nest = m.home.pos;
    m.gull.spawn(v3(nest.e, nest.n, nest.h + 0.35), 0);
    step(m, 30);
    const watch = v3(nest.e, nest.n, nest.h + 0.3);
    m.spotter.holdOn(watch, 12, 'test');
    const a = m.spotter.aimOf(watch);
    m.spotter.yaw = a.yaw;
    m.spotter.pitch = a.pitch;
    step(m, 30);
    expect(m.spotter.sees(m.gull.pos)).toBe(true);
    expect(m.homeKey()).toBe('homeRefused');
    expect(new Coach(m).prompt()?.text).toMatch(/bank’s roof/);
    m.interact();
    step(m, 10);
    expect(m.beak).toBe(m.tin);
    expect(m.delivered).toBe(false);
    expect(m.refusals).toBe(1);
    expect(m.running).toBe(true);
  });

  it('the literal stranger takes the tin home on all twenty starts, behind the roof first, with "go" never under the glass', () => {
    const rows: string[] = [];
    for (const seed of REVIEW_SEEDS) {
      const { m } = layFile('m3', { seed });
      const m3 = m as Mission3;
      const s = new Stranger(m);
      let got = -1;
      let home = -1;
      let hidden = false;
      let stretch = 0;
      let blank = 0;
      let goSeen = 0;
      s.each = () => {
        if (got < 0 && m.beak === m3.tin) got = m.elapsed;
        if (home < 0 && m3.delivered) home = m.elapsed;
        if (got >= 0 && home < 0 && m.gull.mode === Mode.Ground && m3.outOfGlass()) hidden = true;
        const k = m3.homeKey();
        if (k === 'homeGo' || k === 'homeGoAir') {
          goSeen++;
          expect(m3.glassOnTin(), `seed ${seed} at ${m.elapsed.toFixed(1)} s: "go" with the glass on the tin`).toBe(false);
        }
        const none = !(s.coach.prompt()?.text ?? '');
        stretch = none && got >= 0 && home < 0 ? stretch + DT : 0;
        blank = Math.max(blank, stretch);
      };
      m.start();
      while (m.running && m.elapsed < 300) s.play(Math.min(300, m.elapsed + 5));
      const r = s.radio();
      rows.push(`${seed}: ${m.outcome} tin ${got.toFixed(1)} home ${home.toFixed(1)} wait ${r.worstWait.toFixed(1)} spotted ${m.stats.spotted}`);
      expect(m.outcome, rows.join('\n')).toBe('complete');
      expect(home, `seed ${seed}`).toBeGreaterThan(got);
      expect(hidden, `seed ${seed}: never behind the roof`).toBe(true);
      expect(goSeen, `seed ${seed}: never told to go`).toBeGreaterThan(0);
      expect(m.stats.spotted, `seed ${seed}`).toBe(0);
      expect(r.worstWait, `seed ${seed}: the radio's reading waiting`).toBeLessThanOrEqual(12);
      expect(blank, `seed ${seed}: no prompt with the tin in the beak`).toBeLessThan(30);
    }
  }, 1_800_000);
});
