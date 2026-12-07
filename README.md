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

The homepage uses Hero (campaign and editorial variants), Columns, default content, section styles and Article list. Keep a single H1 in each page. The shared navigation expects three sections: linked brand image, navigation list (nested lists become accessible dropdowns), and utility links. The footer uses a three-column Columns block plus a disclosure section.

## Languages and routes

The five locales are `en`, `fr`, `it`, `es` and `de`. Native pages are under `/content/natixis-im/{locale}/`, published as `/{locale}/` and `/{locale}/insights/{slug}`. Keep the same article slugs across languages. Localized CFs live under `/content/dam/natixis-im/{locale}/articles/`. Surviving unprefixed English article routes keep their URLs and CF bindings without an automatic redirect. Their shared chrome and localized internal links, including those on the unprefixed Article starter, use `/en/`; root `index`, `nav` and `footer` pages are not required.

Header/footer default to the current locale's `nav`/`footer`. Standard shared-fragment metadata is localized too; custom fragment paths remain supported. Internal homepage/Insights links, document language, accessibility controls, errors and card actions follow the current locale. The shared `#latest-insights` homepage anchor remains available without replacing translated heading IDs. Authored translations come from AEM, never a JS copy of article content. The language switch preserves the equivalent route and fragment identifier. It checks availability before navigating; an unavailable translation leaves the reader on the current page with an explicit localized message.

Remove the old `EDS demonstration` utility item from authored nav content; the header also removes that exact legacy banner item. Retain appropriate source attribution and investment-risk disclosures in the authored content.

## Native Article Content Fragment component

Articles use the installed AEM Core Content Fragment component, `core/wcm/components/contentfragment/v1/contentfragment`. Its sole editable page field is `fragmentPath`, referencing a localized Article CF (or the legacy English `/content/dam/natixis-im/articles/{slug}`). AEM renders the actual fragment server-side; no CF fields are copied into authored page text.

Both `fragmentPath` and the Article list's `fragments` use the dedicated Universal Editor `aem-content-fragment` picker, rooted at `/content/dam/natixis-im` and restricted to `/conf/natixis-im/settings/dam/cfm/models/article`. The Article field selects one fragment; the list selects multiple. No variation picker is exposed; native Articles retain the `master` variation.

The frontend decorates both the native Core component's description list in Author and its verified EDS-normalized list of label/value items. The five `elementNames` and their labels below are part of this rendering contract; keep them ordered and synchronized with the CF model. Article cards fetch the corresponding native Article page's `.plain.html`, not a separate CF endpoint. An Article page renders its own supplied content without fetching itself. Cross-origin article requests are rejected.

The model contract is `/conf/natixis-im/settings/dam/cfm/models/article`:

| CF field | CF model label | Type | Use |
| --- | --- | --- | --- |
| `title` | Title | Text | Article H1 and card heading |
| `author` | Author | Text | Optional verified source attribution |
| `summary` | Summary | Plain text | One paragraph highlighting a real point of the article; supplies card text |
| `main` | Main | Rich text | Article body, including preserved translated source/disclosure links |
| `mainImage` | Main image | DAM image reference | Article and card image |

Keep technical labels/order identical across languages; translate values. The obsolete `pageLink` field is not consumed or rendered. Its removal does not remove anchors in `main`. Cards require an explicit nonempty `summary`; they do not derive it from `main`.

### AEM component properties

Use these properties on each native Article component, including the Article page template:

```json
{
  "sling:resourceType": "core/wcm/components/contentfragment/v1/contentfragment",
  "name": "Article",
  "model": "article",
  "modelFields": ["fragmentPath@reference"],
  "fragmentPath": "/content/dam/natixis-im/{locale}/articles/{slug}",
  "variationName": "master",
  "displayMode": "multi",
  "elementNames": ["title", "author", "summary", "main", "mainImage"]
}
```

`elementNames` and `modelFields` are multi-valued JCR String properties. Article list blocks retain the generic Franklin block resource type and `fragments` reference array with `modelFields=["fragments@reference"]`; this metadata is required to serialize their links. When migrating the earlier generic Article block, replace `fragment` with `fragmentPath` and change its resource type. Preserve unrelated page properties.

In Author only, the adapter resolves the real component node using its section children and the Core component model's exact exported ID, then adds Universal Editor component instrumentation. It does not infer a node name from a hash. CF-field instrumentation points to the fragment's master data. These same-origin Author reads are for authoring metadata only; public readers receive server-rendered CF content through EDS.

Core Content Fragment renders image references as text. `PUBLISH_ORIGIN` in `scripts/article.js` is the site's verified public AEM Publish origin, used by both Author and EDS rendering. Native Author pages do not include repository-defined custom head metadata, so image rendering must not depend on it. No reader requests authenticated Author DAM. Publish the referenced DAM assets and verify anonymous image delivery before using them here. Image URLs are restricted to HTTP(S), and CMS rich text is already rendered by the native Core component. Optional author/image fields may be empty; title and main are required for an article, and summary is required for cards.

## Visible Article starter page

`/content/natixis-im/template/article` is the visible reusable starter in the Sites tree, separate from the technical template under `/conf`. Keep it out of public navigation, lists and publication by default. It contains instructions and one empty native Core CF component in its own authoring section, with the same model/elementNames as above but **no `fragmentPath`** and no sample content.

The frontend displays an explicit authoring prompt instead of an unavailable-article error. For an empty component, its unique actual node in the section and exported resource type establish UE selection; no path is guessed from a hash or hardcoded child name. Keep one empty CF component per section. A temporary H1 is shown only while no CF is selected, so the chosen fragment supplies the real article H1. Do not persist a scaffold H1 that would duplicate it when the starter is copied.

Preview the native Article pages after CF updates, then refresh homepage/listing preview. Verify actual EDS `.plain.html` contains the five label/value items. This integration needs no json2html, external worker, custom `/apps` component or Java deployment. The installed Core component and its HTML contract were verified in this environment; the [standard Franklin modeling guidance](https://www.aem.live/developer/component-model-definitions) does not generally guarantee arbitrary Core component markup, so preserve the focused rendering checks when upgrading AEM. The generated definitions have a documented ESLint exception for `xwalk/no-custom-resource-types`, whose fixed prefix allowlist excludes the installed Core CF component; other modeling checks remain enabled.

The `drafts/insights/` files are local test fixtures for the observed normalized markup, not deployed article snapshots. They are excluded from EDS delivery by `.hlxignore`. The local fixture server performs no Author writes, DAM uploads or publication.

After changing any block/model partial, run `npm run build:json` and `npm run lint`. Keep generated component definitions, models and filters in sync.
