import { sameCells, step } from './life.js';

const HISTORY_LIMIT = 50;

/** How many generations dead cells leave a mark for. */
export const TRAIL_LENGTH = 8;

/** The state of the game: the world, how it got there, and how to go back. */
export class Simulation {
  world = new Set();
  /** The cells that died in each of the last generations, latest first. Some may live again. */
  trail = [];
  generation = 0;
  #history = [];

  get canUndo() {
    return this.#history.length > 0;
  }

  /** Remembers the present for `undo`. Later edits apply to a copy, so snapshots never change. */
  checkpoint() {
    this.#history.push({ world: this.world, generation: this.generation });
    if (this.#history.length > HISTORY_LIMIT) this.#history.shift();
    this.world = new Set(this.world);
  }

  undo() {
    const snapshot = this.#history.pop();
    if (!snapshot) return;
    Object.assign(this, snapshot, { trail: [] });
  }

  /** Starts over from the given world. */
  load(world) {
    if (this.generation > 0 || !sameCells(world, this.world)) this.checkpoint();
    this.world = new Set(world);
    this.trail = [];
    this.generation = 0;
  }

  /** Brings cells to life, or kills them. Call `checkpoint` first to make the edit undoable. */
  paint(cells, alive) {
    const painted = new Set(cells);
    for (const cell of painted) {
      if (alive) this.world.add(cell);
      else this.world.delete(cell);
    }
    this.trail = this.trail.map((dead) => dead.filter((cell) => !painted.has(cell)));
  }

  /** Moves one generation forward. Returns `false`, changing nothing, if the world is stable. */
  advance({ undoable = false } = {}) {
    const next = step(this.world);
    const dead = [...this.world].filter((cell) => !next.has(cell));
    if (!dead.length && next.size === this.world.size) return false;
    if (undoable) this.checkpoint();
    this.trail = [dead, ...this.trail].slice(0, TRAIL_LENGTH);
    this.world = next;
    this.generation++;
    return true;
  }
}
