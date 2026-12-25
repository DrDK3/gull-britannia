// The houses' fixed eyes (agent houses), in metres east, north and above datum. road: 1.8 m over what is drawn at `a`,
// looking at `b`; air: 25 m over it; cam: a free eye. sun: 'day' (free flight's opening sky), 'eve' (File 4's), 'night'.
const V = {
  foss: { road: [[-441, 418], [-449, 500]] },
  wall_near: { cam: [[-441, 418, 8], [-452, 427, 8]] },
  roof_near: { cam: [[-436, 440, 24], [-452, 455, 14]] },
  foss_air: { air: [[-436, 400], [-450, 490]] },
  victoria: { road: [[-470, 398], [-560, 370]] },
  victoria_air: { air: [[-455, 405], [-560, 368]] },
  higher: { road: [[-382, 262], [-376, 228]] },
  higher_air: { air: [[-383, 275], [-374, 225]] },
  clarence: { road: [[-415, 588], [-340, 660]] },
  clarence_air: { air: [[-425, 575], [-340, 670]] },
  newcomen: { road: [[-352, 172], [-368, 110]] },
  southtown: { road: [[-322, -35], [-300, -140]] },
  roofs_high: { cam: [[-250, 250, 60], [-450, 380, 5]] },
  roofs_low: { cam: [[-330, 330, 32], [-450, 420, 8]] },
  river: { cam: [[-200, 330, 14], [-380, 360, 8]] },
  from_kingswear: { cam: [[60, 80, 30], [-380, 360, 10]] },
  kw_square: { road: [[30, 48], [44, 63]] },
  kw_air: { cam: [[-40, 140, 25], [40, 60, 5]] },
  far_300: { cam: [[-120, 200, 300], [-480, 420, 10]] },
  college: { cam: [[-560, 960, 52], [-640, 1000, 42]] },
  custom_houses: { road: [[-335, 118], [-352, 140]] },
};
const EVE = ['foss', 'foss_air', 'victoria', 'victoria_air', 'higher', 'higher_air', 'clarence', 'clarence_air', 'newcomen', 'southtown', 'roofs_low', 'river'];
for (const k of EVE) V[`${k}_eve`] = { ...V[k], sun: 'eve' };
for (const k of ['clarence', 'victoria_air']) V[`${k}_night`] = { ...V[k], sun: 'night' };
module.exports = { V };
