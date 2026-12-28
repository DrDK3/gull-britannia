/* The strips of agent manner (tools/manner/strip.cjs): the same people at the same moments, whatever the build. */
/** The street's people as the game has them; `P(f)` where one is. */
const F = "const W=g.mission.world,FK=W.movers.driver('people'),P=(f)=>f.mover.pose,near=(e,n,r)=>FK.folk.filter((f)=>f.mover.active&&!f.away&&Math.hypot(P(f).e-e,P(f).n-n)<r);const up=(e,n)=>W.footAt(e,n)??W.groundAt(e,n);";
/** The gull out of the way, where nobody minds it (but near enough that the walkers are moved every step). */
const away = (e, n, h = 30) => `S.at(${e},${n},${h},${e + 50},${n},0.05);const GU=g.mission.gull;const hold=()=>{GU.pos.e=${e};GU.pos.n=${n};GU.pos.h=${h};};window.TICK=hold;hold();`;
/** An eye that goes with somebody: `side` rad round from their front, `d` m off, `up` m over their feet. */
const beside = (side, d, h, at = 0.95) => `const a0=P(f).heading+${side};window.EYE=()=>{const p=P(f);return [[p.e+Math.sin(a0)*${d},p.n+Math.cos(a0)*${d},p.h+${h}],[p.e,p.n,p.h+${at}]];};return JSON.stringify([f.i,f.look,f.child,+P(f).e.toFixed(1),+P(f).n.toFixed(1)]);`;
const steady = "(f)=>f.walk&&f.pose==='walk'&&!f.walk.turning";
module.exports = [
  // One walker from the side, the front and a gull's height.
  { name: 'w01_man_side', frames: 10, every: 7, fov: 32, js: F + away(-286, 300) + `const f=near(-286,300,45).filter(${steady}).filter((f)=>f.look===0)[0];` + beside(Math.PI / 2, 4.2, 1.1) },
  { name: 'w02_woman_side', frames: 10, every: 7, fov: 32, js: F + away(-286, 300) + `const f=near(-286,300,45).filter(${steady}).filter((f)=>f.look===1)[0];` + beside(-Math.PI / 2, 4.2, 1.1) },
  { name: 'w03_front', frames: 10, every: 7, fov: 32, js: F + away(-286, 300) + `const f=near(-286,300,45).filter(${steady}).filter((f)=>f.look<2)[1];` + beside(0.25, 4.6, 1.3) },
  { name: 'w04_embankment', frames: 8, every: 9, fov: 50, js: F + away(-286, 300) + "window.EYE=()=>[[-291,318,6.2],[-287,300,4.2]];return near(-286,300,20).length" },
  { name: 'w05_fairfax', frames: 8, every: 9, fov: 50, js: F + away(-342, 330) + "const c=near(-342,330,60).filter((f)=>f.walk&&f.kind!=='patrol')[0]||near(-342,330,80)[0];const p={...P(c)};window.EYE=()=>[[p.e+6*Math.sin(p.heading)+1*Math.cos(p.heading),p.n+6*Math.cos(p.heading)-1*Math.sin(p.heading),p.h+2.6],[p.e,p.n,p.h+1]];return JSON.stringify(p)" },
  { name: 'w06_patrol', frames: 10, every: 7, fov: 40, js: F + "const f=FK.folk.filter((f)=>f.kind==='patrol'&&f.mover.active)[0];" + "const q=P(f);S.at(q.e,q.n,q.h+30,q.e+50,q.n,0.05);const GU=g.mission.gull;const hold=()=>{GU.pos.e=q.e;GU.pos.n=q.n;GU.pos.h=q.h+30;};window.TICK=hold;hold();S.run(60);" + beside(0.9, 5.2, 1.4) },
  // Somebody who turns about: found by stepping till a walker near is turning.
  { name: 'w07_turn', frames: 12, every: 5, fov: 34, js: F + away(-286, 300) + "let f;for(let i=0;i<3600&&!f;i++){S.run(1);hold();f=near(-286,300,42).find((f)=>f.walk&&f.walk.turning);}if(!f)return 'none';" + beside(0.8, 4.2, 1.5) },
  // A walker who comes on a gull on its feet, stands for it, and goes on when it has flown.
  { name: 'w08_stop_start', frames: 14, every: 6, fov: 34, js: F + away(-286, 300) + `const f=near(-286,300,40).filter(${steady}).filter((f)=>f.look<2&&!f.child)[2];const pace=f.walk.pace;let i=0;window.TICK=()=>{hold();i++;f.walk.pace=i>14&&i<50?0:pace;};` + beside(-1.2, 4.2, 1.2) },
  { name: 'w09_steps', frames: 10, every: 8, fov: 40, js: F + "let f,b=0;for(const x of FK.folk){if(!x.walk||!x.mover.active)continue;const p=P(x);const h=(k)=>W.footAt(p.e+Math.sin(p.heading)*k,p.n+Math.cos(p.heading)*k);const s=Math.abs((h(1.2)??p.h)-(h(-1.2)??p.h))/2.4;if(s>b&&s<0.7&&Math.abs((h(0)??99)-p.h)<0.2){b=s;f=x;}}const q=P(f);S.at(q.e,q.n,q.h+30,q.e+50,q.n,0.05);const GU=g.mission.gull;const hold=()=>{GU.pos.e=q.e;GU.pos.n=q.n;GU.pos.h=q.h+30;};window.TICK=hold;hold();S.run(3);" + beside(1.57, 4.2, 1.2) },
  { name: 'w10_flee', frames: 14, every: 6, fov: 40, js: F + away(-286, 300) + "const f=near(-286,300,45).find((f)=>f.walk&&f.nature==='flee')??near(-300,300,90).find((f)=>f.walk&&f.nature==='flee');const c={...P(f)};let i=0;window.TICK=()=>{hold();if(++i===10){FK.meet(f,true,2,0,false,'flee');}};" + beside(0.9, 6, 1.6) },
  { name: 'w11_ten', frames: 8, every: 8, fov: 50, js: F + away(-300, 60) + "window.EYE=()=>[[-309,110,7.4],[-303,95,3.6]];return near(-305,100,25).length" },
  // Answers to the gull, asked for by hand: the same people each time.
  ...['shoo', 'kick', 'throw', 'feed', 'duck', 'point', 'salute', 'guard'].map((a, k) => ({
    name: `a${k}_${a}`, frames: 14, every: 9, fov: 34,
    js: F + `const f=near(-286,300,60).filter((x)=>!x.walk&&!x.up&&!x.child&&x.act===0&&x.look===${a === 'salute' ? 4 : a === 'kick' || a === 'throw' ? 2 : a === 'feed' || a === 'duck' ? 1 : 0})[0]??near(-300,400,120).filter((x)=>!x.walk&&!x.up&&!x.child&&x.act===0)[${k}];const p={...P(f)};const y=f.home.facing;const at=[p.e+Math.sin(y+0.8)*1.05,p.n+Math.cos(y+0.8)*1.05];S.at(p.e,p.n,p.h+30,p.e+50,p.n,0.05);const GU=g.mission.gull;let i=0;GU.pos.h=p.h+30;window.TICK=()=>{i++;if(i<8){GU.pos.e=p.e;GU.pos.n=p.n;GU.pos.h=p.h+30;return;}if(i===8){S.stand(at[0],at[1],p.e,p.n);FK.meet(f,true,1,0,false,'${a}');}if(i>12&&f.phase!=='act'){GU.pos.e=at[0];GU.pos.n=at[1];}};window.EYE=()=>[[p.e+Math.sin(y+0.5)*4.4,p.n+Math.cos(y+0.5)*4.4,p.h+1.5],[p.e,p.n,p.h+1]];return JSON.stringify([f.i,f.look,f.kind]);`,
  })),
  { name: 'c01_castle', frames: 10, every: 7, fov: 38, js: F + "S.at(500,-600,60,560,-600,0.05);const all=g.mission.npcs;const was=new Map(all.map((x)=>[x,{...x.pos}]));let f;for(let i=0;i<9000&&!f;i++){S.run(1);f=all.find((x)=>{const w=was.get(x),d=Math.hypot(x.pos.e-w.e,x.pos.n-w.n);was.set(x,{...x.pos});return d>0.008&&d<0.05&&W.cellTop(x.pos.e,x.pos.n)<x.pos.h+0.5;});}if(!f)return 'none';const p=f.pos,a=f.yaw+1.2;S.at(p.e,p.n,p.h+30,p.e+50,p.n,0.05);window.EYE=()=>[[p.e+Math.sin(a)*4,p.n+Math.cos(a)*4,p.h+1.6],[p.e,p.n,p.h+0.95]];return f.id" },
  // A file's own people: whoever of them is the first to walk (File 1 by day, File 6 in the evening); the street in File 6's.
  ...[['f01_file1', 'm1'], ['f06_file6', 'm6']].map(([name, file]) => ({
    name, file, frames: 10, every: 7, fov: 34,
    js: F + "const all=[...g.mission.guards,...g.mission.npcs];const was=new Map(all.map((x)=>[x,{...x.pos}]));let f;for(let i=0;i<5400&&!f;i++){S.run(1);f=all.find((x)=>{const w=was.get(x),d=Math.hypot(x.pos.e-w.e,x.pos.n-w.n);was.set(x,{...x.pos});return x.moving&&d>0.008&&d<0.05&&W.cellTop(x.pos.e,x.pos.n)<x.pos.h+0.5;});}if(!f)return 'none';S.run(20);const p=f.pos,y=f.bodyYaw??f.yaw;const a=y+1.2;window.EYE=()=>[[p.e+Math.sin(a)*4,p.n+Math.cos(a)*4,p.h+1.4],[p.e,p.n,p.h+0.95]];return f.id??f.name??'someone'",
  })),
  { name: 'n01_evening_street', file: 'm6', frames: 8, every: 8, fov: 45, js: F + "const p0=[-286,300];const GU=g.mission.gull;const hold=()=>{GU.pos.e=p0[0];GU.pos.n=p0[1];GU.pos.h=30;};window.TICK=hold;hold();S.run(5);" + `const f=near(-286,300,60).filter(${steady})[0];` + beside(0.7, 5, 1.6) },
];
