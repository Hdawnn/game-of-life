import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findObjects, takeCensus } from '../src/census.js';
import { coords, key, randomWorld, translate } from '../src/life.js';
import { PATTERNS } from '../src/patterns.js';
import { parseRle } from '../src/rle.js';
import { pattern, run, worldOf } from './helpers.js';

const summary = (world) => {
  const { found, unknown } = takeCensus(world);
  return {
    found: found.map(({ pattern, objects }) => [pattern.name, objects.length]),
    unknown: unknown.length,
  };
};

test('an empty world holds nothing', () => {
  assert.deepEqual(summary(new Set()), { found: [], unknown: 0 });
});

test('cells sharing a neighbour form one object', () => {
  assert.equal(findObjects(worldOf([0, 0], [2, 2])).length, 1);
  assert.equal(findObjects(worldOf([0, 0], [3, 0])).length, 2);
});

for (const { name, period, cells } of PATTERNS.filter((candidate) => candidate.period)) {
  test(`${name} is recognised in every phase, mirrored and turned`, () => {
    for (let i = 0; i < period; i++) {
      const phase = run(cells, i);
      const turned = new Set([...phase].map(coords).map(([x, y]) => key(y + 500, x - 300)));
      for (const world of [phase, turned])
        assert.deepEqual(summary(world), { found: [[name, 1]], unknown: 0 });
    }
  });
}

test('objects are counted, most common first', () => {
  const block = pattern('Block').cells;
  const world = new Set([
    ...pattern('Glider').cells,
    ...translate(block, 20, 0),
    ...translate(block, 40, 0),
    ...worldOf([60, 0]),
  ]);
  assert.deepEqual(summary(world), {
    found: [
      ['Block', 2],
      ['Glider', 1],
    ],
    unknown: 1,
  });
});

test('the pieces of a pattern are only counted together', () => {
  // Six generations on, the Copperhead is in three pieces, and the last one is a block.
  const copperhead = run(pattern('Copperhead').cells, 6);
  const block = translate(pattern('Block').cells, 40, 0);
  assert.deepEqual(summary(new Set([...copperhead, ...block])), {
    found: [
      ['Block', 1],
      ['Copperhead', 1],
    ],
    unknown: 0,
  });

  const [first, second, third] = findObjects(copperhead).sort((a, b) => b.length - a.length);
  assert.deepEqual(summary(new Set([...first, ...second])), { found: [], unknown: 2 });
  assert.deepEqual(summary(new Set([...first, ...third])), { found: [['Block', 1]], unknown: 1 });
});

test('objects are never within reach of each other, and hold together', () => {
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const world = randomWorld({ left: -40, top: -40, width: 80, height: 80 }, 0.08, random);
  const objects = findObjects(world).map((cells) => cells.map(coords));
  const reaches = ([ax, ay], [bx, by]) => Math.max(Math.abs(ax - bx), Math.abs(ay - by)) <= 2;
  assert.equal(objects.flat().length, world.size);
  for (const object of objects) {
    const others = objects.filter((other) => other !== object).flat();
    assert.ok(!object.some((cell) => others.some((other) => reaches(cell, other))));
    const joined = [object[0]];
    for (const cell of joined) {
      joined.push(...object.filter((other) => !joined.includes(other) && reaches(cell, other)));
    }
    assert.equal(joined.length, object.length);
  }
});

test('neighbours that leave each other alone are counted separately', () => {
  // Four blinkers known as a traffic light, and two blocks known as a bi-block.
  const light = parseRle('2b3o2$o5bo$o5bo$o5bo2$2b3o!');
  for (const world of [light, run(light, 1)])
    assert.deepEqual(summary(world), { found: [['Blinker', 4]], unknown: 0 });
  assert.deepEqual(summary(parseRle('2ob2o$2ob2o!')), { found: [['Block', 2]], unknown: 0 });
  // Here a blinker is about to disturb a block.
  assert.deepEqual(summary(parseRle('2o$2o2$2b3o!')), { found: [], unknown: 1 });
});

test('the ash of the R-pentomino is fully identified', () => {
  // https://conwaylife.com/wiki/R-pentomino
  assert.deepEqual(summary(run(pattern('R-pentomino').cells, 1103)), {
    found: [
      ['Block', 8],
      ['Glider', 6],
      ['Beehive', 4],
      ['Blinker', 4],
      ['Loaf', 1],
      ['Boat', 1],
      ['Ship', 1],
    ],
    unknown: 0,
  });
});
