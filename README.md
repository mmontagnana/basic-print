# Basic Print

Prints from VS Code, through your browser's print dialog: Markdown, Jupyter
notebooks, CSV, source code, diffs, pictures and PDFs. On macOS and Windows.

- **Markdown as the preview shows it**, rendered by VS Code's own Markdown
  engine: GitHub alerts, Mermaid diagrams, formulas, footnotes, and whatever a
  Markdown extension has taught the editor to render.
- **Source code with the editor's line numbers**: line 1145 on paper is line
  1145 in the file. A selection keeps its numbers, and says which lines of how
  many it is.
- **CSV as a table**, the header repeated on every page.
- **Diffs as a diff**, inline, the changed words marked; **notebooks** with
  their outputs.
- **Several files, or a folder, as one printout**, the page numbers running on.

<p>
<img src="images/markdown.png" width="49%" alt="A printed Markdown page: a heading, an Important callout, a Mermaid flowchart, a table, a formula and a Warning callout">
<img src="images/source.png" width="49%" alt="A printed selection of TypeScript, lines 272 to 317 of 385, highlighted, with its line numbers">
</p>
<p>
<img src="images/diff.png" width="49%" alt="A printed diff: removed lines in red, added lines in green, the changed words darker, both line numbers on the left">
<img src="images/csv.png" width="49%" alt="A printed CSV file as a table, the numbers right-aligned">
</p>

*Markdown, a selection of source code, a diff and a CSV file, as printed on A4
paper.*

## Printing

Click the printer button next to the tabs, or right-click and choose `Print`.
The page opens in your browser: print it from there, with `Cmd+P`, or `Ctrl+P`
on Windows.

| Command | What it prints |
| --- | --- |
| `Basic Print: Print` | The whole document, or the selection if it spans several lines or several notebook cells |
| `Basic Print: Print Selection` | The selection, or the selected notebook cells |
| `Basic Print: Print Source` | As `Print`, but Markdown and CSV as source rather than rendered, and notebooks without their outputs |
| `Basic Print: Print Selection Source` | The same, for the selection |

The button is there only on what it can print: text files, Markdown previews,
notebooks, diffs, pictures and PDFs. The right-click menu and the Command
Palette show `Print Selection` when something is selected, `Print` when nothing
is; on Markdown, CSV and notebooks, `Print Selection Source` and `Print Source`
too. A diff and a Markdown preview always print whole. In the Explorer,
right-click a file, or a selection of several, and choose `Print`: each prints
in a browser tab of its own, without being opened in VS Code; past ten files at
once, it asks first.

`Print Together`, in the same menu when several files are selected, makes one
printout of them: each file starts on a new page, its path at the foot, and the
page numbers run on to the end. Files print in the order you `Cmd`-click them
(`Ctrl`-click on Windows), or from the top down when you select them with
`Shift`. Markdown, CSV, source code, notebooks and pictures go together; PDFs
open on their own. Among portrait pages, a wide table or picture prints
sideways, so that every sheet stays portrait.

On a folder, `Print Together` prints the files in it, in the Explorer's order,
but not those in the folders inside it. PDFs and files that cannot be printed
are left out, and a notification names them. Past ten files, in a folder or
selected, it asks first.

Pages open in the default browser. When that is Safari, on a Mac, they open in
the first Chromium-based browser installed instead (Chrome, Edge, Brave, Arc,
Dia, Vivaldi, Opera, Comet or Chromium), and a notification says so once.
Safari leaves out the footer, can split diagrams across pages, and numbers
every equation (1). `basicprint.browserPath` chooses the browser.

## What it prints

### Markdown

Printed as VS Code's Markdown preview renders it, from the editor or from the
preview itself, with what Markdown extensions add to it.

- **GitHub alerts**: `> [!NOTE]`, `> [!TIP]`, `> [!IMPORTANT]`, `> [!WARNING]`
  and `> [!CAUTION]` print as callouts, icon included, with no extension
  needed.
- **Task lists**: `- [ ]` and `- [x]` print as tick boxes, with no extension
  needed.
- **Mermaid diagrams**, from a ` ```mermaid ` or a `::: mermaid` block, drawn
  in the same font as the text, and never cut in two by a page break: one too
  wide or too tall is scaled down to fit the page. A diagram Mermaid cannot
  read prints as its source.
- **Formulas**, `$…$`, `$$…$$` and ` ```math `, drawn by VS Code's own KaTeX as
  in the preview: equation numbers, matrices, colours. A formula on its own
  line, too wide for the page, is scaled down rather than cut.
- **Page breaks**: each `#` heading but the first starts a new page. Anywhere
  else, a line of its own does it:

  ```html
  <div class="page-break"></div>
  ```

  It shows nothing in the preview nor on GitHub. The snippet `pagebreak`
  writes it: type `page`, then `Ctrl+Space`, or run **Snippets: Insert
  Snippet**. VS Code does not suggest it unasked: in Markdown, suggestions
  while typing are off by default.

Scripts in the file do not run and pages in a frame are left out, as in the
preview.

`Print Source` prints the Markdown itself, highlighted and with line numbers,
for when the syntax is the point.

### Source code

Any file VS Code opens as text, highlighted as on GitHub or in your colour
theme's colours (`basicprint.colors`), with the editor's line numbers. A line
too long for the page wraps, its number level with its first row.
`basicprint.lineSpacing` leaves room below each line for notes by hand.

### CSV

A `.csv`, `.tsv`, `.tab` or `.psv` file, or one that a CSV extension such as
Rainbow CSV has given a `csv` or `tsv` language, prints as a table. The first
line is the header, repeated on every page, unless it looks like data. The
separator is guessed from the file, so the semicolons and decimal commas of an
Excel export in many languages come out right; quoted fields may hold
separators and line breaks. Numbers are right-aligned, but not codes such as
`00195`; cells print exactly as written. A table too wide for portrait paper
prints in landscape. A selection prints the selected rows under the header.

`Print Source` prints the file as text, each column in its colour as Rainbow
CSV colours them when that extension is installed (`basicprint.csvRainbow`).

### Diffs

The changes of a file in Source Control, of a commit, of a pull request, print
inline however the editor shows them: removed lines in red and marked `-`,
added lines in green and marked `+`, the changed words darker, and each line
with its number in the old version and in the new. Two files compared with
*Compare with Selected* print the same way. Only the changes print,
with the lines around them, as the diff editor's own settings say
(`diffEditor.hideUnchangedRegions`, `diffEditor.ignoreTrimWhitespace`).

A multi-file diff, such as a commit's changes or "View All Changes", prints all
its files one after the other, each under its path, marked *added* or
*deleted* when it is. Those added or deleted are asked of Git, so a
multi-file diff that is not Git's, such as a pull request's, leaves them out,
and one with nothing else in it cannot be printed.

### Notebooks

A Jupyter notebook prints as the notebook editor shows it, unsaved edits
included: Markdown cells as text, code cells highlighted in a box with their
`[3]`, and below each cell its outputs, whole, even those VS Code truncates on
screen. Text, tables, pictures, formulas and tracebacks print in their colours.
A notebook is not run: it prints what it has saved, and an interactive output,
such as a widget or a map, prints as "Interactive output, not printable."

`Print Source` leaves the outputs out. With several cells selected, the menu
offers `Print Selection` and `Print Selection Source`, which print those cells
only. For a single cell, select it and run `Print Selection` from the Command
Palette. Text selected inside a cell makes no difference.

### Pictures and PDFs

A picture (PNG, JPEG, GIF, WebP, AVIF, BMP, ICO or SVG) prints from VS Code's
image preview or from the Explorer, on a page of its own under its path, as
large as the page allows but never enlarged, and on landscape paper when it
prints larger that way.

A PDF, in VS Code's preview or in another extension's, opens in the browser of
`basicprint.browserPath` as it is, ready to print; with the setting empty,
in the app that opens PDFs on your computer: usually Preview on a Mac, Edge on
Windows.

## Paper, margins and footer

Paper size, orientation and margins are chosen in the browser's print dialog.
At the bottom, every page has the file on the left and the date and the page
number, `3 / 12`, on the right, so that loose pages still say where they come
from; with `basicprint.footer` set to `pageNumber`, the number only. They take
the place of the browser's own, so the dialog does not offer *Headers and
footers*; if it does, with *Minimum* margins, it adds nothing. With the setting
at `none`, it is there and works. With a footer, pages get 5 mm more room at the
top and at the bottom than the dialog's margins give them. Edge and Chrome print
the footer; Safari and Firefox leave it out.

Edge's *Custom* margins need `basicprint.footer` set to `none`: with a footer,
Edge keeps the right and bottom margins at zero.

## Settings

Each with its default, in brackets.

- **`basicprint.browserPath`** (empty): the browser to print in, by name, e.g.
  `Google Chrome`, `Microsoft Edge` or `Firefox`, or by path: on Windows, that
  of its `.exe` file. Empty: the default browser, unless it is Safari (see
  Printing).
- **`basicprint.autoPrint`** (`false`): open the print dialog as soon as the
  page has loaded, diagrams drawn. Off, the page is there to look at first.
- **`basicprint.colors`** (`github`): colours of code and diagrams: `github`;
  `editor`, those of your colour theme, or of
  `workbench.preferredLightColorTheme` when it is a dark one; `monochrome`,
  black and greys for the whole page but its pictures.
- **`basicprint.footer`** (`full`): the bottom of every page: `full`, the file,
  the date and the page number; `pageNumber`, `3 / 12`; `none`.
- **`basicprint.filePathHeading`** (`false`): the file's path at the top of
  the printout too. A selection says which part of the file it is, `lines 1–10
  of 345`, and a diff what it compares, either way.
- **`basicprint.lineNumbers`** (`true`): line numbers on source code. Notebook
  cells follow `notebook.lineNumbers`, as on screen.
- **`basicprint.lineSpacing`** (`normal`): room below each line of code for
  notes by hand: `normal`, `double` or `triple`.
- **`basicprint.fontSize`** (`9`): point size of source code.
- **`basicprint.markdownFontSize`** (`11`): point size of Markdown and
  notebooks; their code is two points smaller.
- **`basicprint.csvRainbow`** (`auto`): columns of CSV source in Rainbow CSV's
  colours, with `Print Source`: `auto`, when Rainbow CSV is installed; `on`;
  `off`.
- **`basicprint.stylesheetPath`** (empty): a CSS file of your own for Markdown
  and notebooks, and for the files printed together with them, in place of the
  bundled [`media/print.css`](media/print.css).

## Remote windows and the Agents window

In a remote window, over SSH, in a container or in WSL, Basic Print runs on
your computer and prints from there, with nothing to install on the remote
machine. It runs in VS Code's Agents window too, as in any other.

## Privacy

Basic Print makes no network requests, and collects nothing. Mermaid is
bundled, so diagrams are drawn offline. The page it prints is an HTML file in
your temporary folder, deleted once it is an hour old, the next time the
extension starts. The browser, though, fetches whatever the page links to: the
pictures a Markdown file shows from the web.

## Not supported

Linux, for now. Printing the folders inside a folder. PDFs in one printout with
other files. Diagrams other than Mermaid, such as PlantUML. Running notebooks,
or drawing their interactive outputs. Codespaces in a web browser. Dark colours:
paper is white, so printouts follow a light colour theme even when the editor
shows a dark one.

## Licence

MIT, see [`LICENSE`](LICENSE). Mermaid and the libraries it bundles are under
their own licences, in [`ThirdPartyNotices.txt`](ThirdPartyNotices.txt).
How Basic Print is built, and how to work on it, is in
[`CONTRIBUTING.md`](CONTRIBUTING.md).

Basic Print was written with Claude Code, Anthropic's AI coding assistant:
Marco designed it, decided how every printout should look and checked them by
eye; Claude wrote the code and the documentation.
