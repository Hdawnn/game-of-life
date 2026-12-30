import { key, rotate, translate } from './life.js';
import { line } from './line.js';

/** Draws cells, or erases them when the stroke starts on a live one. */
export class Pencil {
  #simulation;
  #viewport;
  #stroke = null;

  constructor(simulation, viewport) {
    this.#simulation = simulation;
    this.#viewport = viewport;
  }

  press(x, y) {
    this.#simulation.checkpoint();
    const cell = this.#viewport.cellAt(x, y);
    this.#stroke = { from: cell, alive: !this.#simulation.world.has(key(...cell)) };
    this.drag(x, y);
  }

  drag(x, y) {
    if (!this.#stroke) return;
    const cell = this.#viewport.cellAt(x, y);
    const cells = line(this.#stroke.from, cell).map((point) => key(...point));
    this.#simulation.paint(cells, this.#stroke.alive);
    this.#stroke.from = cell;
  }

  release() {
    this.#stroke = null;
  }

  cancel() {
    if (this.#stroke) this.#simulation.undo();
    this.#stroke = null;
  }
}

/** Holds a pattern over the board, from the centre of the screen, and adds it to the world on release. */
export class Stamp {
  #simulation;
  #viewport;
  #cells;
  #position;

  constructor(simulation, viewport, cells) {
    this.#simulation = simulation;
    this.#viewport = viewport;
    this.#cells = cells;
    this.#position = [Math.floor(viewport.x), Math.floor(viewport.y)];
  }

  /** The cells that a release would bring to life. */
  get preview() {
    return translate(this.#cells, ...this.#position);
  }

  rotate() {
    this.#cells = rotate(this.#cells);
  }

  press(x, y) {
    this.drag(x, y);
  }

  drag(x, y) {
    this.#position = this.#viewport.cellAt(x, y);
  }

  release() {
    this.#simulation.checkpoint();
    this.#simulation.paint(this.preview, true);
  }

  /** The pattern stays in hand. */
  cancel() {}
}
