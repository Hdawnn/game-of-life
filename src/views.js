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

export function renderCensus(container, { found, unknown }) {
  const row = (icon, name, count) => element('li', {}, icon, name, element('b', { textContent: count }));
  const rows = found.map(({ pattern, count }) => row(thumbnail(pattern.cells, 4), pattern.name, count));
  if (unknown) rows.push(row(element('span', { className: 'thumbnail' }), 'Unidentified', unknown));
  if (!rows.length) rows.push(element('li', { textContent: 'No life yet' }));
  container.replaceChildren(...rows);
}
