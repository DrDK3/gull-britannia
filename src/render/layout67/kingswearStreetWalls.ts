/**
 * Gull Britannia: (kingswear7, O-83) the garden walls along three of Kingswear's hill roads: Beacon Road, the road above
 * it from the church, and the foot of the contour road. Both sheets (about 1904 and about 1960) draw a continuous line
 * along each side of these roads (V); that they are walls and not railings, of the hill's own stone and about 1.15 m
 * high, is an estimate (E: docs/1967/kingswear-seventh.md). Laid 0.4 m off today's kerbs, and left out where a house
 * stands on the road, where anyone walks or stands, and at a gateway before each house (tools/kingswear7/walls.txt says
 * how). Each point is (e, n, level): the road's level there, or the bank's where the bank stands higher. Pure.
 */
export const STREET_WALL = { height: 1.15, thick: 0.4 } as const;

export const STREET_WALLS: readonly { road: string; line: readonly (readonly [number, number, number])[] }[] = [
  { road: 'Beacon Road', line: [[59.55, -35.38, 16.43], [63.56, -44, 15.97], [70.33, -52.93, 15.69]] },
  { road: 'Beacon Road', line: [[71.33, -54.18, 15.65], [74.56, -58.58, 15.49]] },
  { road: 'Beacon Road', line: [[81.71, -63.52, 15.47], [100.96, -71.38, 15.74], [110.55, -75.41, 15.55]] },
  { road: 'Beacon Road', line: [[110.69, -75.45, 15.53], [122.84, -83.19, 13.65]] },
  { road: 'Beacon Road', line: [[124.17, -84.07, 13.48], [134.26, -90.57, 12.64]] },
  { road: 'Beacon Road', line: [[135.59, -91.45, 12.55], [141, -94.88, 12.22]] },
  { road: 'Beacon Road', line: [[142.33, -95.76, 12.15], [146.42, -98.35, 11.91]] },
  { road: 'Beacon Road', line: [[170.19, -109.75, 11.75], [179.13, -113.38, 12]] },
  { road: 'Beacon Road', line: [[180.59, -114.05, 12.13], [183.55, -115.29, 12.45]] },
  { road: 'Beacon Road', line: [[60.83, -11.28, 16.81], [62.11, -15.93, 16.76], [62.75, -18.25, 17.44]] },
  { road: 'Beacon Road', line: [[65.9, -29.52, 16.53], [70.04, -38.81, 16.04], [70.97, -40.12, 15.95]] },
  { road: 'Beacon Road', line: [[84.88, -55.96, 15.47], [105.61, -64.44, 15.74]] },
  { road: 'Beacon Road', line: [[119.93, -71.59, 14.87], [129.34, -77.65, 13.39], [138.76, -83.72, 12.63]] },
  { road: 'Beacon Road', line: [[140.1, -84.6, 12.54], [145.5, -88.03, 12.22]] },
  { road: 'Beacon Road', line: [[146.84, -88.91, 12.14], [151.11, -91.56, 11.86], [160.49, -96.07, 11.35]] },
  { road: 'Beacon Road', line: [[161.96, -96.71, 11.35], [171.84, -101.56, 11.72], [181.48, -105.57, 11.93]] },
  { road: 'Beacon Road', line: [[182.99, -106.15, 12.06], [185.91, -107.48, 12.47], [187.55, -107.79, 12.76]] },
  { road: 'the road above it', line: [[65.44, -14.82, 21.34], [68.92, -18.65, 22.21]] },
  { road: 'the road above it', line: [[70.21, -19.61, 22.28], [75.22, -22.13, 23.75]] },
  { road: 'the road above it', line: [[78, -23.4, 24.24], [79.6, -23.7, 24.66], [80.4, -23.5, 24.7], [84.4, -23.6, 25.64]] },
  { road: 'the road above it', line: [[86, -23.6, 25.97], [103.64, -23.75, 28.97], [109.12, -24.92, 29.91]] },
  { road: 'the road above it', line: [[110.69, -25.21, 30.15], [128.4, -29.16, 33.2]] },
  { road: 'the road above it', line: [[129.98, -29.41, 33.4], [147.49, -31.21, 36.07]] },
  { road: 'the road above it', line: [[161.85, -32.39, 38.14], [162.61, -32.77, 38.24], [165, -33, 38.53]] },
  { road: 'the road above it', line: [[169.78, -33.46, 39.17], [182.51, -34.8, 41.49]] },
  { road: 'the road above it', line: [[217.03, -42.47, 44.26], [224.95, -43.65, 44.61], [230.48, -44.51, 44.62], [239.03, -46.7, 44.75]] },
  { road: 'the road above it', line: [[71.73, -6.84, 20.91], [71.89, -9.24, 21.07]] },
  { road: 'the road above it', line: [[71.53, -6.47, 20.91], [71.67, -8.6, 21.05], [71.81, -9.59, 21.38], [73.73, -11.84, 21.88]] },
  { road: 'the road above it', line: [[74.97, -12.89, 22.55], [79.29, -15.01, 23.85], [79.98, -15.41, 24.35], [78, -14.5, 23.54], [78.8, -14.9, 23.78], [79.6, -15.4, 24.32], [80.4, -15.3, 24.68], [84.4, -15.4, 25.62]] },
  { road: 'the road above it', line: [[86, -15.4, 25.95], [99.6, -15.5, 28.31], [105.65, -15.7, 29.11], [115.79, -18.03, 30.69], [129.19, -21, 33.08]] },
  { road: 'the road above it', line: [[130.77, -21.25, 33.4], [155.45, -23.74, 37.17]] },
  { road: 'the road above it', line: [[157.04, -23.89, 37.4], [168.98, -25.15, 38.95]] },
  { road: 'the road above it', line: [[170.57, -25.3, 39.17], [187.28, -27.02, 42.19]] },
  { road: 'the road above it', line: [[188.87, -27.17, 42.43], [192.53, -27.63, 42.87], [194.08, -28.03, 42.97], [196.4, -28.63, 44.24], [197.95, -29.03, 44.54], [201.05, -29.83, 43.48], [206.47, -31.24, 43.8]] },
  { road: 'the road above it', line: [[208.02, -31.64, 44.79], [208.79, -31.84, 45.06], [211.11, -32.44, 45.17], [215.76, -33.65, 44.21], [217.67, -34.16, 44.19], [218.44, -34.39, 44.29], [220.03, -34.57, 45.39], [220.82, -34.71, 45.68], [227.93, -35.84, 45.84]] },
  { road: "the contour road's foot", line: [[233.79, -29.33, 47.03], [217.24, -23.32, 47.87], [199.25, -16.71, 49.69], [190.62, -12.25, 50.33], [184.39, -6.03, 50.69], [183.47, -4.69, 50.82], [184.03, -5.58, 50.77], [177.78, 4.6, 51.45], [175.94, 12.38, 52.11], [175.35, 14.44, 52.42], [175.85, 19.22, 53.11]] },
  { road: "the contour road's foot", line: [[175.98, 20.81, 53.34], [176.29, 24.75, 54.01], [176.47, 25.55, 54.13], [177.19, 26.98, 54.48]] },
  { road: "the contour road's foot", line: [[177.9, 28.41, 54.67], [180.04, 32.96, 55.16]] },
  { road: "the contour road's foot", line: [[182.09, 35.43, 55.42], [184.28, 37.77, 55.69]] },
  { road: "the contour road's foot", line: [[187.04, 40.67, 55.79], [190.29, 44.2, 56.07], [189.81, 43.66, 55.96], [190.42, 44.22, 56.1], [208, 53.76, 58.77], [224.21, 62.5, 60.28], [226.41, 63.48, 60.54], [228.68, 64.26, 61.17], [232.46, 65.57, 61.84], [234.01, 66, 62.32]] },
  { road: "the contour road's foot", line: [[238.54, 67.57, 62.14], [241.57, 68.62, 62.21], [249.88, 71.5, 63.33]] },
  { road: "the contour road's foot", line: [[227.83, -35.94, 47.1], [209.83, -29.27, 48.28]] },
  { road: "the contour road's foot", line: [[208.33, -28.7, 48.43], [195.59, -24.04, 49.73], [187.71, -20.11, 50.27], [184.68, -18.19, 50.39], [184.25, -17.48, 50.38], [177.53, -10.63, 50.73], [171.65, -0.88, 51.33]] },
  { road: "the contour road's foot", line: [[170.41, 1.1, 51.42], [169.73, 2.58, 51.53], [169.73, 3.41, 51.54], [167.6, 11.94, 52.26], [167.11, 12.65, 52.26], [167.08, 15.13, 52.5]] },
  { road: "the contour road's foot", line: [[167.31, 16.72, 52.65], [168.14, 25.48, 53.86], [168.69, 28.55, 54.29]] },
  { road: "the contour road's foot", line: [[170.57, 32.08, 54.69], [172.98, 37.14, 55.2], [174.17, 38.83, 55.25]] },
  { road: "the contour road's foot", line: [[175.23, 40.03, 55.35], [183.43, 48.8, 55.9], [184.42, 50.07, 55.96], [187.16, 51.89, 56.24], [204.84, 61.26, 58.85], [221.5, 70.35, 60.38], [234.35, 74.8, 61.61]] },
  { road: "the contour road's foot", line: [[235.86, 75.32, 61.8], [245.69, 78.72, 63.14]] },
];

/** The walls' own ground, as rings, for the crowd's plan (src/render/population.ts) and the tests. */
export function streetWallRings(): [number, number][][] {
  const out: [number, number][][] = [];
  for (const { line } of STREET_WALLS) {
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1]!, line[i]!];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const oe = ((b[1] - a[1]) / L) * (STREET_WALL.thick / 2);
      const on = (-(b[0] - a[0]) / L) * (STREET_WALL.thick / 2);
      out.push([[a[0] + oe, a[1] + on], [b[0] + oe, b[1] + on], [b[0] - oe, b[1] - on], [a[0] - oe, a[1] - on]]);
    }
  }
  return out;
}
