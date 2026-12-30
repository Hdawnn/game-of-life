/**
 * Conway's Game of Life on an unbounded plane.
 *
 * A world is a `Set` of live cells. Each cell is encoded as a single number, so moving a cell is one
 * addition. The encoding covers 33 million cells in every direction from the origin, the most that
 * keeps every cell an exact integer.
 */

export const SPAN = 2 ** 26;
const HALF = SPAN / 2;

export const key = (x, y) => (x + HALF) * SPAN + (y + HALF);
export function coords(cell) {
  const column = Math.floor(cell / SPAN);
  return [column - HALF, cell - column * SPAN - HALF];
}

/**
 * Sorts cells by column, from left to right, and from top to bottom in each. `Infinity` comes last,
 * so that going through them stops by itself.
 */
export function sortCells(world) {
  const cells = new Float64Array(world.size + 1);
  let size = 0;
  for (const cell of world) cells[size++] = cell;
  cells[size] = Infinity;
  return cells.sort();
}

/**
 * Returns the next generation; the given world is left untouched.
 *
 * Three cursors go down three neighbouring columns together, so that each cell is only read three
 * times.
 */
export function step(world) {
  const cells = sortCells(world);
  const next = new Set();
  let left = 0;
  let middle = 0;
  let right = 0;
  let cell = 0; // whose fate is being decided
  let isAlive = false;
  let isAliveBelow = false;
  // Live cells among the three of the row above it, of its own row, and of the row below.
  let above = 0;
  let level = 0;
  let below = 0;
  for (;;) {
    if (!level && !below) {
      // Straight to the next place that has a neighbour.
      cell = Math.min(cells[left] + SPAN, cells[middle], cells[right] - SPAN) - 2;
      if (cell === Infinity) return next;
    }
    cell++;
    above = level;
    level = below;
    below = 0;
    isAlive = isAliveBelow;
    isAliveBelow = cells[middle] === cell + 1;
    if (isAliveBelow) {
      middle++;
      below++;
    }
    if (cells[left] === cell + 1 - SPAN) {
      left++;
      below++;
    }
    if (cells[right] === cell + 1 + SPAN) {
      right++;
      below++;
    }
    // Birth with 3 neighbours, survival with 2 or 3: the cell itself is counted too.
    const count = above + level + below;
    if (count === 3 || (count === 4 && isAlive)) next.add(cell);
  }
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
