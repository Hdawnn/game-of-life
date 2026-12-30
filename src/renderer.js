import { coords } from './life.js';
import { TRAIL_LENGTH } from './simulation.js';

const TRAIL_OPACITY = 0.28;
const PREVIEW_OPACITY = 0.55;
const MIN_ZOOM_FOR_GRID = 8;
const MIN_ZOOM_FOR_GAPS = 5;

/** Draws the world on a canvas, at the full resolution of the screen. */
export class Renderer {
  #canvas;
  #context;

  constructor(canvas) {
    this.#canvas = canvas;
    this.#context = canvas.getContext('2d');
  }

  /** `preview` holds cells that are not in the world yet, drawn as translucent. */
  render({ world, trail }, viewport, preview = []) {
    const canvas = this.#canvas;
    const context = this.#context;
    const scale = window.devicePixelRatio || 1;
    const colors = getComputedStyle(canvas);

    const width = Math.round(viewport.width * scale);
    const height = Math.round(viewport.height * scale);
    if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
    context.clearRect(0, 0, width, height);

    // Edges are rounded to device pixels, which keeps cells sharp at any zoom.
    const size = viewport.zoom * scale;
    const screenX = (x) => Math.round(width / 2 + (x - viewport.x) * size);
    const screenY = (y) => Math.round(height / 2 + (y - viewport.y) * size);

    if (viewport.zoom >= MIN_ZOOM_FOR_GRID) {
      const area = viewport.visibleArea();
      context.fillStyle = colors.getPropertyValue('--grid');
      for (let i = 0; i <= area.width + 1; i++) context.fillRect(screenX(area.left + i), 0, 1, height);
      for (let i = 0; i <= area.height + 1; i++) context.fillRect(0, screenY(area.top + i), width, 1);
    }

    const gap = viewport.zoom >= MIN_ZOOM_FOR_GAPS ? Math.max(1, Math.round(scale)) : 0;
    const drawCell = (cell) => {
      const [x, y] = coords(cell);
      const [left, right] = [screenX(x), screenX(x + 1)];
      const [top, bottom] = [screenY(y), screenY(y + 1)];
      if (right < 0 || bottom < 0 || left > width || top > height) return;
      context.fillRect(left + gap, top + gap, right - left - gap, bottom - top - gap);
    };

    context.fillStyle = colors.getPropertyValue('--cell');
    for (const [cell, age] of trail) {
      context.globalAlpha = TRAIL_OPACITY * (1 - age / TRAIL_LENGTH);
      drawCell(cell);
    }
    context.globalAlpha = 1;
    for (const cell of world) drawCell(cell);
    context.globalAlpha = PREVIEW_OPACITY;
    for (const cell of preview) drawCell(cell);
    context.globalAlpha = 1;
  }
}
