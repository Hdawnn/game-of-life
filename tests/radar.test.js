import assert from 'node:assert/strict';
import { test } from 'node:test';
import { translate } from '../src/life.js';
import { Radar } from '../src/radar.js';
import { pattern, run, worldOf } from './helpers.js';

const block = pattern('Block').cells; // from (-1, -1) to (0, 0)
const blocks = new Set([
  ...translate(block, 30, 5),
  ...translate(block, -20, 0),
  ...translate(block, 30, -5),
]);
const centres = (radar) => radar.places.map(({ centre }) => centre);

function radarOn(world, target) {
  const radar = new Radar();
  radar.scan(world);
  radar.target = target;
  return radar;
}

test('kinds are listed with their objects, the unidentified ones last', () => {
  const radar = radarOn(new Set([...blocks, ...worldOf([100, 0])]), null);
  assert.deepEqual(
    radar.kinds.map(({ name, objects }) => [name, objects.length]),
    [
      ['Block', 3],
      ['Unidentified', 1],
    ],
  );
  assert.deepEqual(radar.places, []);
});

test('the objects of a kind are located from left to right', () => {
  const radar = radarOn(new Set([...blocks, ...worldOf([100, 0])]), 'Block');
  assert.deepEqual(centres(radar), [
    [-20, 0],
    [30, -5],
    [30, 5],
  ]);
  assert.deepEqual(radar.places[0].bounds, { left: -21, top: -1, width: 2, height: 2 });
  radar.target = 'Unidentified';
  assert.deepEqual(centres(radar), [[100, 0]]);
});

test('a target is followed from one scan to the next, even once it is gone', () => {
  const glider = pattern('Glider').cells;
  const radar = radarOn(glider, 'Glider');
  const [[x, y]] = centres(radar);
  radar.scan(run(glider, 40));
  assert.deepEqual(centres(radar), [[x + 10, y + 10]]);
  radar.scan(blocks);
  assert.deepEqual([radar.target, radar.places], ['Glider', []]);
});

test('a pattern in pieces is located as a whole', () => {
  const [place, ...others] = radarOn(run(pattern('Copperhead').cells, 6), 'Copperhead').places;
  assert.deepEqual([place.bounds.width, place.bounds.height, others], [8, 12, []]);
});
