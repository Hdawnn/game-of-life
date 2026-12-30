# Game of Life

[![CI](https://github.com/Hdawnn/game-of-life/actions/workflows/ci.yml/badge.svg)](https://github.com/Hdawnn/game-of-life/actions/workflows/ci.yml)

A clean, minimal version of [Conway's Game of Life](https://en.wikipedia.org/wiki/Conway%27s_Game_of_Life), on an endless board, in the browser.

The Game of Life is a small universe made of a grid and three rules. Draw a few cells, press play and watch: some patterns freeze, some blink, some travel forever, and some build others. More than fifty years after its invention, people are still discovering new ones.

[![Play](docs/play.svg)](https://hdawnn.github.io/game-of-life/)

Play it at **[hdawnn.github.io/game-of-life](https://hdawnn.github.io/game-of-life/)**, on a computer or a phone.

<a href="https://hdawnn.github.io/game-of-life/">
  <img src="docs/screenshot.png" alt="White cells on a black board: a Gosper glider gun firing gliders, with a list of the objects found">
</a>

## Features

- **Endless board.** 66 million cells across: at full speed, a glider needs more than three weeks to go from the centre to the edge. Zoom out to see thousands of cells at once.
- **Coordinates.** Numbered lines adapt to the zoom, and the cell under the pointer shows its position. They read like a graph: x to the right, y upwards, (0, 0) where the axes cross.
- **Census.** Point at the counter at the top to see which known objects have emerged, live: blocks, blinkers, gliders and more, in any phase or orientation. Click it to keep the list open.
- **Radar.** A page of its own, next to the counter. It shows the farthest, rarest, largest and fastest objects on the whole board, then every kind with the exact position of each object, live. Click one to go there. An object it has no name for is observed on its own for up to 60 generations, to tell if it is a still life, an oscillator, a spaceship, or still changing. Rarity comes from [Catagolue](https://catagolue.hatsya.com/census/b3s23/C1), which has recorded what random starts leave behind over 7 quadrillion times.
- **Pattern gallery.** Pick a still life, oscillator, spaceship, gun or methuselah, turn it, and drop it anywhere on the board: aim a glider at a pulsar and see what happens.
- **Undo.** Take back a drawing, a pattern, a clear, or rewind a whole run.
- **Made for every screen.** Computer, tablet or phone, with mouse, touch or keyboard.

![The radar: the farthest, rarest, largest and fastest objects, then every kind with the positions of its objects](docs/radar.png)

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
| Radar or board  |                               |             | `L`     |

Once picked, a pattern follows the pointer: click or tap where it should go. Until then, `R` turns it and `Escape` puts it away.

Everything with a key also has a button. In move mode, dragging moves the board instead of drawing, and the button turns into a pencil that takes you back. The game pauses by itself once nothing changes any more.

## About the Game of Life

The British mathematician John Conway invented it, and Martin Gardner made it famous in the October 1970 issue of [Scientific American](https://www.ibiblio.org/lifepatterns/october1970.html). It is a game without players: you choose the starting position, and the rules do the rest.

### How it works

Every cell of the grid is either alive or dead, and has eight neighbours. Time moves in steps, called generations. At each step, all the cells change together:

- a dead cell with exactly three live neighbours comes to life;
- a live cell with two or three live neighbours survives;
- every other cell dies or stays dead.

![Five generations of a glider: the last has the same shape as the first, one cell further right and down](docs/glider.svg)

No rule mentions movement. Yet after four generations, the pattern above is back in the same shape, one cell further along the diagonal. It is called a glider.

### Principles

- **Simple rules, complex behaviour.** Everything on the board, from a blinker to a working computer, comes from the three rules above. This is called emergence.
- **No chance involved.** The same start always leads to the same future. Only the Randomize button rolls dice, to choose a start.
- **Hard to predict.** Five cells, the R-pentomino, take 1,103 generations to settle. It is even proven that no program can tell, for every start, whether a given pattern will ever appear. Often, the only way to know is to run the game.
- **A speed limit.** A cell only feels its neighbours, so nothing travels faster than one cell per generation. Players call it the speed of light.
- **No way back.** Different positions can lead to the same next one, so the past cannot be worked out from the present. Some positions, called [Gardens of Eden](https://en.wikipedia.org/wiki/Garden_of_Eden_(cellular_automaton)), have no possible past at all.

### Families of patterns

| Family      | What it does                               | In the gallery                       |
| ----------- | ------------------------------------------ | ------------------------------------ |
| Still lifes | Never change                               | Block, Beehive, Eater...             |
| Oscillators | Repeat in place                            | Blinker, Pulsar...                   |
| Spaceships  | Repeat while travelling                    | Glider, Lightweight...               |
| Guns        | Repeat, and fire a spaceship each time     | Gosper glider gun, Simkin glider gun |
| Methuselahs | Start tiny, and take a long time to settle | R-pentomino, Acorn, Diehard          |

### Research

Since the future of a pattern can rarely be deduced, new ones have to be searched for, by hand or with clever programs. There is no shortage of them: with exactly 34 cells, there are already [35,422,864,104 different still lifes](https://oeis.org/A019473).

People search to answer mathematical questions, to find parts for ever smaller and faster machines, to test algorithms, and for the pleasure of being first. Many discoveries come from enthusiasts, who share them on the [ConwayLife.com](https://conwaylife.com) forums.

Some milestones:

| Year | Discovery                                                                                                                                                   |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1970 | Bill Gosper's team at MIT finds the first gun. It proves that a pattern can grow forever, and wins the $50 prize offered by Conway.                         |
| 1982 | In _Winning Ways_, Conway and his co-authors show that gliders can carry signals through logic gates: the Game of Life can compute anything a computer can. |
| 1984 | Gosper publishes [Hashlife](https://en.wikipedia.org/wiki/Hashlife), an algorithm that leaps through billions of generations of regular patterns.           |
| 2010 | Andrew Wade builds [Gemini](https://conwaylife.com/wiki/Gemini), a spaceship that moves by building a copy of itself and destroying the original.           |
| 2016 | zdr, a member of the forums, finds the [Copperhead](https://conwaylife.com/wiki/Copperhead), a spaceship of only 28 cells, overlooked for 46 years.         |
| 2023 | The last two missing oscillators, of periods 19 and 41, are found: there is [one for every period](https://arxiv.org/abs/2312.02799).                       |

The search goes on. [Catagolue](https://catagolue.hatsya.com), a shared census, runs random starts on the computers of volunteers and had recorded over 550,000 kinds of objects by 2026.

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

Plain HTML, CSS and JavaScript: no framework, no build step, no runtime dependency.

Only live cells are stored, so empty space costs nothing, however large the board. To compute a generation, each live cell adds one to the count of its eight neighbours, and the counts then decide which cells live.

The logic is kept apart from the browser, which makes it easy to test:

| Module                                 | Role                                                  |
| -------------------------------------- | ----------------------------------------------------- |
| [`life.js`](src/life.js)               | The rules, on a sparse set of live cells              |
| [`simulation.js`](src/simulation.js)   | The state of the game: world, trail, generation, undo |
| [`patterns.js`](src/patterns.js)       | The pattern library, in the standard [RLE] format     |
| [`rle.js`](src/rle.js)                 | The RLE parser                                        |
| [`census.js`](src/census.js)           | Finds and names the objects in a world                |
| [`behaviour.js`](src/behaviour.js)     | Tells what an unknown object does                     |
| [`radar.js`](src/radar.js)             | Locates every object, and finds the records           |
| [`viewport.js`](src/viewport.js)       | Pan, zoom, and screen to world coordinates            |
| [`coordinates.js`](src/coordinates.js) | The coordinates shown to the player                   |
| [`tools.js`](src/tools.js)             | Draws cells and places patterns                       |
| [`line.js`](src/line.js)               | Joins the points of a fast stroke                     |
| [`renderer.js`](src/renderer.js)       | Draws the cells, the grid and the coordinates         |
| [`gestures.js`](src/gestures.js)       | Turns pointer and wheel events into gestures          |
| [`player.js`](src/player.js)           | Runs the simulation at the chosen speed               |
| [`views.js`](src/views.js)             | Builds the gallery, the census and the radar          |
| [`main.js`](src/main.js)               | Connects everything to the page                       |

To add a pattern, add a line to the library in `patterns.js`. Give it a `period` if it repeats: the tests then verify it, and the census recognises it. `oneIn` tells the radar how rare it is.

## License

[MIT](LICENSE)

[RLE]: https://conwaylife.com/wiki/Run_Length_Encoded
