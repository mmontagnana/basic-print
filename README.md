# Basic Print

Prints Markdown, Mermaid diagrams and formulas included, Jupyter notebooks, CSV, source code, diffs and PDFs from VS Code, on macOS.

Markdown is rendered by **VS Code's own Markdown engine**, so the printout
matches the preview: same tables, same footnotes, same anything a Markdown
extension has taught the editor to render. Source code is printed with syntax
highlighting and, crucially, with **line numbers that match the editor** — a
line numbered 1145 on paper is line 1145 in the file, `Cmd+G` away. Selections
keep their real numbers too: a selection starting at line 200 prints from 200.
CSV and TSV files are printed as a table.

Personal project, one user, not on the Marketplace. It exists to replace
`pdconsec.vscode-print`, which cannot print GitHub alerts.

## How it works

There is no embedded web server and no webview — a webview cannot open a print
dialog. Three steps instead:

1. The document is rendered to an HTML fragment by the built-in
   `markdown.api.render`. Source code takes the same path, wrapped in a fenced
   block, and the highlighted result is split into one row per line.
2. The fragment is wrapped in a standalone HTML document with the print
   stylesheet inlined and a `<base>` tag, so relative images still resolve.
3. The file is written to the temp directory and opened in a browser, where
   `Cmd+P` does the rest.

### GitHub alerts

`> [!NOTE]`, `> [!TIP]`, `> [!IMPORTANT]`, `> [!WARNING]` and `> [!CAUTION]`
print as proper callouts, icon included.

VS Code has no alert support of its own — the boxes in its preview come from
Markdown All in One, which contributes the plugin. Rather than depend on that,
this extension produces the markup itself, and steps aside when the plugin has
already done the job.

### CSV

A `.csv`, `.tsv`, `.tab` or `.psv` file — or one a CSV extension such as Rainbow
CSV has given a `csv` or `tsv` language — prints as a table. The first line is
its header, repeated at the top of every page, unless it looks like data: each
column compares its first cell with those below it — a word over numbers, a
length unlike that of the codes or dates below, a value that recurs below. In
doubt it is taken as a header. The content never decides on its
own: a `.txt` full of commas stays text.

The separator of a `.csv` is guessed from the file, among comma, semicolon, tab
and pipe: the right one cuts every line into the same number of fields. So the
semicolons and decimal commas of an Italian Excel export come out right.
Quoted fields may hold separators, quotes and line breaks.

Columns holding numbers only are right-aligned, except codes: values with a
leading zero (a CAP like `00195`, a prefix like `06`), or integers all of one
length, four digits or more (CAPs, years). Cells always print exactly as written. A table too wide for portrait
paper, by a rough count of characters, prints in landscape, whatever the
print dialog says.
A selection prints the selected rows under the file's header.

`Print Source` prints the CSV as text instead, each column in its colour as
Rainbow CSV colours them, when that extension is installed: the colours of
`basicprint.colors`, a field running across lines in its column's colour
throughout. `basicprint.csvRainbow` turns this on or off whatever is installed.

### Mermaid

A ` ```mermaid ` block, or a `::: mermaid` one, prints as the drawn diagram, not as its source. Mermaid
is bundled with the extension, so this works offline, and the browser draws
the diagrams when the page loads, labels in the same font as the text. A
diagram is never enlarged: one wider than the page is scaled down to its width, one taller than a page to the height of one, leaving room for its heading, so it is never cut in
two by a page break. With `basicprint.autoPrint`, the print dialog waits until
every diagram is drawn.

The colours are Mermaid's own, or, with `basicprint.colors` set to `editor`, those
of your colour theme — the light one when the editor shows a dark one — mapped as
VS Code's Markdown preview maps them. A
diagram that asks for a theme of its own, such as `theme: 'neutral'` in its front
matter, gets that one. A diagram Mermaid cannot read prints as its source.

### Page breaks

Each `#` heading but the first starts a new page. Anywhere else, a line of its
own does it:

```html
<div class="page-break"></div>
```

It shows nothing in VS Code's preview nor on GitHub, and other Markdown
printers know it too.

### Formulas

`$…$`, `$$…$$` and ` ```math ` blocks print as the preview draws them, by the
same KaTeX: VS Code's own, stylesheet and fonts included. Equation numbers,
matrices, `\boxed`, colours and the rest come out as on screen. A formula in
the text wraps like words; one on its own line, too wide for the page, is
scaled down to its width rather than cut.

### Diffs

A diff — the changes of a file in Source Control, a commit, a GitHub pull
request — prints as a diff, whichever of the two sides has the focus, and inline
however the editor shows it: two versions side by side would only confuse on
paper. Removed lines are red and marked `-`, added lines green and marked `+`,
the words that changed in them a darker shade, and each line carries its number
in the old version and in the new, as in VS Code's inline view. Only the changes
print, with the lines around them; a stretch of unchanged lines becomes one row,
"⋯ 120 unchanged lines". The diff editor's own settings decide as on screen:
`diffEditor.ignoreTrimWhitespace`, and the context and the shortest stretch left
out of `diffEditor.hideUnchangedRegions`. The code is highlighted as by `Print
Source`, Markdown and CSV included; the reds and greens are GitHub's, or, with
`basicprint.colors` set to `editor`, the theme's.

The multi-file diff editor — a commit's changes, or "View All Changes" in
Source Control — prints all its files, one after the other under the tab's
label, each under its path, marked *added* or *deleted* when it is. A binary
file, such as an image, gets a line saying it is not shown. VS Code does not
pass the files added or deleted on to extensions, so they are asked of Git: in
a multi-file diff that is not Git's, such as a pull request's, they are missing.

The extension compares the two versions itself, as `git diff` does: VS Code does
not lend its own comparison to extensions. It nearly always marks the same
lines; on a block heavily rewritten it may group them a little differently.

### Notebooks

A Jupyter notebook prints as the notebook editor shows it, unsaved edits
included: Markdown cells as text, the way a Markdown file prints, alerts,
pictures and diagrams included; code cells highlighted in a light box, with
their `[3]` to the left when they have run; below each cell its outputs.
Text, tables, pictures, formulas and tracebacks print in their colours, and a
progress bar only as it ended. Outputs print whole, even those VS Code
truncates on screen. An interactive output, such as a widget's slider, prints
as "Interactive output, not printable."; a notebook is not run, it prints what
it has saved. Code cells are numbered, each from 1, when the editor numbers
them, by `notebook.lineNumbers`.

`Print Source` prints the cells without their outputs. Several cells selected
(Shift+click) print by themselves; `Print Selection` prints the selected
cells, even one. Both `Print` and `Print Source` are in a cell's right-click
menu, inside its code and on its margin.

## Install

```sh
npm install
npm run compile
```

Then try it in a development window, which runs the compiled code without
touching the installed extension:

```sh
code --extensionDevelopmentPath="$PWD" "$PWD/samples"
```

or build and install a package:

```sh
npx @vscode/vsce package
code --install-extension basic-print-*.vsix --force
```

It runs in VS Code's Agents window too, as in an ordinary one.

## Commands

| Command | What it prints |
| --- | --- |
| `Basic Print: Print` | The whole document, or the selection if it spans several lines or several notebook cells |
| `Basic Print: Print Selection` | The selection, or the selected notebook cells |
| `Basic Print: Print Source` | The same, but Markdown and CSV are printed as source rather than rendered, and notebooks without their outputs |

`Print` is the toolbar button next to the tabs, there only on what it can
print: text files, Markdown previews, notebooks and PDFs. The context menu, next to
Paste, shows whichever of the two fits: `Print Selection` when something is
selected, `Print` when nothing is.

`Print Source` is the one to reach for when the Markdown itself is the point —
the pipe tables, the fences, the link syntax — printed highlighted and with line
numbers, like any other source file, formulas coloured as the editor colours
them. The same goes for a CSV, printed as the
text it is instead of a table. It joins the context menu on Markdown and CSV
files only, and in notebooks, where it leaves the outputs out; elsewhere `Print`
already prints the source. With a multi-line selection
it prints the same chunk `Print Selection` does, as source instead of rendered.
Bind it to a key if it turns out to be a daily thing.

Printing works from the Markdown preview as well — from `Open Preview` and from a
`.md` reopened with the "Markdown Preview" or "Markdown Editor" editors. The file
behind the preview is printed exactly as if it had been the active editor, and
both `Print` and `Print Source` are in the preview's own right-click menu.

A PDF, in VS Code's own preview since 1.149 or in another extension's, is sent
to the browser of `basicprint.browserPath` as it is, ready for `Cmd+P`. With the
setting empty it opens in the application macOS opens PDFs with, usually Preview.

A picture — PNG, JPEG, GIF, WebP, AVIF, BMP, ICO or SVG — prints from VS Code's
image preview or from the Explorer, on a page of its own: under its path and
over the footer, as wide or as tall as the page allows, never enlarged past its
own size, and on paper turned to landscape when it is wider than tall and too
wide for portrait paper. An SVG open as text prints as its source. The preview's
own right-click menu is closed to extensions: there, use the toolbar button.

Files print from the Explorer too, without being opened: right-click one, or a
selection of several, and choose `Print`, or `Print Source` on Markdown, CSV
and notebooks.
Each file opens in a browser tab of its own, the whole file, as it would print
from its editor; past ten files at once, it asks first. Folders are passed over,
pictures print as above, and a file VS Code cannot open as text, such as an
archive, is named in an error.

## Settings

| Key                          | Default | Meaning                                                                                                                                                                                    |
| ---------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `basicprint.browserPath`     | `""`    | Application used for the print preview, e.g. `Google Chrome`. Empty means the default browser, unless it is Safari: then the first Chromium-based browser installed, Chrome, Edge, Brave, Arc, Dia, Vivaldi, Opera, Comet or Chromium, and a notification says so once. Safari leaves out the footer, splits diagrams across pages and misnumbers equations. |
| `basicprint.stylesheetPath`  | `""`    | A CSS file to use for Markdown and notebooks instead of the bundled one.                                                                                                                   |
| `basicprint.autoPrint`       | `false` | Open the browser's print dialog as soon as the page has loaded. Off by default: the page is also useful just to look at.                                                                   |
| `basicprint.lineNumbers`     | `true`  | Line numbers when printing source code. Notebook cells follow `notebook.lineNumbers` instead, as on screen.                                                                               |
| `basicprint.lineSpacing`     | `normal`| Room to write notes by hand below each line of printed code: `normal`, `double` (an empty line's height) or `triple` (two). A line too long for the page keeps its rows together. Source files, Markdown and CSV printed with `Print Source`, diffs and notebook code cells; rendered Markdown and CSV tables keep theirs. |
| `basicprint.fontSize`        | `9`     | Point size for printed source code.                                                                                                                                                        |
| `basicprint.markdownFontSize`| `11`    | Point size for printed Markdown text, and for notebooks; their code is two points smaller.                                                                                                 |
| `basicprint.colors`          | `github`| Colours of code and diagrams: `github`, or `editor` for those of the theme on screen if light, else of `workbench.preferredLightColorTheme`, as the Markdown preview colours diagrams; or `monochrome`, black and white for the whole page but its pictures. |
| `basicprint.csvRainbow`      | `auto`  | Columns of CSV source coloured as Rainbow CSV does, with `Print Source`: `auto` when Rainbow CSV is installed, `on`, `off`.                                                               |
| `basicprint.filePathHeading` | `true`  | Print the file path at the top.                                                                                                                                                            |
| `basicprint.footer`          | `pageNumber` | The bottom margin of every page: `pageNumber`, `3 / 12` in the middle; `full`, the file on the left and the date and page number on the right; `none`, needed for custom margins in Edge's print dialog. |

## Stylesheets

Everything visual lives in [`media/`](media) and is inlined into the printed
page — edit it and the next print picks it up, no reload needed.
`print.css` covers Markdown and page layout, `code.css` the line-number table,
`csv.css` the touches CSV tables add to the Markdown ones, `mermaid.css` the
diagrams, `katex.css` the formulas, over VS Code's KaTeX stylesheet,
`notebook.css` a notebook's cells and outputs,
`highlight-github.css` the GitHub syntax colours. With `basicprint.colors` set
to `editor`, the syntax colours are made from the colour theme instead, any
too pale for paper darkened. Both lean on italics and weight as well as hue, so
code stays readable on a monochrome printer. With `monochrome`,
`highlight-mono.css` prints the whole page in black and greys, to spare colour
ink: code in black, comments in grey italics, keywords bold; callouts, links
and diffs grey, diagrams in Mermaid's `neutral` theme, CSV columns
uncoloured. Pictures, and colours a formula asks for, stay as they are.

Paper size, orientation and margins are chosen in the browser's print
dialog: the stylesheet sets none of them. A tall Mermaid diagram is shrunk to
fit the page, whatever the paper.

Every page carries its number in the bottom margin, `3 / 12`. With
`basicprint.footer` set to `full` the file is on the left and the date and the
page number on the right, `10/12/2026  ·  3 / 12`, so loose pages still say
where they come from; the date as the Mac's region writes it. Edge and Chrome
print the footer; Safari and Firefox leave it out. The print dialog's own
*Headers and footers* can stay off: they show the temporary file's address,
not the file's. Edge's *Custom* margins need `basicprint.footer` set to
`none`: with a footer in the margin, Edge keeps the right and bottom ones at
zero and leaves the footer out of the preview.

## Working on the stylesheets

```sh
npm run preview
npm run preview -- path/to/theme.json
```

Builds `preview.html` from captured renderer output and opens it, so the print
styles can be worked on in a browser without launching a development window.
The alert rewrite, the line splitter and the stylesheets in it are the real
ones; only the renderer's output is canned. Given a colour theme's file, the
code takes that theme's colours, as with `basicprint.colors` set to `editor`.

## Tests

```sh
npm test
```

Covers the pieces with real edge cases: the line splitter (highlight spans
that cross newlines, nested spans, CRLF, no trailing newline) and the alert
rewrite, whose fixtures are verbatim renderer output, not invented markup; then
the CSV reader and table, CSV and Markdown source, formulas in it as the
editor finds and colours them, the KaTeX stylesheet, the Mermaid block rewrite,
the notebook layout and its outputs, terminal colours,
the line and word diff, the colour theme reader, the footer and its date, and
the pictures written into the page for remote documents.

What a unit test cannot see — the page in the browser, the print dialog, the
menus, remote windows — is checked by hand: the list is in
[`SPEC.md`](SPEC.md), under Acceptance criteria.

## Not supported

macOS only. No printing of folders, nor of several files as one printout, no PlantUML or other
diagrams beyond Mermaid, no running notebooks nor drawing their interactive outputs, no codespaces in a web browser (remote windows of VS Code on the Mac, over SSH or in a container, print as local ones, the extension installed on the Mac only), no dark colours — paper is white, so the colours
follow your light theme even when the editor shows a dark one.

[`SPEC.md`](SPEC.md) has the full design and the reasoning behind it.
