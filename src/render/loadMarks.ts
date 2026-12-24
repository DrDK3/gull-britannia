/**
 * Gull Britannia: (loadtime) where the load's time goes. `loadStep(name)` marks the end of a step of raising the town
 * (`gb:scene:<name>`, performance marks; tools/measure-load.cjs prints each step's time since the mark before it).
 */
export function loadStep(name: string): void {
  if (typeof performance !== 'undefined' && typeof performance.mark === 'function') performance.mark(`gb:scene:${name}`);
}
