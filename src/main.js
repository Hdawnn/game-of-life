import { cellCoordinates, formatCoordinate } from './coordinates.js';
import { listenToGestures } from './gestures.js';
import { boundsOf, randomWorld } from './life.js';
import { PATTERNS } from './patterns.js';
import { Player } from './player.js';
import { Radar } from './radar.js';
import { Renderer } from './renderer.js';
import { Simulation } from './simulation.js';
import { Pencil, Stamp } from './tools.js';
import { Viewport } from './viewport.js';
import { renderCensus, renderGallery } from './views.js';

/** Largest side of a random world, in cells, so that it still runs at full speed. */
const MAX_RANDOM_SIZE = 200;
const CENSUS_INTERVAL = 250;

const $ = (id) => document.getElementById(id);
const board = $('board');

const simulation = new Simulation();
const viewport = new Viewport();
const renderer = new Renderer(board);
const player = new Player(tick, $('speed').valueAsNumber);
const pencil = new Pencil(simulation, viewport);
const radar = new Radar();
let stamp = null; // the pattern being placed, if any
let pointer = null; // where the mouse or finger is on the board, if it is there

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

function showPosition() {
  $('position').hidden = !pointer;
  if (!pointer) return;
  const [x, y] = cellCoordinates(viewport.cellAt(...pointer));
  $('position-x').textContent = formatCoordinate(x);
  $('position-y').textContent = formatCoordinate(y);
}

const requestRender = coalesce(() => {
  if (radar.target && radar.isFast) radar.scan(simulation.world);
  const marks = radar.places.map(({ bounds }) => bounds);
  renderer.render(simulation, viewport, { preview: stamp?.preview, marks });
  $('generation').textContent = simulation.generation.toLocaleString('en');
  $('population').textContent = simulation.world.size.toLocaleString('en');
  $('undo').disabled = !simulation.canUndo;
  showPosition();
}, requestAnimationFrame);

function showCensus() {
  radar.scan(simulation.world);
  renderCensus($('census-list'), radar, { onLocate: locate, onGoTo: goTo });
  if (radar.target) requestRender();
}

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

// Tools

const isMoveMode = () => board.classList.contains('moving');

function setMoveMode(on) {
  board.classList.toggle('moving', on);
  $('move').ariaLabel = on ? 'Draw mode' : 'Move mode';
}

function startPlacing({ name, cells }) {
  setMoveMode(false);
  viewport.makeRoomFor(boundsOf(cells));
  stamp = new Stamp(simulation, viewport, cells);
  $('placement-name').textContent = name;
  $('placement').hidden = false;
  refresh();
}

function stopPlacing() {
  stamp = null;
  $('placement').hidden = true;
  refresh();
}

function place() {
  stamp.release();
  stopPlacing();
}

// Controls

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
  random() {
    viewport.moveCloser(MAX_RANDOM_SIZE);
    load(randomWorld(viewport.visibleArea()));
  },
  clear: () => load(new Set()),
  move: () => setMoveMode(!isMoveMode()),
  fit,
  rotate() {
    stamp.rotate();
    refresh();
  },
  place,
  cancel: stopPlacing,
};

for (const [id, action] of Object.entries(actions)) $(id).addEventListener('click', action);

$('speed').addEventListener('input', (event) => {
  player.speed = event.target.valueAsNumber;
});

renderGallery($('gallery-list'), (pattern) => {
  const withKeyboard = $('gallery').contains(document.activeElement);
  $('gallery').hidePopover();
  startPlacing(pattern);
  if (withKeyboard) $('place').focus();
});

// Census

// The mouse opens the census by passing over it. A click, a tap or a key keeps it open.
let censusIsPinned = false;

function openCensus(open) {
  if (open) showCensus();
  else locate(null);
  $('census').open = open;
}

/** Shows where the objects of a kind are, in the list and on the board; `null` lists every kind. */
function locate(name) {
  if (name) censusIsPinned = true;
  radar.target = name;
  $('census-list').scrollTop = 0;
  showCensus();
  requestRender();
}

/** Moves the view to an object, between the census and the controls. */
function goTo(bounds) {
  const { bottom } = $('census').getBoundingClientRect();
  const { top } = document.querySelector('.dock').getBoundingClientRect();
  viewport.goTo(bounds, bottom, top);
  refresh();
}

$('census').addEventListener('pointerenter', (event) => {
  if (event.pointerType === 'mouse') openCensus(true);
});
$('census').addEventListener('pointerleave', (event) => {
  if (event.pointerType === 'mouse') openCensus(censusIsPinned);
});
$('census-summary').addEventListener('click', (event) => {
  event.preventDefault();
  censusIsPinned = !censusIsPinned;
  openCensus(censusIsPinned);
});

// Board

listenToGestures(board, {
  isMoveMode,
  hover(x, y) {
    if (!stamp) return;
    stamp.drag(x, y);
    refresh();
  },
  press(x, y) {
    (stamp ?? pencil).press(x, y);
    refresh();
  },
  drag(x, y) {
    (stamp ?? pencil).drag(x, y);
    refresh();
  },
  release() {
    if (stamp) place();
    else pencil.release();
  },
  cancel() {
    (stamp ?? pencil).cancel();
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

function trackPointer(event) {
  if (!event.isPrimary) return;
  pointer = event.type === 'pointerleave' ? null : [event.offsetX, event.offsetY];
  showPosition();
}

for (const type of ['pointerdown', 'pointermove', 'pointerleave']) board.addEventListener(type, trackPointer);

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
const PLACING_SHORTCUTS = { r: 'rotate', escape: 'cancel' };
const REPEATABLE = new Set(['step', 'undo']);

document.addEventListener('keydown', (event) => {
  // The gallery has its own controls, Escape included.
  const galleryIsOpen = $('gallery').matches(':popover-open');
  const pressed = event.key.toLowerCase();
  if (galleryIsOpen && pressed !== 'p') return;

  // Space must keep activating the focused button.
  if (pressed === ' ' && event.target.closest('button, summary')) return;

  const id = (stamp && PLACING_SHORTCUTS[pressed]) ?? SHORTCUTS[pressed];
  const withModifier = event.ctrlKey || event.metaKey || event.altKey;
  const isUndo = pressed === 'z' && (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey;
  if (!id || (withModifier && !isUndo)) return;
  event.preventDefault();
  if (!event.repeat || REPEATABLE.has(id)) $(id).click();
});

// Clicking a control must not focus it, or Space would trigger it again instead of playing.
document.addEventListener('mousedown', (event) => {
  if (event.target.closest('button, summary')) event.preventDefault();
});

// Start

new ResizeObserver(resize).observe(board);

resize();
simulation.world = new Set(PATTERNS.find(({ name }) => name === 'Gosper glider gun').cells);
fit();
