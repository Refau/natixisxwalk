/* eslint-disable max-len, no-restricted-syntax, no-await-in-loop, no-nested-ternary, no-continue */
export default async function deploy() {
  if (window.location.origin !== 'https://author-p144258-e1701952.adobeaemcloud.com') {
    throw new Error('Not the authorized Author origin');
  }
  const operations = [{
    path: '/conf/natixis-im/settings/dam/cfm/models/article/jcr:content/model/cq:dialog/content/items/summary',
    expected: null,
    create: true,
    form: {
      'jcr:primaryType': 'nt:unstructured', listOrder: '3', translatable: 'true', valueType: 'string', metaType: 'text-single', required: 'on', name: 'summary', maxlength: '1000', fieldLabel: 'Summary', 'sling:resourceType': 'granite/ui/components/coral/foundation/form/textfield', fieldDescription: 'One plain-text paragraph highlighting a point from the article.', ':order': 'before main',
    },
  }, {
    path: '/conf/natixis-im/settings/dam/cfm/models/article/jcr:content/model/cq:dialog/content/items/main',
    expected: {
      'cfm-element': 'Main', 'default-mime-type': 'text/html', 'jcr:primaryType': 'nt:unstructured', listOrder: '3', metaType: 'text-multi', name: 'main', required: 'on', 'sling:resourceType': 'dam/cfm/admin/components/authoring/contenteditor/multieditor', translatable: 'true', valueType: 'string/multiline',
    },
    create: false,
    form: { listOrder: '4' },
  }, {
    path: '/conf/natixis-im/settings/dam/cfm/models/article/jcr:content/model/cq:dialog/content/items/mainImage',
    expected: {
      fieldLabel: 'Main image', filter: 'hierarchy', 'jcr:primaryType': 'nt:unstructured', listOrder: '4', metaType: 'reference', name: 'mainImage', nameSuffix: 'contentReference', required: 'on', rootPath: '/content/dam/natixis-im/images', showThumbnail: 'true', 'sling:resourceType': 'dam/cfm/models/editor/components/contentreference', validation: 'cfm.validation.contenttype.image', valueType: 'string/reference',
    },
    create: false,
    form: { listOrder: '5' },
  }, {
    path: '/conf/natixis-im/settings/dam/cfm/models/article/jcr:content/model/cq:dialog/content/items/pageLink',
    expected: {
      fieldLabel: 'Public page URL or path', 'jcr:primaryType': 'nt:unstructured', listOrder: '5', metaType: 'text-single', name: 'pageLink', required: 'on', 'sling:resourceType': 'granite/ui/components/coral/foundation/form/textfield', valueType: 'string',
    },
    create: false,
    form: { ':operation': 'delete' },
  }];
  const phase = 'shared-model';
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
