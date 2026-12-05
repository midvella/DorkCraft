'use strict';
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const appURL = process.env.APP_URL || 'http://127.0.0.1:8765';

async function recordExternalRequests(context, externalRequests) {
  const origin = new URL(appURL).origin;
  await context.route(/^https?:\/\//, route => {
    const url = route.request().url();
    if (new URL(url).origin === origin) return route.continue();
    externalRequests.push(url);
    return route.abort();
  });
}

async function checkLocalFonts(page, directory, fontResponses, faces, from = 0) {
  for (const [font, sample] of faces) {
    const loaded = await page.evaluate(async ([font, sample]) => {
      const matchingFaces = await document.fonts.load(font, sample);
      return matchingFaces.length > 0 && matchingFaces.every(face => face.status === 'loaded');
    }, [font, sample]);
    assert.equal(loaded, true, `${font} must load for ${sample}`);
  }
  const currentResponses = fontResponses.slice(from);
  assert.ok(currentResponses.length >= faces.length, 'expected local font files to be served');
  for (const response of currentResponses) {
    assert.ok(response.ok(), `font response failed for ${response.url()}`);
    assert.ok(response.url().startsWith(directory), `font outside shared fonts directory: ${response.url()}`);
  }
}

async function captureSearch(page) {
  await page.evaluate(() => {
    window.open = (url, target, features) => { window.testOpened = { url, target, features }; };
  });
}

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
    const externalRequests = [];
    await recordExternalRequests(context, externalRequests);
    const page = await context.newPage();
    const errors = [], fontResponses = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.request().resourceType() === 'font') fontResponses.push(response);
    });
    await page.goto(appURL);
    const workspaceURL = page.url();
    const fontDirectory = new URL('fonts/', workspaceURL).href;
    await checkLocalFonts(page, fontDirectory, fontResponses, [
      ['400 16px "JetBrains Mono"', 'çğıİöşü'],
      ['900 16px Orbitron', 'DORKCRAFT'],
    ]);
    await page.locator('#keywords').fill('annual report');
    await page.locator('#scope').fill('example.com, docs.example.com');
    await page.locator('#exact').fill('public data');
    const expected = '(site:example.com OR site:docs.example.com) (annual report "public data")';
    assert.equal(await page.locator('#outputBox').innerText(), expected);
    await page.locator('#saveName').fill('Araştırma'); await page.locator('#saveBtn').click();
    await page.reload(); assert.equal(await page.locator('#outputBox').innerText(), expected);
    await page.locator('[data-tab="library"]').click(); assert.match(await page.locator('#savedList').innerText(), /Araştırma/);
    await page.locator('#savedList').getByRole('button', { name: 'aç', exact: true }).click();
    assert.equal(await page.locator('#scope').inputValue(), ''); assert.equal(await page.locator('#customInput').inputValue(), expected);
    await page.locator('#customInput').fill('site:example.com "report');
    assert.match(await page.locator('#diagnostics').innerText(), /tırnak/);
    await page.locator('#clearBtn').click(); assert.equal(await page.locator('#customInput').inputValue(), '');
    assert.equal(await page.locator('#searchBtn').isDisabled(), true);
    await page.locator('#customInput').fill('filetype:pdf "rapor & veri"');
    await page.locator('#engine').selectOption('bing');
    await captureSearch(page);
    await page.locator('#searchBtn').click();
    const opened = await page.evaluate(() => window.testOpened);
    assert.equal(new URL(opened.url).hostname, 'www.bing.com'); assert.equal(new URL(opened.url).searchParams.get('q'), 'filetype:pdf "rapor & veri"'); assert.equal(opened.features, 'noopener,noreferrer');
    await page.locator('[data-tab="library"]').click(); assert.match(await page.locator('#historyList').innerText(), /rapor & veri/);
    const before = await page.locator('#savedList .dork-item').count();
    await page.locator('#importFile').setInputFiles({ name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({version:1, records:[{name:'valid',query:'report'}, {name:'invalid',query:3}]})) });
    await page.waitForFunction(() => document.getElementById('status').textContent.startsWith('İçe aktarılamadı'));
    assert.equal(await page.locator('#savedList .dork-item').count(), before);
    await page.locator('#importFile').setInputFiles({ name: 'valid.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({version:1, records:[{name:'<img src=x onerror=alert(1)>',query:'filetype:pdf'}, {name:'duplicate',query:expected}]})) });
    await page.waitForFunction(() => document.getElementById('status').textContent.startsWith('1 kayıt eklendi'));
    assert.equal(await page.locator('#savedList .dork-item').count(), before + 1); assert.equal(await page.locator('#savedList img').count(), 0);
    const downloadPromise = page.waitForEvent('download'); await page.locator('#exportBtn').click();
    const download = await downloadPromise; assert.equal(download.suggestedFilename(), 'dorkcraft-kayitlar.json');
    const stream = await download.createReadStream(); let contents = ''; for await (const chunk of stream) contents += chunk;
    assert.equal(JSON.parse(contents).records.length, before + 1);
    await page.locator('[data-tab="templates"]').click(); await page.locator('#templateSearch').fill('no-such-template-zz');
    assert.match(await page.locator('#templateCount').innerText(), /Eşleşen şablon yok/);
    await page.locator('#templateSearch').fill(''); await page.locator('#categoryFilter').selectOption({index:1});
    assert.equal(await page.locator('.cat-card').count(), 1);
    await page.locator('.cat-card').getByRole('button', {name:'düzenle',exact:true}).first().click(); assert.equal(await page.locator('#customInput').inputValue(), 'intitle:"index of" /');
    await page.locator('[data-tab="builder"]').click(); await page.locator('#scope').fill('example..com');
    assert.equal(await page.locator('#searchBtn').isDisabled(), true);
    await page.locator('#scope').fill('example.com');
    await page.locator('#addRowBtn').click(); await page.locator('#opRows .input').last().fill('annual report');
    await page.locator('#opRows .negate').last().click(); assert.match(await page.locator('#outputBox').innerText(), /-inurl:"annual report"/);
    await page.locator('#opRows .row-toggle').last().uncheck(); assert.doesNotMatch(await page.locator('#outputBox').innerText(), /inurl:/);
    const ids = await page.locator('[id]').evaluateAll(els => els.map(el => el.id)); assert.equal(new Set(ids).size, ids.length);
    if (process.env.SCREENSHOT_DIR) await page.screenshot({path:`${process.env.SCREENSHOT_DIR}/desktop.png`,fullPage:true});
    const oldBuilderOutput = await page.locator('#outputBox').innerText();
    await page.locator('#language').selectOption('en');
    assert.equal(await page.locator('html').getAttribute('lang'), 'en');
    assert.equal(await page.locator('#exact').getAttribute('placeholder'), 'exact phrase');
    assert.equal(await page.locator('#outputBox').innerText(), oldBuilderOutput);
    assert.match(await page.locator('#searchBtn').innerText(), /SEARCH WITH BING/);
    assert.equal(await page.locator('#opRows .op-select').last().getAttribute('aria-label'), 'Operator 2');
    await page.locator('[data-tab="custom"]').click();
    await page.locator('#customInput').fill('filetype:pdf "public report');
    assert.match(await page.locator('#diagnostics').innerText(), /missing its closing match/);
    await page.locator('#customInput').fill('filetype:pdf "public report"');
    const longRecordName = 'Bölge raporu '.padEnd(120, 'x');
    await page.locator('#saveName').fill(longRecordName);
    await page.locator('#customInput').press('Control+Shift+s');
    await page.waitForFunction(() => document.getElementById('status').textContent === 'Query saved.');
    await page.reload();
    assert.equal(await page.locator('html').getAttribute('lang'), 'en');
    assert.equal(await page.locator('#language').inputValue(), 'en');
    assert.equal(await page.locator('#customInput').inputValue(), 'filetype:pdf "public report"');
    await page.locator('[data-tab="library"]').click();
    assert.equal(await page.locator('#savedList .dork-name').filter({ hasText: longRecordName }).count(), 1);
    assert.match(await page.locator('#savedList').innerText(), /Araştırma/);
    assert.equal(await page.locator('#savedList').getByRole('button', { name: 'open', exact: true }).count(), before + 2);
    await page.locator('[data-tab="reference"]').click();
    assert.match(await page.locator('#refGrid').innerText(), /Search within a site/);
    await page.setViewportSize({ width: 320, height: 812 });
    for (const tab of ['builder','custom','templates','library','reference']) {
      await page.locator(`[data-tab="${tab}"]`).click();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${tab} mobile overflow`);
    }
    await page.setViewportSize({ width: 280, height: 812 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'reference overflow at 280px');
    await page.setViewportSize({ width: 375, height: 812 });
    await page.locator('#language').selectOption('tr');
    assert.equal(await page.locator('html').getAttribute('lang'), 'tr');
    assert.equal(await page.locator('#exact').getAttribute('placeholder'), 'tam eşleşecek ifade');
    assert.match(await page.locator('#refGrid').innerText(), /Belirli bir sitede ara/);
    await page.locator('[data-tab="builder"]').click();
    if (process.env.SCREENSHOT_DIR) await page.screenshot({path:`${process.env.SCREENSHOT_DIR}/mobile.png`,fullPage:true});

    const toolNav = page.locator('.tool-nav');
    const builderKeywords = 'published reports';
    await page.locator('#keywords').fill(builderKeywords);
    const dorkScopeLink = toolNav.getByRole('link', { name: 'DorkScope', exact: true });
    const dorkCraftLink = toolNav.getByRole('link', { name: 'DorkCraft', exact: true });
    const templateResults = page.locator('#templateResults');
    const templateQuery = templateResults.locator('code').first();
    await page.getByLabel('Arayüz dili', { exact: true }).selectOption('en');
    await dorkScopeLink.click();
    await page.waitForLoadState('domcontentloaded');
    assert.equal(page.url(), new URL('DorkScope/index.html', workspaceURL).href);
    assert.equal(await dorkScopeLink.getAttribute('aria-current'), 'page');
    assert.equal(await page.locator('html').getAttribute('lang'), 'en');
    assert.equal(await page.title(), 'DorkScope — Search Query Builder');
    assert.equal(await toolNav.getAttribute('aria-label'), 'Tools');
    const scopeLanguage = page.getByLabel('Interface language', { exact: true });
    assert.equal(await scopeLanguage.inputValue(), 'en');
    assert.equal(await page.getByRole('button', { name: 'Templates', exact: true }).getAttribute('aria-pressed'), 'true');
    assert.equal(await page.getByRole('combobox', { name: 'Category', exact: true }).locator('option:checked').textContent(), 'Public files');
    assert.equal(await templateResults.getByText('PDF documents', { exact: true }).count(), 1);
    assert.ok(await templateResults.getByRole('link', { name: 'Edit in DorkCraft', exact: true }).first().isVisible());
    const englishTarget = page.getByLabel('Target (domain)', { exact: true });
    await englishTarget.fill('example..com');
    assert.equal(await englishTarget.getAttribute('aria-invalid'), 'true');
    assert.equal(await page.locator('#templateNotice').innerText(), 'Enter a single domain name or URL.');
    assert.equal(await templateQuery.count(), 0);
    await englishTarget.fill('docs.example.com');
    assert.equal(await templateQuery.innerText(), 'site:docs.example.com filetype:pdf');
    await scopeLanguage.selectOption('tr');
    assert.equal(await page.locator('html').getAttribute('lang'), 'tr');
    assert.equal(await page.getByLabel('Hedef (alan adı)', { exact: true }).inputValue(), 'docs.example.com');
    assert.equal(await templateQuery.innerText(), 'site:docs.example.com filetype:pdf');
    await dorkCraftLink.click();
    await page.waitForLoadState('domcontentloaded');
    assert.equal(await dorkCraftLink.getAttribute('aria-current'), 'page');
    assert.equal(await page.locator('html').getAttribute('lang'), 'tr');
    assert.equal(await page.getByLabel('Arayüz dili', { exact: true }).inputValue(), 'tr');
    assert.equal(await page.locator('#keywords').inputValue(), builderKeywords);
    await page.locator('#scope').fill('example.org');

    const beforeScopeFonts = fontResponses.length;
    await dorkScopeLink.click();
    await checkLocalFonts(page, fontDirectory, fontResponses, [
      ['400 16px "JetBrains Mono"', 'çğıİöşü'],
      ['800 16px "Bricolage Grotesque"', 'çğıİöşü'],
    ], beforeScopeFonts);
    assert.equal(await templateQuery.innerText(), 'site:example.com filetype:pdf');
    await page.getByLabel('Kategori').selectOption('akademik');
    await page.locator('#target').fill('iklim bilimi');
    assert.equal(await templateQuery.innerText(), 'site:scholar.google.com "iklim bilimi"');
    await page.getByLabel('Kategori').selectOption('dosyalar');
    await page.getByLabel('Hedef (alan adı)', { exact: true }).fill('docs.example.com');
    assert.equal(await templateQuery.innerText(), 'site:docs.example.com filetype:pdf');
    await page.setViewportSize({ width: 280, height: 812 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'DorkScope template overflow at 280px');

    await page.getByRole('button', { name: 'Özel dork', exact: true }).click();
    await page.locator('#site').fill('docs.example.com');
    await page.locator('#filetype').selectOption('pdf');
    await page.locator('#exact').fill('yıllık rapor & veri #2026');
    const customQuery = 'site:docs.example.com filetype:pdf "yıllık rapor & veri #2026"';
    assert.equal(await page.locator('#customResults code').innerText(), customQuery);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'DorkScope custom overflow at 280px');

    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.locator('#customResults').getByRole('button', { name: 'Kopyala', exact: true }).click();
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), customQuery);
    await page.getByLabel('Arayüz dili', { exact: true }).selectOption('en');
    assert.equal(await page.getByRole('button', { name: 'Custom query', exact: true }).getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('#site').inputValue(), 'docs.example.com');
    assert.equal(await page.locator('#filetype').inputValue(), 'pdf');
    assert.equal(await page.locator('#customResults code').innerText(), customQuery);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'English DorkScope overflow at 280px');
    await page.locator('#customResults').getByRole('link', { name: 'Edit in DorkCraft', exact: true }).click();
    await page.waitForLoadState('domcontentloaded');
    assert.equal(await page.locator('html').getAttribute('lang'), 'en');
    assert.equal(await page.locator('#customInput').inputValue(), customQuery);
    assert.equal(await page.locator('#scope').inputValue(), '');
    assert.equal(await page.locator('#outputBox').innerText(), customQuery);
    assert.equal(context.pages().length, 1, 'transferring a query must not open a search');
    assert.equal(new URL(page.url()).hash, '');
    const editedQuery = `${customQuery} after:2025-01-01`;
    await page.locator('#customInput').fill(editedQuery);
    await page.reload();
    assert.equal(await page.locator('#customInput').inputValue(), editedQuery);

    const engine = page.getByLabel('Search engine', { exact: true });
    const engines = await engine.locator('option').evaluateAll(options =>
      Object.fromEntries(options.map(option => [option.value, option.label])));
    const configuredEngines = await page.evaluate(() => Object.fromEntries(
      Object.entries(DorkCore.engines).map(([id, { label }]) => [id, label])));
    assert.deepEqual(engines, configuredEngines);
    assert.equal(engines.brave, 'Brave Search');
    assert.equal(engines.swisscows, 'Swisscows');
    await captureSearch(page);
    await engine.selectOption('brave');
    assert.match(await page.locator('#searchBtn').innerText(), /BRAVE SEARCH/i);
    assert.equal(await page.evaluate(() => window.testOpened), undefined);
    await page.locator('#searchBtn').click();
    const braveSearch = await page.evaluate(() => window.testOpened);
    const braveURL = new URL(braveSearch.url);
    assert.equal(braveURL.origin + braveURL.pathname, 'https://search.brave.com/search');
    assert.equal(braveURL.searchParams.get('q'), editedQuery);
    assert.equal(braveSearch.target, '_blank');
    assert.equal(braveSearch.features, 'noopener,noreferrer');

    await engine.selectOption('swisscows');
    await page.locator('#copyLinkBtn').click();
    await page.waitForFunction(async () => (await navigator.clipboard.readText()).startsWith('https://swisscows.com/web?'));
    const swisscowsURL = new URL(await page.evaluate(() => navigator.clipboard.readText()));
    assert.equal(swisscowsURL.origin + swisscowsURL.pathname, 'https://swisscows.com/web');
    assert.equal(swisscowsURL.searchParams.get('query'), editedQuery);
    assert.deepEqual(await page.evaluate(() => window.testOpened), braveSearch);
    await page.reload();
    assert.equal(await engine.inputValue(), 'swisscows');

    const blocked = await browser.newContext();
    await recordExternalRequests(blocked, externalRequests);
    await blocked.addInitScript(() => { Storage.prototype.setItem = () => { throw new DOMException('blocked'); }; Storage.prototype.getItem = () => { throw new DOMException('blocked'); }; });
    const blockedPage = await blocked.newPage(); await blockedPage.goto(appURL);
    await blockedPage.locator('#keywords').fill('works without storage'); assert.match(await blockedPage.locator('#outputBox').innerText(), /works without storage/);
    assert.deepEqual(externalRequests, []);
    assert.deepEqual(errors, []);
    console.log('PASS: builder, custom actions, scope, persistence, library, history, JSON atomic import/export, XSS, template filters, row controls, language switching, mobile layout, unavailable storage.');
    console.log('PASS: tool navigation, DorkScope templates and custom queries, clipboard, query transfer, shared local fonts, no external requests.');
    console.log('PASS: shared language preference, English DorkScope labels and validation, localized custom mode, and stable inputs when switching languages.');
    console.log('PASS: expanded search engine selector, Brave Search link, Swisscows link copied to clipboard, and saved engine selection.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
