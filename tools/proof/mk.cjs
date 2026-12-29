// Writes tools/proof/frames.json: twelve eyes at a player's distance (agent proof), for tools/cinema/frames.cjs:
//   node tools/proof/mk.cjs && tools/cinema/quiet.sh node tools/cinema/frames.cjs <url> <outdir> <preset> . tools/proof/frames.json
// A thing's frame is placed by the thing (a wall of the town's own list, a baked car, a post), not by a fixed eye.
const fs = require('fs');
const path = require('path');
const F = 60;
/** Out from a street wall of the builder's own list: `pick` chooses it, `d` m off its middle, looking `up` m over the pavement. */
const wall = (pick, d, eye, up, along = 0.5, turn = 0) => `const W=g.mission.world,L=g.dart.nearWalls;const w=${pick};if(!w)return 'no wall';`
  + `const mx=w.p0[0]+(w.p1[0]-w.p0[0])*${along},my=w.p0[1]+(w.p1[1]-w.p0[1])*${along},l=Math.hypot(w.p1[0]-w.p0[0],w.p1[1]-w.p0[1]);`
  + `let nx=(w.p1[1]-w.p0[1])/l,ny=-(w.p1[0]-w.p0[0])/l;if(W.groundAt(mx+nx*2,my+ny*2)+1.5<W.cellTop(mx+nx*2,my+ny*2)){nx=-nx;ny=-ny;}`
  + `const tx=-ny*${turn},ty=nx*${turn},h=W.groundAt(mx+nx*${d},my+ny*${d});window.CAM=[[mx+nx*${d}+tx,my+ny*${d}+ty,h+${eye}],[mx,my,h+${up}]];return JSON.stringify([w.num,mx,my,window.CAM]);`;
const near = (e, n, test) => `L.filter((w)=>${test}&&Math.hypot(w.p1[0]-w.p0[0],w.p1[1]-w.p0[1])>4).sort((a,b)=>Math.hypot(a.p0[0]-(${e}),a.p0[1]-(${n}))-Math.hypot(b.p0[0]-(${e}),b.p0[1]-(${n})))[0]`;
const folk = "const Fk=g.mission.world.movers.driver('people').folk.filter((f)=>f.mover.active&&!f.away&&!f.walk&&!f.child&&f.act!==5&&f.look<3&&!g.mission.world.movers.driver('people').folk.some((x)=>x!==f&&Math.hypot(x.mover.pose.e-f.mover.pose.e,x.mover.pose.n-f.mover.pose.n)<4)).sort((a,b)=>a.i-b.i)[4];const P=Fk.mover.pose,a=Fk.facing+0.35;window.CAM=[[P.e+Math.sin(a)*1.5,P.n+Math.cos(a)*1.5,P.h+1.55],[P.e,P.n,P.h+1.3]];return JSON.stringify([Fk.look,P.e,P.n]);";
/** The town's lamp columns (public/geo/collision.json, posts). */
const LAMPS = [[-342.1,391],[-305.4,361.1],[-338.1,78],[-278.59,191.48],[-278.3,161.48],[-278,131.48],[-307.56,115.45],[-279.57,225.28],[-240.32,619.88],[-241.16,589.89],[-243.37,559.18],[-248.2,529.26],[-254.02,499.43],[-260.64,470.17],[-267.26,440.91],[-271.63,412.35],[-237.17,700.64],[-237.98,657.67],[-239.48,635.67],[-1049.03,167.71],[141.67,131.93],[-861.97,1010.72],[52.09,86.83],[57.08,90.17],[62.06,93.51],[67.04,96.84],[71.89,100.37],[76.88,103.67],[81.88,106.97],[86.89,110.27],[91.77,113.78],[96.78,117.08],[101.79,120.38],[106.67,123.89],[-6.19,-8.62]];
const L = [
  { name: 'n12_nest_title', file: 'title' }, // (first: the title is what is there before a file is opened)
  { name: 'n01_shop_3m', file: 'free', js: wall(near(-441, 440, 'w.shop&&w.street'), 3, 1.6, 1.5, 0.5, 0.6) },
  { name: 'n02_door_2m', file: 'free', js: wall(near(-342, 100, 'w.street&&!w.shop&&w.plan&&w.doors>0'), 2.2, 1.55, 1.1, 0.5, 0.5) },
  { name: 'n03_car_2m', file: 'free', camG: [-273.2, 402.4, 0.4, -274.5, 404.6, 0.6] },
  { name: 'n04_boat_5m', file: 'free', js: "const M=g.mission.world.movers.driver('moorings').movers.filter((m)=>m.pose).sort((a,b)=>Math.hypot(a.pose.e+190,a.pose.n-200)-Math.hypot(b.pose.e+190,b.pose.n-200))[0],P=M.pose,a=P.heading+0.9,w=g.mission.world.waterLevel;window.CAM=[[P.e+Math.sin(a)*6,P.n+Math.cos(a)*6,w+0.6],[P.e,P.n,w+0.9]];return JSON.stringify([M.id,P,w]);" },
  { name: 'n05_quay_low_water', file: 'm3', js: "const W=g.mission.world,w=W.waterLevel;let e=-262;while(e>-300&&W.cellTop(e,333)<w+1)e-=0.1;window.CAM=[[e+4.5,330,w+0.9],[e,334,w+0.5]];return JSON.stringify([w,e]);" },
  { name: 'n06_lamp_bench_3m', file: 'free', js: "const L="+JSON.stringify(LAMPS)+";let best=9,B,q;g.view.scene.traverse((o)=>{if(o.name==='benches')B=o;});const M=[];B.updateWorldMatrix(true,true);B.traverse((o)=>{if(o.isInstancedMesh){const m=o.matrixWorld.clone();for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);m.premultiply(o.matrixWorld);M.push([m.elements[12],-m.elements[14]]);}}});for(const b of M)for(const l of L){const d=Math.hypot(b[0]-l[0],b[1]-l[1]);if(d>1&&d<best){best=d;q=[b,l];}}const [b,l]=q,W=g.mission.world,x=(b[0]+l[0])/2,y=(b[1]+l[1])/2,d=[b[0]-l[0],b[1]-l[1]],k=Math.hypot(...d);let px=-d[1]/k,py=d[0]/k;const at=(s)=>[x+s*px*3.6,y+s*py*3.6];const ok=(s)=>{const a=at(s);return W.cellTop(a[0],a[1])<W.groundAt(a[0],a[1])+0.5&&W.groundAt(a[0],a[1])>2;};const a=at(ok(1)?1:-1),h=W.groundAt(a[0],a[1]);window.CAM=[[a[0],a[1],h+1.6],[x,y,h+0.9]];return JSON.stringify([M.length,best,q,window.CAM]);" },
  { name: 'n07_churchyard_2m', file: 'free', js: "const W=g.mission.world;let n=10;while(n<80&&W.cellTop(82,n)<W.groundAt(82,n)+2.5)n+=0.1;const h=W.groundAt(82,n-2.4);window.CAM=[[81,n-2.4,h+1.1],[84,n+0.4,h+0.5]];return JSON.stringify([n,h]);" },
  { name: 'n08_platform', file: 'free', camG: [80, 105, 1.6, 95, 122, 1.4] },
  { name: 'n09_person_1m5', file: 'free', js: folk },
  { name: 'n10_guard_3m', file: 'm1', js: "const q=g.mission.guards.find((x)=>x.id==='borovsky');const a=q.facingYaw()+0.4;window.CAM=[[q.pos.e+Math.sin(a)*3,q.pos.n+Math.cos(a)*3,q.pos.h+1.55],[q.pos.e,q.pos.n,q.pos.h+1.05]];return JSON.stringify(q.pos)" },
  { name: 'n11_gull_perch_chase', file: 'free', js: "S.stand(-281.4,318,-275,360);S.run(60);const r=g.view.renderer,q=r.render;r.render=()=>undefined;const f=Object.getPrototypeOf(g).renderFrame;for(let i=0;i<60;i++){S.run(2);f.call(g,1/30);}if(q===Object.getPrototypeOf(r)?.render)delete r.render;else r.render=q;return JSON.stringify(g.mission.gull.pos)", chase: true },
];
for (const x of L) x.fov = F;
const s = '[\n' + L.map((x) => '  ' + JSON.stringify(x)).join(',\n') + '\n]\n';
fs.writeFileSync(path.join(__dirname, 'frames.json'), s.replace(/S\.stand/g, 'window.S.stand').replace(/S\.run/g, 'window.S.run'));
