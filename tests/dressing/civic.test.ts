import { describe, expect, it } from 'vitest';
import { notAShop } from '../../src/render/dressing/civic';
import { realTownData } from '../fabric/realData';

describe('which named buildings never had a shopfront', () => {
  it('spares the Guildhall, the public houses, clubs, hotels, cottages, courts, offices, stores and castles', () => {
    for (const n of [
      'The Guildhall', 'The Cherub', 'Seven Stars', 'The Dolphin Inn', 'The Windjammer', 'The Floating Bridge', 'Market House Inn',
      'The Seale Arms', 'Ship in Dock Inn', 'Dartmouth Arms', 'Bayards Cove Inn', 'Royal Castle Hotel', 'Conservative Club', 'ANZAC Club',
      'Ferry Cottage', 'Dartmouth Court', 'Harbour Office', 'Fishermen\'s Store', 'Kingswear Castle', 'Newcomen Engine',
    ])
      expect(notAShop(n), n).toBe(true);
  });

  it('leaves the shops as shops', () => {
    for (const n of ['Compass Office Shop', 'Castle Tea Room', 'Dartmouth Butchers', 'The Crab', 'Warrens Bakery', 'Co-op Food', 'The Cinema', null, undefined, ''])
      expect(notAShop(n), String(n)).toBe(false);
  });

  it('finds every public house it names in the map data', () => {
    const names = new Set(realTownData().features.buildings.map((b) => b.n?.toLowerCase()));
    for (const n of ['The Cherub', 'Seven Stars', 'The Dolphin Inn', 'The Windjammer', 'The Floating Bridge', 'Market House Inn', 'The Seale Arms', 'Ship in Dock Inn', 'Dartmouth Arms', 'Bayards Cove Inn'])
      expect(names.has(n.toLowerCase()), n).toBe(true);
  });
});
