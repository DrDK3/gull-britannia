/**
 * Buildings that never had a plate-glass shopfront, by their name in the map data: the Guildhall, clubs, inns,
 * arms, hotels and the town's public houses, cottages, courts, offices, stores, castles and the Newcomen Engine
 * house. src/render/dart.ts draws them as plain fronts with sashes. No name is painted on them.
 */
const PUBLIC_HOUSES = [
  'george and dragon', // handoff: (market, O-66) Mayor's Avenue
  'the george and dragon',
  'george & dragon',
  'the cherub',
  'seven stars',
  'the dolphin inn',
  'the windjammer',
  'the floating bridge',
  'market house inn',
  'the seale arms',
  'ship in dock inn',
  'dartmouth arms',
  'bayards cove inn',
];

const KINDS = /\bguildhall\b|\bclub\b|\binn\b|\barms\b|\bhotel\b|\bcottages?\b|\bcourt\b|\boffice\b|\bstores?\b|\bcastle\b|\bnewcomen\b/i;
/** Names that contain one of the words above but are shops all the same. */
const STILL_A_SHOP = /\bshop\b|\btea room\b/i;

export function notAShop(name: string | null | undefined): boolean {
  if (!name) return false;
  const n = name.trim().toLowerCase();
  if (PUBLIC_HOUSES.includes(n)) return true;
  return KINDS.test(n) && !STILL_A_SHOP.test(n);
}
