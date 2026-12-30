import { formatCoordinate, lineCoordinates, multiples, roundStep } from './coordinates.js';
import { coords } from './life.js';
import { TRAIL_LENGTH } from './simulation.js';

const TRAIL_OPACITY = 0.22;
const PREVIEW_OPACITY = 0.55;
const MIN_ZOOM_FOR_TRAIL = 1;
const MIN_ZOOM_FOR_GAPS = 5;
const MIN_ZOOM_FOR_GRID = 8;

/** Frames around located objects, in CSS pixels: visible even when the objects are tiny. */
const MIN_MARK_MARGIN = 5;

/** Numbered lines and their labels, in CSS pixels. */
const MIN_LINE_SPACING = 80;
const LABEL_SIZE = 10;
const LABEL_MARGIN = 4;
const LABEL_INDENT = 10; // on phones, the toolbar then covers labels entirely or not at all

/** Draws the world on a canvas, at the full resolution of the screen. */
export class Renderer {
  #canvas;
  #context;

  constructor(canvas) {
    this.#canvas = canvas;
    this.#context = canvas.getContext('2d');
  }

  /**
   * `preview` holds cells that are not in the world yet, drawn as translucent. `marks` holds
   * rectangles to frame.
   */
  render({ world, trail }, viewport, { preview = [], marks = [] }) {
    const frame = this.#startFrame(viewport);
    this.#drawLines(frame);
    this.#drawCells(frame, { world, trail, preview });
    this.#drawMarks(frame, marks);
    this.#drawLabels(frame);
  }

  /** Clears the canvas and works out what the other steps share. */
  #startFrame(viewport) {
    const canvas = this.#canvas;
    const scale = window.devicePixelRatio || 1;
    const width = Math.round(viewport.width * scale);
    const height = Math.round(viewport.height * scale);
    if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
    this.#context.clearRect(0, 0, width, height);

    const { zoom } = viewport;
    const styles = getComputedStyle(canvas);
    const [left, top] = viewport.toWorld(0, 0);
    const [right, bottom] = viewport.toWorld(viewport.width, viewport.height);
    const linesEvery = (step) => ({
      columns: multiples(step, left, right),
      rows: multiples(step, top, bottom),
    });
    return {
      width,
      height,
      scale,
      zoom,
      font: styles.fontFamily,
      color: (name) => styles.getPropertyValue(`--${name}`),
      // Edges are rounded to device pixels, which keeps cells sharp at any zoom.
      screenX: (x) => Math.round(width / 2 + (x - viewport.x) * zoom * scale),
      screenY: (y) => Math.round(height / 2 + (y - viewport.y) * zoom * scale),
      grid: zoom >= MIN_ZOOM_FOR_GRID ? linesEvery(1) : { columns: [], rows: [] },
      numbered: linesEvery(roundStep(MIN_LINE_SPACING / zoom)),
    };
  }

  #drawLines({ width, height, color, screenX, screenY, grid, numbered }) {
    const context = this.#context;
    const draw = ({ columns, rows }) => {
      for (const x of columns) context.fillRect(screenX(x), 0, 1, height);
      for (const y of rows) context.fillRect(0, screenY(y), width, 1);
    };
    // Numbered lines are painted over the grid, which makes them brighter.
    context.fillStyle = color('grid');
    draw(grid);
    draw(numbered);
    context.fillStyle = color('axis');
    draw({ columns: [0], rows: [0] });
  }

  #drawCells({ width, height, scale, zoom, color, screenX, screenY }, { world, trail, preview }) {
    const context = this.#context;
    const pixel = Math.max(1, Math.round(scale)); // the least a cell takes, to be visible from afar
    const gap = zoom >= MIN_ZOOM_FOR_GAPS ? pixel : 0;
    const draw = (cell) => {
      const [x, y] = coords(cell);
      const [left, right] = [screenX(x), screenX(x + 1)];
      const [top, bottom] = [screenY(y), screenY(y + 1)];
      if (right < 0 || bottom < 0 || left > width || top > height) return;
      const cellWidth = Math.max(pixel, right - left - gap);
      const cellHeight = Math.max(pixel, bottom - top - gap);
      context.fillRect(left + gap, top + gap, cellWidth, cellHeight);
    };

    context.fillStyle = color('cell');
    if (zoom >= MIN_ZOOM_FOR_TRAIL) {
      for (const [cell, age] of trail) {
        context.globalAlpha = TRAIL_OPACITY * (1 - age / TRAIL_LENGTH);
        draw(cell);
      }
    }
    context.globalAlpha = 1;
    for (const cell of world) draw(cell);
    context.globalAlpha = PREVIEW_OPACITY;
    for (const cell of preview) draw(cell);
    context.globalAlpha = 1;
  }

  #drawMarks({ scale, zoom, color, screenX, screenY }, marks) {
    const context = this.#context;
    const margin = Math.round(Math.max(MIN_MARK_MARGIN, zoom / 2) * scale);
    context.strokeStyle = color('mark');
    context.lineWidth = Math.max(1, Math.round(scale));
    for (const { left, top, width, height } of marks) {
      const [x, y] = [screenX(left) - margin, screenY(top) - margin];
      context.strokeRect(x, y, screenX(left + width) + margin - x, screenY(top + height) + margin - y);
    }
  }

  /** Numbers the lines along the top and left edges. */
  #drawLabels({ scale, font, color, screenX, screenY, numbered }) {
    const context = this.#context;
    const size = LABEL_SIZE * scale;
    const margin = LABEL_MARGIN * scale;
    context.font = `${size}px ${font}`;
    // The background keeps labels readable over live cells.
    const draw = (n, x, y) => {
      const text = formatCoordinate(n);
      const width = context.measureText(text).width + margin;
      context.fillStyle = color('background');
      context.fillRect(x - margin / 2, y - size, width, size + margin / 2);
      context.fillStyle = color('muted');
      context.fillText(text, x, y);
    };

    for (const x of numbered.columns) {
      const [n] = lineCoordinates([x, 0]);
      draw(n, screenX(x) + margin, size + margin / 2);
    }
    for (const y of numbered.rows) {
      const [, n] = lineCoordinates([0, y]);
      const baseline = screenY(y) - margin;
      const isBelowTopLabels = baseline > 2 * (size + margin);
      if (isBelowTopLabels) draw(n, LABEL_INDENT * scale, baseline);
    }
  }
}
