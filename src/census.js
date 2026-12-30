import { coords, key, offsets, rotate, step } from './life.js';
import { PATTERNS } from './patterns.js';

/**
 * Recognises the objects that emerge in a world.
 *
 * Cells that are at most two apart can influence the same neighbour, so they belong to the same
 * object. Each object is then looked up by shape among every phase and orientation of the periodic
 * patterns in the library. Some patterns, like the Copperhead, come apart into several objects in
 * some phases: they are looked up by their largest piece, and the others must be in place.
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

/** Separates where an object is from its shape: moving it adds the same number to all its cells. */
function describe(cells) {
  const sorted = [...cells].sort((a, b) => a - b);
  const [origin] = sorted;
  return { origin, size: sorted.length, shape: sorted.map((cell) => cell - origin).join() };
}

const mirror = (cells) => new Set([...cells].map(coords).map(([x, y]) => key(-x, y)));

function orientations(cells) {
  const quarter = rotate(cells);
  const half = rotate(quarter);
  const turned = [cells, quarter, half, rotate(half)];
  return [...turned, ...turned.map(mirror)];
}

/** Every phase and orientation, by the shape of its largest piece. Several can share that shape. */
const KNOWN = new Map();
let largest = 0;
for (const pattern of PATTERNS) {
  let phase = pattern.cells;
  for (let i = 0; i < (pattern.period ?? 0); i++) {
    for (const cells of orientations(phase)) {
      const pieces = findObjects(cells).map(describe);
      const [main, ...others] = pieces.sort((a, b) => b.size - a.size);
      const rest = others.map(({ origin, shape }) => ({ shift: origin - main.origin, shape }));
      KNOWN.set(main.shape, [...(KNOWN.get(main.shape) ?? []), { pattern, rest }]);
      largest = Math.max(largest, main.size);
    }
    phase = step(phase);
  }
}

/** Counts the known patterns in a world, most common first, and the objects left unidentified. */
export function takeCensus(world) {
  const counts = new Map();
  const shapes = new Map();
  let unknown = 0;
  for (const cells of findObjects(world)) {
    if (cells.length > largest) {
      unknown++;
      continue;
    }
    const { origin, shape } = describe(cells);
    shapes.set(origin, shape);
  }

  const identify = (inPieces) => {
    for (const [origin, shape] of shapes) {
      const inPlace = (piece) => shapes.get(origin + piece.shift) === piece.shape;
      const known = KNOWN.get(shape)?.find(({ rest }) => rest.length > 0 === inPieces && rest.every(inPlace));
      if (!known) continue;
      for (const { shift } of known.rest) shapes.delete(origin + shift);
      shapes.delete(origin);
      counts.set(known.pattern, (counts.get(known.pattern) ?? 0) + 1);
    }
  };
  // Patterns in several pieces come first, so that a piece is never counted on its own.
  identify(true);
  identify(false);
  unknown += shapes.size;

  // Starting from the library order keeps ties from swapping places between generations.
  const found = PATTERNS.filter((pattern) => counts.has(pattern))
    .map((pattern) => ({ pattern, count: counts.get(pattern) }))
    .sort((a, b) => b.count - a.count);
  return { found, unknown };
}
