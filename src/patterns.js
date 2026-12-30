import { parseRle } from './rle.js';

/**
 * The pattern library, by category. Patterns with a `period` return to their initial shape after
 * that many generations, possibly somewhere else: these are the ones the census recognises.
 */
const LIBRARY = {
  'Still lifes': [
    { name: 'Block', period: 1, rle: '2o$2o!' },
    { name: 'Beehive', period: 1, rle: 'b2o$o2bo$b2o!' },
    { name: 'Loaf', period: 1, rle: 'b2o$o2bo$bobo$2bo!' },
    { name: 'Boat', period: 1, rle: '2o$obo$bo!' },
    { name: 'Tub', period: 1, rle: 'bo$obo$bo!' },
    { name: 'Ship', period: 1, rle: '2o$obo$b2o!' },
    { name: 'Pond', period: 1, rle: 'b2o$o2bo$o2bo$b2o!' },
    { name: 'Eater', period: 1, rle: '2o$obo$2bo$2b2o!' },
  ],
  Oscillators: [
    { name: 'Blinker', period: 2, rle: '3o!' },
    { name: 'Toad', period: 2, rle: 'b3o$3o!' },
    { name: 'Beacon', period: 2, rle: '2o$2o$2b2o$2b2o!' },
    {
      name: 'Pulsar',
      period: 3,
      rle: '2b3o3b3o2$o4bobo4bo$o4bobo4bo$o4bobo4bo$2b3o3b3o2$2b3o3b3o$o4bobo4bo$o4bobo4bo$o4bobo4bo2$2b3o3b3o!',
    },
  ],
  Spaceships: [
    { name: 'Glider', period: 4, rle: 'bo$2bo$3o!' },
    { name: 'Lightweight', period: 4, rle: 'bo2bo$o$o3bo$4o!' },
    { name: 'Middleweight', period: 4, rle: '3bo$bo3bo$o$o4bo$5o!' },
    { name: 'Heavyweight', period: 4, rle: '3b2o$bo4bo$o$o5bo$6o!' },
    {
      name: 'Copperhead',
      period: 10,
      rle: 'b2o2b2o$3b2o$3b2o$obo2bobo$o6bo2$o6bo$b2o2b2o$2b4o2$3b2o$3b2o!',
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
  ],
};

export const CATEGORIES = Object.entries(LIBRARY).map(([name, patterns]) => ({
  name,
  patterns: patterns.map(({ rle, ...pattern }) => ({ ...pattern, cells: parseRle(rle) })),
}));

export const PATTERNS = CATEGORIES.flatMap((category) => category.patterns);
