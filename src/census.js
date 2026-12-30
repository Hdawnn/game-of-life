import { coords, key, offsets, step } from './life.js';
import { PATTERNS } from './patterns.js';

/**
 * Recognises the objects that emerge in a world.
 *
 * Cells that are at most two apart can influence the same neighbour, so they belong to the same
 * object. Each object is then looked up by shape among every phase and orientation of the periodic
 * patterns in the library.
 */

const REACH = offsets(2);

/** Splits a world into groups of cells that do not touch each other's neighbourhood. */
export function findObjects(world) {
  const objects = [];
  const pending = new Set(world);
  for (const first of pending) {
    pending.delete(first);
    const cells = [first];
    // `cells` grows while it is being walked, until the whole object has been visited.
    for (const cell of cells) {
      for (const offset of REACH) if (pending.delete(cell + offset)) cells.push(cell + offset);
    }
    objects.push(cells);
  }
  return objects;
}

/** Identifies a shape wherever it is: moving an object adds the same number to all of its cells. */
function signature(cells) {
  const sorted = [...cells].sort((a, b) => a - b);
  return sorted.map((cell) => cell - sorted[0]).join();
}

function orientations(cells) {
  const points = [...cells].map(coords);
  const mirrored = points.map(([x, y]) => [-x, y]);
  return [points, mirrored].flatMap((shape) =>
    [([x, y]) => key(x, y), ([x, y]) => key(-y, x), ([x, y]) => key(-x, -y), ([x, y]) => key(y, -x)].map(
      (rotate) => shape.map(rotate),
    ),
  );
}

const KNOWN = new Map();
for (const pattern of PATTERNS) {
  let phase = pattern.cells;
  for (let i = 0; i < (pattern.period ?? 0); i++) {
    for (const cells of orientations(phase)) KNOWN.set(signature(cells), pattern);
    phase = step(phase);
  }
}

const LARGEST = Math.max(...[...KNOWN.keys()].map((shape) => shape.split(',').length));

/** Counts the known patterns in a world, most common first, and the objects left unidentified. */
export function takeCensus(world) {
  const counts = new Map();
  let unknown = 0;
  for (const cells of findObjects(world)) {
    const pattern = cells.length <= LARGEST && KNOWN.get(signature(cells));
    if (pattern) counts.set(pattern, (counts.get(pattern) ?? 0) + 1);
    else unknown++;
  }
  // Starting from the library order keeps ties from swapping places between generations.
  const found = PATTERNS.filter((pattern) => counts.has(pattern))
    .map((pattern) => ({ pattern, count: counts.get(pattern) }))
    .sort((a, b) => b.count - a.count);
  return { found, unknown };
}
