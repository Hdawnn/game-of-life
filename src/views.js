import { cellCoordinates, formatCoordinate } from './coordinates.js';
import { boundsOf, coords } from './life.js';
import { CATEGORIES } from './patterns.js';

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

function arrow(path) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'arrow');
  svg.setAttribute('aria-hidden', 'true');
  const line = document.createElementNS(SVG, 'path');
  line.setAttribute('d', path);
  svg.append(line);
  return svg;
}

const arrowRight = () => arrow('m9 6 6 6-6 6');
const arrowLeft = () => arrow('m15 6-6 6 6 6');

/**
 * Shows one button per row. Buttons are kept from one update to the next, so that they can be
 * focused and clicked while the game runs.
 */
function updateButtons(list, rows) {
  while (list.children.length > rows.length) list.lastElementChild.remove();
  while (list.children.length < rows.length)
    list.append(element('li', {}, element('button', { type: 'button' })));
  rows.forEach(({ className, content, onclick }, i) => {
    const button = list.children[i].firstElementChild;
    Object.assign(button, { className, onclick });
    button.replaceChildren(...content);
  });
}

/** Lists the kinds of objects in the world or, when one is being located, its objects. */
export function renderCensus(list, { kinds, target, places }, { onLocate, onGoTo }) {
  const bold = (text) => element('b', { textContent: text });
  if (target === null) {
    const icon = (pattern) =>
      pattern ? thumbnail(pattern.cells, 4) : element('span', { className: 'thumbnail' });
    const rows = kinds.map(({ name, pattern, objects }) => ({
      className: 'kind',
      content: [icon(pattern), name, bold(objects.length.toLocaleString('en')), arrowRight()],
      onclick: () => onLocate(name),
    }));
    updateButtons(list, rows);
    return;
  }
  const back = {
    className: 'back',
    content: [arrowLeft(), target, bold(places.length.toLocaleString('en'))],
    onclick: () => onLocate(null),
  };
  const rows = places.map(({ bounds, centre }) => {
    const [x, y] = cellCoordinates(centre).map(formatCoordinate);
    return { className: 'place', content: ['X ', bold(x), ' Y ', bold(y)], onclick: () => onGoTo(bounds) };
  });
  updateButtons(list, [back, ...rows]);
}
