# REMAINING WORK and how to continue in a new chat

Written on 16 December 2026 and updated on 21 December 2026 (items 5.10 to 5.15 are done; the work was stopped there on request, 5.16 was done after that, everything up to 5.20 as well; see `OWNER-TODO.md`). This file lists **everything that is not done yet**, with the plan for each item, so a new chat can carry on without the old conversation. `AUDIT-REPORT.md` (last section, "Update, 16 December 2026") says what was built and tested.

---

## 1. Start the next chat

1. Upload this zip to the new chat.
2. Paste this:

> Continue building my HTML viewer website from the uploaded zip. First read `html-viewer/REMAINING-WORK.md`, then the last section of `html-viewer/AUDIT-REPORT.md`. Work through "NOT DONE" in the order given there. After every item run the tests listed in section 4 and fix what breaks. Keep the rules in section 2. Do not send the zip until I say "package it" (or you are about to run out of room); then send one zip with every updated file and an updated `REMAINING-WORK.md`.

3. After each work session, ask for the zip and upload the new one to the next chat.

---

## 2. Rules of the project (from the owner, do not break them)

- Only **black and dark-green** colours. Simple, clear, clean. Everything small except the top-right three-dot menu (normal size), which holds every option. (Touch targets are still tested to be at least 40 px.)
- The editor must start **completely empty** (no sample code).
- Export asks for a file name first; default name `html viewer by alian.html`.
- Must stay **lagless and fully optimised** however many lines. Every feature must really work.
- Delivered as a **zip that contains one folder** (`html-viewer/`), with `index.html`, `manifest.json`, `service-worker.js`, `icon.png`, `icons/icon-192.png`, `icons/icon-512.png` and the other files already in it. Their own icon is used.
- Hosted on GitHub Pages (repo `HTML-viewer`, user sifat8668). **Bump `CACHE` in `service-worker.js` whenever a cached file changes** (now `hv-v24-20261221`); add new runtime files to `MUST` or `MORE` there.
- Times in Bangladesh time if you ever mention a time.
- Be honest in the audit report: say what was run, what was not, and why.

---

## 3. State of the project

**Done in the last pass** (details and numbers in the audit report): Markdown core rewritten to follow CommonMark (100% agreement with markdown-it and micromark outside raw HTML on more than 55,000 random documents); pictures inside Word, Rich Text and EPUB exports; picture gallery with viewer and toolbar button; test tooling (browser runner for jsdom tests, single-file runner, CommonMark comparison, skip-aware axe tests).

**Done on 17 December 2026:** items 5.1 (several JavaScript errors), 5.2 (CSS column numbers; JavaScript errors inside HTML `<script>` blocks now also show their real column) and 5.3 (edited time for every document) 5.4 (save-conflict warning for two tabs) 5.5 (high contrast on every theme), 5.6 (changing built-in shortcuts) 5.7 (plugin buttons and panels), 5.8 (Open folder) and 5.9 (several cursors on phone keyboards). Next: 5.10, then 5.11 onward in order.

**Done on 21 December 2026:** items 5.10 (word wrap keeps colours and line numbers; `put()` made fast for big replacements, with its own Undo for ones the browser's undo cannot do), 5.11 (pictures resized in the preview), 5.12 (merged-table editor), 5.13 (offline grammar engine, `grammar.js`), 5.14 (scope-aware minifier, `minify.js`) and 5.15 (picture export asks before fetching pictures from other websites). Tests: `node tests/grammar-tests.js`, `node tests/minify-tests.js` and the new cases at the end of `tests/browser-tests-final.js`. 5.16 is done too. 5.17 to 5.20 are done too. **What is left needs the owner: `OWNER-TODO.md`.** Notes for 5.16: the `put()` change swallows the one-input-event-per-line storm of `execCommand` (see `PUTTING`); the live session reads the text by polling (`sesPoll`, every 120 ms), so the per-person undo must route Ctrl+Z, the Undo menu entry and `beforeinput` historyUndo through the live session, and remote text is written with `sesSet`.

**Done earlier** (December 12–15, see the audit report): everything else in `README.md` (word wrap without colours, minimap, bookmarks, custom shortcuts, right-click menu, folder opening, plugins as text transforms, syntax tree, table cell merging dialog, picture caption/size dialog, replace across documents, editor themes, Gantt/class/ER/journey/git/timeline/mind-map diagrams, online grammar check, share links, and so on).

---

## 4. How to run the tests (check the sandbox first)

Needed once per sandbox: a Chromium and `puppeteer-core`. In the sandbox used so far: Chromium 158 headless shell at `/opt/pw-browsers/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell`, `puppeteer-core` and `markdown-it`/`micromark` in `/opt/npm-tools/node_modules`. There was **no internet**, no `jsdom`, no `axe-core`, no `ebooklib`/`striprtf`; `python-docx`, `Pillow`, `pandoc` and LibreOffice (`python3 /mnt/skills/public/docx/scripts/office/soffice.py --headless --convert-to pdf ...`) were available. If the new sandbox has internet, `npm install puppeteer-core @sparticuz/chromium jsdom axe-core markdown-it micromark` and `pip install python-docx ebooklib striprtf lxml` make everything run natively and also run the 17 accessibility tests that were skipped.

```sh
export CHROME_PATH=/path/to/chrome-headless-shell
export NODE_PATH=/opt/npm-tools/node_modules:/some/dir/with/stub     # stub only if @sparticuz/chromium is not installed:
#   /some/dir/with/stub/node_modules/@sparticuz/chromium/index.js  =  module.exports={executablePath:async()=>process.env.CHROME_PATH}
cd html-viewer/tests
python3 make-fixtures.py                                   # makes /tmp/hv-fixtures (needs python-docx)
for f in markdown-basics live-editing replace-and-spacing diagrams-and-guides shortcut-help grammar-tests minify-tests; do node $f.js; done
for f in markdown-security-and-limits markdown-code-maths-diagrams markdown-import-and-themes js-breadcrumbs-and-math; do node run-in-browser.js $f.js; done   # use "node $f.js" when jsdom is installed
node run-in-browser.js export-files.js && python3 validate-exports.py /tmp/hv-export-test
node run-one.js browser-tests-final.js                      # quick: only the newest browser tests
HV_VERBOSE=1 node browser-tests.js                          # everything in the browser, about 3 minutes (a tool call may be limited to 300 s)
node commonmark-diff.js 20000 5                             # Markdown against markdown-it and micromark; must say 0 different
```

Last results (21 December 2026): browser 290 passed / 0 failed / 17 skipped (axe-core missing; run with the stub described above, about 6 minutes, so start it detached: `HV_VERBOSE=1 setsid nohup node browser-tests.js > /tmp/full.txt 2>&1 &` and read the file; the 3 MB typing test needs a quiet machine: it measured 139 ms per character here); Node 64 + 9 + 10 + 15 + 6 + 53 + 59 passed (the last two are `grammar-tests.js` and `minify-tests.js`); in-browser runner 99 + 85 + 25 + 23 passed; exports valid; comparison 0 different. Every new feature needs new tests: add them to `tests/browser-tests-final.js` (browser) or a new Node test file, and update `tests/last-browser-results.txt` by running the full browser suite.

---

## 5. NOT DONE (in the order I suggest)

Everything here was listed as "Still open" in the audit report of 15 December and is still open. Quick items first, so each finished item is banked.

### 5.1 JavaScript checker reports only the first error — DONE 17 December 2026 (`jsParseAll` next to `jsParse`; used by `checkJSSource` and by `<script>` blocks in `checkHTMLSource`; 6 tests at the end of `tests/browser-tests-final.js`; Minify still uses the single-error `jsParse`)
*Where:* `jsParse` (index.html ~3540, a Worker that parses `if(0){…}` and returns `{line,col,msg}` for the first error), used by `checkHTMLSource` (~3577, one call per `<script>`), `checkJSSource` (~3659, message "Syntax error: … (the browser stops at the first error…)" at ~3666) and Minify (`A.min`, ~4616 `HV.jsParse`).
*Plan:* add `jsParseAll(code,max=8)`: parse, record the error, **blank that line** (replace every character with a space, keep the newline, so line numbers do not move), parse again, repeat. Stop (and do not report the new error) when the new message is "Unexpected end of input"/"Something is not finished" (a knock-on of an unclosed block), when the new line is not after the previous one, or when it repeats the previous message within 2 lines (cascade after "missing ) after argument list"). If the first result has `approx:true` (no Worker available) report only that one. Report each as its own finding; keep the "other errors may appear after you fix these" note on the last one only. Do the same inside HTML `<script>` blocks (add the block's line offset). Tests: files with 2–3 independent errors in different functions; an unclosed brace (one error only); an error that causes a cascade (one error only); a valid file (none).

### 5.2 CSS findings have no column numbers — DONE 17 December 2026 (`cssWalk` passes each start position, `cssCheck` turns it into line + column, `<style>` blocks and style attributes add their offset, `jump(line,column)` and a click on a finding put the selection on the column; 5 tests at the end of `tests/browser-tests-final.js`; style attributes that contain `&` show the line only)
*Where:* `cssWalk` (~2523, tracks `line` only; callbacks `err/open/decl/stmt/close`), `cssCheck` (~2647), `cssDeclCheck` (~2741, wraps style attributes as `x{…}`), `checkCSSSource` (~3648); `checkHTMLSource`'s `add(sev,pos,msg,kind,line)` builds `col` for HTML items; the findings list prints `, column N` when `it.col` exists (~3754).
*Plan:* in `cssWalk` record the absolute start index `bs` of each selector/declaration/statement (the `add()` helper knows the current `i`), pass it as an extra argument to the callbacks and as a 4th argument of `err`; in `cssCheck` turn it into `{line,col}` with the existing `lineIndex`/`lineOf` (col = pos − lineStart + 1); for "invalid value" findings point at the value start (after the colon and spaces). In `cssDeclCheck` subtract 2 (the `x{` prefix) on line 1. For `<style>` blocks in HTML add the block's column offset on its first line only. Make `jump()` accept an optional column and put the caret there. Update README ("Column numbers are shown for HTML and JavaScript findings. CSS findings show the line.") and about.html. Tests: a CSS file with errors at known columns; a style block in HTML; a style attribute.

### 5.3 Edited time for every document — DONE 17 December 2026 (`mt` in every workspace entry, set in `writeMode` only when the text really changes; kept by `normWs`, backups, Restore deleted and trash; shown as the option `label` in the editor list (the option text stays the name), in search results, Restore deleted and Compare two documents; `extras.js` breadcrumb uses it; 5 tests at the end of `tests/browser-tests-final.js`)
*Where:* `writeMode` (~277), `persist` (~279), the editor list and the dialogs; `extras.js` has "edited time" for the open document only.
*Plan:* store `mt` (milliseconds) in each workspace entry, set it in `writeMode` only when the text really changed, keep it through import/versions/restore, show "edited 10:42" in the editor list, search results, restore-deleted and compare dialogs. Make sure old saved data without `mt` loads. Tests: type in two editors, reload, both times kept and different.

### 5.4 Save-conflict warning (partly built) — DONE 17 December 2026 (`hv.rev` revision counter, `myRev`, `conflictNow`/`conflictDlg`/`takeTheirs` in index.html next to `persist`; `persist` skips identical data and refuses to overwrite newer work; the `storage` listener in `extras.js` now shows the same 3-choice dialog; 8 tests at the end of `tests/browser-tests-final.js` use a second page in the same browser context)
*Where:* `extras.js` ~114–116 only reacts after the fact to a `storage` event when the code is open.
*Plan:* keep a revision number in the saved workspace data; before `persist()` writes, compare the stored revision with the one this tab last read or wrote; if different, do not overwrite silently: dialog "Keep mine / Load theirs / Save mine as new documents, then load theirs". Test with two pages of the same browser context (they share storage), as `browser-tests-more.js` already does for the other-tab test.

### 5.5 High contrast on the other themes — DONE 17 December 2026 (`body.hc` variables are now `!important` so they beat the inline variables the editor themes set; `#hl .t/.v` rules are beaten by `body.hc #hl …`; `HCL`/`HCD`/`HCS` palettes and `o.hc` in `themeCss`; `combinedSource(e,forceCode,screen)` adds `hc` only for on-screen previews, never for exports, copies or the zip; toggling high contrast refreshes the open preview; 15 tests at the end of `tests/browser-tests-final.js` measure computed colours for 4 editor themes and 9 preview theme/device combinations, all ≥ 7:1)
*Plan:* find the `.hc` rules in the CSS (index.html lines 17–187); make them apply on top of every editor theme (features.js `theme()`) and every preview theme (`CSS`/theme CSS in the `MD` module: automatic, light, dark, sepia, academic, minimal). Test contrast ratios for text, comments, strings and selection in each combination with computed styles (≥ 7:1 in high contrast) — the axe tests are skipped without axe-core.

### 5.6 Changing built-in shortcuts — DONE 17 December 2026 (`features.js`: `DEF` = default keys of the 13 built-in actions, `FIXED` = keys that cannot be changed, `myKey`, `paint`, `owner`; the capture handler ignores a default key whose action was given another key; the Custom shortcuts dialog shows every action with its current key, refuses a combination something else uses and names it, Backspace or recording the original key restores it, Reset all; menu hints and the keyboard-shortcuts list follow; 8 tests at the end of `tests/browser-tests-final.js`)
*Where:* `features.js` `shortcuts()` (custom shortcuts map a combination to a menu action, checked in the capture phase); built-in keys live in a keydown handler in index.html and in the shortcut table at ~3868 (`['Minify code','Alt+Shift+M']`, …).
*Plan:* one registry of actions with their default combinations; the dialog lists every action with its current combination, lets the user record a new one, shows conflicts, offers reset; a rebind stores `{action → combo}` and blocks the old default in the capture handler (`stopImmediatePropagation`) unless another action uses it. Tests: rebind Preview, old key does nothing, new key works, reset restores, conflicts are refused.

### 5.7 Plugin buttons and panels — DONE 17 December 2026 (`extras.js`: plugins keep `{name,code,out,pin}`; `pins()` builds buttons in `#xpb` (toolbar) or `#sb` (status bar); `showPanel` + `cleanHtml` (allow-list sanitiser) fill `#xpp` with a `sandbox=""` iframe and a policy of `default-src 'none'`; `run()` and its worker sandbox are unchanged; 8 tests at the end of `tests/browser-tests-final.js`)
*Where:* `extras.js` `plugins()`: a plugin is a name plus code that transforms text and runs in a sandbox.
*Plan:* a plugin can be pinned as a button (toolbar or status bar) and can return HTML shown in a panel under the editor in a sandboxed iframe with scripts off. Keep the sandbox (no network, no storage). Tests: pin, run from the button, panel shows sanitised result, hostile plugin output cannot run script.

### 5.8 Open folder — DONE 17 December 2026 (`features.js`: `pickFolder` uses `showDirectoryPicker` when the browser has it, else the `webkitdirectory` input; `folder()` sorts the files into a tree and builds the dialog (filter, tick boxes, Select all shown / none, 60-file limit, skipped list, progress line); `A.xdirIn(files)` is the programmatic entry used by the tests; 8 tests at the end of `tests/browser-tests-final.js`)
*Where:* `features.js` line ~124 `item('xdir','Open folder…',()=>dir.click(),…)` (an `<input webkitdirectory>`).
*Plan:* use `showDirectoryPicker` where it exists and the input elsewhere; a dialog with a file tree, a filter box, counts and sizes, check boxes, skip binary/oversized files and say what was skipped, a limit on the number of files, a progress line, open the chosen files as editors/documents. Test with `File` objects that have a `webkitRelativePath` and with the file chooser.

### 5.9 Several cursors on phone keyboards — DONE 17 December 2026 (`features.js`: menu actions `xmu`, `xmd`, `xma`, `xmx`; `mirror()` copies edits the browser made itself to the other cursors; IME composition handled with `compositionstart/end`; `history*` input types drop the extra cursors; a touch tap on an unfocused editor keeps the cursors; 6 tests at the end of `tests/browser-tests-final.js`, one with a real composition sent through the DevTools protocol)
*Where:* `features.js` `dots`, `addNext`, `edit` (Ctrl+D, Alt-click); typing with several cursors drops `insertCompositionText`.
*Plan:* menu/toolbar actions for "add cursor above/below", "select all matches", "add next match" (no Ctrl key needed); mirror ordinary `input` events to the other cursors; during an IME composition do not touch the textarea (changing the value cancels the composition) and apply the finished text to the other cursors on `compositionend`. Test with CDP `Input.imeSetComposition` + `Input.insertText` (puppeteer `page.createCDPSession()`).

### 5.10 Word wrap hides colours and line numbers — DONE 21 December 2026 (index.html: `wlSync`, `wlChange`, `wlDraw`, `wlRects`, `wrapY`, `yOfLine`, `lineAtY`, `caretXY`; features.js CSS `body.wrl`; 21 tests in `tests/browser-tests-final.js`)
*Where:* the editor engine: `#ta` textarea (text transparent, `white-space:pre`) over `#hl` (highlight layer) and `#gt` (gutter); `draw()` (~880) draws only ~140 visible lines with a fixed line height `LH` and character width `CW`; `hi(s,state)` (~839) colours a line; features.js wrap setting turns the layers off.
*Plan:* when wrap is on and the document is up to about 6,000 lines or 300,000 characters, use a **full-document** layer: one `div.wl` per logical line inside `#hl`, `white-space:pre-wrap; overflow-wrap:anywhere`, the same font, letter spacing, tab size, padding and a width equal to `ta.clientWidth` so the browser breaks the lines exactly as the textarea does; draw the line number with `::before{content:attr(data-n)}` positioned in the left padding; move the layer with `translateY(-scrollTop)`; on edits re-highlight only the changed lines (and following lines until the end state of a line equals the old one). Bigger documents: keep plain wrapped text and show a toast. Make the multi-cursor dots and the bracket marker use `Range.getBoundingClientRect()` in wrap mode. Tests: colours present while wrapped, number of labels equals logical lines, labels sit at the first row of their line (measure), typing/undo, a 20,000-line fallback, performance not worse than now.

### 5.11 Picture resizing — DONE 21 December 2026 (index.html: `bootImg` runs in the Markdown preview, `mdImgScan`/`mdImgTag`/`mdImgOut`/`mdImgSize`, `mdPutQuiet`; 13 tests)
*Where:* `features.js` `picture()` (dialog: caption, width in %, alignment; writes `<div align><figure><img width="N%">…`); `mdTask` (index.html ~374) shows how the preview talks back to the editor.
*Plan:* in the preview script (`JS` in the `MD` module) a click selects a picture and shows handles; dragging posts `{t:'imgsize',i:index,w:percent}`; the editor changes the width of that picture in the text (HTML `<img width>`; for a Markdown picture convert it to the HTML form). Also keyboard resizing (+/−) for accessibility. Test with synthetic pointer events in the preview frame.

### 5.12 Merged-table editor — DONE 21 December 2026 (index.html: `tblDlg` rewritten with cell selection, Merge, Split, `tblHtmlAt`, `cellMd`; features.js `merge()` removed, the menu entry opens the grid; 14 tests)
*Where:* `features.js` `merge()` is a numeric dialog (start row/column, how many rows/columns) that writes an HTML table with `colspan`/`rowspan`; the grid editor is `tblDlg` (index.html ~749).
*Plan:* let the grid editor select a rectangle of cells (click, shift-click, drag, keyboard), buttons **Merge** and **Split**, and load an HTML table with spans back into the grid; when no cell is merged write a normal pipe table. Tests: merge, split, round trip, keyboard.

### 5.13 Offline grammar engine — DONE 21 December 2026 (`grammar.js`, loaded by `loadGrammar`; Fix buttons in `fixDialog`; `tests/grammar-tests.js` with 53 checks and a correct-English corpus, 7 browser tests)
*Where:* online check in `extras.js` `grammar()` (LanguageTool, only when the user presses Check); the offline helpers are in the `MD` module (`writing`, `check`).
*Plan:* new file `grammar.js` (load it lazily like `acorn.js`; add it to `MORE`/`MUST` in the service worker) with a conservative rule-based English checker: a/an; contractions without apostrophe (dont, cant, its/it's before a verb, your/you're, their/there/they're in clear patterns); could/should/would of; subject–verb agreement in clear patterns (he go, they was, I is, there is/are with plural nouns); modal or did/does + past form (did went); double words; double negatives; wordy phrases and redundancies with a better wording; sentence starts with a lowercase letter; "i" alone; spacing before punctuation; repeated punctuation. Skip code, inline code, links, maths, front matter. Show findings in the same panel as the writing helper with a "Fix" button. **A false alarm costs more trust than a missed mistake**: build a corpus of correct English (README, about page, the audit report) that must give zero findings, and a list of known-wrong sentences that must each give the right finding. Document that it is English only.

### 5.14 Minify is only a whitespace/comment remover — DONE 21 December 2026 (`minify.js`: scope analysis, ASI-aware writer, AST safety net, CSS minifier checked by the browser's CSS parser; `minJSsafe`/`minCSSsafe`/`minHTMLsafe`; `tests/minify-tests.js` with 59 checks, 8 browser tests)
*Where:* `A.min` (~4614–4620): HTML, CSS and JS minify; JS keeps line breaks "so nothing can change meaning"; refuses when the result would not parse.
*Plan:* use the bundled `acorn.js`: parse, find every statement without an explicit `;` (ASI) and add it, remove all whitespace/comments, rename **local** variables and parameters of functions that contain no `eval`/`with` using scope analysis (never globals or properties), shortest names per scope without clashes. **Safety net:** serialise both ASTs with identifiers replaced by their binding number and compare; if different, fall back to the current safe minifier. Real-world test: minify `acorn.js` itself, load the minified copy and compare the ASTs it produces for a corpus with the original's. CSS: shorten safe things only (colours, zeros, trailing semicolons). HTML: collapse whitespace outside `pre`, `textarea`, `script`, `style`.

### 5.15 Picture export leaves out images from other websites — DONE 21 December 2026 (`remotePictures`, `remoteAsk`, `remoteFetch`, `REMOTE` limits in the `EXP` module; 8 browser tests with a second local server)
*Where:* `EXP.image` (index.html ~2090+), which draws the preview through an SVG `foreignObject`; remote images cannot load there.
*Plan:* before drawing, if the page has `http(s)` images, ask once ("This page has N pictures from other websites. Fetch them to include them? This contacts those sites."). If yes, `fetch(url,{mode:'cors',credentials:'omit',referrerPolicy:'no-referrer'})` each (limit size and count, timeout), turn the result into a `data:` address; those that fail (no CORS) become a labelled placeholder box with the alt text. Never fetch without asking (the app's promise is no network use unless chosen). Tests with a local second server (with and without CORS headers).

### 5.16 Undo in live editing — DONE 21 December 2026 (`COL.Undo`, `sesUndo`, `sesHere`; Ctrl+Z / Ctrl+Y / menu / history events take back only your own changes; 3,000 new random sessions in `tests/live-editing.js`, 5 browser tests; real phones and internet sessions not tested)

### 5.17 Large files — DONE 21 December 2026 with "Fast edit (large files)"
Fast edit (menu; `fastEdit` in `features.js`) edits one part (up to 600 lines) at a time: about 16 ms per key on 70,000 lines. No colours or line numbers there. The notes below about the normal editor still hold.
Done: `features.js` no longer splits the whole text on key presses (less garbage collection), and texts over 1 MB are saved after a 2.5 s pause (hiding the tab still saves at once). **Not faster per key:** with 4 MB the app measures about 150–190 ms (code) and 250–340 ms (Markdown, twice as many lines), within noise of before. A bare browser textarea with the code sample takes about 100–200 ms, so only a "large file mode" (edit a window of lines, keep the full text in memory) would really help. It is not built: find, export, checks and undo all read the textarea, so it is a big, risky change.

### 5.18 Flowchart group boxes can overlap other nodes — DONE 21 December 2026
`mmFlowSvg`: members kept together, neighbour boxes moved apart, other nodes pushed out. 300 random diagrams without overlap (nested subgraphs not in that test).

### 5.19 "Show in code" by exact position — DONE 21 December 2026 (`markPos` marks start tags in the preview only; `boot` moves the marks out of the page before page scripts run; exports are not marked)

### 5.20 Redesign — DONE 21 December 2026 as a light polish, not a new design: every menu dialog checked at 360 px, table dialogs no longer overflow, preview controls wrap in groups, wider dialogs

### 5.21 Things that need the owner — the checklist is in `OWNER-TODO.md`

---

## 6. Code map (line numbers are for this version; use `python3 dev-tools/outline.py index.html FIRST LAST` to list functions)

`index.html` (~4,700 very long lines; most code is dense on purpose):
- 17–187 CSS · 188–262 menus/markup · 263 `diagrams.js` · main script starts at 264, then `features.js`, `extras.js` at the end.
- 569 `COL` live editing · 839 `hi` colouring · 880 `draw` · 922 `show` · 928 `jump` · 930 `dlg` (dialog builder).
- 355 `MT` Markdown toolbar tools (key = `data-f`) · 721 `mdPhoto` · 724 `mdGallery` · 749 `tblDlg`.
- 950 `const MD=(()=>{` … the Markdown module. `/*cm-begin*/` (1366) to `/*cm-end*/` (1750) is the new CommonMark core: `inl` (inline parser), `cmBlocks` (block parser), `cmBlock`/`cmKids` (HTML), `render`, `galleryHtml`. Flags for the extras are in `XALL`; `{cm:1}` uses `XCM`. `JSG` (~1791) is the gallery viewer script, `CSS` (~1751) the preview style, `doc` the preview page builder. `MD.san` exposes the HTML sanitiser for tests.
- 1216 `mmFlowSvg` flowchart · 1907 `EXP` exports (zip writer, `docx`, `rtf`, `epub`, `image`, picture helpers `sniff`/`gather`/`fitPx`).
- 2523 `cssWalk`, 2647 `cssCheck`, 2741 `cssDeclCheck`, 3540 `jsParse`, 3577 `checkHTMLSource`, 3648 `checkCSSSource`, 3659 `checkJSSource` · 3876 `A` actions table · 4376–4600 preview/inspector/boot.
- `features.js` (word wrap, minimap, bookmarks, themes, shortcuts, multi-cursor, picture dialog, table merge, restyle), `extras.js` (plugins, online grammar, share links, breadcrumbs, indent guides, other-tab warning, line numbers and folding in code blocks), `diagrams.js` (Gantt, class, ER, journey, git, timeline, mind map).

Working tips learned the hard way:
- Patch `index.html` with a Python script using exact strings and `assert text.count(old)==1`. Indentation inside the dense functions is 1–2 spaces. After every patch check every `<script>` block with `node --check`.
- Never put the characters `<!--`, `<script` or `</script` in the page script as plain text (split them: `'<'+'!--'`).
- `cut -c` counts bytes and can split a UTF-8 character: print with Python instead.
- Tool calls stop after 300 s and background processes die with the call: run long suites in pieces.
- The tests slice the Markdown module out of `index.html` between `const MD=(()=>{` and `/*exp*/`; keep those markers.
- `render()` sets module-level state (`X`, `ST`); it is not re-entrant, which is fine because it is synchronous.

---

## 7. Decisions to remember

- Markdown: raw HTML goes through the safe-list sanitiser (`sanHtml`/`atr`); only paired inline tags from a short list survive (`a abbr b br code del em i img ins kbd mark small span strong sub sup u`); HTML-block type 7 is off in normal mode; bare `https://` addresses become links; `~~x~~` is strikethrough, a single `~` is not; entities outside HTML 4 are decoded through the browser (`textarea.innerHTML`), so in Node without a DOM they stay as text.
- A gallery is a fenced block named `gallery`; one picture per line; the caption is the text after the picture (Markdown allowed) or its title.
- `EXP.docx/rtf/epub` return promises.
- Test files that need axe-core return `SKIPPED: …` instead of passing when it is missing.
