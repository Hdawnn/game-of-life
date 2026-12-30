import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  cellCoordinates,
  formatCoordinate,
  lineCoordinates,
  multiples,
  roundStep,
} from '../src/coordinates.js';
import { coords, key } from '../src/life.js';
import { Viewport } from '../src/viewport.js';

test('coordinates read like a graph: x to the right, y upwards', () => {
  const view = new Viewport();
  view.resize(800, 600);
  const at = (px, py) => cellCoordinates(view.cellAt(px, py));
  assert.deepEqual(at(401, 299), [0, 0]);
  assert.deepEqual(at(401 + view.zoom, 299), [1, 0]);
  assert.deepEqual(at(401, 299 - view.zoom), [0, 1]);
  assert.deepEqual(at(399, 301), [-1, -1]);
});

test('a cell sits above and to the right of the lines that bear its coordinates', () => {
  for (const cell of [
    [0, 0],
    [12, -7],
    [-30, 45],
  ]) {
    const [left, bottom] = [cell[0], cell[1] + 1];
    assert.deepEqual(
      lineCoordinates([left, bottom]).map((n) => n + 0),
      cellCoordinates(cell),
    );
  }
});

test('coordinates stay exact at any zoom, up to the edge of the world', () => {
  for (const factor of [1e-6, 1, 1e6]) {
    for (const distance of [0, 1e3, -1e6, 1e12, -1e12]) {
      const view = new Viewport();
      view.resize(800, 600);
      view.pan(distance, -distance);
      view.zoomAt(400, 300, factor);
      for (const [px, py] of [
        [0, 0],
        [800, 600],
        [123, 456],
      ]) {
        const cell = view.cellAt(px, py);
        assert.deepEqual(coords(key(...cell)), cell);
        const [x, y] = view.toWorld(px, py);
        assert.ok(cell[0] <= x && x < cell[0] + 1 && cell[1] <= y && y < cell[1] + 1);
      }
    }
  }
});

test('coordinates are easy to read', () => {
  assert.equal(formatCoordinate(-1234567), '-1,234,567');
  assert.equal(formatCoordinate(-0), '0');
});

test('steps are round numbers', () => {
  const steps = [0.4, 1, 1.7, 5, 5.1, 10, 11, 999, 1000, 1001].map(roundStep);
  assert.deepEqual(steps, [1, 1, 2, 5, 10, 10, 20, 1000, 1000, 2000]);
});

test('multiples cover a range, ends included', () => {
  assert.deepEqual(
    multiples(10, -20, 15),
    [-20, -10, 0, 10].map((n) => n + 0),
  );
  assert.deepEqual(multiples(5, 1, 4), []);
});
