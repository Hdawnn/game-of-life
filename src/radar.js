import { takeCensus } from './census.js';
import { boundsOf } from './life.js';

const UNIDENTIFIED = 'Unidentified';

/** A scan this short, in milliseconds, can be repeated on every frame. */
const FRAME_BUDGET = 8;

/** Follows what lives in a world: which kinds of objects, how many, and where those of one kind are. */
export class Radar {
  /** The kinds found by the last scan, with their objects. Unidentified objects have no pattern. */
  kinds = [];
  /** The objects of the kind being located, from left to right: their bounds and central cell. */
  places = [];
  /** Whether scans are quick enough to follow every frame. */
  isFast = true;
  #target = null;

  /** The name of the kind being located, if any. */
  get target() {
    return this.#target;
  }

  set target(name) {
    this.#target = name;
    this.#locate();
  }

  scan(world) {
    const start = performance.now();
    const { found, unknown } = takeCensus(world);
    this.kinds = found.map(({ pattern, objects }) => ({ name: pattern.name, pattern, objects }));
    if (unknown.length) this.kinds.push({ name: UNIDENTIFIED, objects: unknown });
    this.#locate();
    this.isFast = performance.now() - start < FRAME_BUDGET;
  }

  #locate() {
    const objects = this.kinds.find(({ name }) => name === this.#target)?.objects ?? [];
    this.places = objects
      .map((cells) => {
        const bounds = boundsOf(new Set(cells));
        const centre = [bounds.left + bounds.width / 2, bounds.top + bounds.height / 2].map(Math.floor);
        return { bounds, centre };
      })
      .sort(({ centre: [ax, ay] }, { centre: [bx, by] }) => ax - bx || ay - by);
  }
}
