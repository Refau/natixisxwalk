import { fetchArticle, showArticleError } from '../../scripts/article.js';
import { moveInstrumentation } from '../../scripts/scripts.js';
import { t } from '../../scripts/locales.js';

export default async function decorate(block) {
  const references = [...block.querySelectorAll('a[href]')];
  if (!references.length) {
    showArticleError(block, new Error('Article list requires at least one published fragment reference.'));
    return;
  }
  const list = document.createElement('ul');
  await Promise.all(references.map(async (reference) => {
    const item = document.createElement('li');
    moveInstrumentation(reference.closest('div'), item);
    list.append(item);
    try {
      const { fields, url } = await fetchArticle(reference.href);
      const image = fields.mainimage?.querySelector('img');
      const link = document.createElement('a');
      link.href = url.pathname;
      link.className = 'article-list-link';
      if (image) {
        image.loading = 'lazy';
        image.alt = '';
        const picture = image.closest('picture');
        link.append(picture || image);
      }
      const body = document.createElement('div');
      body.className = 'article-list-body';
      const heading = document.createElement('h3');
      heading.textContent = fields.title.textContent.trim();
      const summary = document.createElement('p');
      const text = fields.summary?.textContent.trim();
      if (!text) throw new Error('Article cards require an authored Content Fragment summary.');
      summary.textContent = text.length > 180 ? `${text.slice(0, 177).replace(/\s+\S*$/, '')}...` : text;
      const action = document.createElement('span');
      action.className = 'article-list-action';
      action.textContent = t('readInsight');
      body.append(heading, summary, action);
      link.append(body);
      item.append(link);
    } catch (error) {
      showArticleError(item, error);
    }
  }));
  block.replaceChildren(list);
}
