import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createGrid, index, population, sameCells, stamp, step } from '../js/life.js';
import { PATTERNS } from '../js/patterns.js';

const alive = (g) => [...g.cells.keys()].filter((i) => g.cells[i]);

test('a blinker oscillates with period 2', () => {
  const start = stamp(createGrid(5, 5), PATTERNS.Blinker);
  assert.notDeepEqual(alive(step(start)), alive(start));
  assert.deepEqual(alive(step(step(start))), alive(start));
});

test('a glider moves one cell diagonally every 4 generations, wrapping around', () => {
  let g = stamp(createGrid(8, 8), PATTERNS.Glider);
  const expected = alive(g).map((i) => index(g, (i % 8) + 1, Math.floor(i / 8) + 1)).sort((a, b) => a - b);
  for (let i = 0; i < 4; i++) g = step(g);
  assert.deepEqual(alive(g), expected);
  for (let i = 0; i < 28; i++) g = step(g);
  assert.deepEqual(alive(g), alive(stamp(createGrid(8, 8), PATTERNS.Glider)));
});

test('a lonely cell dies', () => {
  assert.equal(population(step(stamp(createGrid(3, 3), ['O']))), 0);
});

test('a block is stable, a blinker is not', () => {
  const block = stamp(createGrid(6, 6), ['OO', 'OO']);
  assert.ok(sameCells(block, step(block)));
  const blinker = stamp(createGrid(5, 5), PATTERNS.Blinker);
  assert.ok(!sameCells(blinker, step(blinker)));
});
