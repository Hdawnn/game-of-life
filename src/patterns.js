import { parseRle } from './rle.js';

/**
 * The pattern library, by category. Patterns with a `period` return to their initial shape after
 * that many generations, possibly somewhere else: these are the ones the census recognises.
 *
 * `oneIn` is how rare they are: one out of that many objects left by random starts, according to
 * https://catagolue.hatsya.com/census/b3s23/C1 in December 2026. Those without it never appeared
 * in its 340 trillion starts.
 */
const LIBRARY = {
  'Still lifes': [
    { name: 'Block', period: 1, oneIn: 3.2, rle: '2o$2o!' },
    { name: 'Beehive', period: 1, oneIn: 6.1, rle: 'b2o$o2bo$b2o!' },
    { name: 'Loaf', period: 1, oneIn: 21, rle: 'b2o$o2bo$bobo$2bo!' },
    { name: 'Boat', period: 1, oneIn: 22, rle: '2o$obo$bo!' },
    { name: 'Tub', period: 1, oneIn: 100, rle: 'bo$obo$bo!' },
    { name: 'Ship', period: 1, oneIn: 33, rle: '2o$obo$b2o!' },
    { name: 'Pond', period: 1, oneIn: 110, rle: 'b2o$o2bo$o2bo$b2o!' },
    { name: 'Eater', period: 1, oneIn: 6400, rle: '2o$obo$2bo$2b2o!' },
    { name: 'Long boat', period: 1, oneIn: 320, rle: '2o$obo$bobo$2bo!' },
    { name: 'Barge', period: 1, oneIn: 1500, rle: 'bo$obo$bobo$2bo!' },
    { name: 'Mango', period: 1, oneIn: 4100, rle: 'b2o$o2bo$bo2bo$2b2o!' },
    { name: 'Snake', period: 1, oneIn: 48_000, rle: '2obo$ob2o!' },
    { name: 'Carrier', period: 1, oneIn: 13_000, rle: '2o$o2bo$2b2o!' },
    { name: 'Ship-tie', period: 1, oneIn: 630, rle: '2o$obo$b2o$3b2o$3bobo$4b2o!' },
    { name: 'Half-bakery', period: 1, oneIn: 1900, rle: '4b2o$3bo2bo$3bobo$b2obo$o2bo$obo$bo!' },
  ],
  Oscillators: [
    { name: 'Blinker', period: 2, oneIn: 3.5, rle: '3o!' },
    { name: 'Toad', period: 2, oneIn: 460, rle: 'b3o$3o!' },
    { name: 'Beacon', period: 2, oneIn: 1500, rle: '2o$2o$2b2o$2b2o!' },
    {
      name: 'Pulsar',
      period: 3,
      oneIn: 14_000,
      rle: '2b3o3b3o2$o4bobo4bo$o4bobo4bo$o4bobo4bo$2b3o3b3o2$2b3o3b3o$o4bobo4bo$o4bobo4bo$o4bobo4bo2$2b3o3b3o!',
    },
    { name: 'Clock', period: 2, oneIn: 2_300_000, rle: '2bo$obo$bobo$bo!' },
    {
      name: 'Octagon 2',
      period: 5,
      oneIn: 2_100_000_000,
      rle: '3b2o$2bo2bo$bo4bo$o6bo$o6bo$bo4bo$2bo2bo$3b2o!',
    },
    { name: 'Figure eight', period: 8, oneIn: 37_000_000, rle: '3o$3o$3o$3b3o$3b3o$3b3o!' },
    { name: "Kok's galaxy", period: 8, rle: '6ob2o$6ob2o$7b2o$2o5b2o$2o5b2o$2o5b2o$2o$2ob6o$2ob6o!' },
    // The soft hyphen lets the longest name break in two on a card.
    { name: 'Penta\u00ADdecathlon', period: 15, oneIn: 1_300_000, rle: '2bo4bo$2ob4ob2o$2bo4bo!' },
    {
      name: 'Queen bee shuttle',
      period: 30,
      oneIn: 1_100_000_000,
      rle: '9bo$7bobo$6bobo$2o3bo2bo11b2o$2o4bobo11b2o$7bobo$9bo!',
    },
  ],
  Spaceships: [
    { name: 'Glider', period: 4, oneIn: 11, rle: 'bo$2bo$3o!' },
    { name: 'Lightweight', period: 4, oneIn: 7800, rle: 'bo2bo$o$o3bo$4o!' },
    { name: 'Middleweight', period: 4, oneIn: 30_000, rle: '3bo$bo3bo$o$o4bo$5o!' },
    { name: 'Heavyweight', period: 4, oneIn: 170_000, rle: '3b2o$bo4bo$o$o5bo$6o!' },
    {
      name: 'Copperhead',
      period: 10,
      rle: 'b2o2b2o$3b2o$3b2o$obo2bobo$o6bo2$o6bo$b2o2b2o$2b4o2$3b2o$3b2o!',
    },
    { name: 'Loafer', period: 7, oneIn: 3.7e15, rle: 'b2o2bob2o$o2bo2b2o$bobo$2bo$8bo$6b3o$5bo$6bo$7b2o!' },
    {
      name: 'Weekender',
      period: 7,
      rle: 'bo12bo$bo12bo$obo10bobo$bo12bo$bo12bo$2bo3b4o3bo$6b4o$2b4o4b4o2$4bo6bo$5b2o2b2o!',
    },
    {
      name: 'Dart',
      period: 3,
      rle: '7bo$6bobo$5bo3bo$6b3o2$4b2o3b2o$2bo3bobo3bo$b2o3bobo3b2o$o5bobo5bo$bob2obobob2obo!',
    },
    {
      name: 'Turtle',
      period: 3,
      rle: 'b3o7bo$b2o2bob2ob2o$3b3o4bo$bo2bobo3bo$o4bo4bo$o4bo4bo$bo2bobo3bo$3b3o4bo$b2o2bob2ob2o$b3o7bo!',
    },
    {
      name: 'Canada goose',
      period: 4,
      rle: '3o$o9b2o$bo6b3obo$3b2o2b2o$4bo$8bo$4b2o3bo$3bobob2o$3bobo2bob2o$2bo4b2o$2b2o$2b2o!',
    },
  ],
  Guns: [
    {
      name: 'Gosper glider gun',
      rle: '24bo$22bobo$12b2o6b2o12b2o$11bo3bo4b2o12b2o$2o8bo5bo3b2o$2o8bo3bob2o4bobo$10bo5bo7bo$11bo3bo$12b2o!',
    },
    {
      name: 'Simkin glider gun',
      rle: '2o5b2o$2o5b2o2$4b2o$4b2o5$22b2ob2o$21bo5bo$21bo6bo2b2o$21b3o3bo3b2o$26bo4$20b2o$20bo$21b3o$23bo!',
    },
  ],
  Methuselahs: [
    { name: 'R-pentomino', rle: 'b2o$2o$bo!' },
    { name: 'Acorn', rle: 'bo$3bo$2o2b3o!' },
    { name: 'Diehard', rle: '6bo$2o$bo3b3o!' },
    { name: 'Thunderbird', rle: '3o2$bo$bo$bo!' },
    { name: 'Rabbits', rle: 'o3b3o$3o2bo$bo!' },
  ],
};

export const CATEGORIES = Object.entries(LIBRARY).map(([name, patterns]) => ({
  name,
  patterns: patterns.map(({ rle, ...pattern }) => ({ ...pattern, cells: parseRle(rle) })),
}));

export const PATTERNS = CATEGORIES.flatMap((category) => category.patterns);
