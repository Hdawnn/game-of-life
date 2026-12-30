import { cellCoordinates, formatCoordinate } from './coordinates.js';
import { listenToGestures } from './gestures.js';
import { boundsOf, randomWorld } from './life.js';
import { PATTERNS } from './patterns.js';
import { Player } from './player.js';
import { follow, survey } from './radar.js';
import { Renderer } from './renderer.js';
import { Simulation } from './simulation.js';
import { Pencil, Stamp } from './tools.js';
import { Viewport } from './viewport.js';
import { renderCensus, renderGallery, renderRadar } from './views.js';

/** Longest side of a random world, in cells: more than the screen shows, but still fluid. */
const RANDOM_SIZE = 400;

/** Most cells on each side of the screen when a random world appears, so that they are easy to see. */
const RANDOM_VIEW_SIZE = 200;

/** Time between two updates of the census or of the radar, in milliseconds. */
const CENSUS_INTERVAL = 250;

/** Time that each update may spend observing unnamed objects, in milliseconds: less while playing. */
const OBSERVATION_BUDGET = { playing: 6, paused: 40 };

const $ = (id) => document.getElementById(id);
const board = $('board');

const simulation = new Simulation();
const viewport = new Viewport();
const renderer = new Renderer({ cells: $('cells'), board, mark: $('mark') });
const player = new Player(tick, $('speed').valueAsNumber);
const pencil = new Pencil(simulation, viewport);
let stamp = null; // the pattern being placed, if any
let found = null; // the object the radar led to, framed until something else happens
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
  if (!radarIsOpen()) renderer.render(simulation, viewport, { preview: stamp?.preview, mark: found?.bounds });
  $('generation').textContent = simulation.generation.toLocaleString('en');
  $('population').textContent = simulation.world.size.toLocaleString('en');
  $('undo').disabled = !simulation.canUndo;
  showPosition();
}, requestAnimationFrame);

/** Lists what lives on the board. If there was too much to observe, another update will follow. */
function takeStock() {
  const budget = player.running ? OBSERVATION_BUDGET.playing : OBSERVATION_BUDGET.paused;
  const { kinds, isComplete } = survey(simulation.world, budget);
  if (!isComplete) requestLists();
  return kinds;
}

const showCensus = () => renderCensus($('census-list'), takeStock());

function showRadar() {
  const containers = { records: $('records'), kinds: $('kinds') };
  renderRadar(containers, takeStock(), openKind, { onOpen: openKindOnRadar, onGoTo: goTo });
}

const requestLists = coalesce(
  () => {
    if ($('census').open) showCensus();
    if (radarIsOpen()) showRadar();
  },
  (run) => setTimeout(run, CENSUS_INTERVAL),
);

function refresh() {
  requestRender();
  if ($('census').open || radarIsOpen()) requestLists();
}

function resize() {
  viewport.resize(board.clientWidth, board.clientHeight);
  refresh();
}

// Playback

let runIsUndoable = false; // undo rewinds a whole run, so only its first generation is recorded

function advance(options) {
  const hasChanged = simulation.advance(options);
  if (hasChanged && found) found = follow(simulation.world, found);
  refresh();
  return hasChanged;
}

function tick() {
  if (!advance({ undoable: runIsUndoable })) pause();
  runIsUndoable = false;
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
  found = null;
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
    advance({ undoable: true });
  },
  undo() {
    pause();
    found = null;
    simulation.undo();
    refresh();
  },
  random() {
    viewport.moveCloser(RANDOM_VIEW_SIZE);
    load(randomWorld(viewport.surroundings(RANDOM_SIZE)));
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
  radar: () => openRadar(!radarIsOpen()),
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

// The mouse opens the census by passing over it. A click, a tap or a key keeps it open.
let censusIsPinned = false;

function openCensus(open) {
  if (open) showCensus();
  $('census').open = open && !radarIsOpen();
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

// Radar

let openKind = null; // the name of the kind whose objects are listed, if any

function radarIsOpen() {
  return !$('radar-page').hidden;
}

/** Switches between the radar and the board. The game goes on behind the radar. */
function openRadar(open) {
  censusIsPinned = false;
  openCensus(false);
  if (stamp) stopPlacing();
  $('radar-page').hidden = !open;
  $('radar').ariaLabel = open ? 'Board' : 'Radar';
  document.body.classList.toggle('on-radar', open);
  if (open) showRadar();
  refresh();
}

function openKindOnRadar(name) {
  openKind = name;
  showRadar();
}

function goTo(object) {
  openRadar(false);
  found = object;
  viewport.fit(object.bounds);
  refresh();
}

// Board

listenToGestures(board, {
  isMoveMode,
  hover(x, y) {
    if (!stamp) return;
    stamp.drag(x, y);
    refresh();
  },
  press(x, y) {
    found = null;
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
  l: 'radar',
};
const PLACING_SHORTCUTS = { r: 'rotate', escape: 'cancel' };
const RADAR_SHORTCUTS = { escape: 'radar' };
const REPEATABLE = new Set(['step', 'undo']);

document.addEventListener('keydown', (event) => {
  // The gallery has its own controls, Escape included.
  const galleryIsOpen = $('gallery').matches(':popover-open');
  const pressed = event.key.toLowerCase();
  if (galleryIsOpen && pressed !== 'p') return;

  // Space must keep activating the focused button.
  if (pressed === ' ' && event.target.closest('button, summary')) return;

  const special = (stamp && PLACING_SHORTCUTS) || (radarIsOpen() && RADAR_SHORTCUTS) || {};
  const id = special[pressed] ?? SHORTCUTS[pressed];
  const withModifier = event.ctrlKey || event.metaKey || event.altKey;
  const isUndo = pressed === 'z' && (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey;
  if (!id || (withModifier && !isUndo) || !$(id).checkVisibility()) return;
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
