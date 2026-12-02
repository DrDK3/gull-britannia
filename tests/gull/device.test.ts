import { describe, expect, it } from 'vitest';
import { frontDoor, type DeviceInfo } from '../../src/gull/app/device';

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
