const SITE_ROOT = '/content/natixis-im';

const MESSAGES = {
  en: {
    name: 'English',
    menu: 'Menu',
    close: 'Close',
    navigation: 'Main navigation',
    language: 'Language',
    languageUnavailable: 'This page is not available in the selected language.',
    navigationUnavailable: 'Navigation is temporarily unavailable.',
    footerUnavailable: 'Footer is temporarily unavailable.',
    readInsight: 'Read insight',
    skip: 'Skip to content',
    articleUnavailable: 'This insight is temporarily unavailable. Please try again later.',
    articleComponent: 'Article (Content Fragment)',
    articleTemplate: 'Article template',
    selectFragment: 'Select an Article Content Fragment in the component properties to begin.',
  },
  fr: {
    name: 'Français',
    menu: 'Menu',
    close: 'Fermer',
    navigation: 'Navigation principale',
    language: 'Langue',
    languageUnavailable: "Cette page n'est pas disponible dans la langue sélectionnée.",
    navigationUnavailable: 'La navigation est temporairement indisponible.',
    footerUnavailable: 'Le pied de page est temporairement indisponible.',
    readInsight: "Lire l'article",
    skip: 'Aller au contenu',
    articleUnavailable: 'Ce contenu est temporairement indisponible. Veuillez réessayer plus tard.',
    articleComponent: 'Article (Content Fragment)',
    articleTemplate: "Modèle de page d'article",
    selectFragment: 'Sélectionnez un Content Fragment Article dans les propriétés du composant pour commencer.',
  },
  it: {
    name: 'Italiano',
    menu: 'Menu',
    close: 'Chiudi',
    navigation: 'Navigazione principale',
    language: 'Lingua',
    languageUnavailable: 'Questa pagina non è disponibile nella lingua selezionata.',
    navigationUnavailable: 'La navigazione è temporaneamente non disponibile.',
    footerUnavailable: 'Il piè di pagina è temporaneamente non disponibile.',
    readInsight: "Leggi l'articolo",
    skip: 'Vai al contenuto',
    articleUnavailable: 'Questo contenuto è temporaneamente non disponibile. Riprova più tardi.',
    articleComponent: 'Articolo (Content Fragment)',
    articleTemplate: 'Modello di articolo',
    selectFragment: 'Seleziona un Content Fragment Articolo nelle proprietà del componente per iniziare.',
  },
  es: {
    name: 'Español',
    menu: 'Menú',
    close: 'Cerrar',
    navigation: 'Navegación principal',
    language: 'Idioma',
    languageUnavailable: 'Esta página no está disponible en el idioma seleccionado.',
    navigationUnavailable: 'La navegación no está disponible temporalmente.',
    footerUnavailable: 'El pie de página no está disponible temporalmente.',
    readInsight: 'Leer artículo',
    skip: 'Ir al contenido',
    articleUnavailable: 'Este contenido no está disponible temporalmente. Inténtalo de nuevo más tarde.',
    articleComponent: 'Artículo (Content Fragment)',
    articleTemplate: 'Plantilla de artículo',
    selectFragment: 'Selecciona un Content Fragment de artículo en las propiedades del componente para comenzar.',
  },
  de: {
    name: 'Deutsch',
    menu: 'Menü',
    close: 'Schließen',
    navigation: 'Hauptnavigation',
    language: 'Sprache',
    languageUnavailable: 'Diese Seite ist in der ausgewählten Sprache nicht verfügbar.',
    navigationUnavailable: 'Die Navigation ist vorübergehend nicht verfügbar.',
    footerUnavailable: 'Die Fußzeile ist vorübergehend nicht verfügbar.',
    readInsight: 'Artikel lesen',
    skip: 'Zum Inhalt springen',
    articleUnavailable: 'Dieser Inhalt ist vorübergehend nicht verfügbar. Bitte versuchen Sie es später erneut.',
    articleComponent: 'Artikel (Content Fragment)',
    articleTemplate: 'Artikelvorlage',
    selectFragment: 'Wählen Sie in den Komponenteneigenschaften ein Artikel-Content-Fragment aus, um zu beginnen.',
  },
};

export const LOCALES = Object.keys(MESSAGES);

export function isAuthoring() {
  return window.location.pathname.startsWith(`${SITE_ROOT}/`);
}

export function publicPath(pathname = window.location.pathname) {
  const path = pathname.replace(/^\/content\/natixis-im(?=\/|$)/, '')
    .replace(/(\.plain)?\.html$/, '').replace(/\/index$/, '/');
  return path || '/';
}

export function getLocale(pathname = window.location.pathname) {
  const candidate = publicPath(pathname).split('/')[1];
  return LOCALES.includes(candidate) ? candidate : 'en';
}

export function t(key, locale = getLocale()) {
  return MESSAGES[locale][key];
}

export function pagePath(pathname = window.location.pathname) {
  const path = publicPath(pathname);
  const prefix = path.split('/')[1];
  return (LOCALES.includes(prefix) ? path.slice(prefix.length + 1) : path) || '/';
}

export function localePath(pathname, locale = getLocale()) {
  const legacyEnglish = locale === 'en'
    && !LOCALES.includes(publicPath().split('/')[1]);
  return `${legacyEnglish ? '' : `/${locale}`}${pagePath(pathname)}`;
}

export function pageURL(pathname) {
  const url = new URL(pathname, window.location);
  if (isAuthoring()) {
    const path = publicPath(url.pathname);
    url.pathname = `${SITE_ROOT}${path.endsWith('/') ? `${path}index` : path}.html`;
  }
  return url;
}

export function localizeLinks(root) {
  root.querySelectorAll('a[href]').forEach((link) => {
    const url = new URL(link.href, window.location);
    if (url.origin !== window.location.origin) return;
    const path = pagePath(url.pathname);
    if (path !== '/' && !/^\/insights(?:\/|$)/.test(path)) return;
    url.pathname = localePath(url.pathname);
    const localized = pageURL(url.href);
    link.href = `${localized.pathname}${url.search}${url.hash}`;
  });
}

export function sharedFragmentPath(name, configuredPath) {
  const path = configuredPath ? new URL(configuredPath, window.location).pathname : `/${name}`;
  const conventional = pagePath(path) === `/${name}`;
  return conventional ? pageURL(localePath(`/${name}`)).pathname : path;
}
