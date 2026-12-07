export default function decorate(block) {
  [...block.children].forEach((row) => {
    if (row.querySelector('picture')) row.classList.add('hero-media');
    else row.classList.add('hero-content');
  });
  if (!block.querySelector('picture')) block.classList.add('hero-no-image');
}
