const WHEEL_SPEED = 0.0015;
const WHEEL_LINE_SPEED = 0.05;
const PINCH_SPEED = 0.01;

/**
 * Turns raw pointer and wheel events into gestures. One pointer uses the current tool; two fingers,
 * the right or middle button, Shift or move mode pan; the wheel and pinching zoom. Positions are in
 * CSS pixels.
 *
 * @param {HTMLElement} element
 * @param {object} on
 * @param {() => boolean} on.isMoveMode
 * @param {(x: number, y: number) => void} on.hover
 * @param {(x: number, y: number) => void} on.press
 * @param {(x: number, y: number) => void} on.drag
 * @param {() => void} on.release
 * @param {() => void} on.cancel the press was the start of a pinch, or the system interrupted it
 * @param {(dx: number, dy: number) => void} on.pan
 * @param {(x: number, y: number, factor: number) => void} on.zoom
 */
export function listenToGestures(element, on) {
  const pointers = new Map();
  let mode = null; // 'tool', 'pan', 'pinch', or null when idle

  const measure = () => {
    const [a, b = a] = [...pointers.values()];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, spread: Math.hypot(a.x - b.x, a.y - b.y) };
  };

  element.addEventListener('pointerdown', (event) => {
    element.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.offsetX, y: event.offsetY });
    if (pointers.size > 1) {
      if (mode === 'tool') on.cancel();
      mode = 'pinch';
    } else if (on.isMoveMode() || event.button !== 0 || event.shiftKey) {
      mode = 'pan';
    } else {
      mode = 'tool';
      on.press(event.offsetX, event.offsetY);
    }
  });

  element.addEventListener('pointermove', (event) => {
    if (!pointers.size) return on.hover(event.offsetX, event.offsetY);
    if (!pointers.has(event.pointerId)) return;
    const before = measure();
    pointers.set(event.pointerId, { x: event.offsetX, y: event.offsetY });
    if (mode === 'tool') return on.drag(event.offsetX, event.offsetY);
    const after = measure();
    on.pan(after.x - before.x, after.y - before.y);
    if (before.spread && after.spread) on.zoom(after.x, after.y, after.spread / before.spread);
  });

  for (const type of ['pointerup', 'pointercancel']) {
    element.addEventListener(type, (event) => {
      pointers.delete(event.pointerId);
      if (mode === 'tool') type === 'pointerup' ? on.release() : on.cancel();
      // The finger left over after a pinch keeps panning.
      if (!pointers.size) mode = null;
    });
  }

  element.addEventListener('contextmenu', (event) => event.preventDefault());

  element.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      // Browsers report pinching on a trackpad as a wheel event with Ctrl held.
      const lines = event.deltaMode === WheelEvent.DOM_DELTA_LINE;
      const speed = event.ctrlKey ? PINCH_SPEED : lines ? WHEEL_LINE_SPEED : WHEEL_SPEED;
      on.zoom(event.offsetX, event.offsetY, Math.exp(-event.deltaY * speed));
    },
    { passive: false },
  );
}
