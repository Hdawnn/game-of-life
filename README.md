# Game of Life

Conway's Game of Life in the browser. Plain HTML and JavaScript, no build step, no dependencies.

## Rules

- A dead cell with exactly 3 live neighbours comes alive.
- A live cell with 2 or 3 live neighbours survives.
- Every other cell dies or stays dead.

The grid wraps around at its edges.

## Controls

Click or drag to draw, then **Play** or **Step**. Start from a random grid or pick a classic pattern, and adjust the speed. The game pauses on its own when nothing changes any more.

Keyboard: Space plays or pauses, S steps, R randomizes, C clears.

## Development

```bash
npm run dev
npm test
```
