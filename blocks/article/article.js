import {
  fetchArticle, readArticle, resolveArticleFields, showArticleError,
} from '../../scripts/article.js';
import { moveInstrumentation } from '../../scripts/scripts.js';
import { t } from '../../scripts/locales.js';

export default async function decorate(block) {
  if (block.dataset.articleTemplate === 'empty') {
    const prompt = document.createElement('p');
    prompt.className = 'article-template-prompt';
    prompt.setAttribute('role', 'status');
    prompt.textContent = t('selectFragment');
    if (!block.closest('main')?.querySelector('h1')) {
      const heading = document.createElement('h1');
      heading.textContent = t('articleTemplate');
      block.replaceChildren(heading, prompt);
    } else {
      block.replaceChildren(prompt);
    }
    return;
  }
  try {
    const reference = block.children.length === 1 ? block.querySelector('a') : null;
    const fields = reference ? (await fetchArticle(reference.href)).fields : readArticle(block);
    Object.values(fields).forEach((field) => {
      const wrapper = field.querySelector(':scope > [data-aue-prop]');
      if (wrapper) moveInstrumentation(wrapper, field);
    });
    resolveArticleFields(fields);
    const article = document.createElement('article');
    const heading = document.createElement('h1');
    heading.textContent = fields.title.textContent.trim();
    moveInstrumentation(fields.title, heading);
    article.append(heading);
    if (fields.author?.textContent.trim()) {
      const author = document.createElement('p');
      author.className = 'article-author';
      author.textContent = fields.author.textContent.trim();
      moveInstrumentation(fields.author, author);
      article.append(author);
    }
    const image = fields.mainimage?.querySelector('picture, img');
    if (image) {
      (image.querySelector('img') || image).loading = 'eager';
      const media = document.createElement('div');
      media.className = 'article-media';
      moveInstrumentation(fields.mainimage, media);
      media.append(image);
      article.append(media);
    }
    const { main } = fields;
    main.classList.add('article-body');
    article.append(main);
    block.replaceChildren(article);
  } catch (error) {
    showArticleError(block, error);
  }
}
