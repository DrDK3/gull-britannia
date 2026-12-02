import { afterEach, describe, expect, it, vi } from 'vitest';
import { analyticsOn, countUrl, eventPath, makeTracker, track, trackPageView } from '../../src/gull/app/analytics';
import { makeWatcher, type Watched } from '../../src/gull/app/analyticsWatch';
import { FEEDBACK_URL, GOATCOUNTER_CODE } from '../../src/gull/app/config';

afterEach(() => vi.unstubAllGlobals());

describe('counting is off by default', () => {
  it('ships with no GoatCounter code and no feedback address', () => {
    expect(GOATCOUNTER_CODE).toBe('');
    expect(FEEDBACK_URL).toBe('');
    expect(analyticsOn()).toBe(false);
  });

  it('with no code, nothing is sent by any route: no beacon, no image, no fetch', () => {
    const sent = vi.fn();
    vi.stubGlobal('navigator', { sendBeacon: sent, doNotTrack: '0' });
    vi.stubGlobal('fetch', sent);
    vi.stubGlobal(
      'Image',
      class {
        constructor() {
          sent();
        }
      },
    );
    vi.stubGlobal('document', { referrer: 'https://example.org/', title: 'Gull Britannia' });
    vi.stubGlobal('location', { pathname: '/gull-britannia/' });
    trackPageView();
    for (const e of ['mobile-landing', 'try-anyway', 'file-started', 'first-take-off', 'file-finished', 'file-abandoned', 'settings-opened', 'share-copied', 'card-saved', 'webgl-failed']) track(e, { file: 'm1' });
    expect(sent).not.toHaveBeenCalled();
  });

  it('a tracker without a code, with an unusable code, or for a browser that asks not to be tracked sends nothing', () => {
    for (const [code, optOut] of [
      ['', false],
      ['not a code!', false],
      ['https://evil.example/', false],
      ['gullbritannia', true],
    ] as const) {
      const send = vi.fn();
      const t = makeTracker(code, send, { optOut });
      t.pageView('/', 'x');
      t.event('file-started', { file: 'm1' });
      expect(t.on).toBe(false);
      expect(send).not.toHaveBeenCalled();
    }
  });
});

describe('when the owner switches it on', () => {
  it('sends one request a count to the GoatCounter site, with the event and its facts and nothing else', () => {
    const send = vi.fn();
    const t = makeTracker('gullbritannia', send, { screen: '1280,720,1', rnd: () => 'r1' });
    t.event('file-finished', { file: 'm3', outcome: 'complete', approach: 'ghost', grade: 'A+', seconds: 402 });
    expect(send).toHaveBeenCalledTimes(1);
    const u = new URL(send.mock.calls[0]![0] as string);
    expect(u.host).toBe('gullbritannia.goatcounter.com');
    expect(u.pathname).toBe('/count');
    expect(u.searchParams.get('p')).toBe('file-finished/m3/complete/ghost/A+');
    expect(u.searchParams.get('e')).toBe('true');
    expect(u.searchParams.get('t')).toBe('file-finished: file m3, outcome complete, approach ghost, grade A+, 6.5 min');
    expect([...u.searchParams.keys()].sort()).toEqual(['e', 'p', 'rnd', 's', 't']);
  });

  it('a page view carries the path and the referring site only', () => {
    const send = vi.fn();
    makeTracker('gullbritannia', send, { rnd: () => 'r' }).pageView('/gull-britannia/', 'Gull Britannia', 'https://news.example');
    const u = new URL(send.mock.calls[0]![0] as string);
    expect(u.searchParams.get('p')).toBe('/gull-britannia/');
    expect(u.searchParams.get('e')).toBe('false');
    expect(u.searchParams.get('r')).toBe('https://news.example');
  });

  it('builds names from facts in a fixed order, and refuses an odd code', () => {
    expect(eventPath('file-started', { file: 'm1' })).toBe('file-started/m1');
    expect(eventPath('webgl-failed')).toBe('webgl-failed');
    expect(countUrl('a/b', { path: '/', title: '', event: false }, '1')).toBeUndefined();
  });
});

describe('the moments counted, read from the game', () => {
  it('started, first take-off, finished (with outcome, approach, grade, seconds), abandoned, settings, a failed start', () => {
    const events: string[] = [];
    const tr = (n: string, p?: Record<string, unknown>) => events.push(p ? `${n} ${JSON.stringify(p)}` : n);
    let airborne = false;
    const mission = { id: 'm2', gull: { isAirborne: () => airborne } };
    let w: Watched = { state: { screen: 'title' } as Watched['state'] };
    const watch = makeWatcher(() => w, tr);
    const set = (s: Partial<Watched['state']>, m: Watched['mission'] = mission) => {
      w = { state: { ...w.state, ...s } as Watched['state'], mission: m };
      watch.look();
    };
    set({ screen: 'playing', gate: 'ready' });
    set({ gate: 'flying' });
    set({ gate: 'flying' });
    airborne = true;
    set({ gate: 'flying' });
    set({ gate: 'paused', pauseTab: 'settings' });
    set({ gate: 'paused', pauseTab: 'settings' });
    set({ screen: 'results', results: { missionId: 'm2', outcome: 'complete', approach: { id: 'shadow' }, grade: 'B', time: 401.6 } as never });
    set({ screen: 'title' }, undefined);
    const m2 = { id: 'm3', gull: { isAirborne: () => true } };
    set({ screen: 'playing', gate: 'flying' }, m2);
    set({ screen: 'title' }, undefined);
    set({ screen: 'error', error: 'This browser could not start WebGL, which the game needs' }, undefined);
    expect(events).toEqual([
      'file-started {"file":"m2"}',
      'first-take-off {"file":"m2"}',
      'settings-opened {"file":"pause"}',
      'file-finished {"file":"m2","outcome":"complete","approach":"shadow","grade":"B","seconds":402}',
      'file-started {"file":"m3"}',
      'file-abandoned {"file":"m3"}',
      'webgl-failed',
    ]);
  });

  it('leaving the page in the middle of a file counts it abandoned', () => {
    const events: string[] = [];
    const mission = { id: 'm1', gull: { isAirborne: () => false } };
    const watch = makeWatcher(() => ({ state: { screen: 'playing', gate: 'flying' } as Watched['state'], mission }), (n) => events.push(n));
    watch.look();
    watch.leaving();
    expect(events).toEqual(['file-started', 'file-abandoned']);
  });
});
