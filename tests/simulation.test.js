import assert from 'node:assert/strict';
import { test } from 'node:test';
import { key, sameCells } from '../src/life.js';
import { Simulation, TRAIL_LENGTH } from '../src/simulation.js';
import { pattern, worldOf } from './helpers.js';

const start = (world) => {
  const simulation = new Simulation();
  simulation.load(world);
  return simulation;
};

test('advancing counts generations and stops on a stable world', () => {
  const blinker = start(pattern('Blinker').cells);
  assert.equal(blinker.advance(), true);
  assert.equal(blinker.generation, 1);

  const block = start(pattern('Block').cells);
  assert.equal(block.advance({ undoable: true }), false);
  assert.equal(block.generation, 0);
});

test('undo rewinds to the last undoable moment', () => {
  const { cells } = pattern('Glider');
  const simulation = start(cells);
  simulation.advance({ undoable: true });
  for (let i = 0; i < 20; i++) simulation.advance();
  simulation.undo();
  assert.equal(simulation.generation, 0);
  assert.ok(sameCells(simulation.world, cells));
});

test('undo reverts an edit, and loading', () => {
  const simulation = start(worldOf([0, 0]));
  simulation.checkpoint();
  simulation.paint([key(0, 0)], false);
  simulation.paint([key(5, 5), key(6, 5)], true);
  assert.ok(sameCells(simulation.world, worldOf([5, 5], [6, 5])));
  simulation.undo();
  assert.ok(sameCells(simulation.world, worldOf([0, 0])));

  simulation.load(new Set());
  assert.equal(simulation.world.size, 0);
  simulation.undo();
  assert.ok(sameCells(simulation.world, worldOf([0, 0])));
});

test('there is nothing to undo at first, nor after loading the same world', () => {
  const simulation = new Simulation();
  simulation.load(new Set());
  assert.equal(simulation.canUndo, false);
  simulation.undo();
  assert.equal(simulation.world.size, 0);
});

test('editing never alters the world that was loaded', () => {
  const cells = worldOf([0, 0]);
  const simulation = start(cells);
  simulation.paint([key(1, 1)], true);
  assert.equal(cells.size, 1);
});

test('dead cells leave a trail that fades away', () => {
  const simulation = start(worldOf([0, 0], [1, 0], [10, 0], [11, 0], [12, 0]));
  simulation.advance();
  const age = () => simulation.trail.findIndex((dead) => dead.includes(key(0, 0)));
  assert.equal(age(), 0);
  for (let i = 1; i < TRAIL_LENGTH; i++) simulation.advance();
  assert.equal(age(), TRAIL_LENGTH - 1);
  simulation.advance();
  assert.equal(age(), -1);
});

test('painting over a dead cell removes its trail', () => {
  const simulation = start(worldOf([0, 0], [1, 0]));
  simulation.advance();
  simulation.paint([key(0, 0)], false);
  assert.deepEqual(simulation.trail, [[key(1, 0)]]);
});
