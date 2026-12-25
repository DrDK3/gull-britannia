import { describe, expect, it } from 'vitest';
import { fingerOnly, frontDoor, mainFinger, visitorOf, type DeviceInfo } from '../../src/gull/app/device';

const desktop: DeviceInfo = { finePointer: true, coarsePointer: false, touchPoints: 0, width: 1280, height: 720, query: '', tried: false };
const phone: DeviceInfo = { finePointer: false, coarsePointer: true, touchPoints: 5, width: 390, height: 844, query: '', tried: false };

describe('the front door', () => {
  it('lets a computer straight in, at every size the browser suites use', () => {
    for (const [width, height] of [
      [1920, 1080],
      [1280, 720],
      [1024, 768],
      [800, 450],
      [640, 360],
    ]) {
      expect(frontDoor({ ...desktop, width: width!, height: height! })).toBe('game');
    }
  });

  it('a touch screen laptop with a trackpad is a computer', () => {
    expect(frontDoor({ ...desktop, touchPoints: 10 })).toBe('game');
  });

  it('shows a phone the landing page, upright or on its side', () => {
    expect(frontDoor(phone)).toBe('landing');
    expect(frontDoor({ ...phone, width: 844, height: 390 })).toBe('landing');
  });

  it('shows a tablet without a keyboard or trackpad the landing page, and one with them the game', () => {
    const tablet = { ...phone, width: 1024, height: 768 };
    expect(frontDoor(tablet)).toBe('landing');
    expect(frontDoor({ ...tablet, finePointer: true })).toBe('game');
  });

  it('shows a window too narrow for the HUD the landing page', () => {
    expect(frontDoor({ ...desktop, width: 500, height: 900 })).toBe('landing');
  });

  it('"Try anyway" and ?play let anyone in; ?landing shows the page to anyone', () => {
    expect(frontDoor({ ...phone, tried: true })).toBe('game');
    expect(frontDoor({ ...phone, query: '?play' })).toBe('game');
    expect(frontDoor({ ...desktop, query: '?landing' })).toBe('landing');
    expect(frontDoor({ ...desktop, query: '?debug&landing' })).toBe('landing');
  });
});

/** The seven visitors of the eleventh review (reports/reviews/fresh-eyes-2026-12-24-eleventh.md §2), and what each is shown. */
describe('the seven visitors (review 11, C-1, C-15)', () => {
  const finger = { finePointer: false, coarsePointer: true, touchPoints: 5, query: '', tried: false };
  const mouse = { finePointer: true, coarsePointer: false, touchPoints: 0, query: '', tried: false };
  const CASES: [string, DeviceInfo, 'landing' | 'game', 'finger' | 'narrow' | 'desk', boolean][] = [
    ['a telephone, upright', { ...finger, width: 390, height: 844 }, 'landing', 'finger', true],
    ['a telephone, on its side', { ...finger, width: 844, height: 390 }, 'landing', 'finger', true],
    ['a tablet, upright', { ...finger, width: 820, height: 1180 }, 'landing', 'finger', true],
    ['a tablet, on its side', { ...finger, width: 1180, height: 820 }, 'landing', 'finger', true],
    ['a tablet in a keyboard case with a trackpad', { ...finger, finePointer: true, width: 1180, height: 820 }, 'game', 'desk', false],
    ['a laptop', { ...mouse, width: 1366, height: 768 }, 'game', 'desk', false],
    ['a laptop with a touch screen', { ...mouse, touchPoints: 10, width: 1366, height: 768 }, 'game', 'desk', false],
    ['a desk', { ...mouse, width: 1920, height: 1080 }, 'game', 'desk', false],
    ['a narrow window on a desk', { ...mouse, width: 500, height: 900 }, 'landing', 'narrow', false],
  ];
  for (const [who, d, door, visitor, thumbs] of CASES)
    it(who, () => {
      expect(frontDoor(d)).toBe(door);
      expect(visitorOf(d)).toBe(visitor);
      // Thumbs are the way to fly only where a finger is all there is.
      expect(fingerOnly(d)).toBe(thumbs);
    });

  it('a narrow window made wider is let in, and a telephone turned on its side is still a telephone', () => {
    const narrow = { ...mouse, width: 500, height: 900 };
    expect(frontDoor({ ...narrow, width: 1100 })).toBe('game');
    expect(frontDoor({ ...finger, width: 844, height: 390 })).toBe('landing');
  });

  it('a trackpad case plugged into a tablet opens the door, and its finger still comes first for the picture', () => {
    const cased = { ...finger, finePointer: true, width: 1180, height: 820 };
    expect(mainFinger(cased)).toBe(true);
    expect(mainFinger({ ...mouse, touchPoints: 10 })).toBe(false);
  });
});
