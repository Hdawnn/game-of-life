import assert from 'node:assert/strict';
import { test } from 'node:test';
import { line } from '../src/line.js';
import { Viewport } from '../src/viewport.js';

const viewport = () => {
  const view = new Viewport();
  view.resize(800, 600);
  return view;
};

const assertClose = (actual, expected) => {
  for (const [i, value] of actual.entries()) assert.ok(Math.abs(value - expected[i]) < 1e-9);
};

test('the centre of the screen shows the centre of the view', () => {
  assert.deepEqual(viewport().toWorld(400, 300), [0, 0]);
  assert.deepEqual(viewport().cellAt(399, 301), [-1, 0]);
});

test('panning drags the world along', () => {
  const view = viewport();
  const before = view.toWorld(100, 100);
  view.pan(50, -20);
  assertClose(view.toWorld(150, 80), before);
});

test('zooming keeps the point under the cursor in place, within limits', () => {
  const view = viewport();
  const before = view.toWorld(120, 450);
  for (const factor of [2, 0.3, 1000, 1e-6]) {
    view.zoomAt(120, 450, factor);
    assertClose(view.toWorld(120, 450), before);
  }
  assert.ok(view.width / view.zoom >= 5000);
});

test('fitting centres a rectangle and makes all of it visible', () => {
  const view = viewport();
  view.fit({ left: 100, top: -50, width: 200, height: 40 });
  assert.deepEqual([view.x, view.y], [200, -30]);
  const [left, top] = view.toWorld(0, 0);
  assert.ok(left < 100 && top < -50);

  view.fit(null);
  assert.deepEqual([view.x, view.y], [0, 0]);
});

test('making room only ever zooms out, and stays in place', () => {
  const view = viewport();
  view.pan(70, 0);
  const { x, zoom } = view;
  view.makeRoomFor({ width: 3, height: 3 });
  assert.equal(view.zoom, zoom);
  view.makeRoomFor({ width: 100, height: 3 });
  assert.ok(view.zoom * 100 < view.width);
  assert.equal(view.x, x);
});

test('moving closer only ever zooms in, and stays in place', () => {
  const view = viewport();
  view.pan(700, -300);
  const { x, y, zoom } = view;
  view.moveCloser(200);
  assert.equal(view.zoom, zoom);

  for (const factor of [0.3, 0.01, 1e-6]) {
    view.zoomAt(400, 300, factor);
    view.moveCloser(200);
    assert.equal(view.zoom, 8);
    assertClose([view.x, view.y], [x, y]);
  }
  view.moveCloser(50);
  assert.equal(view.width / view.zoom, 50);
});

test('the visible area covers the screen', () => {
  const view = viewport();
  view.fit(null);
  view.zoomAt(400, 300, 10 / view.zoom);
  assert.deepEqual(view.visibleArea(), { left: -40, top: -30, width: 80, height: 60 });
  view.pan(-5, 5);
  assert.deepEqual(view.visibleArea(), { left: -40, top: -31, width: 81, height: 61 });
});

test('a line has no holes and includes both ends', () => {
  assert.deepEqual(line([2, 2], [2, 2]), [[2, 2]]);
  const cells = line([0, 0], [-7, 3]);
  assert.deepEqual(cells[0], [0, 0]);
  assert.deepEqual(cells.at(-1), [-7, 3]);
  for (let i = 1; i < cells.length; i++) {
    const [[x0, y0], [x1, y1]] = [cells[i - 1], cells[i]];
    assert.equal(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)), 1);
  }
});

test('goTo centres an object in a band of the screen, without zooming out for small ones', () => {
  const view = new Viewport();
  view.resize(1000, 800);
  view.zoom = 0.5;
  view.goTo({ left: 1000, top: -2000, width: 2, height: 2 }, 300, 700);
  assert.deepEqual(view.toWorld(500, 500), [1001, -1999]);
  assert.equal(view.zoom, 14);

  view.zoom = 30;
  view.goTo({ left: 0, top: 0, width: 2, height: 2 }, 300, 700);
  assert.equal(view.zoom, 30);

  view.goTo({ left: 0, top: 0, width: 10, height: 100 }, 300, 700);
  assert.equal(view.zoom, 3);
});
