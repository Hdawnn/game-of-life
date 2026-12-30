import { test } from 'node:test';
import assert from 'node:assert/strict';
import { coords, fromPattern, key, randomWorld, sameCells, step } from '../js/life.js';
import { PATTERNS } from '../js/patterns.js';

const world = (...cells) => new Set(cells.map(([x, y]) => key(x, y)));
const run = (w, n) => { for (let i = 0; i < n; i++) w = step(w); return w; };

test('coordinates round-trip, negatives included', () => {
  for (const cell of [[0, 0], [-5, 7], [1234, -4321]]) assert.deepEqual(coords(key(...cell)), cell);
});

test('a blinker oscillates with period 2', () => {
  const start = world([-1, 0], [0, 0], [1, 0]);
  assert.ok(sameCells(run(start, 1), world([0, -1], [0, 0], [0, 1])));
  assert.ok(sameCells(run(start, 2), start));
});

test('a block is stable and a lone cell dies', () => {
  const block = world([0, 0], [1, 0], [0, 1], [1, 1]);
  assert.ok(sameCells(step(block), block));
  assert.equal(step(world([3, 3])).size, 0);
});

test('a glider moves one cell diagonally every 4 generations', () => {
  const start = fromPattern(PATTERNS.Glider);
  const moved = new Set([...start].map((k) => key(...coords(k).map((v) => v + 100))));
  assert.ok(sameCells(run(start, 400), moved));
});

test('the Gosper gun keeps firing for 1200 generations', () => {
  const gun = fromPattern(PATTERNS['Gosper glider gun']);
  // One glider (5 cells) every 30 generations: 40 more gliders after 1200.
  assert.equal(run(gun, 1200).size, gun.size + 200);
});

test('a random world stays inside its rectangle', () => {
  const soup = randomWorld(-4, -2, 8, 4, 1);
  assert.equal(soup.size, 32);
  for (const [x, y] of [...soup].map(coords)) assert.ok(x >= -4 && x < 4 && y >= -2 && y < 2);
});
