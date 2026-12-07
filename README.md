# Natixis Investment Managers EDS demonstration

A responsive demonstration inspired by the public [Natixis IM homepage](https://www.im.natixis.com/en-us/home), using AEM authoring and Edge Delivery Services. It is not an official investment service.

## Environments
- Preview: https://main--natixisxwalk--Refau.aem.page/
- Live: https://main--natixisxwalk--Refau.aem.live/

## Documentation

Before using the aem-boilerplate, we recommend you to go through the documentation on [www.aem.live](https://www.aem.live/docs/), more specifically:
1. [AEM Authoring](https://www.aem.live/docs/aem-authoring)
2. [Universal Editor Tutorial](https://www.aem.live/developer/ue-tutorial)
3. [Component Model Definitions](https://www.aem.live/developer/component-model-definitions)
4. [Authoring Path Mapping](https://www.aem.live/developer/authoring-path-mapping)

## Prerequisites

- nodejs 20 or newer
- AEM Cloud Service release 2026.4 or newer

## Installation

```sh
npm i
```

## Linting

```sh
npm run lint
```

## Local homepage and article fixtures

```sh
npm ci
aem up --port 3007 --stop-other=false --no-open --html-folder drafts \
  --url https://main--natixisxwalk--refau.aem.page
```

Open `http://localhost:3007/`. The `drafts/` folder contains the home, shared navigation/footer and only the three articles linked under Latest insights. These are **local authoring fixtures**, not published CMS content. Source-site image URLs are temporary preview references; use the corresponding imported DAM assets when authoring in AEM. Source provenance is retained in the fixtures and their article source links. Article bodies are original short summaries, not full reproductions.

The homepage uses Hero (campaign and editorial variants), Columns, default content, section styles and Article list. Keep a single H1 in each page. The shared navigation expects three sections: linked brand image, navigation list (nested lists become accessible dropdowns), and utility links. The footer uses a three-column Columns block plus a disclosure section. Navigation and footer are loaded from `/nav` and `/footer`, or page metadata overrides.

## Article Content Fragment delivery

Articles are not duplicated into independently authored page fields. The Article and Article list models contain only single/multiple fragment references. Select fragments under `/content/dam/natixis-im/articles/`; these link to native Sites pages at `/insights/{slug}` and fetch their CF content from the separate overlay `/article-content/{slug}.plain.html`. This separation prevents an Article page from fetching its own reference-only markup. Same-origin `/insights/` or `/article-content/` links are also accepted. Cross-origin fragment requests are rejected; the browser never calls authenticated Author APIs.

The model contract is `/conf/natixis-im/settings/dam/cfm/models/article`:

| CF field | Type | Use |
| --- | --- | --- |
| `title` | Text | Article H1 and card heading |
| `author` | Text | Optional verified source attribution |
| `main` | Rich text | Article body; first paragraph supplies card summary |
| `mainImage` | DAM image reference | Article and card image |
| `pageLink` | Public URL | Original source link, not the internal EDS article route |

`cf-templates/article.html` is a Mustache template for Adobe's documented [Content Fragment overlay](https://www.aem.live/developer/content-fragment-overlay) / [json2html service](https://www.aem.live/developer/json2html). It expects the Assets API envelope `properties.elements.{field}.value` and emits an Article block with named rows. Only trusted CMS rich text (`main`) uses unescaped Mustache. Optional author/image/source fields may be empty; title and main are required. No custom Franklin CF expansion is assumed.

The integration requires authenticated administrator configuration **outside this repository**:

1. Assign `/conf/natixis-im` and the EDS configuration to the CF asset folder. Enable the Article CF model.
2. Preserve existing site mappings and add `/content/dam/natixis-im/articles/:/article-content/`. Include the DAM subtree and allowlist the Article model in `xwalk.content-fragment-overlay`. Native Sites pages under `/content/natixis-im/insights/` remain mapped to `/insights/`.
3. Configure the content-source overlay as `https://json2html.adobeaem.workers.dev/refau/natixisxwalk/{code-branch}`.
4. Configure json2html for `/article-content/`, with endpoint `https://author-p144258-e1701952.adobeaemcloud.com/api/assets/natixis-im/articles/{{id}}.json`, regex `/[^/]+$/`, template `/cf-templates/article.html`, `Accept: application/json`, and forwarded `Authorization`. The Assets HTTP API used by this documented recipe is deprecated; verify its availability and payload in this environment before activation.
5. Set `relativeURLPrefix` to the verified AEM Publish origin (documented environment: `https://publish-p144258-e1701952.adobeaemcloud.com`) so DAM references become ingestible absolute URLs. Publish the referenced DAM images and verify anonymous image delivery.
6. Make the template/code available on the intended branch, then preview each CF and verify `/article-content/{slug}.plain.html` contains the five named rows. Create each native Article page with one Article block (`name=Article`, `model=article`, `fragment=/content/dam/natixis-im/articles/{slug}`, `modelFields=["fragment@reference"]`), no duplicated CF fields. Article list blocks need `modelFields=["fragments@reference"]` alongside their `fragments` reference array. These native field annotations are persisted by AEM; omitting `modelFields` can produce an empty block even when the reference properties exist. Preview `/insights/{slug}` and the homepage with its three fragment references.

No overlay settings, Author content, DAM uploads, preview publication or live deployment are performed by the local fixture server. The templates and picker configuration still need authenticated AEM/Universal Editor end-to-end verification. The local article fixtures exercise the expected rendered HTML contract, not the actual Author API response.

After changing any block/model partial, run `npm run build:json` and `npm run lint`. Keep generated component definitions, models and filters in sync.
