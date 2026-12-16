(() => {
  // Stills to choose the film's views by: one frame each (W=960 H=540 is enough).
  const V = [
    // the cruiser from astern, the river mouth beyond her
    (S) => { S.sun(22, 100, 0); S.cam([1027, -1139, 30], [700, -820, 10], 38); return 'cruiser astern, sun 22/100'; },
    (S) => { S.cam([1053, -914, 3], [930, -1000, 16], 42); return 'cruiser broadside low'; },
    (S) => { S.sun(9, 75, 0); S.cam([1027, -1139, 30], [700, -820, 10], 38); return 'cruiser astern, sun 9/75'; },
    (S) => { S.sun(9, 285, 0.7); S.cam([1027, -1139, 30], [700, -820, 10], 38); return 'cruiser astern, evening sun 9/285'; },
    // the College and its banner
    (S) => { S.sun(22, 100, 0); S.cam([-420, 940, 55], [-640, 1005, 62], 30); return 'College banner'; },
    (S) => { S.cam([-150, 700, 12], [-640, 1005, 70], 24); return 'College from the river'; },
    // the town's flag on St Saviour's
    (S) => { S.cam([-340, 325, 40], [-396, 346, 42], 40); return 'St Saviours tower'; },
    // the barrier at Dartmouth station, the Lower Ferry's
    (S) => { const f = S.foot(-286.4, 411); S.cam([-279, 402, f + 1.6], [-286.4, 411, f + 1.2], 40); return ['station barrier', f]; },
    (S) => { const f = S.foot(-297.4, 108); S.cam([-288, 104, f + 1.6], [-297.4, 108, f + 1.2], 40); return ['lower ferry barrier', f]; },
    (S) => { const f = S.foot(-265.8, 732.4); S.cam([-259, 724, f + 1.6], [-265.8, 732.4, f + 1.2], 40); return ['north embankment barrier', f]; },
    // the bandstand
    (S) => { const f = S.foot(-305.8, 451.8); S.cam([-296, 443, f + 1.7], [-305.8, 451.8, f + 2.2], 40); return ['bandstand', f]; },
    // the battery on Coronation Park
    (S) => { const f = S.foot(-292, 812); S.cam([-262, 790, f + 6], [-292, 812, f + 3], 45); return ['S-125 battery', f]; },
    // the Embankment and the Boat Float from the air
    (S) => { S.cam([-180, 300, 45], [-330, 420, 5], 50); return 'Embankment from the air'; },
    (S) => { S.cam([-230, 395, 6], [-300, 330, 8], 50); return 'Boat Float low'; },
    // what moves: where are the tank, the trains, the steamer now?
    (S) => { S.g.frozen = true; S.run(60 * 20); S.g.frozen = false; const t = S.movers(/garrison/)[0]; const f = S.foot(t.e, t.n); S.cam([t.e + 9 * Math.sin(t.heading + 0.5), t.n + 9 * Math.cos(t.heading + 0.5), f + 1.2], [t.e, t.n, f + 1.5], 50); return ['tank at 20 s', t]; },
    (S) => { S.g.frozen = true; S.run(60 * 25); S.g.frozen = false; const t = S.movers(/garrison/)[0]; const f = S.foot(t.e, t.n); S.cam([t.e + 14 * Math.sin(t.heading + 0.35), t.n + 14 * Math.cos(t.heading + 0.35), f + 1.0], [t.e, t.n, f + 1.6], 45); return ['tank at 45 s', t]; },
    (S) => { const t = S.movers(/garrison/)[0]; S.cam([t.e + 30 * Math.sin(t.heading + 2.4), t.n + 30 * Math.cos(t.heading + 2.4), t.h + 14], [t.e, t.n, t.h + 1.5], 40); return ['tank from above', S.movers(/train/).slice(0, 4), S.movers(/river|steamer|ferry/).slice(0, 8)]; },
    // Kingswear station
    (S) => { S.cam([-30, 150, 14], [40, 60, 6], 50); return 'Kingswear station'; },
    // ambient occlusion on, for the same view as the Embankment from the air
    (S) => { S.g.view.graphics.ambientOcclusion = false; S.cam([-180, 300, 45], [-330, 420, 5], 50); return 'Embankment, AO off'; },
    // the jets: a pass begun now, seen from over the river looking up it
    (S) => { const j = S.g.mission.world.movers.driver('jets'); j.nextAt = j.clock + 0.2; S.g.frozen = true; S.run(60 * 12); S.g.frozen = false; S.cam([-60, 330, 8], [-10, 800, 44], 45); return ['jets +12 s', S.movers(/jet/)]; },
    (S) => { S.g.frozen = true; S.run(60 * 6); S.g.frozen = false; S.cam([-60, 330, 8], [-10, 800, 44], 45); return ['jets +18 s', S.movers(/jet/)]; },
    (S) => { S.g.frozen = true; S.run(60 * 3); S.g.frozen = false; S.cam([-60, 330, 8], [-10, 800, 44], 45); return ['jets +21 s', S.movers(/jet/)]; },
    (S) => { S.g.frozen = true; S.run(60 * 2); S.g.frozen = false; S.cam([-60, 330, 8], [-10, 800, 44], 45); return ['jets +23 s', S.movers(/jet/)]; },
  ];
  return {
    name: 'scout1',
    seconds: V.length / 30,
    pre(S) {
      S.open('free', 'breeze');
      return { n: V.length, ao: S.g.view.graphics.ambientOcclusion, gfx: S.g.view.graphics };
    },
    each(S, t, i) {
      return V[i](S);
    },
  };
})()
