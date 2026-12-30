/** The cells on a straight line between two cells, both included. */
export function line([x0, y0], [x1, y1]) {
  const length = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  if (!length) return [[x0, y0]];
  return Array.from({ length: length + 1 }, (_, i) => [
    Math.round(x0 + ((x1 - x0) * i) / length),
    Math.round(y0 + ((y1 - y0) * i) / length),
  ]);
}
