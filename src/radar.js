import { takeCensus } from './census.js';
import { boundsOf, key, step } from './life.js';
import { PATTERNS } from './patterns.js';

/** How far around an object `follow` looks for it, in cells. */
const FOLLOW_MARGIN = 4;

const number = (n) => n.toLocaleString('en');
const plural = (n, noun) => `${number(n)} ${noun}${n === 1 ? '' : 's'}`;

/** Where an object is: its bounds and its central cell. */
function locate(name, pattern, cells) {
  const set = new Set(cells);
  const bounds = boundsOf(set);
  const centre = [bounds.left + bounds.width / 2, bounds.top + bounds.height / 2].map(Math.floor);
  return { name, pattern, cells: set, bounds, centre };
}

const distance = ([ax, ay], [bx, by]) => Math.hypot(ax - bx, ay - by);
const rarity = ({ pattern }) => (pattern ? (pattern.oneIn ?? Infinity) : NaN);

/**
 * Every object in a world, by kind: the most common in nature first, the unidentified last, and
 * from left to right within a kind. This order does not change as the numbers do.
 */
export function survey(world) {
  const { found, unknown } = takeCensus(world);
  const kind = (name, pattern, list) => ({
    name,
    pattern,
    objects: list
      .map((cells) => locate(name, pattern, cells))
      .sort((a, b) => a.centre[0] - b.centre[0] || a.centre[1] - b.centre[1]),
  });
  const kinds = found
    .map(({ pattern, objects }) => kind(pattern.name, pattern, objects))
    .sort((a, b) => (rarity(a) === rarity(b) ? 0 : rarity(a) - rarity(b)));
  if (unknown.length) kinds.push(kind('Unidentified', undefined, unknown));
  return kinds;
}

/** How rare a pattern is among the objects that emerge from random starts. */
export function describeRarity({ oneIn }) {
  if (!oneIn) return 'Never seen';
  const large = { notation: 'compact', compactDisplay: 'long' };
  return `1 in ${oneIn.toLocaleString('en', oneIn < 1e6 ? {} : large)}`;
}

/** The distance a pattern covers in one period, for those that travel. */
const JOURNEYS = new Map();
for (const pattern of PATTERNS.filter(({ period }) => period)) {
  let world = pattern.cells;
  for (let i = 0; i < pattern.period; i++) world = step(world);
  const [from, to] = [boundsOf(pattern.cells), boundsOf(world)];
  const journey = Math.max(Math.abs(to.left - from.left), Math.abs(to.top - from.top));
  if (journey) JOURNEYS.set(pattern, journey);
}
const speed = ({ pattern }) => JOURNEYS.get(pattern) / pattern?.period;

function describeSpeed({ pattern }) {
  const journey = JOURNEYS.get(pattern);
  const cells = pattern.period % journey ? journey : 1;
  return `${plural(cells, 'cell')} every ${(pattern.period * cells) / journey} generations`;
}

/** What stands out in a survey. A record that nothing holds has no object. */
export function findRecords(kinds) {
  const objects = kinds.flatMap((kind) => kind.objects);
  const record = (title, score, describe) => {
    let [object, best] = [undefined, -Infinity];
    for (const candidate of objects) {
      const value = score(candidate);
      if (value > best) [object, best] = [candidate, value];
    }
    return { title, object, fact: object && describe(object, best) };
  };
  return [
    record(
      'Farthest',
      ({ centre }) => distance(centre, [0, 0]),
      (_, cells) => `${plural(Math.round(cells), 'cell')} from the centre`,
    ),
    record('Rarest', rarity, ({ pattern }) => describeRarity(pattern)),
    record(
      'Largest',
      ({ cells }) => cells.size,
      (_, cells) => plural(cells, 'cell'),
    ),
    record('Fastest', speed, describeSpeed),
  ];
}

/** Finds an object again one generation later. Returns `null` if it is gone, or has changed kind. */
export function follow(world, { name, bounds, centre }) {
  const nearby = new Set();
  for (let x = bounds.left - FOLLOW_MARGIN; x < bounds.left + bounds.width + FOLLOW_MARGIN; x++) {
    for (let y = bounds.top - FOLLOW_MARGIN; y < bounds.top + bounds.height + FOLLOW_MARGIN; y++) {
      if (world.has(key(x, y))) nearby.add(key(x, y));
    }
  }
  const candidates = survey(nearby).find((kind) => kind.name === name)?.objects ?? [];
  const [nearest] = candidates.sort((a, b) => distance(a.centre, centre) - distance(b.centre, centre));
  return nearest ?? null;
}
