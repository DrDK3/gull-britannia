/**
 * (B-44) A file's rooms go with the file. File 4 adds S-197's rooms to the world, and the controller builds the next
 * go on the same world: with the first go's rooms still there, `World.roomAt` found one of those, the new mission did
 * not know it for its own, and a gull inside the boat was not aboard (no prompts, and the crew took no notice).
 */
import { describe, expect, it } from 'vitest';
import { M4_WATER, Mission4 } from '../../src/gull/game/m4';
import { FLOOR, SPOT } from '../../src/gull/game/m4boat';
import { RADIUS } from '../../src/gull/game/gull';
import { realTown } from './realtown';

describe('a second go at a file on the same world (B-44)', () => {
  it('File 4: inside the boat the gull is aboard on the second go, once the first go’s rooms are taken away', () => {
    const world = realTown(M4_WATER);
    const own = [...world.rooms];
    const go = () => {
      const m = new Mission4(world, 1967).init();
      m.start();
      m.skipTutorial();
      const at = m.inside(SPOT.rampFoot, FLOOR + RADIUS + 0.02);
      m.gull.spawn(at, 0, 0);
      return m.aboard();
    };
    expect(go()).toBe(true);
    const first = world.rooms.length;
    expect(first).toBeGreaterThan(own.length);
    // As it was: the first go's rooms left in the world.
    world.solids.splice(0, world.solids.length);
    expect(go()).toBe(false);
    // As the controller now does (`buildMission`, src/gull/app/game.ts).
    world.solids.splice(0, world.solids.length);
    world.keepRooms(own);
    expect(world.rooms.length).toBe(own.length);
    expect(go()).toBe(true);
    expect(world.rooms.length).toBe(first);
  });
});
