# Your to-do list (things Claude cannot do)

Note the device, browser and what went wrong for anything that fails.

## Publish
- [ ] Upload the folder to the GitHub repo `HTML-viewer` and open the GitHub Pages address.
- [ ] Open it twice and check that the new version appears.

## Real phones (Android, iPhone)
- [ ] Buttons are easy to tap; the on-screen keyboard does not cover the line you type.
- [ ] Touch scrolling and long-press selection.
- [ ] Install to the home screen, then open it without internet.
- [ ] Several cursors with swipe typing, voice typing and autocorrect.
- [ ] Picture resizing by touch, Open folder, plugin buttons and panels.
- [ ] A very large file in the normal editor and in Fast edit.

## Firefox, Safari, Edge
- [ ] Typing, undo/redo, preview, "Show in code", export, install.
- [ ] Open folder with the real folder window (also in Chrome). Try a folder with thousands of files.

## Keyboard and accessibility
- [ ] Other keyboard layouts; Mac ⌘ and ⌥ shortcuts.
- [ ] Screen readers: TalkBack, VoiceOver, NVDA.
- [ ] With internet: `npm install axe-core`, then run the tests (accessibility tests are skipped without it).

## Needs internet, a key or another program
- [ ] Live editing between two devices over the internet, including Undo by each person.
- [ ] AI assistant with your own API key; online grammar check; share links.
- [ ] Save as PDF from the real print window.
- [ ] Open the exported Word file in Microsoft Word; check the RTF and EPUB files too.

## Also open
- [ ] CommonMark comparison: needs the official `spec.txt` (internet): `node tests/commonmark-run.js spec.txt`.

## Known limits (nothing to test)
- The normal editor is slow with files of several MB (the browser's text box). Use menu → Fast edit, which has no colours or line numbers.
