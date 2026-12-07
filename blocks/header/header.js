import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';

export default async function decorate(block) {
  const navPath = new URL(getMetadata('nav') || '/nav', window.location).pathname;
  const fragment = await loadFragment(navPath);
  if (!fragment) {
    block.textContent = 'Navigation is temporarily unavailable.';
    // eslint-disable-next-line no-console
    console.error(`Unable to load navigation: ${navPath}`);
    return;
  }

  const nav = document.createElement('nav');
  nav.id = 'nav';
  nav.setAttribute('aria-label', 'Main navigation');
  nav.append(...fragment.children);
  ['brand', 'sections', 'tools'].forEach((name, index) => {
    nav.children[index]?.classList.add(`nav-${name}`);
  });
  const brandImage = nav.querySelector('.nav-brand img');
  if (brandImage && !brandImage.closest('a')) {
    const home = document.createElement('a');
    home.href = '/';
    const picture = brandImage.closest('picture') || brandImage;
    picture.replaceWith(home);
    home.append(picture);
  }
  nav.querySelectorAll('.button').forEach((link) => link.classList.remove('button', 'primary', 'secondary'));

  const menu = document.createElement('button');
  menu.type = 'button';
  menu.className = 'nav-menu-toggle';
  menu.textContent = 'Menu';
  menu.setAttribute('aria-controls', 'nav-sections');
  menu.setAttribute('aria-expanded', 'false');
  const sections = nav.querySelector('.nav-sections');
  if (sections) sections.id = 'nav-sections';
  nav.querySelector('.nav-brand')?.after(menu);

  const closeDropdowns = () => {
    nav.querySelectorAll('.nav-drop-toggle').forEach((toggle) => {
      toggle.setAttribute('aria-expanded', 'false');
      toggle.nextElementSibling.hidden = true;
    });
  };
  nav.querySelectorAll('.nav-sections .default-content-wrapper > ul > li').forEach((item, index) => {
    const submenu = item.querySelector(':scope > ul');
    if (!submenu) return;
    const label = item.querySelector(':scope > a, :scope > p > a');
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'nav-drop-toggle';
    toggle.textContent = label?.textContent || item.firstChild.textContent.trim();
    toggle.setAttribute('aria-expanded', 'false');
    submenu.id = `nav-submenu-${index}`;
    toggle.setAttribute('aria-controls', submenu.id);
    submenu.hidden = true;
    if (label) {
      const overview = document.createElement('li');
      overview.append(label);
      submenu.prepend(overview);
    }
    [...item.childNodes].filter((node) => node !== submenu).forEach((node) => node.remove());
    item.prepend(toggle);
    toggle.addEventListener('click', () => {
      const expanded = toggle.getAttribute('aria-expanded') === 'true';
      closeDropdowns();
      toggle.setAttribute('aria-expanded', String(!expanded));
      submenu.hidden = expanded;
    });
  });

  const setMenu = (expanded) => {
    menu.setAttribute('aria-expanded', String(expanded));
    menu.textContent = expanded ? 'Close' : 'Menu';
    nav.classList.toggle('nav-open', expanded);
    if (!expanded) closeDropdowns();
  };
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const expanded = nav.querySelector('.nav-drop-toggle[aria-expanded="true"]');
    if (expanded) {
      closeDropdowns();
      expanded.focus();
    } else {
      setMenu(false);
      menu.focus();
    }
  });
  nav.addEventListener('focusout', (event) => {
    if (!nav.contains(event.relatedTarget)) setMenu(false);
  });
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a')) setMenu(false);
  });
  window.matchMedia('(min-width: 900px)').addEventListener('change', () => setMenu(false));

  const wrapper = document.createElement('div');
  wrapper.className = 'nav-wrapper';
  wrapper.append(nav);
  block.replaceChildren(wrapper);
}
