(() => {
  // Stills to choose cameras by: the cruiser from her quarter against the evening, the College's front on a long lens,
  // the parade from the road. One page; each frame is one set-up.
  const lineE = (n) => -288.7 + Math.max(0, n - 261) * 0.04365;
  const stills = (name, open, list) => ({
    name,
    seconds: list.length / 30,
    pre(S) {
      open(S);
    },
    each(S, t, i) {
      const s = list[Math.min(list.length - 1, i)];
      if (s.sun) S.sun(...s.sun);
      const p = typeof s.p === 'function' ? s.p(S) : s.p;
      const at = typeof s.at === 'function' ? s.at(S) : s.at;
      S.cam(p, at, s.fov);
    },
  });
  const free = (S) => {
    S.open('free', 'breeze');
    S.route([[-100, 250, 115]], { radius: 30 });
    S.quiet();
    S.to(3);
  };
  const EVE = [9, 285, 0.7];
  const cruiser = stills('cruiser', free, [
    { sun: EVE, p: [1110, -1060, 5], at: [913, -1027, 14], fov: 33 },
    { sun: [9, 300, 0.7], p: [1110, -1060, 5], at: [913, -1027, 14], fov: 33 },
    { sun: [7, 262, 0.8], p: [1110, -1060, 5], at: [913, -1027, 14], fov: 33 },
    { sun: EVE, p: [1150, -1010, 4], at: [925, -1000, 16], fov: 28 },
    { sun: EVE, p: [1060, -1150, 7], at: [915, -985, 15], fov: 34 },
    { sun: EVE, p: [780, -1130, 5], at: [925, -1000, 15], fov: 36 },
    { sun: [12, 250, 0.5], p: [780, -1130, 5], at: [925, -1000, 15], fov: 36 },
    { sun: EVE, p: [1010, -830, 6], at: [925, -1010, 15], fov: 40 },
  ]);
  const college = stills('college', free, [
    { sun: [24, 110, 0], p: [-414, 937, 50], at: [-640, 1005, 66], fov: 20 },
    { sun: [24, 110, 0], p: [-452, 930, 52], at: [-640, 1005, 66], fov: 22 },
    { sun: [24, 110, 0], p: [-520, 960, 58], at: [-640, 1010, 70], fov: 34 },
    { sun: [30, 150, 0], p: [-414, 937, 50], at: [-640, 1005, 66], fov: 20 },
  ]);
  const road = (n, up) => (S) => [lineE(n) + 0.4, n, S.foot(lineE(n) + 0.4, n) + up];
  const parade = stills(
    'parade',
    (S) => {
      S.open('m2');
      S.to(3.5);
    },
    [
      { p: road(311, 1.0), at: road(338, 1.5), fov: 38 },
      { p: road(316, 0.6), at: road(338, 1.6), fov: 46 },
      { p: road(322, 1.3), at: road(340, 1.4), fov: 34 },
      { p: (S) => [lineE(318) + 5, 318, S.foot(lineE(318) + 5, 318) + 1.5], at: road(336, 1.5), fov: 40 },
      { p: (S) => [lineE(318) - 4, 318, S.foot(lineE(318) - 4, 318) + 1.5], at: road(336, 1.5), fov: 40 },
      { p: (S) => [lineE(300), 300, S.foot(lineE(300), 300) + 6], at: road(336, 1.5), fov: 30 },
      // From over the station's roof, as File 2 opens.
      { p: [-274, 382, 16], at: road(325, 0), fov: 50 },
      { p: [-272, 372, 12.5], at: road(322, 0), fov: 40 },
      { p: [-279, 366, 11.5], at: road(326, 0.5), fov: 44 },
      { p: [-268, 360, 9], at: road(318, 1), fov: 36 },
    ],
  );
  return [cruiser, college, parade];
})();
