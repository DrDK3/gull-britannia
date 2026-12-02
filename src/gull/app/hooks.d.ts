import type * as THREE from 'three';
import type { GullGame } from './game';

declare global {
  interface Window {
    __gull?: {
      game: GullGame;
      THREE: typeof THREE;
      /** The last result card saved (ui/Share.tsx): for the browser tests. */
      lastCard?: { bytes: number; width: number; height: number; texts: string[]; name: string };
    };
  }
}
