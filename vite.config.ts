import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';

// (O-81) The owner's copyright line, from the licence file, is written at the head of each built script, and the
// libraries' own at the head of theirs: the licences ask that the line go with every copy, and the build takes
// comments out: so it is written after the minifier has been (`postBanner`; a plain `banner` is taken out with the
// rest), on the page's scripts and on the workers'.
const OWNER_LINE = readFileSync(new URL('./LICENSE', import.meta.url), 'utf8').split('\n')[2]!.trim();
const NOTICE: Record<string, string> = {
  three: 'three.js. Copyright (c) three.js authors. MIT licence: THIRD-PARTY-NOTICES.txt',
  react: 'React. Copyright (c) Meta Platforms, Inc. and affiliates. MIT licence: THIRD-PARTY-NOTICES.txt',
};
const banner = (chunk: { name: string }): string =>
  `/*! ${NOTICE[chunk.name] ?? `Gull Britannia. ${OWNER_LINE}. MIT licence: LICENSE.txt. Other people's work in it: THIRD-PARTY-NOTICES.txt`} */`;

export default defineConfig({
  plugins: [react()],
  base: './',
  // When the build was made (UTC), shown with the commit id in Help and Settings.
  define: { __BUILD_TIME__: JSON.stringify(new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC') },
  // The workers' scripts (the sound's bakers) are bundles of their own: the same line at their head.
  worker: { rolldownOptions: { output: { postBanner: banner } } },
  build: {
    target: 'es2022',
    // Maps are built for debugging (CI keeps them as an artifact) but not referenced from the shipped code.
    sourcemap: 'hidden',
    // three.js is most of the code and changes only with its version: its own chunk stays cached across
    // deploys (as does React). The app's code is split further where panels are loaded on demand.
    chunkSizeWarningLimit: 800,
    rolldownOptions: {
      output: {
        postBanner: banner,
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules[\\/]three[\\/]/ },
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
          ],
        },
      },
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    // The pilot tests fly whole missions step by step: a few seconds each on an idle machine, and well past the
    // default five when the machine is busy. 120 s, not 60: on 26 December 2026 two publishes were lost to a test
    // of 64 s and one of 72 s on a slow CI machine (`farewell`, `steamer`), neither with a fault. The limit is for
    // the machine, not for the game: a test that needs longer still gives its own.
    testTimeout: 120000,
  },
});
