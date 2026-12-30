import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { rotate, sameCells, translate } from '../src/life.js';
import { Simulation } from '../src/simulation.js';
import { Pencil, Stamp } from '../src/tools.js';
import { Viewport } from '../src/viewport.js';
import { pattern, worldOf } from './helpers.js';

let simulation;
let viewport;

beforeEach(() => {
  simulation = new Simulation();
  viewport = new Viewport();
  viewport.resize(800, 600);
});

/** The middle of a cell on screen. */
const at = (x, y) => [400 + (x + 0.5) * viewport.zoom, 300 + (y + 0.5) * viewport.zoom];

const assertWorld = (expected) => assert.ok(sameCells(simulation.world, expected));

test('the pencil draws a line without holes, undone in one go', () => {
  const pencil = new Pencil(simulation, viewport);
  pencil.press(...at(0, 0));
  pencil.drag(...at(3, 0));
  pencil.release();
  assertWorld(worldOf([0, 0], [1, 0], [2, 0], [3, 0]));
  simulation.undo();
  assertWorld(new Set());
});

test('the pencil erases when it starts on a live cell', () => {
  simulation.load(worldOf([0, 0], [1, 0], [2, 0]));
  const pencil = new Pencil(simulation, viewport);
  pencil.press(...at(0, 0));
  pencil.drag(...at(1, 0));
  pencil.release();
  assertWorld(worldOf([2, 0]));
});

test('a cancelled stroke leaves no mark, and moving on draws nothing', () => {
  simulation.load(worldOf([5, 5]));
  const pencil = new Pencil(simulation, viewport);
  pencil.press(...at(0, 0));
  pencil.cancel();
  pencil.drag(...at(3, 0));
  pencil.cancel();
  assertWorld(worldOf([5, 5]));
});

test('a stamp adds its pattern to the world, undone in one go', () => {
  const { cells } = pattern('Glider');
  simulation.load(worldOf([0, 0]));
  const stamp = new Stamp(simulation, viewport, cells);
  stamp.press(...at(10, -4));
  assertWorld(worldOf([0, 0]));
  stamp.release();
  assertWorld(new Set([...worldOf([0, 0]), ...translate(cells, 10, -4)]));
  simulation.undo();
  assertWorld(worldOf([0, 0]));
});

test('a stamp previews what it will add, from the centre of the screen, and can be turned', () => {
  const { cells } = pattern('Glider');
  viewport.pan(-20 * viewport.zoom, 0);
  const stamp = new Stamp(simulation, viewport, cells);
  assert.ok(sameCells(stamp.preview, translate(cells, 20, 0)));
  stamp.rotate();
  assert.ok(sameCells(stamp.preview, translate(rotate(cells), 20, 0)));
  const { preview } = stamp;
  stamp.release();
  assertWorld(preview);
});
