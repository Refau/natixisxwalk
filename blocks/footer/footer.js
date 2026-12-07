import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';
import { sharedFragmentPath, t } from '../../scripts/locales.js';

/**
 * loads and decorates the footer
 * @param {Element} block The footer block element
 */
export default async function decorate(block) {
  // load footer as fragment
  const footerMeta = getMetadata('footer');
  const footerPath = sharedFragmentPath('footer', footerMeta);
  const fragment = await loadFragment(footerPath);
  if (!fragment) {
    block.textContent = t('footerUnavailable');
    // eslint-disable-next-line no-console
    console.error(`Unable to load footer: ${footerPath}`);
    return;
  }

  // decorate footer DOM
  block.textContent = '';
  const footer = document.createElement('div');
  while (fragment.firstElementChild) footer.append(fragment.firstElementChild);

  block.append(footer);
}
