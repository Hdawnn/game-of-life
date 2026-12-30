import { takeCensus } from './census.js';
import { listenToGestures } from './gestures.js';
import { boundsOf, key, randomWorld } from './life.js';
import { line } from './line.js';
import { Player } from './player.js';
import { Renderer } from './renderer.js';
import { Simulation } from './simulation.js';
import { Viewport } from './viewport.js';
import { renderCensus, renderGallery } from './views.js';

/** Largest side of a random world, so that it still runs at full speed. */
const MAX_RANDOM_SIZE = 200;
const CENSUS_INTERVAL = 250;

const $ = (id) => document.getElementById(id);
const board = $('board');

const simulation = new Simulation();
const viewport = new Viewport();
const renderer = new Renderer(board);
const player = new Player(tick, $('speed').valueAsNumber);

// Display

/** Wraps a function so that any number of calls before it is due result in a single one. */
function coalesce(callback, schedule) {
  let pending = false;
  return () => {
    if (pending) return;
    pending = true;
    schedule(() => {
      pending = false;
      callback();
    });
  };
}

const requestRender = coalesce(() => {
  renderer.render(simulation, viewport);
  $('generation').textContent = simulation.generation.toLocaleString('en');
  $('population').textContent = simulation.world.size.toLocaleString('en');
  $('undo').disabled = !simulation.canUndo;
}, requestAnimationFrame);

const showCensus = () => renderCensus($('census-list'), takeCensus(simulation.world));
const requestCensus = coalesce(showCensus, (run) => setTimeout(run, CENSUS_INTERVAL));

function refresh() {
  requestRender();
  if ($('census').open) requestCensus();
}

function resize() {
  viewport.resize(board.clientWidth, board.clientHeight);
  refresh();
}

// Playback

let runIsUndoable = false; // undo rewinds a whole run, so only its first generation is recorded

function tick() {
  if (!simulation.advance({ undoable: runIsUndoable })) pause();
  runIsUndoable = false;
  refresh();
}

function play() {
  runIsUndoable = true;
  player.start();
  updatePlayButton();
}

function pause() {
  player.stop();
  updatePlayButton();
}

function updatePlayButton() {
  $('play').ariaLabel = player.running ? 'Pause' : 'Play';
}

function load(world) {
  pause();
  simulation.load(world);
  refresh();
}

function fit() {
  viewport.fit(boundsOf(simulation.world));
  refresh();
}

// Toolbar

const actions = {
  play: () => (player.running ? pause() : play()),
  step() {
    pause();
    simulation.advance({ undoable: true });
    refresh();
  },
  undo() {
    pause();
    simulation.undo();
    refresh();
  },
  random: () => load(randomWorld(viewport.visibleArea(MAX_RANDOM_SIZE))),
  clear: () => load(new Set()),
  move() {
    const on = board.classList.toggle('moving');
    $('move').ariaPressed = on;
  },
  fit,
};

for (const [id, action] of Object.entries(actions)) $(id).addEventListener('click', action);

$('speed').addEventListener('input', (event) => {
  player.speed = event.target.valueAsNumber;
});

renderGallery($('gallery-list'), (pattern) => {
  $('gallery').hidePopover();
  load(pattern.cells);
  fit();
});

$('census').addEventListener('toggle', (event) => {
  if (event.target.open) showCensus();
});

// Drawing and moving around

let stroke = null;

function draw(x, y) {
  const cell = viewport.cellAt(x, y);
  const cells = line(stroke.from ?? cell, cell).map(([cx, cy]) => key(cx, cy));
  simulation.paint(cells, stroke.alive);
  stroke.from = cell;
  refresh();
}

listenToGestures(board, {
  isMoveMode: () => board.classList.contains('moving'),
  strokeStart(x, y) {
    simulation.checkpoint();
    stroke = { alive: !simulation.world.has(key(...viewport.cellAt(x, y))), from: null };
    draw(x, y);
  },
  strokeMove: draw,
  strokeCancel() {
    simulation.undo();
    refresh();
  },
  pan(dx, dy) {
    viewport.pan(dx, dy);
    refresh();
  },
  zoom(x, y, factor) {
    viewport.zoomAt(x, y, factor);
    refresh();
  },
});

// Keyboard

const SHORTCUTS = {
  ' ': 'play',
  s: 'step',
  z: 'undo',
  r: 'random',
  c: 'clear',
  p: 'patterns',
  m: 'move',
  f: 'fit',
};
const REPEATABLE = new Set(['step', 'undo']);

document.addEventListener('keydown', (event) => {
  const pressed = event.key.toLowerCase();
  const id = SHORTCUTS[pressed];
  const withModifier = event.ctrlKey || event.metaKey || event.altKey;
  const isUndo = pressed === 'z' && (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey;
  if (!id || (withModifier && !isUndo)) return;
  // Space must keep activating the focused button, and the gallery has its own controls.
  if (pressed === ' ' && event.target.closest('button, summary')) return;
  if ($('gallery').matches(':popover-open') && id !== 'patterns') return;
  event.preventDefault();
  if (!event.repeat || REPEATABLE.has(id)) $(id).click();
});

// Clicking a control must not focus it, or Space would trigger it again instead of playing.
document.addEventListener('mousedown', (event) => {
  if (event.target.closest('button, summary')) event.preventDefault();
});

// Start

new ResizeObserver(resize).observe(board);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', refresh);

resize();
simulation.world = randomWorld(viewport.visibleArea(MAX_RANDOM_SIZE));
