import { key, step } from '../src/life.js';
import { PATTERNS } from '../src/patterns.js';

export const worldOf = (...cells) => new Set(cells.map(([x, y]) => key(x, y)));

export const pattern = (name) => PATTERNS.find((candidate) => candidate.name === name);

export function run(world, generations) {
  let result = world;
  for (let i = 0; i < generations; i++) result = step(result);
  return result;
}
