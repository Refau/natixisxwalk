/* eslint-disable max-len, no-restricted-syntax, no-await-in-loop, no-nested-ternary, no-continue */
export default async function deploy() {
  if (window.location.origin !== 'https://author-p144258-e1701952.adobeaemcloud.com') {
    throw new Error('Not the authorized Author origin');
  }
  const operations = [{
    path: '/content/natixis-im/insights/the-case-for-global-smid-cap/jcr:content/root/section/article',
    expected: {
      displayMode: 'multi', elementNames: ['title', 'author', 'main', 'mainImage', 'pageLink'], fragmentPath: '/content/dam/natixis-im/articles/the-case-for-global-smid-cap', 'jcr:primaryType': 'nt:unstructured', model: 'article', modelFields: ['fragmentPath@reference'], name: 'Article', 'sling:resourceType': 'core/wcm/components/contentfragment/v1/contentfragment', text: "The case for global small- and mid-cap equity Title The case for global small- and mid-cap equity Author Main Explore Natixis Investment Managers' discussion of global small- and mid-cap equities, active research and portfolio diversification. This demo provides a short editorial introduction, not the complete research article. Read the original article and its important disclosures at Natixis Investment Managers. For information only; not investment advice. All investing involves risk, including loss of principal. Main image /content/dam/natixis-im/images/the-case-for-global-smid-cap.jpg Public page URL or path https://www.im.natixis.com/en-us/insights/equities/2026/the-case-for-global-smid-cap", variationName: 'master',
    },
    create: false,
    form: { elementNames: ['title', 'author', 'summary', 'main', 'mainImage'], 'text@Delete': 'true' },
  }, {
    path: '/content/natixis-im/insights/bill-nygren-on-warren-buffett/jcr:content/root/section/article',
    expected: {
      displayMode: 'multi', elementNames: ['title', 'author', 'main', 'mainImage', 'pageLink'], fragmentPath: '/content/dam/natixis-im/articles/bill-nygren-on-warren-buffett', 'jcr:primaryType': 'nt:unstructured', model: 'article', modelFields: ['fragmentPath@reference'], name: 'Article', 'sling:resourceType': 'core/wcm/components/contentfragment/v1/contentfragment', variationName: 'master',
    },
    create: false,
    form: { elementNames: ['title', 'author', 'summary', 'main', 'mainImage'], 'text@Delete': 'true' },
  }, {
    path: '/content/natixis-im/insights/tax-loss-harvesting-what-it-is-how-to-explain-to-clients/jcr:content/root/section/article',
    expected: {
      displayMode: 'multi', elementNames: ['title', 'author', 'main', 'mainImage', 'pageLink'], fragmentPath: '/content/dam/natixis-im/articles/tax-loss-harvesting-what-it-is-how-to-explain-to-clients', 'jcr:primaryType': 'nt:unstructured', model: 'article', modelFields: ['fragmentPath@reference'], name: 'Article', 'sling:resourceType': 'core/wcm/components/contentfragment/v1/contentfragment', variationName: 'master',
    },
    create: false,
    form: { elementNames: ['title', 'author', 'summary', 'main', 'mainImage'], 'text@Delete': 'true' },
  }, {
    path: '/conf/natixis-im/settings/wcm/templates/article/jcr:content/root/section/article',
    expected: {
      displayMode: 'multi', elementNames: ['title', 'author', 'main', 'mainImage', 'pageLink'], 'jcr:primaryType': 'nt:unstructured', model: 'article', modelFields: ['fragmentPath@reference'], name: 'Article', 'sling:resourceType': 'core/wcm/components/contentfragment/v1/contentfragment', variationName: 'master',
    },
    create: false,
    form: { elementNames: ['title', 'author', 'summary', 'main', 'mainImage'], 'text@Delete': 'true' },
  }];
  const phase = 'native-components';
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
