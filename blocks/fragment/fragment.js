/*
 * Fragment Block
 * Include content on a page as a fragment.
 * https://www.aem.live/developer/block-collection/fragment
 */

// eslint-disable-next-line import/no-cycle
import {
  decorateMain,
} from '../../scripts/scripts.js';

import {
  loadSections,
} from '../../scripts/aem.js';
import { isAuthoring } from '../../scripts/locales.js';

/**
 * Loads a fragment.
 * @param {string} path The path to the fragment
 * @returns {HTMLElement} The root element of the fragment
 */
export async function loadFragment(path) {
  if (path && path.startsWith('/') && !path.startsWith('//')) {
    // eslint-disable-next-line no-param-reassign
    path = path.replace(/(\.plain)?\.html/, '');
    const authorFragment = isAuthoring() && path.startsWith('/content/natixis-im/');
    const resp = await fetch(authorFragment ? `${path}.html?wcmmode=disabled` : `${path}.plain.html`);
    if (resp.ok) {
      const main = document.createElement('main');
      const html = await resp.text();
      if (authorFragment) {
        const content = new DOMParser().parseFromString(html, 'text/html').querySelector('main');
        if (!content) {
          // eslint-disable-next-line no-console
          console.error(`Author fragment contains no main element: ${path}`);
          return null;
        }
        main.append(...content.childNodes);
      } else {
        main.innerHTML = html;
      }

      // reset base path for media to fragment base
      const resetAttributeBase = (tag, attr) => {
        main.querySelectorAll(`${tag}[${attr}^="./media_"]`).forEach((elem) => {
          elem[attr] = new URL(elem.getAttribute(attr), new URL(path, window.location)).href;
        });
      };
      resetAttributeBase('img', 'src');
      resetAttributeBase('source', 'srcset');

      decorateMain(main);
      await loadSections(main);
      return main;
    }
  }
  return null;
}

export default async function decorate(block) {
  const link = block.querySelector('a');
  const path = link ? link.getAttribute('href') : block.textContent.trim();
  const fragment = await loadFragment(path);
  if (fragment) block.replaceChildren(...fragment.childNodes);
}
