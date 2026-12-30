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

/** Lists the objects in a world: the known ones by pattern, most common first, then the others. */
export function takeCensus(world) {
  const objects = new Map(PATTERNS.map((pattern) => [pattern, []]));
  const pieces = new Map();
  const unknown = [];
  for (const cells of findObjects(world)) {
    if (cells.length > largest) {
      unknown.push(cells);
      continue;
    }
    const { origin, shape } = describe(cells);
    pieces.set(origin, { shape, cells });
  }

  const identify = (inPieces) => {
    for (const [origin, { shape, cells }] of pieces) {
      const inPlace = (piece) => pieces.get(origin + piece.shift)?.shape === piece.shape;
      const known = KNOWN.get(shape)?.find(({ rest }) => rest.length > 0 === inPieces && rest.every(inPlace));
      if (!known) continue;
      const others = known.rest.map(({ shift }) => origin + shift);
      objects.get(known.pattern).push([...cells, ...others.flatMap((at) => pieces.get(at).cells)]);
      for (const at of [origin, ...others]) pieces.delete(at);
    }
  };
  // Patterns in several pieces come first, so that a piece is never counted on its own.
  identify(true);
  identify(false);
  for (const { cells } of pieces.values()) unknown.push(cells);

  // Starting from the library order keeps ties from swapping places between generations.
  const found = [...objects]
    .filter(([, list]) => list.length)
    .map(([pattern, list]) => ({ pattern, objects: list }))
    .sort((a, b) => b.objects.length - a.objects.length);
  return { found, unknown };
}
