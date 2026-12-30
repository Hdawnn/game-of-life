/** Calls `tick` a given number of times per second, in step with the display. */
export class Player {
  /** Ticks per second. */
  speed;
  #tick;
  #frame = 0;

  constructor(tick, speed) {
    this.#tick = tick;
    this.speed = speed;
  }

  get running() {
    return this.#frame !== 0;
  }

  start() {
    if (this.running) return;
    let previous = performance.now();
    let elapsed = 1000 / this.speed; // the first tick is due at once
    const loop = (now) => {
      this.#frame = requestAnimationFrame(loop);
      const interval = 1000 / this.speed;
      // Never catch up more than two ticks, after a slow frame or a while in the background.
      elapsed = Math.min(elapsed + now - previous, 2 * interval);
      previous = now;
      for (; elapsed >= interval && this.running; elapsed -= interval) this.#tick();
    };
    this.#frame = requestAnimationFrame(loop);
  }

  stop() {
    cancelAnimationFrame(this.#frame);
    this.#frame = 0;
  }
}
