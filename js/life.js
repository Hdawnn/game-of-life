// Conway's Game of Life on a wrapping (toroidal) grid. Pure logic, no DOM.

export const createGrid = (width, height) => ({ width, height, cells: new Uint8Array(width * height) });

export const index = (grid, x, y) => ((y + grid.height) % grid.height) * grid.width + ((x + grid.width) % grid.width);

export function step(grid) {
  const next = createGrid(grid.width, grid.height);
  for (let y = 0; y < grid.height; y++) {
    for (let x = 0; x < grid.width; x++) {
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) if (dx || dy) n += grid.cells[index(grid, x + dx, y + dy)];
      }
      // Birth with 3 neighbours, survival with 2 or 3.
      next.cells[index(grid, x, y)] = n === 3 || (n === 2 && grid.cells[index(grid, x, y)]) ? 1 : 0;
    }
  }
  return next;
}

export const sameCells = (a, b) => a.cells.every((c, i) => c === b.cells[i]);

export const population = (grid) => grid.cells.reduce((sum, c) => sum + c, 0);

export function randomize(grid, density = 0.25, random = Math.random) {
  grid.cells.forEach((_, i) => (grid.cells[i] = random() < density ? 1 : 0));
  return grid;
}

// Clears the grid and places a pattern (rows of "." and "O") at its centre.
export function stamp(grid, rows) {
  grid.cells.fill(0);
  const left = Math.floor((grid.width - Math.max(...rows.map((r) => r.length))) / 2);
  const top = Math.floor((grid.height - rows.length) / 2);
  rows.forEach((row, y) => [...row].forEach((c, x) => c === 'O' && (grid.cells[index(grid, left + x, top + y)] = 1)));
  return grid;
}
