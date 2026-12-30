# Game of Life

[![CI](https://github.com/Hdawnn/game-of-life/actions/workflows/ci.yml/badge.svg)](https://github.com/Hdawnn/game-of-life/actions/workflows/ci.yml)

[Conway's Game of Life](https://en.wikipedia.org/wiki/Conway%27s_Game_of_Life) on an endless board, in the browser. Plain HTML, CSS and JavaScript: no framework, no build step, no runtime dependency.

[![Play](docs/play.svg)](https://hdawnn.github.io/game-of-life/)

Play it at **[hdawnn.github.io/game-of-life](https://hdawnn.github.io/game-of-life/)**, on a computer or a phone.

<a href="https://hdawnn.github.io/game-of-life/">
  <img src="docs/screenshot.png" alt="White cells on a black board: a Gosper glider gun firing gliders, with a list of the objects found">
</a>

## Features

- **Endless board.** 66 million cells across: at full speed, a glider needs more than three weeks to go from the centre to the edge. Zoom out to see thousands of cells at once.
- **Coordinates.** Numbered lines adapt to the zoom, and the cell under the pointer shows its position. They read like a graph: x to the right, y upwards, (0, 0) where the axes cross.
- **Census.** Point at the counter at the top to see which known objects have emerged, live: blocks, blinkers, gliders and more, in any phase or orientation. Click it to keep the list open.
- **Pattern gallery.** Pick a still life, oscillator, spaceship, gun or methuselah, turn it, and drop it anywhere on the board: aim a glider at a pulsar and see what happens.
- **Undo.** Take back a drawing, a pattern, a clear, or rewind a whole run.
- **Made for every screen.** Computer, tablet or phone, with mouse, touch or keyboard.

## Rules

Every cell has eight neighbours. From one generation to the next:

- a dead cell with exactly three live neighbours comes to life;
- a live cell with two or three live neighbours survives;
- every other cell dies or stays dead.

## Controls

| Action          | Mouse                         | Touch       | Key     |
| --------------- | ----------------------------- | ----------- | ------- |
| Draw or erase   | Click or drag                 | Tap or drag |         |
| Move around     | Right, middle or `Shift` drag | Two fingers |         |
| Zoom            | Wheel                         | Pinch       |         |
| Play or pause   |                               |             | `Space` |
| Next generation |                               |             | `S`     |
| Undo            |                               |             | `Z`     |
| Patterns        |                               |             | `P`     |
| Randomize       |                               |             | `R`     |
| Clear           |                               |             | `C`     |
| Move or draw    |                               |             | `M`     |
| Fit to screen   |                               |             | `F`     |

Once picked, a pattern follows the pointer: click or tap where it should go. Until then, `R` turns it and `Escape` puts it away.

Everything with a key also has a button. In move mode, dragging moves the board instead of drawing, and the button turns into a pencil that takes you back. The game pauses by itself once nothing changes any more.

## Getting started

To run the game on your own computer, you need [Node.js](https://nodejs.org) 22 or later.

```bash
npm install
npm run dev
```

Then open the address shown in the terminal. The game itself is static: GitHub Pages serves the `main` branch as it is, and any other web server would do.

## Development

| Command          | Purpose                                                        |
| ---------------- | -------------------------------------------------------------- |
| `npm run dev`    | Serve the game, on the local network too, to try it on a phone |
| `npm test`       | Run the unit tests                                             |
| `npm run lint`   | Check code style and common mistakes                           |
| `npm run format` | Fix what can be fixed automatically                            |

The logic is kept apart from the browser, which makes it easy to test:

| Module                                 | Role                                                  |
| -------------------------------------- | ----------------------------------------------------- |
| [`life.js`](src/life.js)               | The rules, on a sparse set of live cells              |
| [`simulation.js`](src/simulation.js)   | The state of the game: world, trail, generation, undo |
| [`patterns.js`](src/patterns.js)       | The pattern library, in the standard [RLE] format     |
| [`rle.js`](src/rle.js)                 | The RLE parser                                        |
| [`census.js`](src/census.js)           | Finds and names the objects in a world                |
| [`viewport.js`](src/viewport.js)       | Pan, zoom, and screen to world coordinates            |
| [`coordinates.js`](src/coordinates.js) | The coordinates shown to the player                   |
| [`tools.js`](src/tools.js)             | Draws cells and places patterns                       |
| [`line.js`](src/line.js)               | Joins the points of a fast stroke                     |
| [`renderer.js`](src/renderer.js)       | Draws the board on a canvas                           |
| [`gestures.js`](src/gestures.js)       | Turns pointer and wheel events into gestures          |
| [`player.js`](src/player.js)           | Runs the simulation at the chosen speed               |
| [`views.js`](src/views.js)             | Builds the gallery and the census list                |
| [`main.js`](src/main.js)               | Connects everything to the page                       |

To add a pattern, add a line to the library in `patterns.js`. Give it a `period` if it repeats: the tests then verify it, and the census recognises it.

## License

[MIT](LICENSE)

[RLE]: https://conwaylife.com/wiki/Run_Length_Encoded
