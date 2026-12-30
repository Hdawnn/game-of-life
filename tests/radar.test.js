import assert from 'node:assert/strict';
import { test } from 'node:test';
import { translate } from '../src/life.js';
import { PATTERNS } from '../src/patterns.js';
import { describeRarity, findRecords, follow, survey } from '../src/radar.js';
import { parseRle } from '../src/rle.js';
import { pattern, run, worldOf } from './helpers.js';

const at = (name, x, y) => translate(pattern(name).cells, x, y);
const worldWith = (...parts) => new Set(parts.flatMap((cells) => [...cells]));
const names = (kinds) => kinds.map(({ name }) => name);
const records = (world) =>
  Object.fromEntries(
    findRecords(survey(world).kinds).map(({ title, object, fact }) => [title, [object?.name, fact]]),
  );

test('kinds go from the most common in nature to what is changing', () => {
  const world = worldWith(at('Copperhead', 90, 0), at('Pulsar', 60, 0), worldOf([0, 0]), at('Glider', 30, 0));
  assert.deepEqual(names(survey(worldWith(world, at('Block', -30, 0))).kinds), [
    'Block',
    'Glider',
    'Pulsar',
    'Copperhead',
    'Changing',
  ]);
  assert.deepEqual(survey(new Set()), { kinds: [], isComplete: true });
});

test('objects are located by their centre, from left to right', () => {
  const [{ objects }] = survey(worldWith(at('Block', 30, 5), at('Block', -20, 0), at('Block', 30, -5))).kinds;
  assert.deepEqual(
    objects.map(({ centre }) => centre),
    [
      [-20, 0],
      [30, -5],
      [30, 5],
    ],
  );
  assert.deepEqual(objects[0].bounds, { left: -21, top: -1, width: 2, height: 2 });
});

test('a pattern in pieces is located as a whole', () => {
  const [{ objects }, ...others] = survey(run(pattern('Copperhead').cells, 6)).kinds;
  assert.deepEqual(
    [objects.length, objects[0].bounds.width, objects[0].bounds.height, others],
    [1, 8, 12, []],
  );
});

test('records: the farthest, rarest, largest and fastest objects', () => {
  const world = worldWith(
    at('Block', -300, 400),
    at('Pulsar', 0, 0),
    at('Glider', 40, 0),
    at('Lightweight', 80, 0),
  );
  assert.deepEqual(records(world), {
    Farthest: ['Block', '500 cells from the centre'],
    Rarest: ['Pulsar', '1 in 14,000'],
    Largest: ['Pulsar', '48 cells'],
    Fastest: ['Lightweight', '1 cell every 2 generations'],
  });
  assert.deepEqual(records(at('Weekender', 0, 0)).Fastest, ['Weekender', '2 cells every 7 generations']);
  assert.deepEqual(records(worldOf([0, 0])), {
    Farthest: ['Changing', '0 cells from the centre'],
    Rarest: [undefined, undefined],
    Largest: ['Changing', '1 cell'],
    Fastest: [undefined, undefined],
  });
});

test('rarity reads easily, from the block to what never appeared', () => {
  assert.equal(describeRarity(pattern('Block')), '1 in 3.2');
  assert.equal(describeRarity(pattern('Octagon 2')), '1 in 2.1 billion');
  assert.equal(describeRarity(pattern('Dart')), 'Never seen');
  for (const { name, oneIn, period } of PATTERNS) assert.ok(period || !oneIn, name);
});

for (const { name, cells } of PATTERNS.filter(({ period }) => period)) {
  test(`${name} is followed for 60 generations`, () => {
    let world = worldWith(cells, at(name, 60, 60));
    let object = survey(world).kinds[0].objects[0];
    const [start] = [object.centre];
    for (let i = 0; i < 60; i++) {
      world = run(world, 1);
      object = follow(world, object);
      assert.ok(object, `lost after ${i + 1}`);
    }
    const [other] = survey(at(name, 60, 60)).kinds[0].objects;
    assert.ok(Math.abs(object.centre[0] - start[0]) <= 31 && start[0] < other.centre[0]);
  });
}

// None of these is in the library: https://conwaylife.com/ref/lexicon/lex.htm
const UNNAMED = {
  'long barge': ['bo$obo$bobo$2bobo$3bo!', 'Unnamed still life'],
  tripole: ['2o$obo2$2bobo$5bo$4b2o!', 'Unnamed oscillator, period 2'],
  jam: ['3b2o$2bo2bo$o2bobo$o3bo$o$3bo$b2o!', 'Unnamed oscillator, period 3'],
  mold: ['3b2o$2bo2bo$o2bobo$4bo$ob2o$bo!', 'Unnamed oscillator, period 4'],
  swan: [
    'bo10b2o$5o6b2o$o2b2o8bo7b2o$2b2obo5b2o6b3obo$11b2o3bob2o$5bobo6b2o$10b3obo4bo$7b3o3bo4bo$8bo7bo$8bo6bo2$11bo!',
    'Unnamed spaceship, period 4',
  ],
};

for (const [title, [rle, name]] of Object.entries(UNNAMED)) {
  test(`${title}: ${name.toLowerCase()}, in every phase`, () => {
    let world = parseRle(rle);
    let [object] = survey(world).kinds[0].objects;
    for (let i = 0; i < 12; i++) {
      assert.deepEqual(names(survey(world).kinds), [name]);
      world = run(world, 1);
      object = follow(world, object);
      assert.ok(object);
    }
  });
}

test('unnamed objects can hold records, except for rarity', () => {
  const [rle, name] = UNNAMED.swan;
  const { Rarest, Largest, Fastest } = records(worldWith(parseRle(rle), at('Block', 60, 0)));
  assert.deepEqual(Rarest, ['Block', '1 in 3.2']);
  assert.deepEqual(Largest[0], name);
  assert.deepEqual(Fastest, [name, '1 cell every 4 generations']);
});

test('without the time to observe them, unnamed objects count as changing for now', () => {
  const world = parseRle('bo$obo$bobo$2bobo$3bobo$4bo!');
  const names = ({ kinds, isComplete }) => [kinds.map(({ name }) => name), isComplete];
  assert.deepEqual(names(survey(world, 0)), [['Changing'], false]);
  assert.deepEqual(names(survey(world)), [['Unnamed still life'], true]);
  assert.deepEqual(names(survey(world, 0)), [['Unnamed still life'], true]);
});

test('an object that is destroyed is no longer followed', () => {
  const [{ objects }] = survey(at('Block', 0, 0)).kinds;
  assert.equal(follow(at('Block', 40, 0), objects[0]), null);
  assert.equal(follow(at('Beehive', 0, 0), objects[0]), null);
});
