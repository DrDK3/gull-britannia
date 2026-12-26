/**
 * What there is to play and what it costs to open, as the landing page, the link's preview and the press page say it.
 * Written out here and not read from the campaign, because the landing page must not fetch the story to count it; the
 * pages said "six files" and "about 4 MB" long after both were untrue (review 11, C-6), so tests/gull/playbill.test.ts
 * holds these to operations.ts and survey.ts, and the pages to these, and the `touch` suite weighs the built game.
 */
export const PLAYBILL = {
  /** The campaign's files, the postscripts after them, the one to be found, and those that can be sat again another way. */
  files: 6,
  postscripts: 2,
  found: 1,
  secondSittings: 4,
  stations: 23,
  /** From the address to the title screen, as the network carries it (MB of a million bytes). */
  megabytes: 6.5,
} as const;

/** The film (public/film/): the seconds it lasts, and what it is called. */
export const FILM = { seconds: 59, tall: 'film/gull-britannia-tall.mp4', tallPoster: 'film/gull-britannia-tall.jpg' } as const;
