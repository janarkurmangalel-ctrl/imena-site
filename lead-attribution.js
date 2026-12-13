(() => {
  const storageKey = 'imena.leadAttribution';
  const utmNames = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  const params = new URLSearchParams(window.location.search);
  const utm = {};

  for (const name of utmNames) {
    const value = params.get(name)?.trim().slice(0, 255);
    if (value) utm[name] = value;
  }

  const referrer = document.referrer ? new URL(document.referrer) : null;
  const siteDomain = window.location.hostname.replace(/^www\./, '');
  const isExternal = referrer
    && ['http:', 'https:'].includes(referrer.protocol)
    && referrer.hostname.replace(/^www\./, '') !== siteDomain;
  const currentEntry = {
    landingPath: window.location.pathname,
    referrerHost: isExternal ? referrer.hostname : '',
    utm
  };

  // Keep the entry when a visitor moves from a service page to the form on the homepage.
  let attribution = currentEntry;
  try {
    const storage = window.sessionStorage;
    if (!isExternal && Object.keys(utm).length === 0) {
      attribution = JSON.parse(storage.getItem(storageKey)) || currentEntry;
    }
    storage.setItem(storageKey, JSON.stringify(attribution));
  } catch {
    // The form can still submit when browser storage is unavailable.
  }

  window.imenaLeadAttribution = attribution;
})();
