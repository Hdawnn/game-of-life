/**
 * The coordinates shown to the player. They read like a graph: x grows to the right, y grows
 * upwards, and the cell (0, 0) sits in the corner where the axes cross. Everywhere else in the
 * program y grows downwards, as it does on a screen.
 */

/** Coordinates of a cell given by its position in the world. */
export const cellCoordinates = ([x, y]) => [x, -1 - y];

/** Coordinates of the grid lines at a position in the world. */
export const lineCoordinates = ([x, y]) => [x, -y];

/** Writes a coordinate with thousands separators; `|| 0` turns negative zero into zero. */
export const formatCoordinate = (n) => (n || 0).toLocaleString('en');

/** The smallest number among 1, 2, 5, 10, 20, 50, 100... that is at least `minimum`. */
export function roundStep(minimum) {
  const power = 10 ** Math.max(0, Math.floor(Math.log10(minimum)));
  return [1, 2, 5, 10].map((factor) => factor * power).find((step) => step >= minimum);
}

/** Every multiple of `step` between two numbers, both included. */
export function multiples(step, from, to) {
  const first = Math.ceil(from / step);
  const count = Math.max(0, Math.floor(to / step) - first + 1);
  return Array.from({ length: count }, (_, i) => (first + i) * step);
}
