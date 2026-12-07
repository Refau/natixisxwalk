/* eslint-disable max-len, no-restricted-syntax, no-await-in-loop, no-nested-ternary, no-continue */
export default async function deploy() {
  if (window.location.origin !== 'https://author-p144258-e1701952.adobeaemcloud.com') {
    throw new Error('Not the authorized Author origin');
  }
  const operations = [{
    path: '/content/natixis-im/index/jcr:content',
    expected: {
      'cq:template': '/libs/core/franklin/templates/page', 'jcr:description': 'An Edge Delivery Services demonstration inspired by Natixis Investment Managers. Explore investment perspectives and insights.', 'jcr:primaryType': 'cq:PageContent', 'jcr:title': 'Index', modelFields: ['keywords@text'], pageTitle: 'Natixis Investment Managers | EDS demonstration', 'sling:resourceType': 'core/franklin/components/page/v1/page',
    },
    create: false,
    form: { pageTitle: 'Natixis Investment Managers', 'jcr:description': 'Explore investment perspectives and insights from Natixis Investment Managers.' },
  }, {
    path: '/content/natixis-im/index/jcr:content/root/section_7/content_0', expected: { 'jcr:primaryType': 'nt:unstructured', 'sling:resourceType': 'core/franklin/components/text/v1/text', text: '<p><strong>Demonstration website.</strong> Inspired by <a href="https://www.im.natixis.com/en-us/home">Natixis Investment Managers</a>. Not an official investment service. Images are managed in AEM Assets.</p>' }, create: false, form: { ':operation': 'delete' },
  }, {
    path: '/content/natixis-im/nav/jcr:content/root/section_2/content_0', expected: { 'jcr:primaryType': 'nt:unstructured', 'sling:resourceType': 'core/franklin/components/text/v1/text', text: '<ul><li>United States · English</li><li><a href="https://www.im.natixis.com/en-us/about/contact-us">Contact us</a></li><li>EDS demonstration</li></ul>' }, create: false, form: { text: '<ul><li>United States · English</li><li><a href="https://www.im.natixis.com/en-us/about/contact-us">Contact us</a></li></ul>' },
  }, {
    path: '/content/natixis-im/footer/jcr:content/root/section_0/content_0/row1/col1/content_2', expected: { 'jcr:primaryType': 'nt:unstructured', 'sling:resourceType': 'core/franklin/components/text/v1/text', text: '<p>Edge Delivery Services demonstration.</p>' }, create: false, form: { ':operation': 'delete' },
  }];
  const phase = 'legacy-banners';
  const ignored = (key) => key.startsWith('jcr:created') || key.startsWith('jcr:lastModified')
    || key.startsWith('cq:last') || key.startsWith('jcr:baseVersion') || key.startsWith('jcr:version')
    || key === 'jcr:uuid' || key === 'jcr:predecessors' || key === 'jcr:isCheckedOut'
    || key === 'jcr:mixinTypes' || key.startsWith('@') || key === 'cq:isDelivered';
  const properties = (node) => Object.fromEntries(Object.entries(node)
    .filter(([key, value]) => !ignored(key) && (value === null || typeof value !== 'object' || Array.isArray(value)))
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
  const before = await Promise.all(operations.map(async (operation) => {
    const response = await fetch(`${operation.path}.1.json`, {
      credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(20000),
    });
    if (operation.create && response.status === 404) return null;
    if (!response.ok) throw new Error(`${phase}: ${operation.path} HTTP ${response.status}; no writes`);
    const node = await response.json();
    const current = properties(node);
    if (operation.create || JSON.stringify(current) !== JSON.stringify(operation.expected)) {
      throw new Error(`${phase}: source changed at ${operation.path}; stop and recapture before any write`);
    }
    return node;
  }));
  const backup = JSON.stringify({
    phase,
    capturedAt: new Date().toISOString(),
    nodes: operations.map((operation, index) => ({ path: operation.path, node: before[index] })),
  });
  const backupKey = `natixis-multilingual-${phase}-before`;
  localStorage.setItem(backupKey, backup);
  const backupSha256 = Array.from(
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(backup))),
    (value) => value.toString(16).padStart(2, '0'),
  ).join('');
  const tokenResponse = await fetch('/libs/granite/csrf/token.json', {
    credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(20000),
  });
  if (!tokenResponse.ok) throw new Error(`CSRF HTTP ${tokenResponse.status}; no writes`);
  const csrf = await tokenResponse.json();
  if (typeof csrf.token !== 'string' || !csrf.token) throw new Error('CSRF token missing');
  // Model operation order is significant: the summary is inserted before main.
  for (const operation of operations) {
    const form = new FormData();
    for (const [key, value] of Object.entries(operation.form)) {
      if (Array.isArray(value)) {
        form.append(`${key}@TypeHint`, 'String[]');
        value.forEach((item) => form.append(key, item));
      } else {
        form.append(key, String(value));
      }
    }
    const response = await fetch(operation.path, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'CSRF-Token': csrf.token, Accept: 'application/json' },
      body: form,
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) throw new Error(`${phase}: ${operation.path} POST HTTP ${response.status}; partial state possible, inspect before retrying`);
  }
  const verified = await Promise.all(operations.map(async (operation) => {
    const response = await fetch(`${operation.path}.1.json`, {
      credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(20000),
    });
    if (operation.form[':operation'] === 'delete') {
      if (response.status !== 404) throw new Error(`Deletion not verified: ${operation.path} HTTP ${response.status}`);
      return { path: operation.path, deleted: true };
    }
    if (!response.ok) throw new Error(`Readback HTTP ${response.status}: ${operation.path}`);
    const node = await response.json();
    for (const [key, value] of Object.entries(operation.form)) {
      if (key.startsWith(':')) continue;
      if (key.endsWith('@Delete')) {
        if (Object.hasOwn(node, key.slice(0, -7))) throw new Error(`Property deletion not verified: ${operation.path}/${key}`);
      } else if (JSON.stringify(node[key]) !== JSON.stringify(value)) {
        throw new Error(`Property readback mismatch: ${operation.path}/${key}`);
      }
    }
    return { path: operation.path, verified: true };
  }));
  return {
    phase, verified, backupKey, backupSha256, published: false,
  };
}
