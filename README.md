# DorkCraft

[Türkçe README](docs/README.tr.md)

DorkCraft is a browser workspace for building search queries, reviewing templates, and organizing a local query collection. Open it in a browser, choose a search engine, and use the builder or write your query directly. The app uses HTML, CSS, and JavaScript and runs without a build step or API key.

> **⚠️ Disclaimer:** This tool is provided for lawful research and educational purposes only. Users are responsible for their queries and how they use the results. The developers accept no liability.

## Run locally

From the project directory, start a local static-file server.

```bash
python3 -m http.server 8765 --bind 127.0.0.1
```

Open [DorkCraft on localhost](http://localhost:8765). You can also open `index.html` directly. Localhost provides more consistent clipboard and storage behavior across browsers.

Choose **Türkçe** or **English** in either tool. DorkCraft and DorkScope share the language preference in the browser. Switching languages keeps your drafts, saved names, and queries intact.

## DorkScope

Use the tool switcher to open [DorkScope](DorkScope/index.html), a separate tool for generating queries from a target and category or from individual search operators. Copy a result or choose **Edit in DorkCraft** to open that exact query in DorkCraft's Custom editor. The editor clears its separate scope field so it can use the query as supplied. Switch back to DorkCraft from the same menu.

## Workspace

| Area | What you can do |
| --- | --- |
| Builder | Add, remove, enable, or exclude operators. Combine keywords, exact phrases, OR terms, exclusions, and dates. The builder quotes phrases and removes duplicate clauses. |
| Custom | Edit the search query directly or import the current Builder query. Each editor keeps its own draft. |
| Search scope | Enter domains separated by commas or spaces. The app extracts hostnames from HTTP and HTTPS URLs and combines multiple domains with OR. |
| Templates | Find templates by name, category, or query. Open a template for editing, save it, copy it, or search with it. |
| Library | Name, find, reopen, and delete up to 500 saved queries. Import records from JSON and export the collection. |
| History | Keep the last 50 distinct searches in the browser, save them to the collection, or clear them. |
| Reference | Look up search operators and use the inline checker to spot syntax problems or invalid dates. |

Choose from Google, Bing, DuckDuckGo, Brave Search, Startpage, Qwant, Ecosia, Yahoo, Yandex, Mojeek, Kagi, and Swisscows. Open the selected engine in a new tab or copy the query or its search URL.

## Example

1. Enter `example.com, docs.example.com` in the scope field.
2. Add a `filetype:` operator with `pdf` as its value.
3. Enter `annual report` as the exact phrase and `draft, old version` as the excluded terms.
4. Review the query, then save it or open it in your selected search engine.

```text
(site:example.com OR site:docs.example.com) (filetype:pdf "annual report" -draft -"old version")
```

Scope applies to Builder and Custom output and to actions on templates. Opening a saved query or history item clears the scope field because the record already contains the query as saved or searched. For queries that already contain `site:` clauses, check that those clauses agree with the current scope.

**Clear** resets the active editor. Use **Clear history** to delete saved search history.

| Shortcut | Action |
| --- | --- |
| Ctrl / Cmd + Enter | Open the current query in the selected search engine |
| Ctrl / Cmd + Shift + S | Save the current query |

The shortcuts work in Builder and Custom.

## JSON collection format

```json
{
  "version": 1,
  "records": [
    {
      "name": "Annual reports",
      "query": "site:example.com filetype:pdf \"annual report\""
    }
  ]
}
```

Imports accept a 2 MB file, up to 500 records, names of up to 120 characters, and queries of up to 10,000 characters. DorkCraft validates the whole file before merging it into the collection and skips duplicate queries. The export contains the saved collection.

## Data and search behavior

DorkCraft stores drafts, scope, the selected engine, saved queries, and enabled history in browser `localStorage` under `dorkcraft.workspace.v1`. Both tools read the language preference from `dorkcraft.language.v1`. For a portable copy of the saved collection, export it to JSON. If browser storage is blocked, the workspace can still run in memory for the session.

Both tools load JetBrains Mono, Orbitron, and Bricolage Grotesque as needed from the shared `fonts/` directory. The font files and their licenses are included in the project. DorkScope generates queries in the browser. DorkCraft sends a query to the chosen engine when you open a search. Use the workspace for public-source research and for checking search visibility on domains you are authorized to review.

Operator support varies by search engine. The reference follows Google's terminology. Syntax findings help you edit a query, while an invalid domain scope disables search, copying, and saving. Enter dates as `YYYY-MM-DD`. [Google search guide](https://support.google.com/websearch/answer/2466433?hl=en)

## Project files

| File | Purpose |
| --- | --- |
| `index.html` and `style.css` | Accessible interface and responsive layout |
| `catalog.js` | Operator reference and templates |
| `core.js` | Query building, scope, search engines, checks, and record validation |
| `app.js` | Workspace interactions and browser storage |
| `i18n.js` and `language.js` | DorkCraft translations and the shared language preference |
| `DorkScope/` | Standalone query generator with templates and an operator reference |
| `tools.css` and `fonts/` | Shared tool switcher and local font assets |
| `tests/core.test.js` and `tests/browser.cjs` | Logic and browser tests |

## Tests

With Node.js 18 or later, run the core tests from the project directory.

```bash
node --test tests/core.test.js
```

For browser tests, install Playwright and its Chromium runtime.

```bash
npm install --no-save --package-lock=false playwright
npx playwright install chromium
```

Keep the local HTTP server running and start the browser test in another terminal.

```bash
node tests/browser.cjs
```

Set `APP_URL` to use a different local server, `PLAYWRIGHT_MODULE` or `CHROMIUM_PATH` to reuse an existing installation, or `SCREENSHOT_DIR` to capture desktop and mobile views in an existing directory. The browser suite checks workspace behavior, navigation and query transfer between the tools, local font loading, and mobile layout. Search tabs are mocked during the tests.
