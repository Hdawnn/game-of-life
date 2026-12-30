import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boundsOf, coords, key, randomWorld, rotate, sameCells, step, translate } from '../src/life.js';
import { run, worldOf } from './helpers.js';

test('cells survive a round trip through their encoding, negative coordinates included', () => {
  for (const cell of [
    [0, 0],
    [-5, 7],
    [1234, -4321],
  ]) {
    assert.deepEqual(coords(key(...cell)), cell);
  }
});

test('a cell lives or dies according to its number of neighbours', () => {
  const around = [
    [-1, -1],
    [0, -1],
    [1, -1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [0, 1],
    [1, 1],
  ];
  for (let n = 0; n <= 8; n++) {
    const neighbours = around.slice(0, n);
    assert.equal(step(worldOf(...neighbours)).has(key(0, 0)), n === 3, `birth with ${n}`);
    assert.equal(
      step(worldOf([0, 0], ...neighbours)).has(key(0, 0)),
      n === 2 || n === 3,
      `survival with ${n}`,
    );
  }
});

test('random worlds follow the rules, near the origin and far apart', () => {
  let seed = 1;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (const density of [0.1, 0.3, 0.5, 0.9]) {
    const areas = [
      { left: -20, top: -20, width: 40, height: 40 },
      { left: 21, top: -500_000, width: 9, height: 9 },
      { left: 30_000_000, top: 30_000_000, width: 9, height: 9 },
    ];
    const world = new Set(areas.flatMap((area) => [...randomWorld(area, density, random)]));
    const expected = new Set();
    for (const { left, top, width, height } of areas) {
      for (let x = left - 1; x <= left + width; x++) {
        for (let y = top - 1; y <= top + height; y++) {
          let neighbours = 0;
          for (const dx of [-1, 0, 1]) {
            for (const dy of [-1, 0, 1]) if ((dx || dy) && world.has(key(x + dx, y + dy))) neighbours++;
          }
          if (neighbours === 3 || (neighbours === 2 && world.has(key(x, y)))) expected.add(key(x, y));
        }
      }
    }
    assert.ok(sameCells(step(world), expected));
  }
  assert.equal(step(new Set()).size, 0);
});

test('a blinker turns, then turns back', () => {
  const blinker = worldOf([-1, 0], [0, 0], [1, 0]);
  assert.ok(sameCells(step(blinker), worldOf([0, -1], [0, 0], [0, 1])));
  assert.ok(sameCells(run(blinker, 2), blinker));
});

test('worlds are compared by content', () => {
  assert.ok(sameCells(worldOf([1, 2], [3, 4]), worldOf([3, 4], [1, 2])));
  assert.ok(!sameCells(worldOf([1, 2]), worldOf([2, 1])));
  assert.ok(!sameCells(worldOf([1, 2]), worldOf([1, 2], [3, 4])));
});

test('worlds can be moved and turned', () => {
  const corner = worldOf([0, 0], [2, 0], [0, 1]);
  assert.ok(sameCells(translate(corner, -3, 5), worldOf([-3, 5], [-1, 5], [-3, 6])));
  assert.ok(sameCells(rotate(corner), worldOf([0, 0], [0, 2], [-1, 0])));
  assert.ok(sameCells(rotate(rotate(rotate(rotate(corner)))), corner));
});

test('bounds enclose every cell', () => {
  assert.equal(boundsOf(new Set()), null);
  assert.deepEqual(boundsOf(worldOf([-2, 3], [4, 5])), { left: -2, top: 3, width: 7, height: 3 });
});

test('a random world fills its rectangle and nothing else', () => {
  const area = { left: -4, top: -2, width: 8, height: 4 };
  const full = randomWorld(area, 1);
  assert.equal(full.size, 32);
  assert.deepEqual(boundsOf(full), area);
  assert.equal(randomWorld(area, 0).size, 0);
});
