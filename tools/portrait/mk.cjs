// Writes tools/portrait/frames.json: the eyes for the gull and people close to (agent portrait), for tools/cinema/frames.cjs:
//   node tools/portrait/mk.cjs && tools/cinema/quiet.sh node tools/cinema/frames.cjs <url> <outdir> <preset> . tools/portrait/frames.json
// A gull's frame is placed by the helper (S.at in the air, S.stand on its feet); a person's by who they are, not by a fixed eye.
const fs = require('fs');
const path = require('path');
/** (A picture is one frame: what eases, a wing folding or a head turning, is brought to where it is going first.) */
const G = "const M=g.model;M.over=undefined;if(!M.eased){const o=M.pose.bind(M);M.eased=1;M.pose=(p,y,q,a,dt)=>{for(let i=0;i<40;i++)o(p,y,q,a,1/30);};}" + 'const G=g.mission.gull,p=G.pos,W=g.mission.world;';
/** An eye `back` m behind, `right` m to the side and `up` m over the gull, looking `at` m over its middle. */
const eye = (back, right, up, at = 0) => `const y=G.yaw,s=Math.sin(y),c=Math.cos(y);window.CAM=[[p.e-s*${back}+c*${right},p.n-c*${back}-s*${right},p.h+${up}],[p.e,p.n,p.h+${at}]];`;
const folk = (pick, js) => `const W=g.mission.world,F=W.movers.driver('people').folk.filter((f)=>f.mover.active&&!f.away);const f=${pick};if(!f)return 'nobody';const P=f.mover.pose;${js}return JSON.stringify([f.i,f.look,P.e,P.n,P.h]);`;
/** Before a person: `d` m off, `turn` rad round from their front, the eye and its aim over their feet. */
const front = (d, turn, up, at) => `const a=f.facing+${turn};window.CAM=[[P.e+Math.sin(a)*${d},P.n+Math.cos(a)*${d},P.h+${up}],[P.e,P.n,P.h+${at}]];`;
const guard = (id, d, turn, up, at) => `const q=g.mission.guards.find((x)=>x.id==='${id}');const a=q.facingYaw()+${turn};window.CAM=[[q.pos.e+Math.sin(a)*${d},q.pos.n+Math.cos(a)*${d},q.pos.h+${up}],[q.pos.e,q.pos.n,q.pos.h+${at}]];return JSON.stringify(q.pos);`;
const night = { sun: [-9, 325], dark: 0.9 };
/** (portrait) The gull in a state, as the model is told of it, for the eye the chase camera has. */
const state = (o) => `M.over=${JSON.stringify(o)};if(!M.stated){const q=M.pose;M.stated=1;M.pose=(p,y,q0,a,dt)=>q(p,y,q0,{...a,...(M.over??{})},dt);}`;
/** Something of the file's own put in the bill. */
const bill = (kind) => `const it=g.mission.items.find((x)=>x.kind==='${kind}');if(!it)return 'no ${kind}: '+g.mission.items.map((x)=>x.kind).join();it.hold();`;
const over = 'S.at(-292,62,9,-318,44,-0.05);';
const L = [
  { name: 'g01_noon_river', file: 'free', js: 'S.at(-170,250,16,-230,700,-0.06);' + G + eye(2.3, 0.7, 0.75) },
  { name: 'g02_white_wall', file: 'free', js: 'S.at(-292,62,8,-318,44,-0.05);' + G + eye(2.2, 0.6, 0.5) },
  { name: 'g03_slate', file: 'free', js: 'S.at(-396,470,34,-430,520,-0.3);' + G + eye(1.6, 0.4, 1.6), chase: true },
  { name: 'g04_into_sun', file: 'free', sun: [16, 285], js: 'S.at(-150,300,20,-1116,559,0.02);' + G + eye(2.1, 0.7, -0.55) },
  { name: 'g05_rail', file: 'free', js: 'S.stand(-298.75,105,-280,90);S.run(90);' + G + eye(-1.1, 0.95, 0.35, 0.05) },
  { name: 'g06_night_lamp', file: 'm6', ...night, js: 'S.stand(-338,430,-340,300);S.run(90);' + G + eye(1.9, 0.6, 0.6) },
  { name: 'g07_night_dark', file: 'm6', ...night, js: 'S.at(-150,250,12,-230,700,-0.06);' + G + eye(2.3, 0.7, 0.75) },
  { name: 'g08_face', file: 'free', js: 'S.stand(-298.75,105,-280,90);S.run(90);' + G + eye(-0.62, 0.42, 0.3, 0.2) },
  { name: 'g09_under', file: 'free', js: 'S.at(-170,250,16,-230,700,0.02);' + G + eye(-0.5, 1.3, -1.1) },
  { name: 'g10_wall_low', file: 'free', js: 'S.stand(-298.75,105,-280,90);S.run(90);' + G + eye(-1.3, 1.1, -0.06, 0.12) },
  { name: 'g11_wall_air', file: 'free', js: 'S.at(-298.75,105,6.5,-280,90,0);' + G + eye(-1.5, 1.3, 0.05, 0.05) },
  { name: 'p01_deckchairs', file: 'free', js: folk('F.filter((f)=>f.act===5).sort((a,b)=>a.i-b.i)[0]', front(3, 0.5, 1.3, 0.55)) },
  { name: 'p02_guard_4m', file: 'm1', js: guard('borovsky', 4, 0.4, 1.6, 1.1) },
  { name: 'p03_guard_20m', file: 'm1', js: guard('borovsky', 20, 1.2, 3, 1) },
  { name: 'p04_table', file: 'm1', cam: [[-316.2, 60.3, 5.2], [-318.3, 58.2, 4.4]] },
  { name: 'p05_skipper', file: 'free', js: "const id=['Dartmouth Pedestrian Ferry#0'].find((x)=>g.dart.drawnVessel(x))??[...g.dart.traffic.entries.keys()].join();if(!g.dart.drawnVessel(id)){window.CAM=[[-290,60,6],[-250,40,2]];return id;}const b=g.dart.drawnVessel(id).body;b.updateWorldMatrix(true,false);const T=g.view.camera.position.constructor,wl=g.mission.world.waterLevel;const at=(x,y,z)=>{const v=new T(x,y,z).applyMatrix4(b.matrixWorld);return [v.x,-v.z,v.y+wl];};const w=[0,2.253,-3.584];window.CAM=[at(w[0]-1.5,w[1]+1.55,w[2]+1.2),at(w[0],w[1]+1.3,w[2])];return JSON.stringify(window.CAM)" },
  { name: 'p06_walker_2m', file: 'free', js: folk('F.filter((f)=>f.walk&&!f.child&&Math.hypot(P0(f).e+338,P0(f).n-400)<160).sort((a,b)=>a.i-b.i)[0]', front(2.5, 0.35, 1.55, 1.15)).replace(/P0\(f\)/g, 'f.mover.pose') },
  { name: 'p07_band', file: 'free', camG: [-301.2, 447.2, 1.9, -305.8, 451.8, 1.7] },
  { name: 'p08_face_2m', file: 'free', js: folk('F.filter((f)=>!f.walk&&!f.child&&f.act===2&&f.look<3).sort((a,b)=>a.i-b.i)[4]', front(2.3, 0.3, 1.6, 1.5)), fov: 22 },
  { name: 'p09_car', file: 'free', camG: [-274.6, 401, 0.45, -274.4, 404.5, 0.35] },
  { name: 'p10_night_guard', file: 'm6', ...night, js: guard('corporal', 3.2, 0.4, 1.6, 1.2) },
  { name: 's01_flap', file: 'free', js: over + G + state({ flapping: true, beatDepth: 1, flapPhase: 0.02 }) + eye(2.2, 0.9, 0.6) },
  { name: 's02_flap_down', file: 'free', js: over + G + state({ flapping: true, beatDepth: 1, flapPhase: 0.4 }) + eye(2.2, 0.9, 0.6) },
  { name: 's03_brake', file: 'free', js: over + G + state({ flapping: false, braking: true, speed: 6 }) + eye(2.2, 0.9, 0.6) },
  { name: 's04_tumble', file: 'free', js: over + G + state({ flapping: false, tumbling: true }) + eye(2.2, 0.9, 0.6) },
  { name: 's05_afloat', file: 'free', js: 'S.at(-262,62,3.4,-318,44,0);' + G + state({ airborne: false, floating: true, flapping: false, speed: 0 }) + eye(1.9, 0.9, 0.5) },
  { name: 's06_call', file: 'free', js: 'S.stand(-298.75,105,-280,90);S.run(90);' + G + state({ calling: true }) + eye(-0.9, 0.8, 0.3, 0.12) },
  { name: 's07_eat', file: 'free', js: 'S.stand(-298.75,105,-280,90);S.run(90);' + G + state({ eating: true }) + eye(-0.9, 0.8, 0.3, 0.12) },
  { name: 's08_pasty', file: 'm1', js: 'S.at(-292,62,9,-318,44,-0.05);' + G + state({}) + bill('pasty') + eye(-0.8, 1.0, 0.25, 0.05) },
  { name: 's10_film', file: 'm5', js: 'S.at(-292,62,9,-318,44,-0.05);' + G + state({}) + bill('film') + eye(-0.8, 1.0, 0.25, 0.05) },
];
fs.writeFileSync(path.join(__dirname, 'frames.json'), '[\n' + L.map((x) => '  ' + JSON.stringify(x)).join(',\n') + '\n]\n');
