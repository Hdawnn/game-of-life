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
export function coords(cell) {
  const column = Math.floor(cell / SPAN);
  return [column - HALF, cell - column * SPAN - HALF];
}

/** Differences between a cell and every other cell at most `radius` away, diagonals included. */
export function offsets(radius) {
  const result = [];
  for (let dx = -radius; dx <= radius; dx++) {
    for (let dy = -radius; dy <= radius; dy++) if (dx || dy) result.push(dx * SPAN + dy);
  }
  return result;
}

/**
 * Returns the next generation; the given world is left untouched.
 *
 * Once sorted, cells are in columns, from left to right, and from top to bottom in each. Three
 * cursors go through them together, one column apart, so the neighbours of a cell are always at hand.
 */
export function step(world) {
  const cells = new Float64Array(world.size + 1);
  let size = 0;
  for (const cell of world) cells[size++] = cell;
  cells[size] = Infinity; // stops the cursors
  cells.sort();

  const next = new Set();
  let [left, middle, right] = [0, 0, 0];
  for (let cell = -Infinity; ; cell++) {
    while (cells[left] < cell - SPAN - 1) left++;
    while (cells[middle] < cell - 1) middle++;
    while (cells[right] < cell + SPAN - 1) right++;
    // Straight to the next place that has a neighbour.
    cell = Math.max(cell, Math.min(cells[left] + SPAN, cells[middle], cells[right] - SPAN) - 1);
    if (cell === Infinity) return next;

    let count = 0; // in a square of 3 by 3, the cell itself included
    let alive = false;
    for (let i = left; cells[i] <= cell - SPAN + 1; i++) count++;
    for (let i = middle; cells[i] <= cell + 1; i++) {
      count++;
      if (cells[i] === cell) alive = true;
    }
    for (let i = right; cells[i] <= cell + SPAN + 1; i++) count++;
    // Birth with 3 neighbours, survival with 2 or 3.
    if (count === 3 || (count === 4 && alive)) next.add(cell);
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
