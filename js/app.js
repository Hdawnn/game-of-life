import { coords, fromPattern, key, randomWorld, sameCells, step } from './life.js';
import { PATTERNS } from './patterns.js';

const MIN_ZOOM = 2;
const MAX_ZOOM = 48;
const TRAIL = 8; // generations a dead cell keeps fading

const $ = (id) => document.getElementById(id);
const canvas = $('board');
const ctx = canvas.getContext('2d');

let world = new Set();
let trail = new Map(); // dead cell -> generations since death
let generation = 0;
let timer = null;
let moveMode = false;
let frame = 0;
const view = { x: 0, y: 0, zoom: 14 }; // x, y: world point at the screen centre

// Screen (CSS pixels) <-> world
const toWorld = (px, py) => [view.x + (px - canvas.clientWidth / 2) / view.zoom, view.y + (py - canvas.clientHeight / 2) / view.zoom];

function requestDraw() {
  frame ||= requestAnimationFrame(draw);
}

function draw() {
  frame = 0;
  const { clientWidth: width, clientHeight: height } = canvas;
  const dpr = window.devicePixelRatio || 1;
  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }
  const style = getComputedStyle(document.documentElement);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Work in device pixels and snap edges so cells stay sharp at any zoom.
  const size = view.zoom * dpr;
  const originX = canvas.width / 2 - view.x * size;
  const originY = canvas.height / 2 - view.y * size;
  const sx = (x) => Math.round(originX + x * size);
  const sy = (y) => Math.round(originY + y * size);

  if (view.zoom >= 8) {
    ctx.fillStyle = style.getPropertyValue('--grid');
    for (let x = Math.ceil(-originX / size); sx(x) < canvas.width; x++) ctx.fillRect(sx(x), 0, 1, canvas.height);
    for (let y = Math.ceil(-originY / size); sy(y) < canvas.height; y++) ctx.fillRect(0, sy(y), canvas.width, 1);
  }

  const gap = view.zoom >= 5 ? Math.max(1, Math.round(dpr)) : 0;
  const fill = (cell) => {
    const [x, y] = coords(cell);
    const left = sx(x);
    const top = sy(y);
    if (left > canvas.width || top > canvas.height || left + size < 0 || top + size < 0) return;
    ctx.fillRect(left + gap, top + gap, sx(x + 1) - left - gap, sy(y + 1) - top - gap);
  };
  ctx.fillStyle = style.getPropertyValue('--cell');
  for (const [cell, age] of trail) {
    ctx.globalAlpha = 0.28 * (1 - age / TRAIL);
    fill(cell);
  }
  ctx.globalAlpha = 1;
  world.forEach(fill);

  $('generation').textContent = generation;
  $('population').textContent = world.size;
}

function advance() {
  const next = step(world);
  if (sameCells(world, next)) return setRunning(false); // stable or empty: nothing left to show
  for (const [cell, age] of trail) {
    if (next.has(cell) || age + 1 >= TRAIL) trail.delete(cell);
    else trail.set(cell, age + 1);
  }
  for (const cell of world) if (!next.has(cell)) trail.set(cell, 0);
  world = next;
  generation++;
  requestDraw();
}

function setRunning(running) {
  clearInterval(timer);
  timer = running ? setInterval(advance, 1000 / Number($('speed').value)) : null;
  $('play').setAttribute('aria-label', running ? 'Pause' : 'Play');
}

function load(next) {
  setRunning(false);
  world = next;
  trail = new Map();
  generation = 0;
  requestDraw();
}

function randomize() {
  // Fill the visible area, capped so that zoomed-out screens stay fluid.
  const width = Math.min(200, Math.ceil(canvas.clientWidth / view.zoom));
  const height = Math.min(200, Math.ceil(canvas.clientHeight / view.zoom));
  load(randomWorld(Math.floor(view.x - width / 2), Math.floor(view.y - height / 2), width, height));
}

const clampZoom = (zoom) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));

// Zooms while keeping the world point under (px, py) in place.
function zoomAt(px, py, factor) {
  const [wx, wy] = toWorld(px, py);
  view.zoom = clampZoom(view.zoom * factor);
  view.x = wx - (px - canvas.clientWidth / 2) / view.zoom;
  view.y = wy - (py - canvas.clientHeight / 2) / view.zoom;
  requestDraw();
}

function fit() {
  if (!world.size) Object.assign(view, { x: 0, y: 0, zoom: 14 });
  else {
    let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const cell of world) {
      const [x, y] = coords(cell);
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x + 1);
      bottom = Math.max(bottom, y + 1);
    }
    view.x = (left + right) / 2;
    view.y = (top + bottom) / 2;
    view.zoom = clampZoom(Math.min(24, (canvas.clientWidth - 40) / (right - left), (canvas.clientHeight - 180) / (bottom - top)));
  }
  requestDraw();
}

// Pointers: one draws (or pans in move mode, right or middle button), two pinch and pan.
const pointers = new Map();
let stroke = null; // { value, last, before: Map(cell -> was alive) }

function paint(event) {
  const [x, y] = toWorld(event.offsetX, event.offsetY).map(Math.floor);
  const [fromX, fromY] = stroke.last ?? [x, y];
  // Interpolate so that fast drags leave no holes.
  const n = Math.max(Math.abs(x - fromX), Math.abs(y - fromY), 1);
  for (let i = 0; i <= n; i++) {
    const cell = key(Math.round(fromX + ((x - fromX) * i) / n), Math.round(fromY + ((y - fromY) * i) / n));
    if (!stroke.before.has(cell)) stroke.before.set(cell, world.has(cell));
    if (stroke.value) world.add(cell);
    else world.delete(cell);
    trail.delete(cell);
  }
  stroke.last = [x, y];
  requestDraw();
}

// A second finger means a gesture, so undo what the first one drew.
function cancelStroke() {
  for (const [cell, alive] of stroke?.before ?? []) {
    if (alive) world.add(cell);
    else world.delete(cell);
  }
  stroke = null;
  requestDraw();
}

canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, [e.offsetX, e.offsetY]);
  if (pointers.size > 1) return cancelStroke();
  if (moveMode || e.button !== 0) return;
  const [x, y] = toWorld(e.offsetX, e.offsetY).map(Math.floor);
  stroke = { value: !world.has(key(x, y)), last: null, before: new Map() };
  paint(e);
});

const gesture = () => {
  const [a, b = a] = [...pointers.values()];
  return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, spread: Math.hypot(a[0] - b[0], a[1] - b[1]) };
};

canvas.addEventListener('pointermove', (e) => {
  if (!pointers.has(e.pointerId)) return;
  const before = gesture();
  pointers.set(e.pointerId, [e.offsetX, e.offsetY]);
  if (stroke) return paint(e);
  if (pointers.size === 1 && !moveMode && e.pointerType === 'touch') return; // finger left over after a pinch
  const after = gesture();
  view.x -= (after.x - before.x) / view.zoom;
  view.y -= (after.y - before.y) / view.zoom;
  if (before.spread && after.spread) zoomAt(after.x, after.y, after.spread / before.spread);
  requestDraw();
});

for (const type of ['pointerup', 'pointercancel']) {
  canvas.addEventListener(type, (e) => {
    pointers.delete(e.pointerId);
    stroke = null;
  });
}
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  zoomAt(e.offsetX, e.offsetY, Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0015)));
}, { passive: false });

function setMoveMode(on) {
  moveMode = on;
  $('move').setAttribute('aria-pressed', on);
  canvas.classList.toggle('moving', on);
}

$('play').addEventListener('click', () => setRunning(!timer));
$('step').addEventListener('click', () => { setRunning(false); advance(); });
$('random').addEventListener('click', randomize);
$('clear').addEventListener('click', () => load(new Set()));
$('move').addEventListener('click', () => setMoveMode(!moveMode));
$('fit').addEventListener('click', fit);
$('speed').addEventListener('input', () => timer && setRunning(true));
$('pattern').append(...Object.keys(PATTERNS).map((name) => new Option(name)));
$('pattern').addEventListener('change', (e) => {
  if (!PATTERNS[e.target.value]) return;
  load(fromPattern(PATTERNS[e.target.value]));
  fit();
  // The gun needs room below and to the right for its gliders.
  if (e.target.value === 'Gosper glider gun') zoomAt(0, 0, 0.6);
  e.target.value = '';
  e.target.blur();
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', requestDraw);
addEventListener('resize', requestDraw);

const SHORTCUTS = { ' ': 'play', s: 'step', r: 'random', c: 'clear', m: 'move', f: 'fit' };
document.addEventListener('keydown', (e) => {
  const id = SHORTCUTS[e.key.toLowerCase()];
  // Space keeps its native meaning on a focused control; letters work everywhere but in the menu.
  if (!id || e.ctrlKey || e.metaKey || e.altKey || e.target.closest(e.key === ' ' ? 'button, select, input' : 'select')) return;
  e.preventDefault();
  $(id).click();
});

randomize();
