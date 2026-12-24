/**
 * Gull Britannia: (loadtime) what the title does not show, made after it is up.
 *
 * A model that is only ever drawn close to is not made while the town is raised: whoever needs it gives its making
 * here (`later`) and draws its plain form until it comes. The game makes a few milliseconds' worth a frame under the title, the briefing
 * and the results (`pumpLater`), and all that is left before a file or free flight begins, before a scripted picture
 * and before a survey (`flushLater`): so nothing is ever made in play, and no picture is taken without it.
 *
 * A job makes one thing (a vehicle's model: 5 to 30 ms on a slow machine) and may be a generator, one thing a step.
 */
type Job = { name: string; steps: Iterator<unknown> };

const jobs: Job[] = [];
let holding = false;

/** The game holds these things back; everyone else (the tests, the studio, the bake) has them made at once. */
export function holdBack(on: boolean): void {
  holding = on;
}

/** Have this made later, step by step, after what was asked before it; now, unless the game is holding things back. */
export function later(name: string, make: () => Iterable<unknown>): void {
  const steps = make()[Symbol.iterator]();
  if (holding) jobs.push({ name, steps });
  else while (!steps.next().done);
}

/** Steps for up to `ms` milliseconds (one step at least). True while something is left to make. */
export function pumpLater(ms: number): boolean {
  const until = performance.now() + ms;
  while (jobs.length) {
    if (jobs[0]!.steps.next().done) jobs.shift();
    if (performance.now() >= until) break;
  }
  return jobs.length > 0;
}

/** Everything left, now. */
export function flushLater(): void {
  while (jobs.length) if (jobs[0]!.steps.next().done) jobs.shift();
}

/** What is still to be made, by name (for the tools and the tests). */
export function laterLeft(): string[] {
  return jobs.map((j) => j.name);
}
