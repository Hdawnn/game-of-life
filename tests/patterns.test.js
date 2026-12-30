import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boundsOf, sameCells, translate } from '../src/life.js';
import { CATEGORIES, PATTERNS } from '../src/patterns.js';
import { parseRle } from '../src/rle.js';
import { pattern, run, worldOf } from './helpers.js';

const travel = (from, to) => {
  const [a, b] = [boundsOf(from), boundsOf(to)];
  return [b.left - a.left, b.top - a.top];
};

test('RLE: runs, blank rows and centring', () => {
  assert.ok(sameCells(parseRle('3o!'), worldOf([-1, 0], [0, 0], [1, 0])));
  assert.ok(sameCells(parseRle('o2$bo!'), worldOf([-1, -1], [0, 1])));
});

test('names are unique', () => {
  assert.equal(new Set(PATTERNS.map(({ name }) => name)).size, PATTERNS.length);
});

for (const { name, period, cells } of PATTERNS.filter((candidate) => candidate.period)) {
  test(`${name} repeats every ${period} generation(s), and no sooner`, () => {
    for (let i = 1; i <= period; i++) {
      const later = run(cells, i);
      const repeats = sameCells(later, translate(cells, ...travel(cells, later)));
      assert.equal(repeats, i === period, `after ${i}`);
    }
  });
}

test('only spaceships travel', () => {
  for (const { name, patterns } of CATEGORIES) {
    for (const { cells, period } of patterns.filter((candidate) => candidate.period)) {
      const [dx, dy] = travel(cells, run(cells, period));
      assert.equal(dx !== 0 || dy !== 0, name === 'Spaceships');
    }
  }
});

test('guns fire a glider, 5 cells, every period', () => {
  for (const [name, period] of [
    ['Gosper glider gun', 30],
    ['Simkin glider gun', 120],
  ]) {
    const warm = run(pattern(name).cells, 2 * period);
    assert.equal(run(warm, 10 * period).size - warm.size, 10 * 5, name);
  }
});

test('methuselahs end as documented', () => {
  assert.equal(run(pattern('R-pentomino').cells, 1103).size, 116);
  assert.equal(run(pattern('Acorn').cells, 5206).size, 633);
  assert.equal(run(pattern('Thunderbird').cells, 243).size, 46);
  assert.notEqual(run(pattern('Diehard').cells, 129).size, 0);
  assert.equal(run(pattern('Diehard').cells, 130).size, 0);
});
