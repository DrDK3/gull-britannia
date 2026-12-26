// The twelfth review's eyes (agent critic12): each place on foot (_foot, 1.8 m over what is drawn), from a perch or low flight
// (_perch) and from the air or across the water (_far); metres east, north, above datum. As tools/houses/views.cjs has them.
//   VIEW="$(node tools/review12/places.cjs)" ... tools/houses/shots.cjs <url> <out> <preset> '^(name|name)_'
//   SUN=eve|night  every view under that sky
const P = {
  butterwalk: { foot: { road: [[-360, 420], [-392, 411]] }, perch: { cam: [[-346, 404, 13], [-392, 414, 6]] }, far: { cam: [[-150, 450, 45], [-385, 410, 8]] } },
  quay: { foot: { road: [[-349, 372], [-351, 412]] }, perch: { cam: [[-300, 385, 16], [-352, 388, 7]] }, far: { cam: [[-60, 380, 40], [-340, 370, 8]] } },
  oldtown: { foot: { road: [[-351, 256], [-347, 300]] }, perch: { cam: [[-318, 215, 26], [-372, 240, 10]] }, far: { cam: [[-120, 190, 60], [-370, 250, 10]] } },
  bayards: { foot: { road: [[-300.5, 12], [-309, 45]] }, perch: { cam: [[-262, 60, 14], [-312, 35, 7]] }, far: { cam: [[-60, 40, 20], [-315, 45, 10]] } },
  foss: { foot: { road: [[-441, 420], [-455, 460]] }, perch: { cam: [[-420, 405, 24], [-470, 440, 7]] }, far: { cam: [[-330, 540, 70], [-475, 420, 6]] } },
  smith: { foot: { road: [[-372, 306], [-425, 319]] }, perch: { cam: [[-372, 372, 20], [-405, 330, 9]] }, far: { cam: [[-250, 380, 70], [-410, 330, 10]] } },
  sembank: { foot: { road: [[-287, 340], [-300, 250]] }, perch: { cam: [[-258, 330, 14], [-308, 240, 8]] }, far: { cam: [[0, 210, 25], [-305, 220, 10]] } },
  nembank: { foot: { road: [[-258, 520], [-300, 590]] }, perch: { cam: [[-235, 560, 22], [-300, 610, 6]] }, far: { cam: [[-20, 600, 35], [-300, 640, 12]] } },
  victoria: { foot: { road: [[-470, 389], [-540, 362]] }, perch: { cam: [[-560, 372, 28], [-630, 325, 10]] }, far: { cam: [[-420, 480, 100], [-680, 310, 15]] } },
  clarence: { foot: { road: [[-330, 634], [-390, 597]] }, perch: { cam: [[-400, 570, 32], [-480, 556, 24]] }, far: { cam: [[-120, 560, 60], [-480, 600, 30]] } },
  above: { foot: { road: [[-456, 214], [-452, 162]] }, perch: { cam: [[-425, 235, 55], [-480, 240, 36]] }, far: { cam: [[-150, 60, 60], [-470, 180, 45]] } },
  newcomen: { foot: { road: [[-352, 96], [-344, 58]] }, perch: { cam: [[-285, -60, 22], [-325, -90, 14]] }, far: { cam: [[-30, -90, 25], [-330, -60, 18]] } },
  warfleet: { foot: { road: [[-151, -407], [-107, -437]] }, perch: { cam: [[-60, -470, 46], [-130, -430, 28]] }, far: { cam: [[180, -440, 45], [-120, -480, 15]] } },
  castle: { foot: { road: [[480, -665], [502, -648]] }, perch: { cam: [[548, -625, 22], [510, -655, 12]] }, far: { cam: [[760, -540, 25], [510, -660, 15]] } },
  sandquay: { foot: { road: [[-290, 986], [-268, 958]] }, perch: { cam: [[-215, 1010, 20], [-285, 970, 8]] }, far: { cam: [[60, 1080, 30], [-300, 1080, 12]] } },
  college: { foot: { road: [[-585, 1010], [-640, 990]] }, perch: { cam: [[-540, 930, 62], [-630, 980, 48]] }, far: { cam: [[-150, 900, 30], [-640, 985, 50]] } },
  noss: { foot: { road: [[30, 2050], [0, 2100]] }, perch: { cam: [[-60, 1990, 25], [20, 2060, 8]] }, far: { cam: [[-330, 1900, 40], [20, 2060, 10]] } },
  mill: { perch: { cam: [[-1700, 1165, 18], [-1780, 1130, 5]] }, far: { cam: [[-1560, 1300, 45], [-1790, 1130, 5]] } },
  kwsquare: { foot: { road: [[14, 22], [45, 55]] }, perch: { cam: [[0, 40, 18], [60, 60, 10]] }, far: { cam: [[-210, 60, 30], [60, 50, 18]] } },
  kwstation: { foot: { road: [[-4, 52], [30, 85]] }, perch: { cam: [[-25, 105, 16], [40, 85, 6]] }, far: { cam: [[-200, 180, 35], [60, 110, 12]] } },
  priory: { foot: { road: [[14, 0], [16, -40]] }, perch: { cam: [[-35, -55, 20], [25, -60, 12]] }, far: { cam: [[-220, -80, 30], [40, -90, 20]] } },
  contour: { foot: { road: [[222, 176], [300, 226]] }, perch: { cam: [[190, 215, 38], [270, 190, 34]] }, far: { cam: [[-60, 400, 70], [270, 190, 35]] } },
  spittis: { foot: { road: [[343, 250], [420, 290]] }, perch: { cam: [[300, 290, 36], [390, 260, 34]] }, far: { cam: [[100, 520, 60], [390, 240, 40]] } },
  kwhill: { foot: { road: [[105, -20], [192, -32]] }, perch: { cam: [[70, -80, 40], [150, -60, 38]] }, far: { cam: [[-180, -180, 60], [160, -70, 45]] } },
  townstal: { foot: { road: [[-1826, 377], [-1784, 368]] }, perch: { cam: [[-1640, 330, 158], [-1590, 250, 132]] }, far: { cam: [[-1400, 150, 210], [-1720, 200, 130]] } },
  estate: { foot: { road: [[-1612, 298], [-1566, 377]] }, perch: { cam: [[-1960, 90, 165], [-1900, 150, 142]] }, far: { cam: [[-1500, 620, 190], [-1690, 400, 135]] } },
  upper: { foot: { road: [[-868, 478], [-817, 489]] }, perch: { cam: [[-960, 330, 78], [-900, 270, 45]] }, far: { cam: [[-700, 200, 140], [-950, 300, 70]] } },
};
// What the sittings' own lists name, and the garrison's post (item 4 and item 6).
P.look = {
  garrison: { cam: [[-252, 424, 7], [-267, 437, 5]] }, slab: { cam: [[-262, 292, 9], [-318, 296, 9]] }, windowless: { cam: [[-238, 262, 5], [-318, 300, 9]] },
  schools: { cam: [[-1650, -220, 175], [-1735, -120, 146]] }, industry: { cam: [[-1600, 480, 150], [-1680, 390, 128]] }, crowther: { cam: [[-540, 300, 45], [-525, 253, 34]] },
  hillrow: { road: [[-1995, 330], [-2005, 262]] }, davis: { road: [[-1916, 66], [-1890, 84]] }, victheights: { road: [[-1066, 215], [-1099, 192]] },
  milltown: { road: [[-1146, 92], [-1205, 96]] }, kwrow: { cam: [[200, 300, 22], [290, 232, 26]] }, kwflat: { cam: [[150, 145, 48], [200, 103, 40]] },
  laundry: { cam: [[-560, 420, 26], [-592, 392, 10]] }, tide2: { cam: [[-215, -250, 12], [-255, -300, 10]] }, foot: { cam: [[-235, -190, 14], [-259, -217, 8]] },
};
const V = {};
for (const [k, o] of Object.entries(P)) for (const [d, v] of Object.entries(o)) V[`${k}_${d}`] = { ...v, ...(process.env.SUN ? { sun: process.env.SUN } : {}) };
module.exports = { P, V };
if (require.main === module) process.stdout.write(JSON.stringify(V));
