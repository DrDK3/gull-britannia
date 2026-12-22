/**
 * Who designed the game and owns it, and the licence it is given out under. The owner asked for it (O-81): "protect me
 * as the designer and owner of the game with an open-source license". One place for the credits, and
 * tests/gull/ownership.test.ts holds the licence file, the copy of it that goes out with the game, the press page and
 * the README to the same name.
 *
 * What the licence does for the owner is in its two conditions: the copyright line and the licence go with every copy
 * or substantial part (so the name stays on the work), and the game comes with no warranty. So the line must be on
 * what is published, not only in the repository: `public/LICENSE.txt` is the licence, `public/THIRD-PARTY-NOTICES.txt`
 * (tools/notices.cjs) is everyone else's, and vite.config.ts writes the line at the head of each built script.
 */
export const OWNER = {
  name: 'David Griffiths',
  email: 'david@k3cubed.com',
  /** The year the game was first published. */
  year: 2026,
  /** The licence's short name, and the files that carry it and other people's with the published game. */
  licence: 'MIT',
  licenceFile: 'LICENSE.txt',
  noticesFile: 'THIRD-PARTY-NOTICES.txt',
  source: 'https://github.com/DrDK3/gull-britannia',
} as const;

/** The copyright line, as the licence file has it. */
export const COPYRIGHT_LINE = `Copyright (c) ${OWNER.year} ${OWNER.name} <${OWNER.email}>`;
