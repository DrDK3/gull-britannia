(() => ({
  name: 'test',
  seconds: 0.5,
  pre(S) {
    S.hide();
    S.open('free', 'breeze');
    S.sun(14, 95, 0);
    return { movers: S.g.mission.world.movers.all.length, gull: S.at() };
  },
  each(S, t) {
    const u = t / 6;
    S.cam([-60 - 40 * u, 250, 16], [-300, 380, 8], 42);
  },
}))();
