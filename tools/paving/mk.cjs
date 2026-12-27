// The paving agent's own eyes (tools/cinema/frames.cjs reads the list): each place from a walker's eye (`w`, 1.7 m) and from a
// gull's on its feet (`g`, 0.35 m), at noon and, for the names ending `_low`, under a low sun.
//   node tools/paving/mk.cjs > tools/paving/frames.json
const LOW = { sun: [9, 285], evening: 1 };
// name: [file, eye e, n, far look e, n (walker), near look e, n (gull)]
const P = {
  mud: ['m3', [-334, 384], [-322, 374], [-330, 380.5]],
  emb: ['free', [-283, 330], [-283, 345], [-284, 335]],
  setts: ['free', [-311, 56], [-311, 42], [-311, 51]],
  walk: ['free', [-406, 410], [-389, 422], [-402, 413]],
  park: ['free', [-330, 742], [-318, 752], [-327, 744.5]],
  yard: ['free', [140, 172], [160, 196], [143, 176]],
  plat: ['free', [80, 105], [95, 115], [84, 107.5]],
  // At the foot of a wall: the Custom House's front on the cove.
  foot: ['free', [-315, 50], [-319, 64], [-317, 56]],
  lane: ['free', [-1143, -877], [-1124, -843.8], [-1140, -872]],
};
const list = [];
for (const [k, [file, eye, far, near]] of Object.entries(P)) {
  for (const [s, more] of [['', {}], ['_low', LOW]]) {
    list.push({ name: `p_${k}_w${s}`, file, camG: [...eye, 1.7, ...far, 0], ...more });
    list.push({ name: `p_${k}_g${s}`, file, camG: [...eye, 0.35, ...near, 0], ...more });
  }
}
// A parked car's wheels on the tar: one of the Embankment's bays (the bake's list has a car at (-274.70, 404.50)).
list.push({ name: 'p_car_g', file: 'free', camG: [-274.6, 401, 0.45, -274.4, 404.5, 0.35] });
list.push({ name: 'p_car_w_low', file: 'free', camG: [-276.5, 398.5, 1.7, -274.4, 404.5, 0.2], ...LOW });
// File 1's flat by the nest (its top is at 16.3 m): the ground's height there is the street's.
for (const [s, more] of [['', {}], ['_low', LOW]]) list.push({ name: `p_lead_g${s}`, file: 'm1', cam: [[-298.9, 305.4, 16.7], [-297, 303, 16.25]], ...more });
const NIGHT = { file: 'm6', sun: [-9, 325], dark: 0.9 };
list.push({ name: 'p_night_w', ...NIGHT, camG: [-283, 330, 1.7, -283, 345, 0] });
list.push({ name: 'p_night_g', ...NIGHT, camG: [-283, 330, 0.35, -284, 335, 0] });
// What is laid on the ground, on the wet of File 6 and the pale of noon: four splats, the thrown crusts beside them and the drop's ring.
const MARKS =
  'const p=[[-339,418],[-341,421],[-336,415],[-343,416]];const w=g.mission.world;for(const [e,n] of p){const h=w.groundAt(e,n);g.missionView.onEvent({type:"splat",size:0.45,at:{e,n,h},normal:{e:0,n:0,h:1}});}const [e,n]=p[0];g.view.toScene(e+1.5,n-1,w.groundAt(e+1.5,n-1)+0.05,g.dropRing.position);g.dropRing.visible=true;for(const f of g.missionView.fresh.slice(0,p.length)){f.t=1;g.missionView.layFresh(f);}';
list.push({ name: 'p_marks_noon', file: 'free', camG: [-338, 430, 5, -340, 416, 0], js: MARKS });
list.push({ name: 'p_marks_night', ...NIGHT, camG: [-338, 430, 5, -340, 416, 0], js: MARKS });
// The town after rain, by day.
list.push({ name: 'p_wet_emb_w', file: 'free', camG: [-283, 330, 1.7, -283, 345, 0], wet: 1 });
list.push({ name: 'p_wet_setts_g', file: 'free', camG: [-311, 56, 0.35, -311, 51, 0], wet: 1 });
list.push({ name: 'p_wet_foot_w_low', file: 'free', camG: [-315, 50, 1.7, -319, 64, 0], wet: 1, ...LOW });
console.log(`[\n${list.map((x) => `  ${JSON.stringify(x)}`).join(',\n')}\n]`);
