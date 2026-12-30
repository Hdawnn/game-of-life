/**
 * Conway's Game of Life on an unbounded plane.
 *
 * A world is a `Set` of live cells. Each cell is encoded as a single number, so moving a cell is one
 * addition. The encoding covers 33 million cells in every direction from the origin, the most that
 * keeps every cell an exact integer.
 */

const SPAN = 2 ** 26;
const HALF = SPAN / 2;

export const key = (x, y) => (x + HALF) * SPAN + (y + HALF);
export const coords = (cell) => [Math.floor(cell / SPAN) - HALF, (cell % SPAN) - HALF];

/** Differences between a cell and every other cell at most `radius` away, diagonals included. */
export function offsets(radius) {
  const result = [];
  for (let dx = -radius; dx <= radius; dx++) {
    for (let dy = -radius; dy <= radius; dy++) if (dx || dy) result.push(dx * SPAN + dy);
  }
  return result;
}

const NEIGHBOURS = offsets(1);

/** Returns the next generation; the given world is left untouched. */
export function step(world) {
  const counts = new Map();
  for (const cell of world) {
    for (const offset of NEIGHBOURS) counts.set(cell + offset, (counts.get(cell + offset) ?? 0) + 1);
  }
  // Birth with 3 neighbours, survival with 2 or 3.
  const next = new Set();
  for (const [cell, n] of counts) if (n === 3 || (n === 2 && world.has(cell))) next.add(cell);
  return next;
}

export function sameCells(a, b) {
  if (a.size !== b.size) return false;
  for (const cell of a) if (!b.has(cell)) return false;
  return true;
}

export const translate = (world, dx, dy) => new Set([...world].map((cell) => cell + dx * SPAN + dy));

/** Turns a world a quarter clockwise around the origin. */
export const rotate = (world) => new Set([...world].map(coords).map(([x, y]) => key(-y, x)));

/** Smallest rectangle holding every live cell, or `null` for an empty world. */
export function boundsOf(world) {
  if (!world.size) return null;
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const cell of world) {
    const [x, y] = coords(cell);
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x + 1);
    bottom = Math.max(bottom, y + 1);
  }
  return { left, top, width: right - left, height: bottom - top };
}

/** Fills a rectangle at random; `density` is the probability of each cell being alive. */
export function randomWorld({ left, top, width, height }, density = 0.25, random = Math.random) {
  const world = new Set();
  for (let y = top; y < top + height; y++) {
    for (let x = left; x < left + width; x++) if (random() < density) world.add(key(x, y));
  }
  return world;
}
