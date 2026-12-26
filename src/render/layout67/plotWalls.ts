/**
 * Gull Britannia: (plots12, H-2) the rubble walls between Dartmouth's back plots. The note of 1967 has the gardens on the
 * steep slopes "terraced with retaining walls, vegetable plots" (docs/1967/fabric.md, R), and the ground behind the rows was
 * painted as plots with nothing between them. Where each wall ran is E: no sheet's plots were traced. By rule: from the
 * party line of two houses (or the line midway between two that stand apart) outward over ground painted as a back plot
 * (../green/greenMask.ts, DARTMOUTH_GARDENS), 6 to 14 m, ending where the paint, a road, a path, a house, a thing
 * of the garden's or a trunk does; and one along the plots' far end where a lane passes. Only inside the half-metre grids:
 * in a cell of 2 m a wall 0.4 m thick is a block nobody can see. Not beside a landmark or a church, nor within
 * 8 m of any file's perch, prop, guard or thing, nor up into a line between two of one file's points. The table was laid once, from the
 * town as planned on both presets (tools/plots12/walls.txt says how), so that nobody who stands or walks is near one and
 * both presets have the same walls. The level is not in it: a wall follows the ground it stands on. Pure.
 */
export const PLOT_WALL = { thick: 0.4, low: 1.2, high: 1.5 } as const;

export const PLOT_WALLS: readonly { line: readonly [readonly [number, number], readonly [number, number]]; far?: true }[] = [
  // <walls>
  // Clarence Hill and Ridge Hill: 13
  { line: [[-356.89, 721.79], [-344.45, 720.56]] },
  { line: [[-322.51, 701.67], [-321.28, 687.98]] },
  { line: [[-332.77, 700.41], [-330.5, 689.65]] },
  { line: [[-338.18, 699.74], [-335.76, 688.25]] },
  { line: [[-351.53, 632.74], [-356.58, 638.95]] },
  { line: [[-372.13, 625.1], [-378.59, 635.51]] },
  { line: [[-362.23, 621.54], [-369.48, 631.1]] },
  { line: [[-391.02, 610.35], [-394.88, 618.48]] },
  { line: [[-398.82, 606.75], [-402.76, 615.12]] },
  { line: [[-412.42, 597.75], [-416.87, 607.8]] },
  { line: [[-465.88, 582.68], [-458.63, 586.61]] },
  { line: [[-482.23, 564.54], [-486.71, 572.34]] },
  { line: [[-509.72, 543.98], [-513.44, 550.78]] },
  // the hill west of Clarence Street: 1
  { line: [[-618.92, 598.24], [-623.81, 610.83]] },
  // the hill north-west of Victoria Road: 6
  { line: [[-597.5, 524.18], [-594.65, 515.37]] },
  { line: [[-619.3, 480.86], [-612.15, 474.24]] },
  { line: [[-628.09, 479.11], [-625.19, 466.44]] },
  { line: [[-634.09, 477.92], [-632.17, 467.09]] },
  { line: [[-608.71, 458.02], [-613.25, 469.66]] },
  { line: [[-613.2, 456.28], [-616.29, 464.2]] },
  // the slope south of Victoria Road: 16
  { line: [[-613.99, 274.74], [-605.62, 275.08]], far: true },
  { line: [[-593.11, 270.15], [-594.36, 276.53]] },
  { line: [[-603.35, 267.96], [-604.52, 275.12]] },
  { line: [[-612.61, 266.35], [-613.99, 274.74]] },
  { line: [[-627.01, 266.25], [-628.16, 273.91]] },
  { line: [[-573.79, 266.05], [-570.44, 254.27]] },
  { line: [[-626.09, 260.15], [-624.61, 250.26]] },
  { line: [[-616.75, 255.62], [-615, 244]] },
  { line: [[-636.68, 253.22], [-634.8, 240.11]] },
  { line: [[-541.23, 246.66], [-546.58, 256.84]] },
  { line: [[-546, 244.24], [-551.54, 255.17]] },
  { line: [[-492.15, 202.61], [-481, 204.13]] },
  { line: [[-501.05, 201.39], [-512.2, 199.87]] },
  { line: [[-599.8, 199.57], [-596.74, 201.69]], far: true },
  { line: [[-590.31, 197.61], [-595.83, 202.31]] },
  { line: [[-580.57, 195.44], [-571.43, 187.66]] },
  // Above Town: 10
  { line: [[-443.25, 227.1], [-431.25, 226.91]] },
  { line: [[-478.33, 226.09], [-488.2, 224.48]] },
  { line: [[-442.85, 219], [-432.38, 219.85]] },
  { line: [[-441.95, 207.45], [-428.54, 209.04]] },
  { line: [[-470.55, 143.03], [-460.12, 144.23]] },
  { line: [[-452.53, 120.44], [-464.76, 115.33]] },
  { line: [[-443.5, 103.44], [-450.16, 96.66]] },
  { line: [[-433.94, 91.37], [-441.04, 85.45]] },
  { line: [[-397.58, 83.29], [-391.58, 85.79]] },
  { line: [[-429.95, 79.59], [-441.21, 74.77]] },
  // Crowther's Hill and the villas under Jawbones: 13
  { line: [[-593.33, 194.06], [-599.8, 199.57]] },
  { line: [[-583.59, 191.89], [-576.17, 185.57]] },
  { line: [[-586.62, 188.34], [-576.15, 179.42]] },
  { line: [[-526.84, 174.74], [-519.55, 178.04]] },
  { line: [[-525.17, 158.3], [-513.95, 163.2]] },
  { line: [[-482.57, 141.65], [-490.27, 140.76]] },
  { line: [[-521.61, 141.5], [-511.09, 144.73]] },
  { line: [[-532.34, 138.19], [-538.31, 136.36]] },
  { line: [[-561.38, 137.26], [-551.65, 139.56]] },
  { line: [[-570.77, 135.04], [-582.69, 132.22]] },
  { line: [[-516.99, 125.75], [-504.49, 129.3]] },
  { line: [[-513.36, 109.29], [-505.88, 111.33]] },
  { line: [[-523.75, 106.47], [-530.51, 104.63]] },
  // Above Town's south end and Newcomen Road: 24
  { line: [[-431.35, 59.22], [-425.52, 61.46]] },
  { line: [[-437.95, 56.68], [-450.31, 51.93]] },
  { line: [[-428.75, 54.62], [-418.5, 58.61]] },
  { line: [[-436.05, 51.78], [-447.46, 47.34]] },
  { line: [[-427.55, 49.52], [-420.13, 52.49]] },
  { line: [[-434.15, 46.88], [-445.75, 42.24]] },
  { line: [[-425.65, 44.62], [-418.65, 47.31]] },
  { line: [[-432.25, 42.08], [-444.38, 37.42]] },
  { line: [[-430.35, 37.18], [-439.68, 33.59]] },
  { line: [[-421.85, 34.82], [-412.75, 38.32]] },
  { line: [[-428.45, 32.28], [-438.95, 28.24]] },
  { line: [[-419.95, 30.02], [-412.98, 32.77]] },
  { line: [[-426.65, 27.38], [-436.65, 23.44]] },
  { line: [[-424.75, 22.58], [-432.23, 19.75]] },
  { line: [[-407.17, 10.83], [-398.75, 14.01]] },
  { line: [[-418.81, 6.43], [-428.4, 2.81]] },
  { line: [[-397.17, -11.71], [-392.62, -1.42]] },
  { line: [[-390.93, -13.23], [-386.47, -8.5]] },
  { line: [[-386.87, -14.6], [-381.98, -27.45]] },
  { line: [[-399.78, -17.6], [-405.24, -29.95]] },
  { line: [[-385.89, -41.75], [-382.87, -35.71]] },
  { line: [[-392.17, -42.55], [-390.02, -36.15]] },
  { line: [[-394.38, -49.14], [-396.61, -55.77]] },
  { line: [[-341.65, -58.79], [-329.26, -57.13]] },
  // </walls>
];

/** A wall's height over its ground (m), by its place: no two neighbours quite alike. */
export function plotWallHeight(e: number, n: number): number {
  const x = Math.sin(Math.round(e * 10) * 12.9898 + Math.round(n * 10) * 78.233) * 43758.5453;
  return Math.round((PLOT_WALL.low + (PLOT_WALL.high - PLOT_WALL.low) * (x - Math.floor(x))) * 20) / 20;
}

/** The walls' own ground, as rings, for the people's and the dressing's plans and the tests. */
export function plotWallRings(): [number, number][][] {
  return PLOT_WALLS.map(({ line: [a, b] }) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const oe = ((b[1] - a[1]) / l) * (PLOT_WALL.thick / 2);
    const on = (-(b[0] - a[0]) / l) * (PLOT_WALL.thick / 2);
    return [[a[0] + oe, a[1] + on], [b[0] + oe, b[1] + on], [b[0] - oe, b[1] - on], [a[0] - oe, a[1] - on]];
  });
}
