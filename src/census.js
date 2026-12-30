import { coords, key, rotate, SPAN, sameCells, sortCells, step } from './life.js';
import { PATTERNS } from './patterns.js';

/**
 * Recognises the objects that emerge in a world.
 *
 * Cells that are at most two apart can influence the same neighbour, so they belong to the same
 * object. Each object is then looked up by shape among every phase and orientation of the periodic
 * patterns in the library. Some patterns, like the Copperhead, come apart into several objects in
 * some phases: they are looked up by their largest piece, and the others must be in place.
 * Conversely, known patterns that sit side by side without any effect on each other are separated.
 */

/** How far apart cells can be, in rows and columns, to touch each other or to be in the same object. */
const TOUCHING = 1;
const REACH = 2;

/** Splits a world into groups of cells that are within reach of each other, one by one. */
export function findObjects(world, reach = REACH) {
  const cells = sortCells(world);
  // Each cell leads to an earlier one of its group, and the first of the group to itself.
  const leads = Int32Array.from({ length: world.size }, (_, i) => i);
  const firstOf = (i) => {
    let first = i;
    while (leads[first] !== first) {
      leads[first] = leads[leads[first]]; // a shortcut for the next time
      first = leads[first];
    }
    return first;
  };

  for (let columns = 0; columns <= reach; columns++) {
    let nearest = 0;
    for (let i = 0; i < world.size; i++) {
      const beside = cells[i] + columns * SPAN;
      while (cells[nearest] < beside - reach) nearest++;
      for (let j = nearest; cells[j] <= beside + reach; j++) {
        const [a, b] = [firstOf(i), firstOf(j)];
        leads[Math.max(a, b)] = Math.min(a, b);
      }
    }
  }

  const objects = new Map();
  for (let i = 0; i < world.size; i++) {
    const first = firstOf(i);
    if (first === i) objects.set(first, []);
    objects.get(first).push(cells[i]);
  }
  return [...objects.values()];
}

/** Separates where an object is from its shape: moving it adds the same number to all its cells. */
export function describe(cells) {
  const sorted = Float64Array.from(cells).sort();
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

/** Splits a group into the known patterns it is made of, if they leave each other alone. */
function separate(cells) {
  const pieces = [];
  for (const piece of findObjects(new Set(cells), TOUCHING)) {
    const known =
      piece.length <= largest && KNOWN.get(describe(piece).shape)?.find(({ rest }) => !rest.length);
    if (!known) return null;
    pieces.push({ pattern: known.pattern, cells: piece });
  }
  const apart = new Set(pieces.flatMap((piece) => [...step(new Set(piece.cells))]));
  return sameCells(step(new Set(cells)), apart) ? pieces : null;
}

/** Lists the objects in a world: the known ones by pattern, most common first, then the others. */
export function takeCensus(world) {
  const objects = new Map(PATTERNS.map((pattern) => [pattern, []]));
  const pieces = new Map();
  const others = [];
  for (const cells of findObjects(world)) {
    if (cells.length > largest) {
      others.push(cells);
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
      const rest = known.rest.map(({ shift }) => origin + shift);
      objects.get(known.pattern).push([...cells, ...rest.flatMap((at) => pieces.get(at).cells)]);
      for (const at of [origin, ...rest]) pieces.delete(at);
    }
  };
  // Patterns in several pieces come first, so that a piece is never counted on its own.
  identify(true);
  identify(false);
  for (const { cells } of pieces.values()) others.push(cells);

  const unknown = [];
  for (const cells of others) {
    const separated = separate(cells);
    if (!separated) unknown.push(cells);
    else for (const piece of separated) objects.get(piece.pattern).push(piece.cells);
  }

  // Starting from the library order keeps ties from swapping places between generations.
  const found = [...objects]
    .filter(([, list]) => list.length)
    .map(([pattern, list]) => ({ pattern, objects: list }))
    .sort((a, b) => b.objects.length - a.objects.length);
  return { found, unknown };
}
