// The larger vessels as a player meets them (agent ships), for tools/shine/shots.cjs with VIEWS=tools/ships/views.cjs:
// each ship from three eyes, named <ship>_<eye>: `pass` a gull 40 m off and 15 m up, `deck` one standing on her, `off`
// one across the water at 150 m or on the nearest quay; and `x_` eyes for the change to her far shape.
// An eye is [ahead, to starboard, up] of the vessel's middle at the water, metres.
module.exports = ({ lying }) => {
  const L = (name) => ({ thing: () => lying(name) });
  const M = (drv, kind, id) => ({ mover: [drv, kind, id] });
  const V = {};
  const ship = (id, how, eyes) => {
    for (const [k, [eye, at]] of Object.entries(eyes)) V[`${id}_${k}`] = { ...how, eye, at };
  };
  ship('coaster', L('coaster on'), { pass: [[22, 38, 15], [-2, 0, 2]], deck: [[-10, 1.5, 8.2], [8, 0, 3]], off: [[60, 135, 8], [0, 0, 3]], stern: [[-34, -20, 10], [-10, 0, 4]] });
  ship('tanker', L('coastal tanker'), { pass: [[20, -36, 15], [-2, 0, 2]], deck: [[-10, 1.4, 7.6], [6, 0, 2]], off: [[30, -140, 8], [0, 0, 3]], stern: [[-28, -18, 9], [-8, 0, 3]] });
  ship('kcastle', L('PS Kingswear Castle'), { pass: [[24, 34, 15], [0, 0, 2]], deck: [[-9, 0.8, 5.6], [4, 0, 4]], off: [[40, 130, 9], [0, 0, 3]], side: [[2, 22, 5], [0, 0, 2.5]] });
  ship('tcastle', L('PS Totnes Castle'), { pass: [[24, 34, 15], [0, 0, 2]], deck: [[13, 0.6, 5.2], [0, 0, 3]], off: [[40, 140, 9], [0, 0, 3]], side: [[2, 22, 5], [0, 0, 2.5]] });
  ship('duke', M('steamer', 'ferry'), { pass: [[24, 36, 15], [0, 0, 3]], deck: [[-13, 1.5, 6.0], [6, -0.5, 4]], off: [[50, 140, 8], [0, 0, 4]], side: [[3, 24, 5], [0, 0, 3]], bow: [[34, 12, 7], [0, 0, 3]] });
  ship('dcastle', L('MV Dartmouth'), { pass: [[20, 34, 15], [0, 0, 2]], deck: [[9.5, 0.8, 5.6], [-3, 0, 2]], off: [[60, 130, 6], [0, 0, 2]], side: [[6, 16, 5], [0, 0, 2]] });
  ship('cardiff', M('river', 'ferry', 'Totnes'), { pass: [[20, 34, 15], [0, 0, 2]], deck: [[11, 0.8, 5.8], [-3, 0, 2]], off: [[60, 130, 6], [0, 0, 2]], side: [[5, 18, 5], [0, 0, 2]] });
  ship('bridge', M('river', 'ferry', 'Higher'), { pass: [[24, 34, 15], [0, 0, 2]], deck: [[-14, 0.6, 5.5], [8, 0, 1]], off: [[40, 140, 8], [0, 0, 3]], side: [[4, 26, 5], [0, 0, 2.5]] });
  ship('lower', M('river', 'ferry', 'Lower Ferry#0'), { pass: [[20, 34, 15], [0, 0, 1]], deck: [[-10, 0.5, 4.6], [6, 0, 1]], off: [[40, 130, 8], [0, 0, 2]], side: [[8, 18, 6], [0, 0, 1]], tug: [[6, -16, 5], [0, -4, 1]] });
  // (ships2) The river boats, the passenger ferry and the tug, from the same kinds of eye.
  ship('bcastle', L('MV Berry'), { pass: [[17, 28, 12], [0, 0, 2]], deck: [[6.6, 0.8, 5.0], [-3, 0, 1]], side: [[4, 13, 4], [0, 0, 1.6]] });
  ship('greenway', M('river', 'ferry', 'Greenway'), { pass: [[14, 24, 10], [0, 0, 1.5]], side: [[4, 11, 4], [0, 0, 1.5]] });
  ship('gilbert', M('river', 'ferry', 'Pedestrian'), { pass: [[14, 24, 10], [0, 0, 1.5]], deck: [[-7, 0.4, 5.2], [4, 0, 2]], side: [[4, 12, 4], [0, 0, 1.5]] });
  ship('tug', M('river', 'ferry', 'Lower Ferry#0'), { near: [[4, -13, 4], [1, -6, 1]] });
  // (ships2) A wave at the bow, close to; the names on the coaster's, the tanker's and the cruiser's bows, and the cruiser's quarter.
  ship('cardiff', M('river', 'ferry', 'Totnes'), { wave: [[21, 9, 4], [6, 2, 0.5]] });
  ship('bridge', M('river', 'ferry', 'Higher'), { wave: [[10, 17, 4], [2, 6, 0.5]] });
  ship('coaster', L('coaster on'), { name: [[25, 10, 5], [19.5, 2, 3]] });
  ship('tanker', L('coastal tanker'), { name: [[21, -9, 4], [16.5, -1.5, 1.6]] });
  ship('cruiser', L('cruiser'), { number: [[96, 24, 8], [80, 5, 4]], quarter: [[-96, 20, 6], [-93, 3, 2.5]] });
  ship('p122', L('submarine chaser 138'), { pass: [[24, -34, 15], [0, 0, 2]] });
  ship('p183', L('torpedo boat 41'), { pass: [[16, 30, 12], [0, 0, 2]] });
  // Either side of the change to the far shape (coaster 80 m, laid-up paddler 70 m, the Duke 90 m), from one bearing.
  const either = (id, how, m) => ship(id, how, Object.fromEntries([['x_near', m - 3], ['x_far', m + 3]].map(([k, d]) => [k, [[d * 0.45, d * 0.88, d * 0.15], [0, 0, 3]]])));
  either('coaster', L('coaster on'), 80);
  either('kcastle', L('PS Kingswear Castle'), 70);
  either('duke', M('steamer', 'ferry'), 90);
  // (ships2) The last, since the file is run on for them: the Duke on her round and going ahead, nearly seven minutes in.
  V.dukeway_bow = { ...M('steamer', 'ferry'), run: 400, eye: [38, 16, 8], at: [12, 0, 1] };
  V.dukeway_side = { ...M('steamer', 'ferry'), eye: [6, 40, 14], at: [-6, 0, 1] };
  return V;
};
