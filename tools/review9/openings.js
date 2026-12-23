// The first four seconds of every file, and three places in free flight, for tools/promo/glitch.py (patches that are
// black or white for one frame): GFX=balanced W=640 H=360 EVERY=2 QUERY='?play' node tools/promo/capture.cjs <url> tools/review9/openings.js <out>
(() => {
  const open = (id) => ({ name: id + '_opening', seconds: 4, pre(S) { S.open(id, id === 'free' ? 'breeze' : undefined); }, each() {} });
  const at = (name, p, q) => ({ name, seconds: 4, pre(S) { S.open('free', 'breeze'); }, each(S, t) { S.cam([p[0] + t * 3, p[1] + t * 2, p[2]], q, 60); } });
  return [
    ...['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8'].map(open),
    at('w_embankment', [-238, 250, 3], [-300, 262, 4]),
    at('w_boat_float', [-318, 366, 6], [-350, 388, 2]),
    at('w_river', [-120, 420, 9], [-150, 700, 4]),
  ];
})();
