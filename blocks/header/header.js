import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';
import {
  getLocale, LOCALES, localePath, pagePath, pageURL, sharedFragmentPath, t,
} from '../../scripts/locales.js';

function addLanguageSwitcher(nav) {
  let tools = nav.querySelector('.nav-tools');
  if (!tools) {
    tools = document.createElement('div');
    tools.className = 'nav-tools';
    nav.append(tools);
  }
  let list = tools.querySelector('ul');
  if (!list) {
    list = document.createElement('ul');
    tools.append(list);
  }
  tools.querySelectorAll('li, p').forEach((element) => {
    if (element.textContent.trim() === 'EDS demonstration') element.remove();
  });
  const item = document.createElement('li');
  item.className = 'nav-language';
  const label = document.createElement('label');
  label.textContent = t('language');
  const select = document.createElement('select');
  select.setAttribute('aria-label', t('language'));
  LOCALES.forEach((locale) => {
    const option = document.createElement('option');
    option.value = locale;
    option.lang = locale;
    option.textContent = t('name', locale);
    select.append(option);
  });
  select.value = getLocale();
  const status = document.createElement('span');
  status.className = 'nav-language-status';
  status.setAttribute('role', 'status');
  status.hidden = true;
  select.addEventListener('change', async () => {
    const path = pagePath() === '/template/article' ? '/' : pagePath();
    const target = pageURL(`/${select.value}${path}`);
    target.hash = window.location.hash;
    select.disabled = true;
    status.hidden = true;
    try {
      const response = await fetch(target, { method: 'HEAD' });
      if (!response.ok) throw new Error(`Language page unavailable (${response.status}): ${target.pathname}`);
      window.location.assign(target.href);
    } catch (error) {
      select.value = getLocale();
      status.textContent = t('languageUnavailable');
      status.hidden = false;
      // eslint-disable-next-line no-console
      console.error(error);
    } finally {
      select.disabled = false;
    }
  });
  label.append(select);
  item.append(label, status);
  list.append(item);
}

export default async function decorate(block) {
  const navPath = sharedFragmentPath('nav', getMetadata('nav'));
  const fragment = await loadFragment(navPath);
  if (!fragment) {
    block.textContent = t('navigationUnavailable');
    // eslint-disable-next-line no-console
    console.error(`Unable to load navigation: ${navPath}`);
    return;
  }

  const nav = document.createElement('nav');
  nav.id = 'nav';
  nav.setAttribute('aria-label', t('navigation'));
  nav.append(...fragment.children);
  ['brand', 'sections', 'tools'].forEach((name, index) => {
    nav.children[index]?.classList.add(`nav-${name}`);
  });
  const brandImage = nav.querySelector('.nav-brand img');
  if (brandImage && !brandImage.closest('a')) {
    const home = document.createElement('a');
    home.href = pageURL(localePath('/')).pathname;
    const picture = brandImage.closest('picture') || brandImage;
    picture.replaceWith(home);
    home.append(picture);
  }
  nav.querySelectorAll('.button').forEach((link) => link.classList.remove('button', 'primary', 'secondary'));

  const menu = document.createElement('button');
  menu.type = 'button';
  menu.className = 'nav-menu-toggle';
  menu.textContent = t('menu');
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
    menu.textContent = t(expanded ? 'close' : 'menu');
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
  addLanguageSwitcher(nav);

  const wrapper = document.createElement('div');
  wrapper.className = 'nav-wrapper';
  wrapper.append(nav);
  block.replaceChildren(wrapper);
}
