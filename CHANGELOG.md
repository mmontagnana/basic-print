# Changelog

## 1.3.0

### New

- Basic Print works on Windows too, 10 and 11. `basicprint.browserPath` takes a browser's name, such as `Google Chrome` or `Microsoft Edge`, or the path of its `.exe` file; the footer's date follows Windows' regional format.
- `- [ ]` and `- [x]` in Markdown print as tick boxes. Before, they did only with an extension such as Markdown All in One installed, and printed as text without.

### Changed

- `basicprint.footer` is `full` by default: the file on the left, the date and the page number on the right. It was `pageNumber`, the page number only.
- `basicprint.filePathHeading` is off by default, the footer naming the file on every page. It was on. With it off, a diff still says at the top what it compares, `changes (Working Tree)`, and a notebook printed with `Print Source` that it is `without outputs`: before, neither did.
- The browser's own header, the date and the file's name, no longer prints above the page, as it did with *Headers and footers* on in its print dialog. Its footer already gave way to the extension's. With both gone, the dialog no longer shows *Headers and footers*, but with *Minimum* margins, where it changes nothing, or with `basicprint.footer` set to `none`.
- In a diff, a stretch written anew prints as one change, the removed lines and then the added ones, much as VS Code shows it. It was cut into many small ones, at every blank line the two versions had in common.
- With `basicprint.colors` set to `monochrome`, ticked boxes print in grey. They printed in blue.
- With `basicprint.colors` set to `monochrome`, the greys of a diff are a little darker, and so are the comments, line numbers and signs on them. The added lines' grey was so pale that it hardly showed on paper.
- With `basicprint.colors` set to `editor`, the borders and arrows of diagrams are darkened when too pale for paper. With VS Code's `Light 2026` theme they all but vanished.
- With `basicprint.colors` set to `editor`, the text on the coloured boxes of a mindmap or a timeline is white where that reads better. It was in the theme's text colour everywhere, hard to read on dark red.
- With a footer, pages have 5 mm more room at the top and at the bottom, on top of the margins chosen in the print dialog.

### Fixed

- The footer was too close to the edge of the paper for some printers, which cut it in half. It is now about 3 mm higher.
- A diff of two different files had only the second one's name in the footer, in the browser tab and in the PDF's name. Now it has both, `markdown.md ↔ math.md`.
- With `basicprint.colors` set to `editor`, the print dialog's preview drew a grid of thin lines over the coloured lines of a diff, on some screens.
- In a Markdown file with Windows' line ends, printed with `Print Source`, some formulas lost part of their colours.

## 1.2.0

### New

- `Print Together`, in the Explorer's right-click menu with several files selected: prints them as one printout, in one browser tab, each file starting on a new page and the page numbers running on. The files print in the order they were clicked with Cmd, or from the top down when selected with Shift. Among portrait pages, a wide table or picture is turned sideways. PDFs cannot be joined to the others: they open on their own.
- `Print Together` on a folder: prints the files in it as one printout, in the Explorer's order. Folders inside it are left out, and a notification names the files that cannot be printed, PDFs included. Past ten files, in a folder or selected, it asks first.

### Fixed

- A selection made in the Explorer with both Cmd and Shift could print the same file twice.
- An HTML comment never closed in a Markdown file left its diagrams undrawn, and `basicprint.autoPrint` without effect.

## 1.1.0

### New

- `Print Selection Source`: prints the selected lines of a Markdown or CSV file as source, or the selected cells of a notebook without their outputs. `Print Source` did it before, under the same name as for the whole file.

### Changed

- With something selected, the right-click menu and the Command Palette offer `Print Selection` and `Print Selection Source`; with nothing, `Print` and `Print Source`. Before, `Print Source` was there either way, and the Command Palette listed every command.
- In a notebook, the right-click menu offers the two for a selection when several cells are selected. Text selected in a cell no longer counts: the menu said `Print Selection`, and printed the whole cell. To print one cell, `Print Selection` is in the Command Palette.
- `Print Selection` prints a selection or nothing, and says so. Before, with nothing selected, it printed the whole file.
- In a diff, which always prints whole, the menu says `Print` even with text selected.
- A page in a frame, such as a map or a video, is no longer loaded: in a notebook it prints as "Interactive output, not printable.", in Markdown it is left out.

### Fixed

- Scripts in a Markdown file or in a notebook ran in the browser. Now none does, as in VS Code's preview.
- From a Markdown preview opened to the side, only the lines selected in the text editor printed. Now the whole document does.
- A diff with a very long line rewritten, such as minified JavaScript, could take many seconds and all the memory. Past 4,000 changed words, the line is marked as changed as a whole.
- The tab size set for one language, such as `"[typescript]"`, was ignored when printing from the Explorer, from a preview and in a multi-file diff.
- A multi-file diff of only added or deleted files said "No changes to print". Now it says that they cannot be printed from there, and what to do.
- With `basicprint.footer` set to `full`, a `</style>` in a commit's message broke the page of its diff.
- In the outputs of a notebook, a progress bar in colour, or one that erases its line, could print over leftovers of the line before.
- A picture pasted into a notebook did not print with `&` in its name, and a `%` in its name could stop the whole printout.
- On the page in the browser, a link to a heading opened the document's folder. Now it goes to the heading.

## 1.0.2

### Fixed

- `Print Source` on a Markdown file printed wrong line numbers after a code block: an empty line that is not in the file was added at the end of each block with a language.
- `Print Source` could garble code with `$` signs in a code block inside a Markdown list.
- The diff of a Markdown file with code blocks printed without syntax colours.
- Code ending in an open comment or string, such as a YAML file that ends with a block of text, printed an extra numbered line at the end.

## 1.0.1

### Fixed

- On the Marketplace page, the table of the settings cut off what each one does. They are now listed one under the other, each with its default.

## 1.0.0

The first public release, on macOS.

- Markdown prints as VS Code's preview renders it, by its own Markdown engine: GitHub alerts as callouts, Mermaid diagrams drawn and never cut by a page break, formulas by VS Code's KaTeX, a new page at each `#` heading or at `<div class="page-break"></div>`, which the snippet `pagebreak` writes. From the editor and from the preview.
- Source code prints highlighted, with the editor's line numbers; a selection keeps its numbers and says which lines of how many it is, `lines 1–10 of 345`. `Print Source` prints Markdown and CSV as source.
- CSV and TSV print as a table, the header repeated on every page, the separator guessed from the file, numbers right-aligned, a wide table on landscape paper. With `Print Source`, columns in Rainbow CSV's colours (`basicprint.csvRainbow`).
- Diffs print inline, removed and added lines with both line numbers and the changed words marked, as the diff editor's settings say; a multi-file diff prints all its files.
- Jupyter notebooks print as the notebook editor shows them, outputs included, whole; `Print Source` leaves the outputs out, and selected cells print by themselves.
- Pictures print on a page of their own, from the image preview or the Explorer; PDFs open in the browser as they are.
- Files print from the Explorer without being opened, one or a selection, each in a browser tab of its own.
- The printout opens in the default browser, or, when that is Safari, in the first Chromium-based browser installed; `basicprint.browserPath` chooses one. `basicprint.autoPrint` opens the print dialog by itself.
- A footer on every page, `basicprint.footer`: the page number, or the file, the date and the page number.
- Colours of code and diagrams from GitHub, from the colour theme, or black and greys only (`basicprint.colors`); font sizes, line numbers, room for notes between lines (`basicprint.lineSpacing`) and a stylesheet of your own (`basicprint.stylesheetPath`).
- Remote windows (SSH, containers, WSL) print with the extension on the Mac only; it runs in the Agents window too.
