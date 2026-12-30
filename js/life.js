// Conway's Game of Life on an unbounded plane. Pure logic, no DOM.
// A world is a Set of live cells, each encoded as a single number.

const SPAN = 2 ** 21;
const HALF = SPAN / 2;

export const key = (x, y) => (x + HALF) * SPAN + (y + HALF);
export const coords = (k) => [Math.floor(k / SPAN) - HALF, (k % SPAN) - HALF];

const NEIGHBOURS = [-SPAN - 1, -SPAN, -SPAN + 1, -1, 1, SPAN - 1, SPAN, SPAN + 1];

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

export const sameCells = (a, b) => a.size === b.size && [...a].every((cell) => b.has(cell));

// A random soup filling the rectangle [left, left + width) x [top, top + height).
export function randomWorld(left, top, width, height, density = 0.25, random = Math.random) {
  const world = new Set();
  for (let y = top; y < top + height; y++) {
    for (let x = left; x < left + width; x++) if (random() < density) world.add(key(x, y));
  }
  return world;
}

// A pattern (rows of "." and "O") centred on the origin.
export function fromPattern(rows) {
  const world = new Set();
  const left = -Math.floor(Math.max(...rows.map((r) => r.length)) / 2);
  const top = -Math.floor(rows.length / 2);
  rows.forEach((row, y) => [...row].forEach((c, x) => c === 'O' && world.add(key(left + x, top + y))));
  return world;
}
