import { describe } from './census.js';
import { boundsOf, step } from './life.js';

/** An object that takes longer than this to return to its shape is said to be changing. */
const LONGEST_PERIOD = 60;

/** Larger objects are not observed, as it would slow the game down. */
const MAX_CELLS = 300;

/** How many shapes are remembered, so that memory stays small. */
const MAX_REMEMBERED = 20_000;

/** What the objects met so far do, by shape. */
const memory = new Map();

/** Lets an object evolve on its own until it returns to its shape, and lists its shapes on the way. */
function evolve(cells, start) {
  const from = boundsOf(cells);
  const shapes = [start.shape];
  let world = cells;
  for (let period = 1; period <= LONGEST_PERIOD; period++) {
    world = step(world);
    if (!world.size || world.size > 2 * MAX_CELLS) break;
    const { shape } = describe(world);
    if (shape !== start.shape) {
      shapes.push(shape);
      continue;
    }
    const to = boundsOf(world);
    const journey = Math.max(Math.abs(to.left - from.left), Math.abs(to.top - from.top));
    return { behaviour: { period, journey }, shapes };
  }
  return { behaviour: null, shapes: [start.shape] };
}

/**
 * Tells what an object does when left alone: the generations it takes to return to its shape, its
 * `period`, and the cells it covers meanwhile, its `journey`. An object that dies or keeps changing
 * gives `null`. So does, without being remembered, one that is new after the `deadline`, a time in
 * milliseconds; `isLate` is then `true`.
 */
export function observe(cells, deadline = Infinity) {
  if (cells.size > MAX_CELLS) return { behaviour: null, isLate: false };
  const start = describe(cells);
  if (!memory.has(start.shape)) {
    if (performance.now() >= deadline) return { behaviour: null, isLate: true };
    if (memory.size > MAX_REMEMBERED) memory.clear();
    const { behaviour, shapes } = evolve(cells, start);
    for (const shape of shapes) memory.set(shape, behaviour);
  }
  return { behaviour: memory.get(start.shape), isLate: false };
}
