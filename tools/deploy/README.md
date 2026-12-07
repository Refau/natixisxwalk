# Natixis multilingual content transport

These are reviewed, site-owned deployment assets, not a public application API.
Nothing imports or executes the deployment modules automatically.

`natixis-multilingual-2.0.0.json` contains the exact content package as base64,
its byte length, filename and SHA-256:
`00c43422639c45e0bc89fe3afa7d56d4d3d083101891ad76950ee50a609f7c97`.
Decode and verify the checksum before uploading through AEM Package Manager.
The package has merge filters limited to the five locale page/CF folders and
the visible template folder. It does not replace the shared model or existing
English pages, contain binaries, or publish content.

Each JavaScript module exports an async `default` function. An authenticated
operator must explicitly invoke it on the configured Author origin. The phases
are `shared-model`, `original-fragments`, `native-components`,
`technical-template-scaffold`, and `legacy-banners`. They preserve the reviewed
expected-state guards, create a local browser backup before writing, and verify
their exact changes. They obtain CSRF protection from the current authenticated
session at execution time; no tokens, credentials or captured backups are
distributed here. Imports alone do not request a token or make content changes.

Use the site's same-origin Author resource proxy
`/content/natixis-im.resource/tools/deploy/` for operator-controlled transport.
Verify module bytes against `manifest.json` and revalidate the proxy/browser
cache before execution. Stop on any guard or readback failure. Partial writes
are possible; inspect live state and the local backup instead of retrying.
These are one-time guarded migrations, not idempotent jobs.

Coordinate the frontend release with refreshing the original three Article
pages in **Preview**. New cards require the explicit `summary` field. Publish
translated content to Preview separately after installation and verification;
keep `/template/article` out of public navigation and publication by default.
No helper enables Live publication.
