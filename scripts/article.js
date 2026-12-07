import { buildBlock } from './aem.js';
import {
  getLocale, isAuthoring, pagePath, pageURL, publicPath, t,
} from './locales.js';

const PUBLISH_ORIGIN = 'https://publish-p144258-e1701952.adobeaemcloud.com';
const NATIVE_ARTICLE = '.cmp-contentfragment[data-cmp-contentfragment-model="natixis-im/models/article"]';
const ELEMENTS = [
  ['title', 'Title'],
  ['author', 'Author'],
  ['summary', 'Summary'],
  ['main', 'Main'],
  ['mainImage', 'Main image'],
];

function validPageURL(value) {
  const url = new URL(value, window.location);
  if (url.origin !== window.location.origin) {
    throw new Error('Article references must use a same-site URL or a root-relative DAM path.');
  }
  const fragment = url.pathname.match(/^\/content\/dam\/natixis-im\/(?:(en|fr|it|es|de)\/)?articles\/([^/]+)$/);
  if (fragment) {
    url.pathname = `${fragment[1] ? `/${fragment[1]}` : ''}/insights/${fragment[2]}`;
  } else {
    url.pathname = publicPath(url.pathname);
  }
  url.pathname = url.pathname.replace(/(\.plain)?\.html$/, '');
  if (!/^\/(?:(?:en|fr|it|es|de)\/)?insights\/[^/]+$/.test(url.pathname)) {
    throw new Error('Article references must point to an Article fragment or a published /insights/ page.');
  }
  url.search = '';
  url.hash = '';
  const target = pageURL(url.href);
  const content = new URL(target);
  if (isAuthoring()) content.searchParams.set('wcmmode', 'disabled');
  else content.pathname = `${url.pathname}.plain.html`;
  return { url: target, content };
}

export function resolveArticleFields(fields) {
  const imageField = fields.mainimage;
  const imagePath = imageField?.textContent.trim();
  if (imagePath && !imageField.querySelector('img')) {
    let imageURL;
    if (imagePath.startsWith('/content/dam/natixis-im/images/')) {
      imageURL = new URL(imagePath, PUBLISH_ORIGIN);
    } else {
      imageURL = new URL(imagePath, window.location);
    }
    if (!['https:', 'http:'].includes(imageURL.protocol)) {
      throw new Error('Content Fragment images must use an HTTP URL.');
    }
    const image = document.createElement('img');
    image.src = imageURL.href;
    image.alt = '';
    imageField.replaceChildren(image);
  }
  return fields;
}

function nativeFields(element) {
  const fields = {};
  if (element.matches(NATIVE_ARTICLE)) {
    const fragmentPath = element.dataset.cmpContentfragmentPath;
    ELEMENTS.forEach(([name]) => {
      const value = element.querySelector(`.cmp-contentfragment__element--${name} > dd`);
      if (!value) return;
      const field = document.createElement('div');
      [...value.childNodes].forEach((node) => field.append(node.cloneNode(true)));
      if (/^\/content\/dam\/natixis-im\/(?:(?:en|fr|it|es|de)\/)?articles\/[^/]+$/.test(fragmentPath || '')) {
        field.dataset.aueResource = `urn:aemconnection:${fragmentPath}/jcr:content/data/master`;
        field.dataset.aueProp = name;
        field.dataset.aueType = name === 'main' ? 'richtext' : 'text';
        if (name === 'mainImage') field.dataset.aueType = 'reference';
      }
      fields[name.toLowerCase()] = field;
    });
  } else {
    const rows = [...element.children];
    const hasSummary = rows[2]?.firstElementChild?.textContent.trim() === 'Summary';
    const elements = hasSummary ? ELEMENTS : ELEMENTS.filter(([name]) => name !== 'summary');
    if (rows.length < elements.length || rows.length > ELEMENTS.length
      || !rows.slice(0, elements.length).every((row, index) => (
        row.matches('li') && row.firstElementChild?.matches('p')
      && row.firstElementChild.textContent.trim() === elements[index][1]
      ))) return null;
    rows.slice(0, elements.length).forEach((row, index) => {
      const field = document.createElement('div');
      [...row.childNodes].filter((node) => node !== row.firstElementChild)
        .forEach((node) => field.append(node.cloneNode(true)));
      fields[elements[index][0].toLowerCase()] = field;
    });
  }
  return fields;
}

function findNativeArticle(root) {
  const native = root.querySelector(NATIVE_ARTICLE);
  if (native) return nativeFields(native);
  return [...root.querySelectorAll('ul')].map(nativeFields).find(Boolean) || null;
}

function articleBlock(fields) {
  return buildBlock('article', ELEMENTS.map(([name]) => (
    [name, { elems: [...(fields[name.toLowerCase()]?.childNodes || [])] }]
  )));
}

async function bindNativeComponent(element, block) {
  const section = element.closest('[data-aue-type="container"][data-aue-resource]');
  if (!section || !isAuthoring()) return;
  const sectionPath = section.dataset.aueResource.replace(/^urn:aemconnection:/, '');
  if (!sectionPath.startsWith('/content/natixis-im/')) {
    throw new Error('Article component must belong to the Natixis AEM site.');
  }
  const { id } = element;
  const fragmentPath = element.dataset.cmpContentfragmentPath;
  const response = await fetch(`${sectionPath}.1.json`);
  if (!response.ok) throw new Error(`Article authoring lookup failed (${response.status}).`);
  const children = Object.entries(await response.json()).filter(([, value]) => (
    value && typeof value === 'object'
    && value['sling:resourceType'] === 'core/wcm/components/contentfragment/v1/contentfragment'
    && (fragmentPath ? value.fragmentPath === fragmentPath : !value.fragmentPath && value.model === 'article')
  ));
  const matches = await Promise.all(children.map(async ([name]) => {
    const path = `${sectionPath}/${encodeURIComponent(name)}`;
    const model = await fetch(`${path}.model.json`);
    if (!model.ok) throw new Error(`Article component model lookup failed (${model.status}).`);
    const exported = await model.json();
    const emptyMatch = children.length === 1
      && exported[':type'] === 'core/wcm/components/contentfragment/v1/contentfragment';
    return (id ? exported.id === id : emptyMatch) ? path : null;
  }));
  const paths = matches.filter(Boolean);
  if (paths.length !== 1) throw new Error('Unable to identify the native Article component uniquely.');
  block.dataset.aueResource = `urn:aemconnection:${paths[0]}`;
  block.dataset.aueType = 'component';
  block.dataset.aueBehavior = 'component';
  block.dataset.aueModel = 'article';
  block.dataset.aueLabel = t('articleComponent');
}

export function buildArticleBlocks(main, moveInstrumentation) {
  const candidates = main.querySelectorAll(`${NATIVE_ARTICLE}, :scope > div > ul`);
  candidates.forEach((element) => {
    const fields = nativeFields(element);
    if (!fields) return;
    const block = articleBlock(fields);
    ELEMENTS.forEach(([name], index) => {
      const field = fields[name.toLowerCase()];
      if (field) moveInstrumentation(field, block.children[index].children[1]);
    });
    moveInstrumentation(element, block);
    if (element.matches(NATIVE_ARTICLE)) {
      bindNativeComponent(element, block).catch((error) => {
        // eslint-disable-next-line no-console
        console.error('Unable to connect native Article authoring controls.', error);
      });
    }
    if (element.matches('ul') && element.previousElementSibling?.matches('h3')) {
      element.previousElementSibling.remove();
    }
    element.replaceWith(block);
  });
  const markers = isAuthoring()
    ? [...main.querySelectorAll('div[hidden][data-cmp-contentfragment-vcf-templates-api]')] : [];
  if (!markers.length && main.isConnected
    && pagePath() === '/template/article' && !main.querySelector('.article')) {
    markers.push(null);
  }
  markers.forEach((marker) => {
    const section = marker?.closest('[data-aue-type="container"]') || main.firstElementChild;
    if (!section) return;
    const block = buildBlock('article', '');
    block.dataset.articleTemplate = 'empty';
    if (marker) {
      bindNativeComponent(marker, block).catch((error) => {
        // eslint-disable-next-line no-console
        console.error('Unable to connect empty Article template authoring controls.', error);
      });
      marker.replaceWith(block);
    } else {
      section.append(block);
    }
  });
}

export function readArticle(block) {
  const fields = {};
  [...block.children].forEach((row) => {
    const [key, value] = row.children;
    if (key && value) fields[key.textContent.trim().toLowerCase()] = value;
  });
  if (!fields.title?.textContent.trim() || !fields.main?.textContent.trim()) {
    throw new Error('Article content must include title and main fields.');
  }
  return fields;
}

export async function fetchArticle(reference) {
  const { url, content } = validPageURL(reference);
  const response = await fetch(content);
  if (!response.ok) throw new Error(`Article request failed (${response.status}): ${content.pathname}`);
  const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
  const native = findNativeArticle(doc);
  const block = native ? articleBlock(native) : doc.querySelector('.article');
  if (!block) throw new Error(`No Article content found: ${content.pathname}`);
  block.querySelectorAll('img[src], source[srcset], a[href]').forEach((element) => {
    ['src', 'href'].forEach((attribute) => {
      const value = element.getAttribute(attribute);
      if (value?.startsWith('./')) {
        element.setAttribute(attribute, new URL(value, content).href);
      }
    });
    const srcset = element.getAttribute('srcset');
    if (srcset) {
      element.setAttribute('srcset', srcset.split(',').map((candidate) => {
        const [source, ...descriptor] = candidate.trim().split(/\s+/);
        return [new URL(source, content).href, ...descriptor].join(' ');
      }).join(', '));
    }
  });
  return { fields: resolveArticleFields(readArticle(block)), url };
}

export function showArticleError(block, error) {
  const message = document.createElement('p');
  message.className = 'article-error';
  message.setAttribute('role', 'status');
  message.textContent = t('articleUnavailable', getLocale());
  block.replaceChildren(message);
  // eslint-disable-next-line no-console
  console.error(error);
}
