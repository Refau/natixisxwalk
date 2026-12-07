/* eslint-disable max-len, no-restricted-syntax, no-await-in-loop, no-nested-ternary, no-continue */
export default async function deploy() {
  if (window.location.origin !== 'https://author-p144258-e1701952.adobeaemcloud.com') {
    throw new Error('Not the authorized Author origin');
  }
  const operations = [{
    path: '/content/dam/natixis-im/articles/the-case-for-global-smid-cap/jcr:content/data/master',
    expected: {
      author: '', 'jcr:primaryType': 'nt:unstructured', main: "<p>Explore Natixis Investment Managers' discussion of global small- and mid-cap equities, active research and portfolio diversification. This demo provides a short editorial introduction, not the complete research article.</p><p><a href=\"https://www.im.natixis.com/en-us/insights/equities/2026/the-case-for-global-smid-cap\">Read the original article and its important disclosures at Natixis Investment Managers.</a></p><p>For information only; not investment advice. All investing involves risk, including loss of principal.</p>", 'main@ContentType': 'text/html', mainImage: '/content/dam/natixis-im/images/the-case-for-global-smid-cap.jpg', pageLink: 'https://www.im.natixis.com/en-us/insights/equities/2026/the-case-for-global-smid-cap', title: 'The case for global small- and mid-cap equity',
    },
    create: false,
    form: { summary: 'Global small- and mid-cap equities are examined through active research and portfolio diversification.', 'pageLink@Delete': 'true' },
  }, {
    path: '/content/dam/natixis-im/articles/bill-nygren-on-warren-buffett/jcr:content/data/master',
    expected: {
      author: 'William C. Nygren, CFA', 'jcr:primaryType': 'nt:unstructured', main: "<p>William C. Nygren reflects on Warren Buffett's influence on Harris | Oakmark, including business quality, intangible assets and clear communication with investors. This is a short demo introduction to his commentary, not a reproduction of the full article.</p><p><a href=\"https://www.im.natixis.com/en-us/insights/equities/2026/bill-nygren-on-warren-buffett\">Read the original commentary and important disclosures at Natixis Investment Managers.</a></p><p>For information only; not investment advice. All investing involves risk, including loss of principal.</p>", 'main@ContentType': 'text/html', mainImage: '/content/dam/natixis-im/images/bill-nygren-on-warren-buffett.jpg', pageLink: 'https://www.im.natixis.com/en-us/insights/equities/2026/bill-nygren-on-warren-buffett', title: 'Thank you, Mr. Buffett!',
    },
    create: false,
    form: { summary: "William C. Nygren highlights Warren Buffett's influence on Harris | Oakmark, especially business quality, intangible assets and clear investor communication.", 'pageLink@Delete': 'true' },
  }, {
    path: '/content/dam/natixis-im/articles/tax-loss-harvesting-what-it-is-how-to-explain-to-clients/jcr:content/data/master',
    expected: {
      author: 'Gregory V. Kanarian, CFA', 'jcr:primaryType': 'nt:unstructured', main: '<p>Gregory V. Kanarian introduces tax loss harvesting and discusses its place in a broader tax-management approach, including wash-sale restrictions and direct indexing. This short demo summary does not reproduce the full article or provide tax guidance.</p><p><a href="https://www.im.natixis.com/en-us/insights/tax-management/2025/tax-loss-harvesting-what-it-is-how-to-explain-to-clients">Read the original explanation and important disclosures at Natixis Investment Managers.</a></p><p>For information only; not investment or tax advice. Consult qualified advisers about your circumstances. All investing involves risk.</p>', 'main@ContentType': 'text/html', mainImage: '/content/dam/natixis-im/images/tax-loss-harvesting-what-it-is-how-to-explain-to-clients.jpg', pageLink: 'https://www.im.natixis.com/en-us/insights/tax-management/2025/tax-loss-harvesting-what-it-is-how-to-explain-to-clients', title: 'Tax loss harvesting: What it is and how to explain it to clients',
    },
    create: false,
    form: { summary: 'Gregory V. Kanarian places tax loss harvesting within broader tax management, with attention to wash-sale restrictions and direct indexing.', 'pageLink@Delete': 'true' },
  }];
  const phase = 'original-fragments';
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
