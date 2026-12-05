'use strict';

const DorkLanguage = (() => {
  const storageKey = 'dorkcraft.language.v1';
  const supported = value => value === 'tr' || value === 'en';

  function read(fallback = 'tr') {
    try {
      const value = localStorage.getItem(storageKey);
      if (supported(value)) return value;

      // Older DorkCraft workspaces stored their language with the drafts.
      const legacy = JSON.parse(localStorage.getItem('dorkcraft.workspace.v1'))?.language;
      if (supported(legacy)) return legacy;
    } catch { /* Keep the current language when browser storage is unavailable. */ }
    return fallback;
  }

  function write(value) {
    if (!supported(value)) return;
    try { localStorage.setItem(storageKey, value); }
    catch { /* The selector still controls the language for this page. */ }
  }

  return { read, write };
})();
