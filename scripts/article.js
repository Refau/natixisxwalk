function validPageURL(value) {
  const url = new URL(value, window.location);
  if (url.origin !== window.location.origin) {
    throw new Error('Article references must use a same-site URL or a root-relative DAM path.');
  }
  url.pathname = url.pathname.replace(/^\/content\/dam\/natixis-im\/articles\//, '/insights/');
  url.pathname = url.pathname.replace(/^\/article-content\//, '/insights/');
  if (!url.pathname.startsWith('/insights/')) {
    throw new Error('Article references must point to an Article fragment or a published /insights/ page.');
  }
  url.pathname = url.pathname.replace(/(\.plain)?\.html$/, '');
  url.search = '';
  url.hash = '';
  const content = new URL(url);
  content.pathname = url.pathname.replace(/^\/insights\//, '/article-content/');
  return { url, content };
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
  const response = await fetch(`${content.pathname}.plain.html`);
  if (!response.ok) throw new Error(`Article request failed (${response.status}): ${content.pathname}`);
  const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
  const block = doc.querySelector('.article');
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
  return { fields: readArticle(block), url };
}

export function showArticleError(block, error) {
  const message = document.createElement('p');
  message.className = 'article-error';
  message.setAttribute('role', 'status');
  message.textContent = 'This insight is temporarily unavailable. Please try again later.';
  block.replaceChildren(message);
  // eslint-disable-next-line no-console
  console.error(error);
}
