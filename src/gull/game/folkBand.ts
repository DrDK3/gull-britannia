/**
 * (the lead, O-43; owner, 14 Dec 2026: "Please have a Russian folk band in the park band stand") The garrison's folk
 * ensemble on the bandstand in Royal Avenue Gardens, as far as the game knows it: where it is, the files it plays in
 * (every other file's ground clears the bandstand: src/render/period/crowd.ts missionGround), and how near the gull
 * must come for Mother's one remark. Who they are and what they hold is the street's plan (src/render/period/band.ts);
 * what they play is the score's (src/gull/app/sound/score.ts 'folk').
 *
 * In free flight and File 1 only: File 2 has a band of its own 150 m off, and the others are a still noon whose
 * sounds the player reads, a night, a dawn and a gale. A new file has no band unless it is named here.
 */
export const FOLK_BAND = {
  e: -305.8,
  n: 451.8,
  files: ['free', 'm1'] as readonly string[],
  /** Mother remarks on it the first time the gull is within this of the bandstand (m). */
  heardM: 70,
} as const;

/** Whether the band plays in file `id`. */
export const folkBandIn = (id: string): boolean => FOLK_BAND.files.includes(id);
