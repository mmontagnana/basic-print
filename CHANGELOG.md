# Changelog

## 1.0.2

- `Print Source` numbers the lines of a Markdown file as the editor does, code blocks included. It printed an empty line that is not in the file at the end of each code block with a language, and every number after it was off.
- `Print Source` prints code as written in a Markdown list, `$` signs included. In a code block indented four spaces or more, a stretch between two `$` could come out as `0-0`.
- A diff of a Markdown file with code blocks prints highlighted. It printed in one colour.
- Code ending in an open comment or string, such as a YAML file that ends with a block of text, prints without an extra numbered line at the end.

## 1.0.1

- The Marketplace page lists the settings one under the other, each with its default and what it does. Their table cut off what each does.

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
