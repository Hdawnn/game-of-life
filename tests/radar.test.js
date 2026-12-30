import assert from 'node:assert/strict';
import { test } from 'node:test';
import { translate } from '../src/life.js';
import { PATTERNS } from '../src/patterns.js';
import { describeRarity, findRecords, follow, survey } from '../src/radar.js';
import { pattern, run, worldOf } from './helpers.js';

const at = (name, x, y) => translate(pattern(name).cells, x, y);
const worldWith = (...parts) => new Set(parts.flatMap((cells) => [...cells]));
const names = (kinds) => kinds.map(({ name }) => name);
const records = (world) =>
  Object.fromEntries(
    findRecords(survey(world)).map(({ title, object, fact }) => [title, [object?.name, fact]]),
  );

test('kinds go from the most common in nature to the unidentified', () => {
  const world = worldWith(at('Copperhead', 90, 0), at('Pulsar', 60, 0), worldOf([0, 0]), at('Glider', 30, 0));
  assert.deepEqual(names(survey(worldWith(world, at('Block', -30, 0)))), [
    'Block',
    'Glider',
    'Pulsar',
    'Copperhead',
    'Unidentified',
  ]);
  assert.deepEqual(survey(new Set()), []);
});

test('objects are located by their centre, from left to right', () => {
  const [{ objects }] = survey(worldWith(at('Block', 30, 5), at('Block', -20, 0), at('Block', 30, -5)));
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
  const [{ objects }, ...others] = survey(run(pattern('Copperhead').cells, 6));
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
    Farthest: ['Unidentified', '0 cells from the centre'],
    Rarest: [undefined, undefined],
    Largest: ['Unidentified', '1 cell'],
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
    let object = survey(world)[0].objects[0];
    const [start] = [object.centre];
    for (let i = 0; i < 60; i++) {
      world = run(world, 1);
      object = follow(world, object);
      assert.ok(object, `lost after ${i + 1}`);
    }
    const [other] = survey(at(name, 60, 60))[0].objects;
    assert.ok(Math.abs(object.centre[0] - start[0]) <= 31 && start[0] < other.centre[0]);
  });
}

test('an object that is destroyed is no longer followed', () => {
  const [{ objects }] = survey(at('Block', 0, 0));
  assert.equal(follow(at('Block', 40, 0), objects[0]), null);
  assert.equal(follow(at('Beehive', 0, 0), objects[0]), null);
});
