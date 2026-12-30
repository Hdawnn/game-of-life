const MIN_ZOOM = 0.1;
const MAX_ZOOM = 48;
const DEFAULT_ZOOM = 14;

/** From this zoom on, single cells are easy to tell apart. */
const CLOSE_ZOOM = 8;

/** How far from the origin the view can go, so that everything on screen can be a cell. */
const MAX_DISTANCE = 33_000_000;

/** Share of the screen that `fit` fills, leaving room for the controls and for growth. */
const FIT_RATIO = 0.75;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/** The part of the plane on screen: a centre in world units and a zoom in pixels per cell. */
export class Viewport {
  x = 0;
  y = 0;
  zoom = DEFAULT_ZOOM;
  width = 0;
  height = 0;

  resize(width, height) {
    this.width = width;
    this.height = height;
  }

  toWorld(px, py) {
    return [this.x + (px - this.width / 2) / this.zoom, this.y + (py - this.height / 2) / this.zoom];
  }

  #centreOn(x, y) {
    this.x = clamp(x, -MAX_DISTANCE, MAX_DISTANCE);
    this.y = clamp(y, -MAX_DISTANCE, MAX_DISTANCE);
  }

  cellAt(px, py) {
    return this.toWorld(px, py).map(Math.floor);
  }

  pan(dx, dy) {
    this.#centreOn(this.x - dx / this.zoom, this.y - dy / this.zoom);
  }

  /** Zooms while keeping the world point under (px, py) in place. */
  zoomAt(px, py, factor) {
    const [x, y] = this.toWorld(px, py);
    this.zoom = clamp(this.zoom * factor, MIN_ZOOM, MAX_ZOOM);
    this.#centreOn(x - (px - this.width / 2) / this.zoom, y - (py - this.height / 2) / this.zoom);
  }

  /** Centres a rectangle, zooming out if needed; without one, returns to the origin. */
  fit(bounds) {
    const { left, top, width, height } = bounds ?? { left: 0, top: 0, width: 0, height: 0 };
    this.#centreOn(left + width / 2, top + height / 2);
    this.zoom = DEFAULT_ZOOM;
    this.makeRoomFor({ width, height });
  }

  /** Brings a rectangle into a band of the screen, close enough to tell its cells apart. */
  goTo({ left, top, width, height }, bandTop, bandBottom) {
    const largest = FIT_RATIO * Math.min(this.width / width, (bandBottom - bandTop) / height);
    this.zoom = clamp(Math.max(this.zoom, DEFAULT_ZOOM), MIN_ZOOM, Math.max(MIN_ZOOM, largest));
    const shift = (bandTop + bandBottom - this.height) / 2;
    this.#centreOn(left + width / 2, top + height / 2 - shift / this.zoom);
  }

  /** Zooms out, only if needed, until something of the given size fits on screen. */
  makeRoomFor({ width, height }) {
    const largest = FIT_RATIO * Math.min(this.width / width, this.height / height);
    this.zoom = clamp(this.zoom, MIN_ZOOM, Math.max(MIN_ZOOM, largest));
  }

  /** Zooms in, only if needed, until cells are easy to see and at most `maxCells` fit on each side. */
  moveCloser(maxCells) {
    const farthest = Math.max(CLOSE_ZOOM, this.width / maxCells, this.height / maxCells);
    this.zoom = clamp(farthest, this.zoom, MAX_ZOOM);
  }

  /** The cells on screen, those cut by its edges included. */
  visibleArea() {
    const [left, top] = this.cellAt(0, 0);
    const [right, bottom] = this.toWorld(this.width, this.height).map(Math.ceil);
    return { left, top, width: right - left, height: bottom - top };
  }
}
