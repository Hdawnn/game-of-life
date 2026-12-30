import { key } from './life.js';

/**
 * Parses the body of a run-length encoded pattern, the format used by most Game of Life software:
 * `b` is a dead cell, `o` a live one, `$` ends a row, `!` ends the pattern, and a number repeats
 * what follows. The pattern is centred on the origin.
 *
 * @see https://conwaylife.com/wiki/Run_Length_Encoded
 */
export function parseRle(rle) {
  const cells = [];
  let [x, y, width] = [0, 0, 0];
  for (const [, count, tag] of rle.matchAll(/(\d*)([bo$])/g)) {
    const run = Number(count || 1);
    if (tag === '$') {
      x = 0;
      y += run;
    } else {
      if (tag === 'o') for (let i = 0; i < run; i++) cells.push([x + i, y]);
      x += run;
      width = Math.max(width, x);
    }
  }
  const left = Math.floor(width / 2);
  const top = Math.floor((y + 1) / 2);
  return new Set(cells.map(([cx, cy]) => key(cx - left, cy - top)));
}
