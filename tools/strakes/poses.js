/* global g */
// Eyes about the cruiser in her own frame (x to starboard, z aft, y over the water), for tools/strakes/frames.json. Run in
// the page after the third review's poses, whose `T` flies the gull down the lane:
//   cat tools/proof/third.js tools/strakes/poses.js > <scratch>/poses.js;  SWAP=<scratch>/poses.js node tools/cinema/frames.cjs …
window.K = {
  /** An eye at (x, z, y) looking at (x2, z2, y2), all in her frame. */
  see(x, z, y, x2, z2, y2) {
    const [a, b] = [g.mission.at(x, z, y), g.mission.at(x2, z2, y2)];
    window.CAM = [[a.e, a.n, a.h], [b.e, b.n, b.h]];
    return JSON.stringify(window.CAM.flat().map((v) => +v.toFixed(1)));
  },
};
