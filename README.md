# HTML Viewer

A fast, private editor for HTML, CSS, JavaScript and Markdown with a live preview. It runs entirely in your browser, works offline, installs like an app, and is built to stay responsive on low-end Android phones.

**Live site:** https://sifat8668.github.io/HTML-viewer/

Your code never leaves your device. The one exception is a share link, which contains the code itself, so anyone you give the link to can read it.

## Two sections

The switch at the top of the page moves between two separate workspaces. **Code** holds your HTML, CSS and JavaScript editors. **Markdown** holds your Markdown documents, with its own document list, toolbar and tools. Each section keeps its own list, so Markdown never gets in the way of your code, and the page reopens in the section you left, and opens in Code the first time. Menu items that do not apply to the section you are in are hidden.

## What it does

### Editor
- Syntax colouring for HTML, CSS and JavaScript. Only the visible lines are drawn, so large files stay smooth.
- Automatic indentation, auto-closing tags and brackets, suggestions (Ctrl+Space) and comment toggling (Ctrl+/).
- Line numbers with error, warning and tip markers.
- **Word wrap keeps colours and line numbers.** Wrapped lines are coloured and numbered like any other line (the number sits on the first row of its line). Go to line, find, the minimap, bracket markers and extra cursors follow the wrapped rows. Files over 6,000 lines or 300,000 characters show plain wrapped text instead and say so.
- **Bracket matching and HTML tag-pair matching.** Put the cursor next to a bracket or inside a tag and its partner lights up.
- Several editors (or Markdown documents) in one session. Add, rename, duplicate and close them from the menu.
- **Find and replace** with previous / next (and "3 of 12" counting), match case, whole word, regular expressions and `$1` group references in the replacement.
- Go to line, undo and redo, adjustable text size.
- Large files: live checking pauses above about 300,000 characters (Find mistakes still works on demand), files over 5 MB ask before opening, and binary files are refused with a clear message.

### Preview
- Full-screen preview, a floating preview, and a **split view** (side by side on wide screens, stacked on tall ones) with a draggable divider and automatic refresh while you type.
- Size presets for phone, tablet and desktop, custom width and height, rotate, zoom in and out, Fit, browser full screen and a refresh button.
- The floating preview remembers where you put it and always stays on screen.

### Markdown
- **Preview.** GitHub-style rendering in light or dark colours: headings (with link anchors), emphasis, strikethrough, lists (nested and task lists), quotes, tables with alignment, links, images, reference links, footnotes, definition lists, emoji shortcodes such as `:rocket:`, automatic links, GitHub alerts (`> [!NOTE]`, `TIP`, `IMPORTANT`, `WARNING`, `CAUTION`), YAML front matter (shown as collapsible metadata) and collapsible sections.
- **Maths.** Write LaTeX between `$ … $` inside a line or `$$ … $$` on its own. Your browser draws it (MathML), so it works offline: fractions, roots, sums and integrals with limits, matrices, `cases`, `aligned`, Greek letters, accents, `\mathbb`, `\left … \right` and more. Mistakes in a formula appear under Find mistakes.
- **Diagrams.** A `mermaid` code block is drawn as a picture, with no library: flowcharts (`graph TD`, `flowchart LR`, shapes, labels, subgraphs, styles), state diagrams, sequence diagrams (notes, loops, alt, activation, numbering) and pie charts. Other Mermaid diagram types show their source with a note.
- **Code blocks.** Coloured for JavaScript, TypeScript, Python, shell, SQL, C-style languages, JSON, HTML, CSS, YAML and diffs, with a language label and a Copy button. The editor itself also colours Markdown.
- **Tick boxes in the preview.** Click a task-list checkbox in the preview and the matching `[ ]` or `[x]` in your text changes.
- **Embedded HTML, safely.** A short allow-list of tags works: `details`, `summary`, `kbd`, `sub`, `sup`, tables, `img`, `video`, `audio` and YouTube or Vimeo embeds. Scripts, styles, forms, event handlers and unsafe links are never rendered.
- **Resize pictures in the preview.** Click a picture (or Tab to it and press Enter) to select it, then drag a corner handle, or press + and − (5%), Shift+Left/Right (1%) or 0 (original size). The width is written into your text as `<img … width="40%">`; a Markdown picture becomes an HTML picture, and Undo brings it back. Pictures inside links or galleries cannot be selected.
- **Tables with merged cells.** The table editor selects cells (Shift+click, drag, Shift+arrow keys, or the *Select cells* button on a phone). *Merge cells* joins the area, *Split cell* undoes it. A table with merged cells is saved as an HTML table and opens in the grid again; a table the grid cannot keep whole (caption, classes, block content) is not opened, and you are told why.
- **Toolbar.** Heading up and down, bold, italic, strikethrough, inline code, code block, bullet, numbered and task lists, quote, link, image, table, divider, footnote, alert, collapsible section, maths formula, flowchart diagram, picture from your device, table editor, outline, split view and preview. Tools toggle (press Bold again to remove it) and work on several lines at once.
- **Picture gallery.** A code block called `gallery` shows its pictures as a grid; click one (or press Enter) to open a viewer with next, previous and close, arrow keys and Escape. One picture per line, `![alt](address)` with an optional caption after it, or a plain address with an optional `"caption"`. The **Gallery** toolbar button builds the block from several files on your device (each up to about 600 KB, kept inside the text).
- **CommonMark.** The Markdown engine finds the blocks line by line and then reads the text inside them, as the CommonMark rules describe (emphasis, links and images with reference definitions, entities, tabs, lists, block quotes, fences, setext and ATX headings, line breaks). Raw HTML is still limited to a safe list. `MD.render(text,{cm:1})` switches the extras off (tables, maths, footnotes, emoji and so on) so the result can be compared with other CommonMark programs.
- **Writing help.** Lists continue when you press Enter and end on an empty item. The outline lists every heading (tap to jump; Alt+Up and Alt+Down move between headings). Document statistics show words, characters, paragraphs, headings, links, images, tasks done, reading time and speaking time. Spell check uses your browser's own dictionary (switch it in the menu). Find mistakes also suggests fixes for repeated words, common misspellings, a/an, missing capitals, very long sentences and unbalanced brackets or quotes.
- **Find mistakes and Format code work on Markdown too.** Mistakes include unclosed code blocks, a heading with no space after `#`, skipped heading levels, empty or repeated headings, links with no address or an undefined reference, undefined footnotes, table rows with the wrong number of cells, images without a description, and broken maths or diagrams. Format keeps code blocks, maths and front matter exactly as written and is safe to run twice.
- **Export.** Markdown, a single web page (`.html`), plain text, Word (`.docx`), EPUB and Rich Text (`.rtf`) (all three keep pictures that are stored inside the text), a picture (`.png` or `.jpg`) or PDF through the print dialog.
- **Search all documents** (Ctrl+Shift+F): every editor and document at once, with match case, whole word, regular expressions, headings only and code blocks only.
- **Fast edit for large files.** Menu → *Fast edit* opens one part of a very long text at a time, so typing stays quick; the whole text is kept and saved. No colours or line numbers there.
- **Version history.** A version is saved automatically every couple of minutes while you write, and by hand whenever you like. Compare any version with the current text, restore it, or compare two documents.
- **Templates.** README, meeting notes, blog post, project plan, weekly report, technical spec, changelog, journal and cheat sheet, plus code starters, and *Save as template* for your own.
- **Command palette** (Alt+Shift+K) finds any action, heading or document by typing. **Focus mode** (Alt+Shift+Z) hides everything but the text. **Presentation** shows the parts separated by `---` (or by headings) as slides.
- **Table editor.** Edit a table in a grid: add or remove rows and columns, set column alignment, sort a column, or paste rows from a spreadsheet (tab separated or CSV). The result is written back as a neat, aligned table.
- **Document details.** A small form for the front matter at the top (title, date, tags and so on), with a warning for repeated names.
- **Preview look.** Choose a theme (automatic, light, dark, sepia, academic, minimal), font, text size, line height, width and your own CSS. The same look is used for exported web pages and pictures. The preview also shows reading progress, a *Top* button, and flags pictures that do not load and links to headings that do not exist. In split view the preview follows the editor's scrolling.
- **Pin, back up, zip.** Pin a document to the top of the list, save a backup of everything (and restore it), download every document in one zip, open a zip of Markdown or HTML files, or convert a web page (`.html`) or Word file (`.docx`) to Markdown. You can pick several files at once when opening, and a `.txt` file opens as Markdown in this section.
- **High contrast** (menu) uses stronger colours for text, borders and the editor.
- **Opening files.** Open `.md` and `.markdown` files, drag files onto the page, share a file or text to the installed app from Android's Share menu, or open files with the installed app where the system allows it.
- **AI assistant (optional).** With your own Anthropic API key it can fix grammar, improve, summarize, suggest headings, make a table, convert to Markdown, restructure, translate, explain, or follow your own instruction. Text is sent only when you press Run; nothing else in the app uses the internet. A table of contents is made on your device without it.
- **Edit together live.** Two or more people edit one document over a direct connection with no server. You start by exchanging a code. Edits from everyone are merged, not overwritten.

### Finding mistakes
Results are grouped into **errors** (things that break the page), **warnings** (probably a mistake) and **tips** (worth a look), with line numbers, plus column numbers for HTML, CSS and JavaScript. Press Alt+Shift+C or use the menu.

- HTML structure: missing or mismatched closing tags, duplicate ids and more.
- CSS: unknown properties, bad values and broken syntax.
- JavaScript: syntax errors, found by parsing the code without running it.
- **Grammar tips for English Markdown, offline.** `grammar.js` (loaded only when Find mistakes checks Markdown) finds repeated words, a/an, missing apostrophes (`dont`, `its` and `it's`, `your` and `you're`, `their`, `there` and `they're`), then/than, lose/loose, `should of`, clear subject–verb and tense mistakes, double negatives, wordy phrases and spacing or punctuation slips. Each one has a **Fix** button. Code, links, maths, tables and front matter are skipped, other languages are left alone, and nothing leaves your device.
- **New:** a warning when a function is called but never defined anywhere in your JavaScript.

The checker is deliberately cautious. The undefined-function warning stays silent when the HTML loads an external script, when the name appears in your HTML, or when the code uses patterns it cannot follow, because a false alarm costs more trust than a missed one. It never reports a style preference as an error.

### Developer tools (open them from the preview)
- **Console.** Shows `console.log`, `info`, `warn` and `error`, uncaught errors, unhandled promise rejections and files that failed to load. Tap an error to jump to its line in your JavaScript tab. A command line runs JavaScript inside the preview.
- **Inspector.** Tap *Pick element*, then tap anything in the preview to see its path, its HTML, the CSS rules from your code that apply to it and its computed values. *Select parent* walks up the tree and *Show in code* jumps to the tag in your HTML tab (it matches by tag order, so elements created by JavaScript cannot be located).
- **Code statistics** (Alt+Shift+I): lines, characters, words and bytes per tab, plus tag, id, image, CSS block and function counts.
- **Format code** (Alt+Shift+F) and **Minify code** (Alt+Shift+M). JavaScript is parsed with `acorn.js`, gets the semicolons it needs, loses its comments and spaces, and has its **local variables and parameters** renamed to short names that cannot clash (never globals, properties, classes, exports, or anything in a function that uses `eval` or `with`). A safety net parses the result and compares both syntax trees; if they differ, the older safe minifier is used instead. CSS loses comments, spaces, zero units, leading zeros and long colour codes, and the browser's own CSS parser must read the result exactly like the original. Minify refuses to run if the JavaScript would not parse. Undo restores the original.

### Reliability and safety
- **Isolated preview.** Previews run in sandboxed frames without access to the editor's origin, so preview code cannot read your saved code, settings or storage. Messages from the preview are accepted only from the preview frame and are displayed as plain text.
- No referrer is sent from the editor or the previews.
- **Autosave with recovery.** A recovery copy is kept for the current browser session, so a reload or a killed background tab brings your work back. It is cleared when you close the tab. Turn on *Keep code on reopen* to keep your code across sessions.
- A warning appears before leaving the page with changes you have not exported. Clearing everything and closing an editor ask first.
- **Recent files:** the last eight files you imported (up to 300 KB each) are one tap away. They are remembered for the session, or longer if *Keep code on reopen* is on.
- **Restore deleted.** Closing an editor or document, or clearing everything, keeps a copy (the last five) that you can bring back from the menu.
- **Storage problems are never silent.** If the browser refuses to save (storage full or blocked) you get a clear message. If saved data is damaged, a copy of it is kept and you can download it, and the app opens a fresh editor instead of overwriting it.
- Offline support through a service worker that checks the network first, so a new version is never hidden behind an old copy, and falls back to the saved copy when you are offline. An *Update ready* message with a Reload button appears when a new version has been installed. There are also offline and online notices, and install help for iPhone and iPad (Share, then Add to Home Screen).

## Keyboard shortcuts

On Mac, use Cmd instead of Ctrl.

| Action | Shortcut |
| --- | --- |
| Preview | Ctrl+Enter |
| Save as a file | Ctrl+S |
| Find and replace | Ctrl+F or Ctrl+H |
| Go to line | Ctrl+G |
| Find mistakes | Alt+Shift+C |
| Format code | Alt+Shift+F |
| Minify code | Alt+Shift+M |
| Code statistics | Alt+Shift+I |
| Recent files | Alt+Shift+R |
| Split view preview | Alt+Shift+P |
| Suggestions | Ctrl+Space |
| Comment or uncomment | Ctrl+/ |
| Search all documents | Ctrl+Shift+F |
| Command palette | Alt+Shift+K |
| Focus mode | Alt+Shift+Z |
| Select the word, then add the next match (several cursors) | Ctrl+D |
| Indent / outdent lines | Tab / Shift+Tab |
| Undo / Redo | Ctrl+Z / Ctrl+Shift+Z |
| Markdown: bold / italic / link | Ctrl+B / Ctrl+I / Ctrl+K |
| Markdown: previous / next heading | Alt+Up / Alt+Down |
| Leave the editor with the keyboard | Esc, then Tab |
| Close a window or the preview | Esc |

Add your own shortcuts with **Custom shortcuts…** in the menu (use Ctrl, Alt or an F key). The same dialog changes the built-in keys (Preview, Export, Find and replace, Go to line, Find mistakes, Format, Minify, Statistics, Recent files, Split view, Command palette, Focus mode, Search all documents): click a box and press the new keys. A key that is given away stops working in the app, a combination that something else already uses is refused (the message names what uses it), Backspace restores the original key, and **Reset all** puts every original key back. The menu and the keyboard-shortcuts list show the current keys.

In split view, Ctrl+Enter refreshes the preview and the divider can be moved with the arrow keys.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | The app: markup, styles and main scripts |
| `features.js` | Word wrap, minimap, bookmarks, folders, replace everywhere, syntax tree, themes, shortcuts, right-click menu |
| `grammar.js` | Offline English grammar tips for Markdown, loaded when Find mistakes checks Markdown |
| `minify.js` | Scope-aware JavaScript minifier and CSS minifier, loaded when you press Minify |
| `service-worker.js` | Offline support and background updates |
| `manifest.json` | Install metadata |
| `about.html` | About page: what the tool is, privacy, known limits, license and contact (linked from the About dialog) |
| `icon.png`, `icons/` | App icons: 192 and 512 pixel icons and a separate maskable icon for Android |
| `AUDIT-REPORT.md` | What was checked, what was fixed and what is still open |
| `REMAINING-WORK.md` | Everything that is not done yet, with the plan for each item and how to continue in a new chat |
| `dev-tools/` | Small helper for reading the dense `index.html` (`outline.py` lists its functions with line numbers) |
| `tests/` | Automated tests (see Testing) |
| `README.md` | This file |
| `LICENSE.txt` | MIT License |

## Run it locally

No build step is needed. Serve the folder over HTTP (service workers do not run from `file://`):

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000. To publish, push the files to a GitHub repository and turn on GitHub Pages for the main branch.

When you publish a new version, change the `CACHE` name at the top of `service-worker.js` (for example `hv-v5-20261210` to `hv-v5-20261217`) so old caches are removed. Pages are fetched from the network first, so visitors get the new version on their next load. When the service worker file itself changed, the page also shows *Update ready* with a Reload button.

## Browser support

Current Chrome, Edge, Firefox and Safari, including Android and iOS. Split view, the inspector and full screen need a modern browser. Full screen is not available in every mobile browser. The automated tests run in Chromium; Firefox, Safari and real phones are checked by hand (see `AUDIT-REPORT.md`).

## Known limits

- Minify shortens local names in the JavaScript tab only. JavaScript inside a `<script>` tag of an HTML page is left as written (the HTML minifier collapses spaces and minifies `<style>` blocks), and it does not rewrite code the way a bundler does (no dead-code removal, no inlining).
- Column numbers are shown for HTML, CSS and JavaScript findings. Clicking a finding puts the cursor on its column.
- High contrast (three-dot menu) now works with every editor theme (Forest, Pure black, Deep pine, Moss) and every Markdown preview theme (automatic, light, dark, sepia, academic, minimal): text, links, comments, strings and selected text keep a contrast of at least 7:1. It changes what you see on screen only; exported and copied files are not changed.
- Plugins (menu): a plugin can be pinned as a button on the toolbar above the editor or on the status bar, and can show its result as HTML in a panel under the editor. The panel is cleaned first (scripts, event handlers, forms, frames, styles and links that leave the page are removed; images only as embedded pictures) and is shown in a sandbox with scripts, network and storage turned off. The plugin code itself still runs in its own sandbox with no network or storage.
- Open folder (menu): shows the text files in a folder (HTML, CSS, JavaScript, Markdown, text, SVG, XML) as a tree with sizes, a filter box and a tick box for each file, then opens the ones you chose, with a progress line. At most 60 files open at a time. Files over 2 MB, files that look binary, other file types and the folders node_modules and .git are skipped, and the dialog says how many of each (and lists them). Two files with the same name from different folders keep their folder in the editor name. Where the browser has a folder picker (Chrome and Edge on a computer) the folder is read directly; elsewhere the browser's own folder chooser is used.
- Several cursors without a keyboard shortcut: the menu has Add cursor above, Add cursor below, Select all matches (every place the selected text or word appears) and Back to one cursor, next to Select next match. Typing, Backspace, paste and cut then act on every cursor. With a phone keyboard that builds words as you type (composition), the other cursors get the finished word when it is committed, not letter by letter, because changing the text during a composition would cancel it. Undo clears the extra cursors.
- Two tabs: every save raises a revision number. If another tab saved since this tab last read or wrote, this tab asks before saving: **Keep mine**, **Load theirs**, or **Save mine as new documents, then load theirs**. It never overwrites the other tab's work silently. (Only when “Keep my code” is on.)
- Show in code matches elements by tag order, so it can be off for pages that rebuild their own HTML.
- Diagrams: flowchart, state, sequence and pie are drawn; Gantt, class, ER, journey and git diagrams show their source. Subgraph boxes can overlap other nodes in complex flowcharts.
- Maths needs MathML, which every current browser has.
- Word, Rich Text and EPUB files keep pictures that are stored inside the text. Pictures from other websites are not downloaded: they appear as their description in square brackets, and a diagram keeps its source as text. A picture export asks before it fetches pictures from other websites (that contacts those sites); a picture that cannot be fetched (the site gives no permission, it is over 8 MB, or it is too slow) is replaced by a labelled box, and at most 30 are fetched.
- Live sessions: you connect by exchanging codes. On strict networks, turn on the internet option, which asks a public STUN server how to reach you. The host's page must stay open, and undo may not undo other people's edits.
- The AI assistant needs the internet and your own key, which is stored only if you ask. Spell check relies on your browser's dictionary, and writing suggestions are rule-based and aimed at English.
- `diagrams.js` draws Gantt, class, ER, journey, git, timeline and mind map diagrams. `extras.js` adds plugins, the online grammar check (LanguageTool, only when you press Check), the JavaScript syntax tree (`acorn.js`, MIT licence), Markdown share links, breadcrumbs, indent guides and code line numbers. Not built yet: per-block code themes. Pictures kept inside the text are limited to about 600 KB each.
- Raw HTML in Markdown is limited to the safe allow-list above. Share links carry code only, not Markdown documents.
- The JavaScript checker reports the first syntax error it finds, because the browser's parser stops there.
- The preview is sandboxed on purpose, so code that needs cookies or storage shared with the editor will not work there.

## Testing

`tests/` holds the automated checks: unit tests for the Markdown engine (including hostile HTML, maths, diagrams, colouring and very large or odd input), the live-editing core (random concurrent sessions that must all end identical), export files, and a browser run that drives the real page in Chromium (offline mode, updates, sandbox isolation, both sections, saving and recovery, phone-sized screens, accessibility with axe-core, large files, search, history, templates, exports, sharing and two pages editing together). To run them:

```sh
cd tests
npm install puppeteer-core @sparticuz/chromium jsdom axe-core markdown-it micromark
node markdown-basics.js
node markdown-security-and-limits.js
node markdown-code-maths-diagrams.js
pip install python-docx && python3 make-fixtures.py
node markdown-import-and-themes.js
node live-editing.js
node grammar-tests.js
node minify-tests.js
node browser-tests.js
```

Set `CHROME_PATH` to use an installed Chrome instead of the bundled one. Without `jsdom`, run the Node-style test files inside the real browser instead: `node run-in-browser.js markdown-security-and-limits.js` (the same works for the other jsdom-based files and `export-files.js`). `node run-one.js browser-tests-final.js` runs a single browser test file quickly. `node commonmark-diff.js 20000` compares the Markdown engine with markdown-it and micromark on random documents plus 663 typical examples. Browser tests that need `axe-core` are reported as skipped when it is not installed; they are never counted as passed. To check exported files with independent readers, run `pip install python-docx ebooklib striprtf lxml`, then `node export-files.js` and the `python3 validate-exports.py` command that it prints. The results of the last run are in `AUDIT-REPORT.md`.

## Contributing

Bug reports and ideas are welcome: https://github.com/sifat8668/HTML-viewer/issues

Please keep changes small and test on a phone. The goal is a tool that stays fast and honest on modest hardware.

## License

MIT. See `LICENSE.txt`.

## Added in the latest update

- **Letter spacing** (Settings): Normal, 0.5, 1 or 2 px. The editor measures the spacing, so the cursor and highlights stay aligned.
- **Replace in all documents**: new *Whole word* option (also works for Bengali and other scripts) and *Regular expression* option (use `$1` for groups). A bad expression shows a message instead of failing.
- `tests/replace-and-spacing.js` checks both. Run it with `node tests/replace-and-spacing.js`.
- **Mermaid `timeline` and `mindmap`** diagrams now render in the Markdown preview. Mind maps nest by indentation (up to 400 nodes); timelines take up to 60 periods and `: extra event` continuation lines.
- **Indent guides** follow the file's own indent size (2, 3, 4 spaces; a tab counts as 2) instead of always assuming two spaces.
- `tests/diagrams-and-guides.js` checks the new diagrams and the guide step. Run it with `node tests/diagrams-and-guides.js`.
- **Breadcrumbs for JavaScript** show the class, function, method or assigned function around the cursor (for example `Shop › add()`). They use the same parser as the syntax tree, loaded the first time you edit JavaScript, and stay empty while the code has a syntax error.
- **Maths `\not`** now works before `= < > \in \ni \subset \supset \subseteq \supseteq \equiv \leq \geq \sim \simeq \approx \cong \asymp \exists \mid \parallel \prec \succ \vdash \models`, and the error for anything else lists them.
- `tests/js-breadcrumbs-and-math.js` checks both (needs `npm i jsdom`). Run it with `node tests/js-breadcrumbs-and-math.js`.
- **About page** (`about.html`): what the tool is, privacy, what is new, the measured limits, license and contact. The About dialog already linked to it, but the file was missing. The service worker now caches it with the license files (cache name `hv-v10-20261215`).
- `tests/commonmark-run.js` runs the official CommonMark 0.31.2 examples against the Markdown renderer and lists the ones that differ. Save the spec first (`curl -o /tmp/spec.txt https://raw.githubusercontent.com/commonmark/commonmark-spec/master/spec.txt`), then run `node tests/commonmark-run.js`. Latest result: 337 of 655 match, 6 differ on purpose, 312 differ (details in `AUDIT-REPORT.md`).

## Added in the update of 21 December 2026

- **Word wrap with colours and line numbers** (a layer that wraps exactly like the text box, checked against it at several widths). Go to line, find and bracket markers now land on the right wrapped row.
- **Pictures can be resized in the preview** (handles, keyboard keys, and the width is written into your text).
- **Table editor with merged cells**: select cells, Merge, Split; saved as an HTML table and read back into the grid.
- **Offline grammar tips** with Fix buttons in Find mistakes (English Markdown only).
- **Minify renames local names** with a safety net, and CSS minify is checked by the browser's own parser.
- **Picture export asks before fetching pictures from other websites**, and puts a labelled box where one cannot be fetched.
- Replacing a whole text (Format, Minify, Import, Replace all) is now fast for large texts: the browser was sending one input event per line. Replacements too big for the browser's own undo get their own Undo and Redo (Undo button or Ctrl+Z, until you type).
- New tests: `tests/grammar-tests.js`, `tests/minify-tests.js`; more cases in `tests/browser-tests-final.js`.
