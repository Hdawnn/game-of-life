import { cellCoordinates, formatCoordinate } from './coordinates.js';
import { boundsOf, coords } from './life.js';
import { CATEGORIES } from './patterns.js';
import { describeRarity, findRecords } from './radar.js';

const SVG = 'http://www.w3.org/2000/svg';

/** Creates an element with the given properties and children. */
function element(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  Object.assign(node, attributes);
  node.append(...children);
  return node;
}

/** Draws a pattern as an icon, `minSize` cells wide at least so that small ones share a scale. */
function thumbnail(cells, minSize) {
  const bounds = boundsOf(cells);
  const width = Math.max(bounds.width, minSize);
  const height = Math.max(bounds.height, minSize);
  const left = bounds.left - (width - bounds.width) / 2;
  const top = bounds.top - (height - bounds.height) / 2;
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', `${left} ${top} ${width} ${height}`);
  svg.setAttribute('class', 'thumbnail');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG, 'path');
  const squares = [...cells].map(coords).map(([x, y]) => `M${x + 0.05} ${y + 0.05}h.9v.9h-.9z`);
  path.setAttribute('d', squares.join(''));
  svg.append(path);
  return svg;
}

export function renderGallery(container, onPick) {
  container.append(
    ...CATEGORIES.map(({ name, patterns }) =>
      element(
        'section',
        {},
        element('h3', { textContent: name }),
        element(
          'div',
          { className: 'cards' },
          ...patterns.map((pattern) =>
            element(
              'button',
              { type: 'button', className: 'card', onclick: () => onPick(pattern) },
              thumbnail(pattern.cells, 6),
              pattern.name,
            ),
          ),
        ),
      ),
    ),
  );
}

const blank = () => element('span', { className: 'thumbnail' });

/** An icon for a kind: its pattern or, without one, an example. What is changing has no shape. */
function kindIcon({ pattern, behaviour, objects }) {
  if (pattern) return thumbnail(pattern.cells, 4);
  return behaviour ? thumbnail(objects[0].cells, 4) : blank();
}

/** Lists the kinds of objects, the most numerous first and those without a name last. */
export function renderCensus(container, kinds) {
  const weight = ({ pattern, objects }) => (pattern ? objects.length : 0);
  const rows = kinds
    .toSorted((a, b) => weight(b) - weight(a))
    .map((kind) =>
      element(
        'li',
        {},
        kindIcon(kind),
        kind.name,
        element('b', { textContent: formatCoordinate(kind.objects.length) }),
      ),
    );
  if (!rows.length) rows.push(element('li', { textContent: 'No life yet' }));
  container.replaceChildren(...rows);
}

/**
 * Gives a container one child per item. Children are kept from one update to the next, so that
 * they can be focused and clicked while the game runs.
 */
function updateChildren(container, items, create, update) {
  while (container.children.length > items.length) container.lastElementChild.remove();
  while (container.children.length < items.length) container.append(create());
  for (const [i, item] of items.entries()) update(container.children[i], item);
}

const button = (className) => () => element('button', { type: 'button', className });

function position({ centre }) {
  const [x, y] = cellCoordinates(centre).map(formatCoordinate);
  const bold = (text) => element('b', { textContent: text });
  return element('span', { className: 'position' }, 'X ', bold(x), ' Y ', bold(y));
}

/** Shows the records, then each kind of object, with the objects of the open one. */
export function renderRadar({ records, kinds }, found, openKind, { onOpen, onGoTo }) {
  updateChildren(records, findRecords(found), button('record'), (card, { title, object, fact }) => {
    Object.assign(card, { disabled: !object, onclick: () => onGoTo(object) });
    const heading = element('span', { className: 'muted', textContent: title });
    if (!object) {
      card.replaceChildren(heading, blank(), 'None yet');
      return;
    }
    const name = element('b', { textContent: object.name });
    const detail = element('span', { className: 'muted', textContent: fact });
    card.replaceChildren(heading, thumbnail(object.cells, 6), name, detail, position(object));
  });

  const createKind = () => element('li', {}, button('kind')(), element('div', { className: 'places' }));
  updateChildren(kinds, found, createKind, (row, kind) => {
    const { name, pattern, objects } = kind;
    const [header, places] = row.children;
    const isOpen = name === openKind;
    Object.assign(header, { ariaExpanded: isOpen, onclick: () => onOpen(isOpen ? null : name) });
    header.replaceChildren(
      kindIcon(kind),
      name,
      element('span', { className: 'muted', textContent: pattern ? describeRarity(pattern) : '' }),
      element('b', { textContent: formatCoordinate(objects.length) }),
    );
    updateChildren(places, isOpen ? objects : [], button('place'), (place, object) => {
      place.onclick = () => onGoTo(object);
      // Without a name, only its shape tells an object from the next.
      place.replaceChildren(...(pattern ? [] : [thumbnail(object.cells, 4)]), position(object));
    });
  });
}
