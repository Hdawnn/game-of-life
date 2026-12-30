import { sameCells, step } from './life.js';

const HISTORY_LIMIT = 50;

/** How many generations a dead cell leaves a mark for. */
export const TRAIL_LENGTH = 8;

/** The state of the game: the world, how it got there, and how to go back. */
export class Simulation {
  world = new Set();
  /** Recently dead cells, with the number of generations since their death. */
  trail = new Map();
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
    Object.assign(this, snapshot, { trail: new Map() });
  }

  /** Starts over from the given world. */
  load(world) {
    if (this.generation > 0 || !sameCells(world, this.world)) this.checkpoint();
    this.world = new Set(world);
    this.trail = new Map();
    this.generation = 0;
  }

  /** Brings cells to life, or kills them. Call `checkpoint` first to make the edit undoable. */
  paint(cells, alive) {
    for (const cell of cells) {
      if (alive) this.world.add(cell);
      else this.world.delete(cell);
      this.trail.delete(cell);
    }
  }

  /** Moves one generation forward. Returns `false`, changing nothing, if the world is stable. */
  advance({ undoable = false } = {}) {
    const next = step(this.world);
    if (sameCells(this.world, next)) return false;
    if (undoable) this.checkpoint();
    this.#fade(next);
    this.world = next;
    this.generation++;
    return true;
  }

  #fade(next) {
    for (const [cell, age] of this.trail) {
      if (next.has(cell) || age + 1 >= TRAIL_LENGTH) this.trail.delete(cell);
      else this.trail.set(cell, age + 1);
    }
    for (const cell of this.world) if (!next.has(cell)) this.trail.set(cell, 0);
  }
}
