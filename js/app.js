import { createGrid, index, population, randomize, sameCells, stamp, step } from './life.js';
import { PATTERNS } from './patterns.js';

const CELL = 12;
const WIDTH = 64;
const HEIGHT = 40;

const $ = (id) => document.getElementById(id);
const canvas = $('board');
const ctx = canvas.getContext('2d');
canvas.width = WIDTH * CELL;
canvas.height = HEIGHT * CELL;

let grid = randomize(createGrid(WIDTH, HEIGHT));
let generation = 0;
let timer = null;
let paint = null; // value being drawn while the pointer is down

function draw() {
  const style = getComputedStyle(canvas);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = style.getPropertyValue('--cell');
  grid.cells.forEach((alive, i) => {
    if (alive) ctx.fillRect((i % WIDTH) * CELL + 1, Math.floor(i / WIDTH) * CELL + 1, CELL - 2, CELL - 2);
  });
  $('generation').textContent = generation;
  $('population').textContent = population(grid);
}

function advance() {
  const next = step(grid);
  if (sameCells(grid, next)) return setRunning(false); // stable or empty: nothing left to show
  grid = next;
  generation++;
  draw();
}

function setRunning(running) {
  clearInterval(timer);
  timer = running ? setInterval(advance, 1000 / Number($('speed').value)) : null;
  $('play').textContent = running ? 'Pause' : 'Play';
}

function reset(apply) {
  setRunning(false);
  apply(grid);
  generation = 0;
  draw();
}

function cellAt(event) {
  const box = canvas.getBoundingClientRect();
  const x = Math.floor(((event.clientX - box.left) / box.width) * WIDTH);
  const y = Math.floor(((event.clientY - box.top) / box.height) * HEIGHT);
  return x >= 0 && x < WIDTH && y >= 0 && y < HEIGHT ? index(grid, x, y) : null;
}

function paintAt(event) {
  const i = cellAt(event);
  if (i === null || paint === null) return;
  grid.cells[i] = paint;
  draw();
}

canvas.addEventListener('pointerdown', (e) => {
  const i = cellAt(e);
  if (i === null) return;
  canvas.setPointerCapture(e.pointerId);
  paint = grid.cells[i] ? 0 : 1;
  paintAt(e);
});
canvas.addEventListener('pointermove', paintAt);
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => (paint = null));

$('play').addEventListener('click', () => setRunning(!timer));
$('step').addEventListener('click', () => { setRunning(false); advance(); });
$('random').addEventListener('click', () => reset(randomize));
$('clear').addEventListener('click', () => reset((g) => g.cells.fill(0)));
$('speed').addEventListener('input', () => timer && setRunning(true));
$('pattern').append(...Object.keys(PATTERNS).map((name) => new Option(name)));
$('pattern').addEventListener('change', (e) => {
  if (PATTERNS[e.target.value]) reset((g) => stamp(g, PATTERNS[e.target.value]));
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', draw);

draw();

// Keyboard shortcuts: Space plays or pauses, S steps, R randomizes, C clears.
const SHORTCUTS = { ' ': 'play', s: 'step', r: 'random', c: 'clear' };
document.addEventListener('keydown', (e) => {
  const id = SHORTCUTS[e.key.toLowerCase()];
  if (!id || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('button, select, input')) return;
  e.preventDefault();
  $(id).click();
});
