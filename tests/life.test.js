import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boundsOf, coords, key, randomWorld, sameCells, step } from '../src/life.js';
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
