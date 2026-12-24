import { describe, expect, it } from 'vitest';
import { PERSON, SALUTE, saluteFingertips } from '../../src/render/people';
import { STREET_HEAD } from '../../src/render/bodyShape';

/**
 * A soldier of the street, a policeman or a lookout answers a gull with a salute (src/gull/game/townsfolk.ts). The
 * people's shader turns the right arm by four angles (`SALUTE`), and `saluteFingertips` works the same turns: this
 * holds the hand at the brow. Bent in one plane only, it stood in the air beside the cap, level with the crown.
 */
describe('a salute of the street', () => {
  const [x, y, z] = saluteFingertips();
  const head = STREET_HEAD;

  it('brings the fingertips to the right temple, not out beside the shoulder', () => {
    expect(x, 'right of the head’s middle').toBeGreaterThan(0.06);
    expect(x, 'in from the shoulder').toBeLessThan(PERSON.shoulderX - 0.07);
  });

  it('at the brow: over the eyes, under the crown', () => {
    const middle = (head.chin + head.crown) / 2;
    expect(y).toBeGreaterThan(middle + 0.02);
    expect(y).toBeLessThan(head.crown - 0.03);
  });

  it('forward of the ears and not out before the face', () => {
    expect(z).toBeLessThan(-0.02);
    expect(z).toBeGreaterThan(-0.1);
  });

  it('with the elbow out and no higher than the hand', () => {
    const upper = PERSON.shoulderY - 1.1;
    const elbowY = PERSON.shoulderY - upper * Math.cos(SALUTE.arm);
    const elbowX = PERSON.shoulderX + upper * Math.sin(SALUTE.arm) * Math.sin(SALUTE.out);
    expect(elbowX).toBeGreaterThan(PERSON.shoulderX + 0.1);
    expect(elbowY).toBeLessThan(y);
    expect(elbowY).toBeGreaterThan(PERSON.shoulderY);
  });
});
