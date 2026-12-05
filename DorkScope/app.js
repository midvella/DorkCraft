(() => {
  'use strict';

  const element = id => document.getElementById(id);
  const languageSelect = element('language');
  const category = element('category');
  const target = element('target');
  const targetLabel = element('targetLabel');
  const templateResults = element('templateResults');
  const templateNotice = element('templateNotice');
  const customPanel = element('customPanel');
  const customResults = element('customResults');
  const customNotice = element('customNotice');
  const site = element('site');
  const copyStatus = element('copyStatus');
  const queryRow = element('queryRow');
  const modeButtons = document.querySelectorAll('.scope-modes button');
  const { categories, filetypes } = DorkScopeCatalog;
  const operatorFields = ['filetype', 'intitle', 'inurl', 'intext'];
  const staticText = [...document.querySelectorAll('[data-i18n]')].map(node => [node, node.textContent]);
  const staticAttributes = [...document.querySelectorAll('[data-i18n-attr]')].map(node => {
    const attribute = node.dataset.i18nAttr;
    return [node, attribute, node.getAttribute(attribute)];
  });
  let language = DorkLanguage.read();

  function t(message) {
    return language === 'en' && Object.hasOwn(DorkScopeEnglish, message) ? DorkScopeEnglish[message] : message;
  }

  function applyLanguage(nextLanguage) {
    language = nextLanguage;
    document.documentElement.lang = languageSelect.value = language;
    for (const [node, message] of staticText) node.textContent = t(message);
    for (const [node, attribute, message] of staticAttributes) node.setAttribute(attribute, t(message));
    for (const [index, item] of categories.entries()) category.options[index].textContent = t(item.label);
    updateCategory();
    renderCustom();
  }

  function clean(value) {
    return value.replace(/["`\r\n\t]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function singleDomain(value) {
    const domains = DorkCore.domains(value);
    if (domains.length !== 1 || /[\s,]/.test(value.trim())) {
      throw new Error('Tek bir alan adı veya URL gir.');
    }
    return domains[0];
  }

  function showNotice(notice, message) {
    notice.textContent = t(message);
    notice.hidden = !message;
  }

  function copyUsingTextarea(query) {
    const previousFocus = document.activeElement;
    const field = document.createElement('textarea');
    field.className = 'scope-clipboard';
    field.readOnly = true;
    field.value = query;
    document.body.append(field);
    field.select();
    try {
      return document.execCommand('copy');
    } finally {
      field.remove();
      previousFocus?.focus();
    }
  }

  async function copyQuery(query, button) {
    let copied = false;
    try {
      await navigator.clipboard.writeText(query);
      copied = true;
    } catch {
      try {
        copied = copyUsingTextarea(query);
      } catch {
        copied = false;
      }
    }

    const message = t(copied ? 'Kopyalandı' : 'Kopyalanamadı');
    button.textContent = message;
    copyStatus.textContent = message;
    setTimeout(() => {
      button.textContent = t('Kopyala');
    }, 1200);
  }

  function renderResults(container, entries) {
    const rows = entries.map(([label, query]) => {
      const row = queryRow.content.cloneNode(true);
      row.querySelector('.scope-result-label').textContent = t(label);
      row.querySelector('code').textContent = query;
      const editLink = row.querySelector('a');
      editLink.href = '../index.html#dorkscope=' + encodeURIComponent(query);
      editLink.textContent = t(editLink.textContent);
      const copyButton = row.querySelector('button');
      copyButton.textContent = t(copyButton.textContent);
      copyButton.addEventListener('click', () => copyQuery(query, copyButton));
      return row;
    });
    container.replaceChildren(...rows);
  }

  function renderTemplates() {
    const selected = categories[category.selectedIndex];
    const rawTarget = clean(target.value);
    let value = rawTarget;
    let message = rawTarget ? '' : 'Bir hedef yaz.';
    if (rawTarget && selected.target === 'domain') {
      try {
        value = singleDomain(rawTarget);
      } catch {
        message = 'Tek bir alan adı veya URL gir.';
      }
    }

    target.setAttribute('aria-invalid', String(Boolean(rawTarget && message)));
    showNotice(templateNotice, message);
    renderResults(templateResults, message ? [] : selected.templates.map(([label, query]) => [
      label,
      query.replaceAll('{target}', () => value),
    ]));
    copyStatus.textContent = '';
  }

  function renderCustom() {
    const rawSite = clean(site.value);
    let domain = '';
    let message = '';
    if (rawSite) {
      try {
        domain = singleDomain(rawSite);
      } catch {
        message = 'site: için tek bir alan adı veya URL gir.';
      }
    }

    const operators = [{ op: 'site:', value: domain }, ...operatorFields.map(id => ({
      op: id + ':',
      value: clean(element(id).value),
    }))];
    const query = DorkCore.buildQuery(operators, {
      keywords: clean(element('keyword').value),
      exact: clean(element('exact').value),
      exclude: clean(element('exclude').value).replace(/\s+/g, ','),
    });

    site.setAttribute('aria-invalid', String(Boolean(message)));
    showNotice(customNotice, message || (query ? '' : 'En az bir alan doldur.'));
    renderResults(customResults, !message && query ? [['Oluşturulan sorgu', query]] : []);
    copyStatus.textContent = '';
  }

  function updateCategory() {
    const needsDomain = categories[category.selectedIndex].target === 'domain';
    targetLabel.textContent = t(needsDomain ? 'Hedef (alan adı)' : 'Hedef (marka veya konu)');
    target.placeholder = needsDomain ? 'example.com' : t('Marka veya konu yaz');
    renderTemplates();
  }

  for (const { id, label } of categories) category.add(new Option(label, id));
  for (const type of filetypes) element('filetype').add(new Option(type, type));

  for (const button of modeButtons) {
    button.addEventListener('click', () => {
      for (const mode of modeButtons) {
        const active = mode === button;
        mode.setAttribute('aria-pressed', String(active));
        element(mode.getAttribute('aria-controls')).hidden = !active;
      }
      copyStatus.textContent = '';
    });
  }

  category.addEventListener('change', updateCategory);
  target.addEventListener('input', renderTemplates);
  customPanel.addEventListener('input', renderCustom);
  languageSelect.addEventListener('change', () => {
    DorkLanguage.write(languageSelect.value);
    applyLanguage(languageSelect.value);
  });
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    const preference = DorkLanguage.read(language);
    if (preference !== language) applyLanguage(preference);
  });
  applyLanguage(language);
})();
