/**
 * One palette for everything the game itself draws (the gull, the people, the props, the effects), chosen to sit
 * beside SailSim's Dartmouth: flat, bright and a little toy-like. Colours are sRGB hex.
 *
 * Nothing here is anybody's real insignia. The garrison's badge is invented: a brass lozenge with a teal pip
 * ("Kommandatura Dartmouth"), drawn on caps, the lectern and the bunting.
 */
export const PAL = {
  // The herring gull (Larus argentatus argenteus, adult, summer). The mantle is a shade darker than the bird's: under
  // the game's bright sky light the true pale grey reads as white.
  gullWhite: 0xf7f6f0,
  gullShade: 0xdde2e6,
  mantle: 0x8a95a4,
  /**
   * (plumage, D709) The player's own back, L* 56: herring gulls' run from about 50 (the Baltic's) to 68 (the palest of Britain's) on the grey cards
   * ringers match them to. In full sun the paler grey above came out a second white beside her head and her tail.
   */
  mantleHers: 0x7d879b,
  mantleDark: 0x74818f,
  mantleEdge: 0xa9b4c2,
  wingUnder: 0xe9ecee,
  primary: 0x1c1d21,
  bill: 0xf3c02b,
  billPale: 0xf8dc7c,
  gonys: 0xd3301c,
  nostril: 0x9a7412,
  mouth: 0xc9564e,
  iris: 0xf6ecae,
  orbital: 0xf0a31c,
  pupil: 0x0d0d0e,
  leg: 0xeaa7a6,
  web: 0xd98f90,

  // The garrison: a 1960s summer field uniform in khaki cotton. (These are darker than the cloth: the game's sky
  // light is strong and lifts every colour, and a true khaki reads as pale green under it.)
  khaki: 0x6b6638,
  khakiDark: 0x524e2b,
  khakiLight: 0x857f4b,
  breeches: 0x585430,
  breechesBlue: 0x222a44,
  greatcoat: 0x636872,
  greatcoatDark: 0x4b5059,
  facing: 0xb02a20,
  belt: 0x4a2e1a,
  brass: 0xd8b44a,
  boot: 0x1b1a19,
  bootShine: 0x34322f,
  boardPrivate: 0xa3261b,
  boardOfficer: 0xd9b54c,
  tab: 0xa3261b,
  badgePip: 0x1f8f8a,
  rifleWood: 0x5a3819,
  rifleSteel: 0x25262a,
  ribbons: [0xc23b2e, 0xe0b23a, 0x2f6fb3, 0x3f8f4f, 0xf2efe6, 0x7a3f8f, 0xd9772b, 0x23272e],

  // People.
  skin: 0xe4b594,
  skinRuddy: 0xdfa283,
  skinPale: 0xeac4a6,
  skinShade: 0xc99273,
  hairDark: 0x2e2620,
  hairGrey: 0xa9a8a2,
  hairBrown: 0x5a4130,
  hairFair: 0xb6935a,
  hairGinger: 0xa9562a,
  eyeWhite: 0xf5f3ec,
  lip: 0xb86a5c,

  // Civilians and trades.
  tweed: 0x6b5a41,
  suit: 0x565b63,
  suitDark: 0x494d55,
  shirt: 0xeeeae0,
  tie: 0x7a2a2a,
  flatCap: 0x4f463a,
  shoe: 0x3a2c22,
  whites: 0xf2f0e8,
  apron: 0xfbfaf5,
  oilskin: 0xe7b722,
  oilskinDark: 0xc4931a,
  seaBoot: 0x23262b,
  jersey: 0x24304a,
  // 1967 (docs/1967/cast.md): the navy's dark blue, a fisherman's barked canvas smock, a raincoat, a young woman's
  // mustard coat, a striped vest's blue, the white collar liner of the ranks.
  navy: 0x1c2336,
  navyDark: 0x141a28,
  navyCollar: 0x2d4f8c,
  smock: 0x8a5b38,
  smockDark: 0x6c4429,
  mac: 0xb3a07a,
  macDark: 0x968360,
  mustard: 0xc8902e,
  vestBlue: 0x23336b,
  collarLiner: 0xf4f2ea,
  brassBand: 0xe0bd55,
  drumShell: 0xece8dc,
  leather: 0x5a3d26,
  leatherDark: 0x3f2a1a,

  // Props.
  wood: 0x8a6842,
  woodDark: 0x5a4028,
  woodPale: 0xb08d5e,
  deck: 0xa98f66,
  iron: 0x2c2f33,
  ironGreen: 0x2f4b3d,
  enamel: 0xf0eee6,
  enamelRim: 0x27408a,
  tea: 0x7a4722,
  paper: 0xece5d0,
  newsprint: 0xd8d4c6,
  ink: 0x3b3a38,
  manila: 0xd2b47a,
  wax: 0xa01c17,
  red: 0xa3261b,
  redDeep: 0x87201a,
  cream: 0xf1e7bf,
  gold: 0xe2c35a,
  canvas: 0x9b9773,
  canvasLight: 0xc9c4a0,
  olive: 0x5f6342,
  oliveDark: 0x4a4d34,
  rope: 0xbda06c,
  net: 0x3e5d4d,
  withy: 0x8a6a3c,
  straw: 0xbb9f5e,
  chip: 0xeecb6b,
  chipDark: 0xd9a94a,
  pasty: 0xd09a4e,
  crust: 0xa9773b,
  bun: 0xe0a640,
  fish: 0x9eaab4,
  glass: 0xfff2b8,
  steel: 0xb9bbb6,
  slate: 0x58626c,
  hullWhite: 0xece9df,
  bottom: 0x6f2c23,
  tyre: 0x1e1f21,
  stone: 0x8c8980,
  blueFlag: 0x2e5fa3,

  // Effects.
  splat: 0xf7f6ee,
  splatGrey: 0xc9cdc6,
  dust: 0xcfc6b2,
  steam: 0xf4f6f7,
  foam: 0xf3f8fa,
  feather: 0xf4f3ee,
  featherGrey: 0xb4bcc6,
} as const;

export type PaletteName = keyof typeof PAL;
