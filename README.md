# Game of Life

Conway's Game of Life in the browser. Plain HTML and JavaScript, no build step, no dependencies.

## Rules

- A dead cell with exactly 3 live neighbours comes alive.
- A live cell with 2 or 3 live neighbours survives.
- Every other cell dies or stays dead.

The plane is unbounded.

## Controls

| Action | Mouse / touch | Key |
| --- | --- | --- |
| Draw or erase | Click or drag | |
| Move | Right or middle drag, two fingers, or move mode | M |
| Zoom | Wheel or pinch | |
| Play / pause | Toolbar | Space |
| Step | Toolbar | S |
| Randomize | Toolbar | R |
| Clear | Toolbar | C |
| Fit to screen | Toolbar | F |

The game pauses on its own when nothing changes any more.

## Development

```bash
npm run dev   # serves the folder; ES modules do not load from file://
npm test
```
