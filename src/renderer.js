import { formatCoordinate, lineCoordinates, multiples, roundStep } from './coordinates.js';
import { coords } from './life.js';
import { TRAIL_LENGTH } from './simulation.js';

const TRAIL_OPACITY = 0.22;
const PREVIEW_OPACITY = 0.55;
const MIN_ZOOM_FOR_TRAIL = 1;
const MIN_ZOOM_FOR_GAPS = 5;
const MIN_ZOOM_FOR_GRID = 8;

/** Space between an object and its frame, in CSS pixels: from afar, the frame is what shows. */
const MIN_MARK_MARGIN = 5;

/** Numbered lines and their labels, in CSS pixels. */
const MIN_LINE_SPACING = 80;
const LABEL_SIZE = 10;
const LABEL_MARGIN = 4;
const LABEL_INDENT = 10; // on phones, the toolbar then covers labels entirely or not at all

/** Keeps cells from starting before the line that separates them, where rounding is a close call. */
const NUDGE = 0.01;

/**
 * Shows the world. Only a few cells change at each generation, but they can be anywhere on the
 * screen, so speed comes from splitting the work:
 * - `cells` is a small image with one pixel per cell, which the browser enlarges;
 * - `board` holds lines and labels, only drawn again when the view moves;
 * - `mark` is the frame around an object.
 */
export class Renderer {
  #cells;
  #board;
  #mark;
  #image = null;
  #lastView = '';

  constructor({ cells, board, mark }) {
    this.#cells = cells.getContext('2d');
    this.#board = board.getContext('2d');
    this.#mark = mark;
  }

  /**
   * `preview` holds cells that are not in the world yet, drawn as translucent. `mark` is the
   * rectangle to frame, if any.
   */
  render({ world, trail }, viewport, { preview = [], mark }) {
    const frame = this.#createFrame(viewport);
    const layers = [
      { cells: preview, opacity: PREVIEW_OPACITY },
      { cells: world, opacity: 1 },
    ];
    if (viewport.zoom >= MIN_ZOOM_FOR_TRAIL) {
      // The latest deaths are drawn over the others.
      const opacity = (age) => TRAIL_OPACITY * (1 - age / TRAIL_LENGTH);
      layers.unshift(...trail.map((cells, age) => ({ cells, opacity: opacity(age) })).reverse());
    }
    this.#drawCells(frame, layers);
    this.#showMark(frame, mark);

    const view = [viewport.x, viewport.y, viewport.zoom, frame.width, frame.height, frame.scale].join();
    if (view === this.#lastView) return;
    this.#lastView = view;
    const numbered = frame.linesEvery(roundStep(MIN_LINE_SPACING / viewport.zoom));
    this.#drawLines(frame, numbered);
    this.#drawLabels(frame, numbered);
  }

  /** Works out what the other steps share. */
  #createFrame(viewport) {
    const { zoom } = viewport;
    const scale = window.devicePixelRatio || 1;
    const styles = getComputedStyle(this.#board.canvas);
    const [left, top] = viewport.toWorld(0, 0);
    const [right, bottom] = viewport.toWorld(viewport.width, viewport.height);
    return {
      width: Math.round(viewport.width * scale),
      height: Math.round(viewport.height * scale),
      scale,
      zoom,
      area: viewport.visibleArea(),
      left,
      top,
      font: styles.fontFamily,
      color: (name) => styles.getPropertyValue(`--${name}`),
      // Edges are rounded to device pixels, which keeps cells sharp at any zoom.
      screenX: (x) => Math.round((x - left) * zoom * scale),
      screenY: (y) => Math.round((y - top) * zoom * scale),
      linesEvery: (step) => ({
        columns: multiples(step, left, right),
        rows: multiples(step, top, bottom),
      }),
    };
  }

  /** Draws layers of cells, each over the previous ones. */
  #drawCells({ scale, zoom, area, left, top, color }, layers) {
    // From afar, a pixel holds several cells: it is lit if any of them is alive.
    const unit = Math.max(1, 1 / zoom);
    const [originX, originY] = unit > 1 ? [left, top] : [area.left, area.top];
    const width = Math.ceil(area.width / unit);
    const height = Math.ceil(area.height / unit);

    const context = this.#cells;
    const { canvas } = context;
    if (this.#image?.width !== width || this.#image.height !== height) {
      Object.assign(canvas, { width, height });
      this.#image = context.createImageData(width, height);
    }
    context.fillStyle = color('cell');
    const [red, green, blue] = context.fillStyle.match(/[\da-f]{2}/g).map((hex) => Number.parseInt(hex, 16));
    const pixels = new Uint32Array(this.#image.data.buffer).fill(0);
    for (const { cells, opacity } of layers) {
      const pixel = (Math.round(opacity * 255) << 24) | (blue << 16) | (green << 8) | red;
      for (const cell of cells) {
        const [x, y] = coords(cell);
        const column = Math.floor((x - originX) / unit);
        const row = Math.floor((y - originY) / unit);
        if (column >= 0 && column < width && row >= 0 && row < height) pixels[row * width + column] = pixel;
      }
    }
    context.putImageData(this.#image, 0, 0);

    const offset = (origin, edge) => (origin - edge) * zoom + NUDGE / scale;
    canvas.style.transform = `translate(${offset(originX, left)}px, ${offset(originY, top)}px) scale(${unit * zoom})`;
  }

  /** Draws the grid. It lies over the cells and separates them; being translucent, it leaves them white. */
  #drawLines({ width, height, scale, zoom, color, screenX, screenY, linesEvery }, numbered) {
    const context = this.#board;
    Object.assign(context.canvas, { width, height }); // clears it too
    const draw = ({ columns, rows }, thickness = 1) => {
      for (const x of columns) context.fillRect(screenX(x), 0, thickness, height);
      for (const y of rows) context.fillRect(0, screenY(y), width, thickness);
    };
    const everyCell = zoom >= MIN_ZOOM_FOR_GAPS ? linesEvery(1) : { columns: [], rows: [] };
    context.fillStyle = color('background');
    draw(everyCell, Math.max(1, Math.round(scale)));
    // Numbered lines are painted over the grid, which makes them brighter.
    context.fillStyle = color('grid');
    if (zoom >= MIN_ZOOM_FOR_GRID) draw(everyCell);
    draw(numbered);
    context.fillStyle = color('axis');
    draw({ columns: [0], rows: [0] });
  }

  #showMark({ scale, zoom, screenX, screenY }, mark) {
    this.#mark.hidden = !mark;
    if (!mark) return;
    const margin = Math.max(MIN_MARK_MARGIN, zoom / 2);
    const [x, y] = [screenX(mark.left) / scale - margin, screenY(mark.top) / scale - margin];
    const right = screenX(mark.left + mark.width) / scale + margin;
    const bottom = screenY(mark.top + mark.height) / scale + margin;
    Object.assign(this.#mark.style, {
      width: `${right - x}px`,
      height: `${bottom - y}px`,
      transform: `translate(${x}px, ${y}px)`,
    });
  }

  /** Numbers the lines along the top and left edges. */
  #drawLabels({ scale, font, color, screenX, screenY }, numbered) {
    const context = this.#board;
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
