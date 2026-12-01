import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  // When the build was made (UTC), shown with the commit id in Help and Settings.
  define: { __BUILD_TIME__: JSON.stringify(new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC') },
  build: {
    target: 'es2022',
    // Maps are built for debugging (CI keeps them as an artifact) but not referenced from the shipped code.
    sourcemap: 'hidden',
    // three.js is most of the code and changes only with its version: its own chunk stays cached across
    // deploys (as does React). The app's code is split further where panels are loaded on demand.
    chunkSizeWarningLimit: 800,
    rolldownOptions: {
      output: {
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
    // default five when the machine is busy.
    testTimeout: 60000,
  },
});
