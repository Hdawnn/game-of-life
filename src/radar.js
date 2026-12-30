import { observe } from './behaviour.js';
import { takeCensus } from './census.js';
import { boundsOf, key } from './life.js';
import { PATTERNS } from './patterns.js';

/** How far apart the pieces of an unnamed object can be, in cells. */
const MAX_GAP = 6;

/** How far around an object `follow` looks for it, in cells. */
const FOLLOW_MARGIN = 8;

/** Time that `follow` may spend observing unnamed objects, in milliseconds. */
const FOLLOW_BUDGET = 2;

const number = (n) => n.toLocaleString('en');
const plural = (n, noun) => `${number(n)} ${noun}${n === 1 ? '' : 's'}`;

const BEHAVIOURS = new Map(
  PATTERNS.filter(({ period }) => period).map((pattern) => [pattern, observe(pattern.cells).behaviour]),
);

const distance = ([ax, ay], [bx, by]) => Math.hypot(ax - bx, ay - by);
const rarity = ({ pattern }) => (pattern ? (pattern.oneIn ?? Infinity) : NaN);

function nameBehaviour(behaviour) {
  if (!behaviour) return 'Changing';
  const { period, journey } = behaviour;
  if (journey) return `Unnamed spaceship, period ${period}`;
  return period === 1 ? 'Unnamed still life' : `Unnamed oscillator, period ${period}`;
}

/** An object, with its place on the board: its bounds and its central cell. */
function locate(cells, behaviour, pattern) {
  const bounds = boundsOf(cells);
  const centre = [bounds.left + bounds.width / 2, bounds.top + bounds.height / 2].map(Math.floor);
  return { name: pattern?.name ?? nameBehaviour(behaviour), pattern, behaviour, cells, bounds, centre };
}

function areClose({ bounds: a }, { bounds: b }) {
  const gapX = Math.max(a.left - b.left - b.width, b.left - a.left - a.width);
  const gapY = Math.max(a.top - b.top - b.height, b.top - a.top - a.height);
  return Math.max(gapX, gapY) <= MAX_GAP;
}

/** Groups objects that are close to each other, directly or through others. */
function cluster(objects) {
  const pending = new Set(objects);
  const clusters = [];
  for (const first of pending) {
    pending.delete(first);
    const group = [first];
    // `group` grows while it is being walked.
    for (const object of group) {
      for (const other of pending) if (areClose(object, other) && pending.delete(other)) group.push(other);
    }
    clusters.push(group);
  }
  return clusters;
}

const bySize = (a, b) => a.size - b.size;

/**
 * Finds out what objects without a name do. Those that change on their own may be the pieces of a
 * single object, so they are then observed together, and if need be with what surrounds them.
 *
 * Observing takes time, so it stops after `budget` milliseconds: the smallest objects, most likely
 * to be done changing, come first.
 */
function observeUnnamed(unknown, named, budget) {
  let isComplete = true;
  const watch = (cells, deadline) => {
    const { behaviour, isLate } = observe(cells, deadline);
    if (isLate) isComplete = false;
    return behaviour;
  };

  const start = performance.now();
  const alone = unknown
    .map((cells) => new Set(cells))
    .sort(bySize)
    .map((cells) => locate(cells, watch(cells, start + budget / 2)));
  const objects = new Set([...named, ...alone]);

  const merge = (group) => new Set(group.flatMap(({ cells }) => [...cells]));
  const clusters = cluster(alone.filter(({ behaviour }) => !behaviour))
    .map((group) => ({ group, size: group.reduce((sum, { cells }) => sum + cells.size, 0) }))
    .sort(bySize);
  for (const { group } of clusters) {
    const around = [...objects].filter(
      (object) => object.behaviour && group.some((piece) => areClose(piece, object)),
    );
    for (const pieces of [group, [...group, ...around]]) {
      if (pieces.length < 2) continue;
      const cells = merge(pieces);
      const behaviour = watch(cells, start + budget);
      if (!behaviour) continue;
      for (const piece of pieces) objects.delete(piece);
      objects.add(locate(cells, behaviour));
      break;
    }
  }
  return { objects: [...objects], isComplete };
}

/** Sorts kinds: by rarity, then unnamed still lifes, oscillators, spaceships, and what changes. */
function rank({ pattern, behaviour }) {
  if (pattern) return [0, rarity({ pattern })];
  if (!behaviour) return [3, 0];
  return [behaviour.journey ? 2 : 1, behaviour.period];
}

function compareRanks(a, b) {
  const [[groupA, valueA], [groupB, valueB]] = [rank(a), rank(b)];
  if (groupA !== groupB) return groupA - groupB;
  return valueA === valueB ? 0 : valueA - valueB;
}

/**
 * Every object in a world, by kind: the most common in nature first, then those without a name,
 * and from left to right within a kind. This order does not change as the numbers do.
 *
 * `isComplete` is `false` if the budget was too short to observe every unnamed object. The others
 * count as changing until another survey observes them.
 */
export function survey(world, budget = Infinity) {
  const { found, unknown } = takeCensus(world);
  const named = found.flatMap(({ pattern, objects }) =>
    objects.map((cells) => locate(new Set(cells), BEHAVIOURS.get(pattern), pattern)),
  );
  const { objects, isComplete } = observeUnnamed(unknown, named, budget);
  const kinds = Object.values(Object.groupBy(objects, ({ name }) => name)).map((list) => {
    const [{ name, pattern, behaviour }] = list;
    list.sort((a, b) => a.centre[0] - b.centre[0] || a.centre[1] - b.centre[1]);
    return { name, pattern, behaviour, objects: list };
  });
  return { kinds: kinds.sort(compareRanks), isComplete };
}

/** How rare a pattern is among the objects that emerge from random starts. */
export function describeRarity({ oneIn }) {
  if (!oneIn) return 'Never seen';
  const large = { notation: 'compact', compactDisplay: 'long' };
  return `1 in ${oneIn.toLocaleString('en', oneIn < 1e6 ? {} : large)}`;
}

const speed = ({ behaviour }) => (behaviour?.journey ? behaviour.journey / behaviour.period : NaN);

function describeSpeed({ behaviour: { period, journey } }) {
  const cells = period % journey ? journey : 1;
  return `${plural(cells, 'cell')} every ${(period * cells) / journey} generations`;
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
  const { kinds } = survey(nearby, FOLLOW_BUDGET);
  const candidates = kinds.find((kind) => kind.name === name)?.objects ?? [];
  const [nearest] = candidates.sort((a, b) => distance(a.centre, centre) - distance(b.centre, centre));
  return nearest ?? null;
}
