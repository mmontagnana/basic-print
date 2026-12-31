# SPEC — Basic Print, a print extension for VS Code

## Purpose

A VS Code extension that prints:

1. **Markdown**, rendered the way the built-in preview renders it — including
   GitHub alerts (`> [!TIP]`, `> [!NOTE]`, `> [!IMPORTANT]`, `> [!WARNING]`,
   `> [!CAUTION]`), Mermaid diagrams and formulas.
2. **Source code**, with syntax highlighting and line numbers that match the
   line numbers shown in the editor.
3. **CSV**, as a table; **diffs**, inline, as the diff editor shows them;
   **Jupyter notebooks**, as the notebook editor shows them; **pictures**, on a
   page of their own; and **PDFs**, sent to the browser as they are.

Either the whole document or the current selection, from the editor, the
Markdown preview, the diff editor, the notebook editor or the Explorer; and,
from the Explorer, several files or a folder's as one printout.

It has no Markdown pipeline of its own, which would print a document as some
other renderer reads it, without what the preview adds: it reuses VS Code's
own renderer. How the work is done — build, checks, versions — is in
[`CONTRIBUTING.md`](CONTRIBUTING.md).

**Alerts are not VS Code's doing.** Verified on 1.134: the renderer leaves
`> [!TIP]` as literal text inside an ordinary blockquote, and the string
`markdown-alert` appears nowhere in any built-in extension. The alert boxes in
many previews come from Markdown All in One, which bundles
`markdown-it-github-alerts` and contributes it as a markdown-it plugin. Those
contributed plugins do reach `markdown.api.render`, so alerts arrive for free
while that extension is installed — but the printout would lose them silently
the day it is not. This extension therefore produces the alert markup itself
(see *Alerts*, below) rather than depending on another extension.

Target platforms: macOS, and Windows from 1.3.0; what Linux needs is in
[`TODO.md`](TODO.md). Written for the Marketplace from 1.0.0.

## Architecture

Three steps, for every kind of document:

1. Produce an HTML fragment.
2. Wrap it in a standalone HTML document with a print stylesheet and a `<base>` tag.
3. Write it to a temp file and open it in an external browser, where the user
   presses Cmd+P, or Ctrl+P.

There is **no** embedded web server and **no** webview. Printing from a webview
is not possible in VS Code — `window.print()` does not open a print dialog — so
an external browser is the only route to a print dialog.

Steps 2 and 3 are shared. Only step 1 differs from one kind to the next:
Markdown, code, CSV, diffs and notebooks each have a path of their own below.

## Step 1 — Rendering

Both paths go through the command exposed by the built-in
`vscode.markdown-language-features` extension:

```ts
const html = await vscode.commands.executeCommand<string>(
  'markdown.api.render',
  input,              // vscode.TextDocument, or a raw string
);
```

### Verified on VS Code 1.134

A throwaway probe answered the open questions; re-run it if a VS Code upgrade
makes printing look wrong, since this command is not part of the documented
stable API.

Still so on 1.141 and 1.151 (2026-12-20, see Constraints): the same files
rendered the same on both. The differences: 1.151 wraps a Mermaid block in a
`<pre style="all: unset;">`, and KaTeX's markup differs a little between the
two.

- The call resolves to a string of HTML. `markdown.api.reloadPlugins` exists
  alongside it.
- `vscode.markdown-language-features` is **not active** by default: activate it
  before calling, or the command is not registered.
- **A fenced block with a language tag comes back syntax-highlighted** — the
  load-bearing point. Output shape:
  `<pre><code data-line="0" class="code-line language-typescript" dir="auto">`
  with `<span class="hljs-*">` children and no inner wrapper element.
- Spans do cross newlines and do nest (`hljs-subst` inside `hljs-string`), so
  the splitter is needed exactly as described below.
- An unknown language degrades to escaped plain text, no error.
- Alerts do **not** come out of the box — see *Purpose*.
- Formulas, `$…$`, `$$…$$` and ` ```math ` blocks, come from the built-in
  `markdown-math` as KaTeX markup: HTML in KaTeX's fonts, and MathML for
  screen readers. Without `katex.min.css` a browser shows both. See Formulas.
- Every render is prefixed with an empty `<span id="markdown-mermaid">` from the
  built-in mermaid extension, and carries `data-line` / `class="code-line"` /
  `dir="auto"` attributes throughout. Harmless; the header span is hidden in CSS.

### Alerts

`> [!NOTE]` and its four siblings arrive as
`<blockquote ...><p ...>[!NOTE]\ntext</p></blockquote>`. A pure function
rewrites that into the markup GitHub and `markdown-it-github-alerts` both use —
`<div class="markdown-alert markdown-alert-note">` with a
`<p class="markdown-alert-title">` — so the print stylesheet has one shape to
target. It is a no-op when Markdown All in One is installed, because no
blockquote survives for it to match. Implement it in `alerts.ts`, pure and
unit-tested: all five kinds, marker alone in its own paragraph, ordinary
blockquote untouched, already-transformed markup untouched, alerts and quotes
nested inside each other.

### Task lists

`- [ ]` and `- [x]` come back as text: VS Code's renderer has no task lists
(1.151), and its preview shows the brackets. The boxes come from Markdown All
in One, as the alerts did, and `taskLists.ts`, pure and unit-tested, makes them
here for the same reason, in the markup that extension writes, not `disabled`,
which would print them grey. So without it the printout has boxes where the
preview has brackets.

The returned HTML is a **body fragment only**. None of the preview's own styling
comes with it. That is intentional: screen styling is not print styling.

### Mermaid

The built-in `mermaid-markdown-features` extension contributes a markdown-it
plugin, and so reaches `markdown.api.render`: a ```` ```mermaid ```` fence comes
back as `<pre class="mermaid" style="all: unset;">`, its source escaped inside.
Without that extension it is an ordinary code block, `language-mermaid`, escaped
and unhighlighted. `mermaid.ts` rewrites both into `<div class="mermaid">` —
pure, unit-tested — and counts them. The plugin also reads a `::: mermaid`
container, and renders it as that `<div>` already: it is only counted.

Only a page with diagrams gets Mermaid. It is `mermaid.min.js`, about 5.5 MB,
a devDependency copied into `media/` by `npm run compile`
(`tools/copy-mermaid.js`): vsce leaves devDependencies out of the `.vsix`, and
the copy is gitignored. The page links it by `file:` URL rather than inlining
it into every temp file. The built-in extension's own copy is not reused: it
ships as dozens of chunks with hashed names that change between releases.

The diagrams are drawn on `load`, once fonts are in, since Mermaid measures its
labels. The drawing sets `window.basicprintReady`, and the automatic print
waits on it. Labels are set in the system font (Segoe UI on
Windows) at 0.85 of the text size, as
tables are, instead of Mermaid's Trebuchet at 16 px; the font list carries no
quotes, because Mermaid discards all theme variables when one holds a quote.
The Mermaid version follows the one VS Code's preview bundles (12.2.0 in VS
Code 1.146), and so do the options the preview passes it: the `classic` look,
not Mermaid 12's default with shadows and rounded corners, and 8 px above and
below subgraph titles. Colours are Mermaid's `default` theme, or, with
`basicprint.colors` set to `editor`, the light colour theme's laid on Mermaid's
`base` theme as the preview lays the editor's (see Colours below). A diagram
that names its own theme, in its front matter or an `%%{init}` directive, keeps
it: Mermaid would lay the page's theme variables over it, and the two would
mix. So the diagrams are drawn one at a time with `mermaid.render`, each with
the settings it calls for, under ids of their own (`basicprint-mermaid-<n>`), as
the preview draws them. Not with `mermaid.run`, which numbers every call from
zero, or by default names a diagram after the current millisecond, so that two
drawn within the same one share an id and the second is drawn into the first
one's place. `mermaid.initialize` has to run before `load`, or Mermaid draws
every `.mermaid` on its own first. A diagram Mermaid cannot read is left as its
source, set as code, and the error drawing Mermaid leaves at the end of the
page is removed.
Mermaid caps each drawing, inline, at its natural width: `mermaid.css` must not
override that, or a narrow diagram is blown up to the column width. It only
caps the height on paper and keeps a diagram from breaking across pages. The cap
is a page less 7em — `100vh`, which on paper is the page inside its margins,
whatever paper the print dialog has chosen (but see Several files as one
printout) — room for the heading that introduces the diagram:
headings are kept with what follows, and a heading and a diagram taller than a
page together overflow by a sliver, which pushes a `<div class="page-break">`
after the diagram one page further and leaves a page all but blank. A forced
break cannot be told to step aside at the top of a page — neither CSS nor a
script knows where pages fall — so the cap has to prevent the overflow.

### Formulas

The page links KaTeX's stylesheet from VS Code's own `markdown-math`, the
`katex*.css` of its manifest's `markdown.previewStyles`, under
`vscode.env.appRoot`: the file the preview links, with its fonts beside it, so
paper and preview are drawn by the same KaTeX, as diagrams by the same Mermaid.
Linked with an `@import`, not copied: with its fonts it is 370 kB. Only a page
with formulas gets it, and `media/katex.css` after it. The local copy serves
remote windows too: the extension runs on the user's computer, and the server is the same
VS Code version. Without the file the browser draws the MathML on its own,
`.katex-html` hidden: worse (no equation numbers, no `\boxed`, no `\mathbb`),
but once.

`media/katex.css`:

- `.katex svg { max-width: none }`. Arrows, roots and braces are SVGs placed
  absolutely in a box of their own, and the cap that keeps pictures inside the
  page squashes them to zero width: `\vec` lost its arrow.
- A formula KaTeX cannot read prints its error in red, as in the preview.
- A display formula wider than the page shrinks to fit, never cut at its
  edge, never enlarged. A script measures its natural width in ems once the
  fonts are in (the equation number counted twice, the formula being
  centred), and the stylesheet sets its size to `min(1.21em, 99.5cqi / ems)`,
  the body being an inline-size container: container units follow the paper's
  width when printing, so the fit holds whatever paper and orientation the
  print dialog chooses. `basicprintReady` waits for it. Formulas in the text
  wrap as words do.
- The container breaks KaTeX's equation numbers: Edge 159 counts each from 1
  inside a container whose own `counter-reset` starts them. They are started
  on `body > :first-child` instead, whose scope covers all that follows.

### Markdown path

Pass the `TextDocument` directly, or — when printing a selection — the selected
text as a string.

The command must also work while a **Markdown preview** has focus, where there is
no active text editor. The preview comes in two shapes and they behave
differently:

- Reopening a `.md` with the **"Markdown Preview" editor** produces a
  `TabInputCustom`, which carries the file's own `uri`. Read the document from it
  with `openTextDocument` — no command, no change to the layout. This is the
  shape the user actually prints from.
- **Open Preview** produces a webview panel, `TabInputWebview`, whose tab carries
  no URI. Run the built-in `markdown.showSource`: it opens the previewed file,
  which then becomes the active editor. What may be selected there is not
  looked at: from a preview, the whole document prints.

What is selected in a preview, or in the Markdown Editor, prints alone in
neither: VS Code tells no other extension (read in 1.151's markdown extension;
a script contributed to the preview could tell the right-click menu, but not the
Command Palette, and the Markdown Editor takes none).

Match the view type on `/markdown/i` rather than one exact string: webview panels
are reported as `mainThreadWebview-<viewType>`, and the preview need not be the
built-in one. A preview leaves no editor to read the tab size from, so fall back
to the `editor.tabSize` setting for that document and its language.

Anything else keeps the "no active editor" warning, which names the view type of
the offending tab so an unsupported preview can be identified rather than
guessed at.

### Code path

Wrap the source in a fenced block and render that:

````
```<info-string>
<source text>
```
````

Two things to get right:

- **Fence length.** If the source contains a line of three or more backticks
  (common in Markdown-adjacent files, or in code that embeds Markdown), a
  three-backtick fence terminates early. Scan the source for the longest run of
  backticks and use a fence one longer.
- **The last line break.** The renderer ends the code with a line break the
  source does not have, inside the last span when that runs to the end, as an
  open comment or a YAML block of text does. `extractCodeInner` takes it off:
  left in, a fenced block highlighted within a Markdown source got an empty line
  before its closing fence, and every number after it was off.
- **Language mapping.** VS Code's `document.languageId` does not always match the
  info string the highlighter expects. Build a small lookup table for the
  mismatches — `shellscript` → `bash`, `typescriptreact` → `tsx`,
  `javascriptreact` → `jsx`, `jsonc` → `json`, `dockerfile` → `docker`,
  `plaintext` → no info string. Pass the `languageId` through unchanged when it
  is not in the table. An unknown language must degrade to unhighlighted
  monospace text, never to an error. So must a fence a plugin claims, as the
  Mermaid one claims `mermaid`: the render comes back with no `<code>`, and the
  text is printed as it is.
- **Markdown source.** highlight.js puts code in backticks, an indented block and
  a fenced block, fences included, each in one `hljs-code` span, where the
  editor's grammar tells them apart. `markdownSource.ts`, pure and unit-tested,
  rewrites those spans: code in backticks keeps its span; an indented block
  loses it, since highlight.js takes the continuation of a list item for one,
  down to the next blank line. After a blank line it prints as plain text;
  straight after a line of text it is such a continuation, and is highlighted
  as Markdown again, each line out of its own indentation, which is what put
  highlight.js off: else bold and code ran plain from a nested item's
  four-space continuation to the next blank line. A fenced block has its body highlighted in the
  language of its info string, one more render, as the editor embeds that
  language, and its fences marked `basicprint-fence`, coloured as the theme's
  Markdown punctuation; ` ```math ` as a formula, below. highlight.js colours
  a link's text only before `(…)` or `[…]`, the editor's grammar a shortcut
  reference too, `[note]` alone, without spaces: a GitHub alert's `[!NOTE]`
  among them. `markShortcutReferences` gives those the link text's
  `hljs-string`, in Markdown's own text only, not in code.
- **Formulas in Markdown source.** highlight.js knows none, and takes an `_`
  in one, `\sum_{k=1}`, for the start of an emphasis that runs on for lines,
  headings included. `mathSource.ts`, pure and unit-tested, finds them as
  markdown-math's own parser does (read in its bundle, VS Code 1.151): `$$`
  blocks opened at the start of a line and closed at the end of one, `$…$`
  and `$$…$$` in a paragraph or a heading, where a `$` opens after a space, a
  sign or nothing and closes before one — so `5 $ and 10 $` is a formula
  there too —, never in code. It colours them by the rules of markdown-math's
  editor grammar, `md-math.tmLanguage.json`, a dozen of them, rewritten
  rather than approximated by highlight.js's `latex`, whose classes the
  editor's colours do not follow: `\name{` a function to the next `}`,
  `\name` a constant, numbers, operators, braces, `%` comments, each token in
  a `bp-tex-*` class that theme.ts maps onto the grammar's scopes, innermost
  first, as for Rainbow CSV. Checked against VS Code's own TextMate engine
  (`vscode-textmate`, the grammars and four light themes): every character of
  `samples/math.md` the colour the editor gives it, but those darkened
  for paper. The editor colours a `$$` block, and a formula in the text only
  within one line of a paragraph, a list item or a quote: not in a heading, a
  table row, or across lines, where it leaves the Markdown's colours. So does
  the printout. A formula it colours is masked while the Markdown is
  highlighted, a private-use mask per line, then put back coloured; one it
  does not has only its `_` and `*` masked.
  What the formula finder takes for one in a code block it does not see as
  such, `$(a) $(b)` in a fence deep in a list, is unmasked before the block is
  highlighted in its language. A mask is private-use characters only, its
  numbers too: a language would highlight digits, and break it.

### CSV path

A `.csv`, `.tsv`, `.tab` or `.psv` file, or a `languageId` starting with `csv`
or `tsv` (Rainbow CSV contributes `csv`, `tsv`, `csv (semicolon)`, `csv (pipe)`
and others), skips the renderer: `csv.ts`, pure and tested, parses it and emits
a table. The content alone never makes a file a CSV.

- **Separator.** Fixed by `.tsv`/`.tab`/`.psv` and by the Rainbow CSV
  languageIds that name one; otherwise guessed from the first 50 records among
  `,` `;` tab `|` — the one giving the most records the same field count, more
  than one. Guessed on the whole file even when printing a selection.
- **Parsing.** RFC 4180: quoted fields may hold the separator, line breaks and
  `""`. A leading BOM is dropped. Short rows are padded.
- **Header.** The file's first record is the `<thead>`, repeated on every page
  by `print.css`, unless `hasHeader` votes it a data row. Per column, first cell
  against the next 50: under numbers only, a word votes header and a number
  data; under cells all of one length, another length votes header and the same
  data; otherwise the first cell found again below votes data. A tie is a
  header. A selection prints its own records under it.
- **Numbers.** A column whose non-empty cells all look like numbers (`1,20`,
  `1.234,56`, `12%`) is right-aligned with tabular figures — unless it is a
  column of codes: a value with a leading zero (`00195`, `06`), or integers all
  of one length, four digits or more. Cell text is never converted, so leading
  zeros always print.
- **Orientation.** When the columns' widths — each its longest cell, capped
  at 20 characters, plus padding — add up to more than 100, about what fits
  across portrait A4, the extension appends `@page { size: landscape; }`
  (among other files, see Several files as one printout). An
  orientation with no size leaves the paper to the print dialog; Edge goes on
  showing its own orientation, but prints the page's (verified on Edge, 2026-12).
- **Long words.** Only a cell with a 30-character run and no space or hyphen is
  set `overflow-wrap: anywhere`. On every cell it would let the table squeeze
  columns until short words break.

`basicprint.printSource` sends a CSV down the code path instead, like Markdown,
where it gets no highlighting, highlight.js knowing no CSV. Unless
`basicprint.csvRainbow` says otherwise — by default, when Rainbow CSV is
installed — its columns are coloured as Rainbow CSV colours them, and the
renderer is not asked at all. `csvSource.ts`, pure and unit-tested, wraps
every field, with the separator after it, in `rainbow1` to `rainbow10`, round
again from the eleventh, changing not a character, with the separator the
table would use. Quotes are read as RFC 4180 has them, so a quoted field
running across lines keeps its column's colour, where Rainbow CSV's line-based
grammar loses count. The whole file is coloured, and a selection's lines cut
out after, so that its columns line up whatever line it starts on. The classes
take their colours from Rainbow CSV's scopes (`keyword.rainbow2`,
`comment.rainbow4`, ...) in the theme, its italics and weights with them, or
from GitHub's palette.

### Diff path

A tab with a `TabInputTextDiff` input — the diff editor, side by side or inline,
from Source Control, a commit, a GitHub pull request — prints the diff, not the
focused side, which is what `activeTextEditor` would give. All three commands do
the same there; a selection is not honoured. Both versions are opened with
`openTextDocument` on the tab's `original` and `modified` URIs, whatever their
scheme (`git:`, a pull request's), and highlighted whole, each as the code path
highlights a file — `highlightLines`, or `rainbowCsv` for CSV — in the modified
version's language, so a comment across lines keeps its colour; the lines are
cut out after. Markdown and CSV go down this path as source.

The multi-file diff editor (`activeEditor == multiDiffEditor`) is printed too,
each of its files a section under an `h2` with its path and, for a file added or
deleted, its status. Its tab input, `TabInputTextMultiDiff`, is a proposed API
(`tabInputMultiDiff`), but the extension host builds it for every extension:
the code reads its `textDiffs` without naming the class, so no proposal is
enabled. That input keeps only the resources with both an `originalUri` and a
`modifiedUri` (the workbench's tab DTO, 1.149), so files added or deleted never
reach an extension. `git.ts` recovers them when the diff is Git's: the `git:`
URIs carry the versions in their query, `{"path", "ref"}` — `~` (index) against
a `file:` URI for Changes, `HEAD` against `''` for Staged Changes, a parent
against a commit for a commit or a comparison — and the built-in Git
extension's API (`getAPI(1)`) gives the whole list for them:
`state.workingTreeChanges`, `state.indexChanges`, or `diffBetween`. A change
missing from the tab, added (`INDEX_ADDED`, `UNTRACKED`, `INTENT_TO_ADD`) or
deleted (`INDEX_DELETED`, `DELETED`), joins it with one side, built with
`toGitUri`, and the list is sorted by path. Any failure leaves the tab's list as
it was. A diff from another provider, a pull request's, still lacks them; and one
of added and deleted files only arrives empty, Git's too, with no `git:` URI to
ask from: a message says so. A
file `openTextDocument` refuses, a binary one, prints a line saying so.
Each section carries its own tab size; the page heading is the tab's label,
`923a40b - message`.

The footer and the title name the file on the right, the newer version. When
the left is another file, by *Compare with Selected* or a rename, they name
both, `markdown.md ↔ math.md`, each path cut so that the footer has room for the
two. The sides count as one file when an extension serves one of them, under a
scheme of its own, and the name is the same.

`diff.ts`, pure and unit-tested, does the rest:

- **Lines.** Myers' shortest edit script, the default of `git diff`, after the
  common head and tail are set aside. VS Code's own diff algorithm is not exposed
  to extensions; of its rules one is followed, the one that shows (`joinNearChanges`,
  read in monaco-editor 0.58): two changes with four characters or fewer shared
  between them, blanks aside, are one when either is of more than five lines.
  Without it a stretch written anew was cut at every blank line, `markdown.md`
  against `math.md` into 24 changes, where VS Code shows 2; now 1. What still
  differs is mostly which of two equal lines counts as the added one: on this
  repo's history, 388 changed files, 252 come out block for block as VS Code's. With
  `diffEditor.ignoreTrimWhitespace` (default on) lines are compared trimmed, as
  on screen; a shared line prints as in the new version.
- **Blocks.** In each run of changes every removed line comes before every added
  one, as in VS Code's inline view. Old and new lines are paired for their word
  highlights by similarity, not position: the pairs, in order, sharing the most
  words, a pair needing a third of its words in common — so a line kept below an
  inserted one still finds its counterpart. Blank lines are no pair. A block over
  20,000 pairs, or over 2 million characters to compare, is paired in order,
  the lines too unlike left out.
- **Words.** Tokens are words, runs of blanks and single characters, diffed with
  the same algorithm; ranges a blank or one character apart are joined. Two lines
  sharing no word get none: the line's colour says it. So do two more than
  4,000 edits apart (`MAX_WORD_EDITS`): the memory grows with the square of the
  edits, and 450 KB of minified JavaScript with every name changed took 5 GB
  and 19 s, now 0.3 s. Blanks at the ends are not
  marked when they do not count. `markRanges` wraps the ranges' characters in
  `diff-del` / `diff-ins` spans over the highlighted HTML, counting an entity as
  one character, closing and reopening the span around the highlighter's tags.
- **Context.** Shared lines further than
  `diffEditor.hideUnchangedRegions.contextLineCount` (3) from a change are left
  out, a stretch becoming one `skip` row with its count, unless shorter than
  `diffEditor.hideUnchangedRegions.minimumLineCount` (3). Identical versions
  print a line saying so.
- **Table.** `basicprint-code basicprint-diff`: old number, new number, sign,
  code, the code cell as in the code path. `basicprint.lineNumbers` off drops
  both numbers, not the sign: on a black-and-white printer the signs are what
  tell the rows apart.

`diff.css` colours the rows from custom properties, falling back to GitHub's
palette. With `basicprint.colors: editor`, `diffColorsCss` sets them from the
theme's `diffEditor.inserted/removedLine/TextBackground`, or VS Code's defaults
for light themes where the theme has none. Translucent colours are made solid, a
word's laid on its line's as on screen and the line's on white: Edge's print
preview overlaps the cells by a pixel, and drew a grid of darker lines on a
screen of ordinary density (Edge 159). The heading is the file's
path and the tab's label without the file name: `changes (Working Tree)`. With
`basicprint.filePathHeading` off the latter stays, alone, the footer naming the
file: without it the page would not say what is compared.

### Notebook path

A tab with a `TabInputNotebook` input prints the notebook, whichever cell has
the focus: inside a cell the active text editor is that cell's, and would print
it alone. Its cells are read from the `NotebookDocument`, unsaved edits
included; from the Explorer, a `.ipynb` is opened with `openNotebookDocument`,
which loads it without showing it. Not from the file's JSON: VS Code's ipynb
extension has already turned outputs into MIME items, pictures into bytes,
streams and errors into VS Code's own types (`application/vnd.code.notebook.stdout`,
`.stderr`, `.error`, the last `{ name, message, stack }`, the stack being
Jupyter's traceback). Jupyter's own output metadata, the size a picture is
shown at, is one level down, in `metadata.metadata`; a Markdown cell's pasted
pictures in `metadata.attachments`. Read from VS Code 1.151's ipynb extension.

`notebook.ts`, pure and unit-tested, lays the page out as the notebook editor
does:

- **Markdown cells** are rendered one by one, as the Markdown path renders a
  selection, and Mermaid and alerts with them. They are not wrapped, so their
  headings are siblings and `print.css`'s first-`h1` rule holds across cells.
  `attachment:name` pictures are written into the page.
- **Code cells** are highlighted in their cell's language and set in a box, the
  colour of a fenced block. Numbered, each cell from 1, when
  `notebook.lineNumbers` is `on`, as the editor numbers them; not otherwise.
  A cell that has run carries its `[n]` to the left of the box; when any does,
  every cell moves right, Markdown included, so all share one left edge.
  A raw cell is a code cell in a language nobody highlights.
- **Outputs** follow their cell, lined up with the code in the box, each in
  the first form paper can carry: a picture (SVG, PNG, JPEG…, as an `<img>`,
  so an SVG's styles and ids stay its own; at the size Jupyter gives), then
  HTML, then Markdown, LaTeX (through the renderer, wrapped in `$$` when it has
  no dollars), JSON, text. A picture comes before HTML, which may need scripts
  that do not run here. HTML loses its scripts and event handlers, which would
  not run anyway (see Step 2): when nothing is left of it, the next form is
  printed. A widget (`application/vnd.jupyter.widget-view+json`), HTML with an
  `<iframe>`, as a Folium map's, or an output with nothing
  static at all, prints "Interactive output, not printable."
- **Terminal text.** Streams, tracebacks and plain text go through `ansi.ts`,
  pure and unit-tested: colours and weights as spans, in the sixteen colours of
  VS Code's terminal on a light theme, as notebook outputs show them, and the
  256-colour and true-colour codes IPython's tracebacks use; backgrounds two
  thirds of the way to white, since IPython marks the failing call in yellow
  (#949800) and the grey on it would not read on paper. A carriage return
  writes over the line, colours included, and "erase line" (`ESC [ K`) clears
  it, as a progress bar redraws itself; other escape sequences are dropped. Outputs
  are printed whole, however long: `notebook.output.textLineLimit` is the screen's.

The text is set as Markdown is, at `basicprint.markdownFontSize`, code two
points under it; `basicprint.stylesheetPath` applies. `media/notebook.css`
adds the box, the counts, the outputs, and rules pandas tables, whose
`border="1"` would draw a grid, as content tables.

`Print Source` prints the cells without their outputs, the heading saying so.
Several cells selected print by themselves, as several lines do in a text
editor, the heading counting them (`3 of 17 cells`); `Print Selection` prints
the selected cells, even one, and `Print Selection Source` without outputs.

## Line numbers

This is the hardest part of the extension, and one of the main reasons for it.
Requirement: a line numbered 1145 in
the printout is line 1145 in the editor, so the user can hit Ctrl+G and land on
it. This holds for selections too — a selection starting at editor line 200 is
numbered from 200, not from 1.

Only source code gets line numbers. Markdown never does; a notebook's code
cells do as the notebook editor numbers them (see Notebook path).

### The problem

The highlighted HTML from the renderer is one continuous run in which
`<span class="hljs-*">` elements freely cross newlines — a block comment or a
multi-line string produces a single span covering several lines. Splitting the
HTML naively on `\n` therefore produces broken markup.

### The approach

Write a dedicated function that splits highlighted HTML into one HTML string per
source line, closing any open tags at the end of each line and re-opening them at
the start of the next. Keep a stack of currently open tags while walking the
input. This is the standard solution to this problem; implement it as a pure
function with no VS Code dependencies, and **unit-test it** against at least:

- a multi-line block comment,
- a multi-line template literal containing `<` and `&`,
- nested spans,
- a file with no highlighting at all,
- CRLF line endings,
- a trailing newline, and no trailing newline.

### The layout

Emit a two-column HTML table, one row per source line: a right-aligned
`<td class="ln">` holding the number, and a `<td class="code">` holding that
line's HTML. A table is used rather than CSS counters because it keeps the number
aligned with the *first* visual row when a long line wraps, and because table
rows break cleanly across pages.

Set the gutter with `user-select: none` — irrelevant for paper, but the HTML gets
opened in a browser and copy-pasting numbers is annoying.

Wide lines must wrap, never be clipped at the page edge.

## Step 2 — Wrapping

Build a complete HTML document:

- `<!DOCTYPE html>` + `<html>` / `<head>` / `<body>`.
- `<meta charset="utf-8">`.
- A `Content-Security-Policy` in a `<meta>`, before anything of the document's:
  only the scripts carrying this printout's nonce run, which are ours (Mermaid,
  the fitting of formulas and of files printed together, the turning of the
  paper, the links to headings, the automatic print). A `<script>`, an `onerror` or a `javascript:` link in a Markdown file
  or a notebook does not, and frames and plug-ins are not loaded: printing the
  README of a repo from anywhere must not run its code, and VS Code's preview
  does not either. Styles and pictures are not restricted.
- `<base href="file:///<absolute-path-to-the-document-folder>/">` — required, or
  relative image paths in Markdown will not resolve from the temp location.
  Percent-encode the path; folder names may contain spaces. It turns `#heading`
  links into links to the folder: a script follows them in the page. In the PDF
  they work as they are.
- `<title>` set to the document's basename, which names the PDF too.
- A `<style>` block with the print stylesheet contents, inlined rather than
  linked (avoids a second file and a second base-path problem).
- A second `<style>` block with the highlighting colours, but for pictures: the
  fenced blocks of Markdown carry them too.
- The rendered fragment inside `<body>`, what raw HTML in Markdown leaves open
  closed first: a comment never ended would take the scripts after it.

Optionally prepend a heading with the file path, controlled by a setting. When
printing a selection, the heading notes the lines it prints and how many the
file has, `lines 1–10 of 345` (the empty line after a final line break not
counted), or for a notebook the cells, `3 of 17 cells`; with the setting off,
a selection still gets that part alone, so that the page is not taken for the
whole file.

### Several files as one printout

`Print Together` in the Explorer (`together.ts`, `media/files.css`). Every file
is prepared as it would be alone, a `PrintPart`, and the page is put together
from one part or many by the same code (`openPrintout`). With many, each is a
`<section class="basicprint-file">` with its heading and a `page` name of its
own, so that:

- each file starts on a new page. Not one after the other on the same page: a
  table turned landscape and an `h1` would start a page anyway, and where files
  start would be hard to foresee;
- `@page <name>` turns that file's pages only, and puts its path in the
  footer, `counter(page)` running on through all of them (Edge 159);
- sizes and tab width, `:root` variables when printing one file, are set on the
  section. The text size alone is the page's, so the paths are all set alike.

The files share one page, and what each could take for granted alone is seen to:

- **Paths and ids**, in Markdown and notebooks. There is one `<base>`: relative
  pictures and links are written absolute, from each file's folder. An id an
  earlier file has used is renamed, with the links to it, so that `#setup`
  goes to its own file's heading. Raw HTML left open at the end of a file, a
  comment, a `<b>`, is closed: a comment would swallow the files after it.
- **Orientation.** Landscape pages among portrait ones come out right in the PDF
  Edge makes, but its print dialog's preview gives every page the shape of the
  first and shows them squeezed (Edge 159): it looks broken before it is
  printed. So the paper stays portrait and what is on it is turned, its top to
  the left (`TURN_SCRIPT`): a picture by itself, with a `transform`, the path
  and the footer staying upright; a wide table's pages whole, footer included,
  with `size: landscape; page-orientation: rotate-left`, since a table turned
  by itself could not run over several pages. The price is a PDF with sideways
  pages on screen. With Landscape chosen in the dialog nothing is turned, and
  when every file is landscape the paper is, as for one file. A script decides,
  a picture's size being known only once it has loaded.
- **Heights.** On paper `100vh` is the height of the *first* page, whatever the
  orientation of the one being printed. `--basicprint-page-height` is
  `100vw + 100vh - 100cqi` instead, the section being a container: turning the
  paper leaves width plus height as it was, margins included.
- **Widths.** Edge scales a printout down for what is wider than the page, to
  two thirds at most, and scales all of it: a CSV of forty columns printed the
  source beside it on 4 pages instead of 6. So a section clips what sticks out,
  and is scaled by itself, with `zoom`, in the same measure, from the width a
  script finds it needs. Files print the size they do alone, but for some
  0.3% with formulas, which Edge shrinks by that much.
- **Equation numbers** start from (1) in each file: each section is their scope.
- **Stylesheet, colours, scripts** are one for the page. With a Markdown file or
  a notebook among the files, `basicprint.stylesheetPath` applies to all of
  them. A `<style>` in a Markdown file reaches the others too: left so.

**A folder** stands for the files in it, among other files too, a file selected
along with its folder printing once. Not for those in its own folders: what
prints is what the open folder shows, and a click on the wrong one, a
`node_modules` below it, is not thousands of files. The Explorer passes the
folder alone: `findFiles` lists the files, less what `files.exclude` hides (not
what `explorer.excludeGitIgnore` does), and `explorerOrder.ts` puts them in the
Explorer's order, from its `sortOrder`, `sortOrderLexicographicOptions` and
`sortOrderReverse`; file nesting is ignored. Compared with the Explorer's rows
on VS Code 1.151, by name, type, date and in reverse. The folder's name is the
printout's. Its PDFs are not opened, there may be many, but named in one
notification with the files that cannot be read. Past ten files, of a folder or
selected, a modal asks first, and a notification that can cancel shows while
they are prepared.

A PDF selected by itself opens on its own, after the page, and a notification
says so. A file that cannot be read is named, and the others print. The title,
so the name of the PDF, is `a.md and 2 more`, or the folder's name. `Print
Together` has no variant for source.

## Step 3 — Opening

Write to `path.join(os.tmpdir(), <basename>-<timestamp>.html)`.

Then open it:

- If `basicprint.browserPath` is set: `child_process.execFile('open', ['-a',
  browserPath, tempFile])` on a Mac. On Windows, which has no `open -a`, the
  browser's own program, started detached and not waited for (`browserProgram`
  in `windows.ts`): the path given, quotes of Explorer's *Copy as path*
  dropped, or a known browser's name, macOS's names included since the setting
  travels with Settings Sync, looked for in `%ProgramFiles%`,
  `%ProgramFiles(x86)%` and `%LOCALAPPDATA%`. One not found is an error saying
  what to write. The setting always wins.
- If it is empty, on a Mac, and Safari opens web pages: in the first Chromium-based
  browser installed, by `open -b <bundle id>`, which fails for one that is
  not; the list and its order are in `browser.ts`, Chrome and Edge first.
  Which app would open the page is asked of macOS at every printout, for
  that very file, through JavaScript for Automation (`osascript -l
  JavaScript`, `NSWorkspace.URLForApplicationToOpenURL`, 0.1 s): the live
  answer. LaunchServices' preferences file, read first, was not: a printout
  made after switching to Edge was still taken for Safari's. A notification
  says so once, with a button to the setting; with no Chromium browser the
  page goes to Safari, and another notification, once, says what to expect.
  Both remembered in `globalState`, which the Agents window keeps apart, in a
  profile of its own: so once there too.
- Otherwise, on a Mac: `vscode.env.openExternal(...)` on a
  `vscode.Uri.file(...)` of the temp file. On Windows, a PowerShell script
  (`OPEN_SCRIPT` in `windows.ts`), the path in an environment variable: there
  `openExternal` opens nothing when the path has an accent, a user's name being
  in that of the temp folder, and answers `true` all the same (VS Code 1.151.1).
  The script starts the program of the default browser, the one web addresses
  open in, by the registry. Not the application of `.html` files: Windows 11
  asks which one that is once a new program can open them, VS Code included, and
  another answer would send every printout there. With no program found, as for
  a browser from the Microsoft Store, and for a PDF, `Invoke-Item` opens the
  file by its kind.

`file:` URLs in the page have a Windows drive as browsers write it,
`file:///C:/`: `Uri.toString()` gives `file:///c%3A/`, no drive to a URL
parser, and a picture at `/images/a.png` would lose it.

Why not Safari, as printed from Safari 27.2 (2026-12-16): it leaves out the
footer, having no `@page` margin boxes; it splits Mermaid diagrams across
pages, and leaves their headings alone at the foot of one; it numbers every
equation (1), and cuts display formulas wider than the page. Markdown, code,
tables, callouts, pictures and page breaks print right, KaTeX's fonts
included. Firefox prints all but the footer, and is left alone. PDFs go to
the app the system opens them with, as before.

Not writing the setting itself: it would travel with Settings Sync to computers
without that browser, and outlive a change of default browser.

Do not delete the temp file immediately; the browser may still be loading it.
Delete temp files older than one hour on extension activation instead.

## Contributions (`package.json`)

Commands:

| id                     | title              |
| ---------------------- | ------------------ |
| `basicprint.print`        | `Print`            |
| `basicprint.printSelection` | `Print Selection` |
| `basicprint.printSource`  | `Print Source`     |
| `basicprint.printSelectionSource` | `Print Selection Source` |
| `basicprint.printFiles`   | `Print`            |
| `basicprint.printFilesSource` | `Print Source` |
| `basicprint.printFilesTogether` | `Print Together` |
| `basicprint.printCells`   | `Print Selection`  |
| `basicprint.printCellsSource` | `Print Selection Source` |

The last two are for the menu of a notebook's cells (see below), the three before the
Explorer's, all five hidden from the Command Palette (`when: false` under
`commandPalette`). The Explorer's are separate commands because a menu
passes its command the resource: the toolbar button would hand
`basicprint.print` the file of the tab, and the code would have to tell a
click in the Explorer from one on the toolbar. Here the arguments are the
Explorer's own: the file clicked, and the whole selection when there is one,
which includes it. `Print` prints each file on its own, whole, through
`openTextDocument`, which loads it without showing it: the same path as from
its editor, the tab size from `editor.tabSize`, there being no editor to ask.
A PDF goes to the browser as from its preview, a picture prints as from its
preview (see Pictures). A folder in the selection is passed over; a file
VS Code will not open as text (an archive) is reported by name, with VS Code's reason less the URI it repeats, and the
others print. Past ten files a modal asks first, each being a browser tab.
The selection comes in the order of the clicks when made with Cmd, or Ctrl, whichever
file the menu is opened on, and from the top down with Shift; with the two
mixed, a file can come twice, so repeats are dropped (undocumented; verified on
VS Code 1.151). `basicprint.printFilesTogether` makes one printout of it: see
Several files as one printout.

Pictures — the extensions `images.ts` knows: PNG, JPEG, GIF, WebP, AVIF,
BMP, ICO, SVG — print on a page of their own (`image.ts`, `media/image.css`):
the path as the heading, the footer, an `<img>` as wide as the page at most and
no taller than `100vh - 4em`, the page inside its margins on paper less the
heading, never enlarged past its natural size, and a block, so that no line's
descent below it pushes it onto a second page under a two-line heading. A
picture that prints larger on landscape paper than on portrait turns the paper,
as a wide CSV table does (among other files, the picture turns instead), the page inside the dialog's default margins taken as
about 720 by 1000 px less 60 for the heading: its size is known only once
loaded, so a script adds `@page { size: landscape; }` then, and
`basicprintReady` holds the automatic print back for it. A small one, as
`samples/images/foo.png`, stays upright at its own size, and so does a nearly
square one, landscape paper having less height to give it. The `src` is always a `data:` URL, the
file read through VS Code: a remote machine's the browser cannot reach, and one
in a folder macOS guards, the Desktop or Downloads, would have Edge ask for
access first. From the image preview
the tab's input is read for a `uri`, whatever its class: since 1.151 the preview
is part of VS Code, no longer a custom editor. An SVG open as text is a text
editor's, and prints as source, as one from the Explorer with `Print Source`
does. The colour theme is not read for a picture: it has nothing to colour.
`basicprint.colors: monochrome` leaves it in
colour, as it does every picture. The preview's right-click menu,
`ImageViewerContext` in 1.151, is not one of the menus extensions can add to:
no `Print` there.

`basicprint.printSource` is `basicprint.print` with the Markdown and CSV paths
disabled: a `.md` or `.csv` file goes down the code path, numbered, so the source
can be printed instead of the rendered document or the table. A notebook prints
without its outputs. For every other
language the two commands do the same thing, which is why only Markdown, CSV
and notebooks get the menu entry. A
choice per invocation, not a setting: which of the two is wanted changes from one
printout to the next.

A single toolbar button is enough: `basicprint.print` should print the selection
when a multi-line selection exists in the active editor, and the whole document
otherwise.
A key bound to it does the same: one is enough.

The names say what prints: `Print` and `Print Source` with nothing selected,
`Print Selection` and `Print Selection Source` with something, in the context menu
and in the Command Palette alike, by `when` clauses, since a command's title cannot
change. So the source of a selection has a command of its own. The two with
"Selection" in their name print a selection or nothing: with none, or run by a key from a
preview, a diff, a picture or a PDF, a message says so. A selection is:

- in a text editor, any text (`editorHasSelection`), though the toolbar button and a key
  on `Print` ignore one within a line: a word is often left selected by chance;
- in a notebook, several cells. Text selected in a cell does not count. VS Code has no
  context key for the number of cells selected (1.151), so the extension sets one,
  `basicprint.severalCells`, as the selection changes, and starts with a notebook
  for it (`onNotebook:*`), not with its first printout. A right click on a
  cell's code or on its Markdown text selects that cell alone before the menu
  opens (1.151), so the extension remembers the several cells selected until
  then, and the menu prints them, if the cell clicked is one of them. By
  commands of its own, `basicprint.printCells` and `basicprint.printCellsSource`:
  from the Command Palette or a key, the one cell selected is the one to print,
  and the menu over Markdown text passes its command nothing to tell the two apart. In the Command Palette
  a notebook has all four commands, one cell being always selected: the way to
  print just one;
- in a diff, nothing: it prints whole.

`Print Source` and `Print Selection Source` are offered where they differ from
the other two, on Markdown, CSV and notebooks.

Menus:

- `editor/title` — with an icon, so it appears next to the tabs. No `when`
  clause restricting the language: this extension now handles all text documents.
  But one restricting the editor, so the button is not offered where pressing it
  could only fail — videos, Settings, extension pages, chats. It is
  shown on a text editor (`activeEditor` is the text file, text resource or text
  diff editor: untitled files, `git:` versions and diffs included), on a notebook
  (`workbench.editor.notebook`), on a Markdown
  preview (`activeCustomEditorId` or `activeWebviewPanelId` matching `/markdown/i`,
  as the code matches the tab's `viewType`), on a PDF (`resourceExtname`), and on
  a picture in VS Code's image preview (`activeEditor ==
  workbench.editor.imagePreview`, or `activeCustomEditorId ==
  imagePreview.previewEditor`, its id while it was the media-preview
  extension's custom editor). Ids read from VS Code 1.149's workbench bundle,
  the image preview's from 1.151's, where it became part of VS Code itself.
  A PDF — VS Code's own `vscode.pdfPreview` custom editor, new in 1.149, another
  extension's, or the "file is binary" notice — is not rendered: the file on disk
  goes to `basicprint.browserPath` as it is, `Print` or `Print Source`,
  since a PDF needs nothing to be printable.
  The icon is a pair of shipped SVGs, light and dark: VS Code 1.134 has no
  `printer` or `print` codicon, and `$(printer)` renders as an empty square.
- `notebook/cell/title` — a notebook cell's right-click menu, on its margin or
  around its editor, which is also the cell toolbar's `…` menu (VS Code 1.151
  shows it for both): `Print` and `Print Source`, or, with
  `basicprint.severalCells`, the two for a selection, in `9_print`, out of the
  `navigation` group, which would put them on the toolbar.
- `webview/context` — the preview's own right-click menu, which the editor menus
  never reach: `basicprint.print` and `basicprint.printSource`, on `webviewId`.
  Verified against the built-in extension's manifest on 1.134, which contributes
  its own image entries the same way. The three ids are the preview panel
  (`markdown.preview`) and the two custom editors (`vscode.markdown.preview.editor`,
  `vscode.markdown.editor`). No `Print Selection`: a selection in a webview is not
  an editor selection.
- `editor/context` — group `9_print`, a group of its own rather than a slot
  inside `9_cutcopypaste`: groups are ordered lexically, so `9_print` falls
  between Paste and Command Palette, and a group boundary is where VS Code draws
  a separator. Sharing `9_cutcopypaste` put the entries flush against Paste with
  no rule above them. The four commands are contributed with complementary
  `when` clauses, so that either the pair for the whole or the pair for the
  selection is there, never both. The two for source are on Markdown and CSV
  files: `editorLangId == markdown`, a `editorLangId` starting with `csv`/`tsv`, or a `resourceExtname`
  of `.csv`, `.tsv`, `.tab` or `.psv`; and in a notebook's cells (`activeEditor
  == workbench.editor.notebook`). In a diff (`isInDiffEditor`) the pair for the
  whole, whatever is selected. Hiding `Print Source` with a selection, with
  nothing in its place, was tried before 1.0 and rolled back.
- `commandPalette` — the same clauses, but in a notebook all four, and in a
  Markdown preview and the Markdown Editor `Print` and `Print Source`.
- `explorer/context` — `basicprint.printFiles` on files, not folders
  (`!explorerResourceIsFolder`), `basicprint.printFilesTogether` below it with
  several selected (`listMultiSelection`) and alone on a folder, and `basicprint.printFilesSource` on Markdown,
  CSV and `.ipynb`, by `resourceLangId` and `resourceExtname` as in the editor menu. In
  `9_print` as there: the Explorer's own groups end at `7_modification`, so the
  entries come last, under a separator, after Rename and Delete, where they
  are in the editor menu too, rather than lost among the Open entries.

Configuration:

| key | type | default | description |
| --- | ---- | ------- | ----------- |
| `basicprint.stylesheetPath` | string | `""` | Absolute path to a CSS file used for printing Markdown and notebooks, and the files printed together with them. Empty means the bundled default. |
| `basicprint.browserPath` | string | `""` | Browser used to open the print preview, by name or path. Empty means the system default browser, or, when that is Safari, the first Chromium-based browser installed (see Step 3). |
| `basicprint.autoPrint` | boolean | `false` | Open the browser's print dialog as soon as the page has loaded, diagrams drawn (`basicprintReady`). |
| `basicprint.lineNumbers` | boolean | `true` | Show line numbers when printing source code. Notebook cells follow `notebook.lineNumbers`. |
| `basicprint.lineSpacing` | string | `normal` | Room to write below each line of printed code: `normal`, `double` (one empty line, 1.45em), `triple` (two), as `--md-code-line-gap`, a padding below each row of the code table, or below each line of plain code, which `codeTable` writes as a block per line for it (a line with no text, a comment's empty span included, keeping its height). The line height stays: a wrapped line's rows stay together, room below the line only. Rendered Markdown, CSV tables and notebook outputs keep theirs. |
| `basicprint.fontSize` | number | `9` | Point size for printed source code. |
| `basicprint.markdownFontSize` | number | `11` | Point size for printed Markdown text, and notebooks. Code in it is printed two points smaller. Written as `:root` variables after the stylesheet. |
| `basicprint.colors` | string | `github` | Colours of code and diagrams: `github`, or `editor` for those of `workbench.preferredLightColorTheme`, or `monochrome`, black and white for the whole page (see Colours). |
| `basicprint.csvRainbow` | string | `auto` | Colour the columns of CSV source as Rainbow CSV does: `auto` (when Rainbow CSV is installed), `on`, `off`. |
| `basicprint.filePathHeading` | boolean | `false` | Print the file path as a heading at the top of the document. What is printed when it is not the whole file as it stands, `lines 1–10 of 345`, `3 of 17 cells`, `without outputs`, a diff's `changes (Working Tree)`, is there even with the setting off. Off by default since 1.3.0, as the footer names the file. |
| `basicprint.footer` | string | `full` | The bottom margin of every page: `pageNumber` (`3 / 12` in the middle), `full` (the file left, the date and page number right), `none` (nothing, and Edge's custom margins work). See Stylesheets. |

`activationEvents`: rely on `onCommand` inference; do not use `*`.

Snippets: `snippets/markdown.json`, for the language `markdown`, so Markdown
cells of notebooks have it too: `Page break`, prefix `pagebreak` (one: two would show as two suggestions),
writes `<div class="page-break"></div>` and an empty line after
it, which ends the HTML block: without it, a paragraph on the next line would be
taken as part of the block, raw. VS Code turns off suggestions while typing in
Markdown by default (`editor.quickSuggestions` under `[markdown]`), so it is
found with `Ctrl+Space` or Snippets: Insert Snippet; no command or menu entry
of its own.

`capabilities.agentsWindow.supported: true`: VS Code's Agents window leaves out
extensions with code (`main`) unless they declare support, or the user names
them in `extensions.supportAgentsWindow`. The commands, menus and the Markdown
renderer all work there (criterion 21); no views, debuggers or walkthroughs,
which the Agents window lacks.

## Non-goals

Explicitly out of scope. Do not implement these, and do not add dependencies to
support them:

- Printing the folders inside a folder: `Print Together` on a folder prints
  the files the Explorer shows in it, no further, so no include/exclude glob
  lists; `Print` passes folders over.
- PDFs in one printout with other files: the browser's own viewer prints them.
- Binary-file detection of its own: VS Code's refusal to open a file as text is
  what is reported.
- Diagram rendering other than Mermaid (PlantUML, Kroki).
- Running notebooks, or drawing their interactive outputs (widgets, Plotly,
  anything that needs its scripts): a notebook prints the outputs it has
  saved, and says where one is interactive.
- An embedded web server or session management.
- Codespaces in a web browser, or any window with no computer of the user's
  behind it to write the page on and open the browser. Remote windows of the
  desktop app are supported: see Remote windows.
- Linux, for now: see TODO.md.
- Dark colours. Printing is on white paper: the highlighting theme is a light
  one, always, the editor's too with `basicprint.colors` set to `editor`.
- Telemetry or analytics.

Formulas use VS Code's own KaTeX, stylesheet and fonts (see Formulas): no
copy of KaTeX of its own, and no other math renderer (MathJax).

## Constraints

- TypeScript, compiled by `tsc` into `out/`; no bundler.
- **VS Code 1.141 or later** (`engines.vscode`), the oldest tried: on
  2026-12-20 the same files printed by 1.141.0 and 1.151.1 — Markdown, the
  preview, formulas, Mermaid, CSV and its source, a selection, a diff, a
  notebook, a picture from its preview and from the Explorer — gave the same
  pages, but for formulas with alignments, spaced a little apart by 1.141's
  KaTeX, as its preview spaces them. Not tried there: PDFs, the multi-file
  diff, menus and notifications.
- **Zero runtime dependencies.** Node built-ins (`fs`, `os`, `path`,
  `child_process`) and the `vscode` API only. If a dependency seems necessary,
  stop and explain why before adding it. A dev dependency for the unit tests is
  fine.
- Keep it small and flat: `extension.ts` (commands and wiring), `render.ts` (the
  renderer, for Markdown and highlighting), `html.ts` (step 2, tested), `open.ts` (step
  3, and the temp files), and beside them, each pure and tested unless noted:
  `lines.ts` (the splitter), `alerts.ts` (the alert rewrite), `taskLists.ts` (the tick boxes), `mermaid.ts` (the
  diagram blocks and their script), `katex.ts` (formulas: the stylesheet and the
  fitting script), `markdownSource.ts` (Markdown printed as source),
  `mathSource.ts` (formulas in it), `image.ts` (a picture's page), `browser.ts`
  (the default browser, and the Chromium ones to use instead of Safari),
  `windows.ts` (browsers, paths and the regional format on Windows),
  `csv.ts` (the CSV parser and table), `csvSource.ts` (CSV source in Rainbow
  CSV's colours), `diff.ts` (the line and word diff and its table), `git.ts`
  (the files a multi-file diff leaves out; not tested, it asks Git),
  `notebook.ts` (a notebook's cells and outputs), `ansi.ts` (terminal colours in
  outputs), `theme.ts` (colours from a colour theme), `footer.ts` (the footer's
  CSS and the date), `images.ts` (pictures written into the page, for remote
  documents), `together.ts` (several files in one page, and its scripts),
  `explorerOrder.ts` (a folder's files in the Explorer's order). No class hierarchy, no service layer, no abstraction over the
  browser launcher.
- English everywhere the user can read it: notifications, the printed heading,
  settings descriptions, command titles. The documentation is in English and the
  extension should not be half in Italian.
- Comment the non-obvious parts only — the `<base>` tag, the
  `markdown.api.render` fragility, the tag re-opening in the splitter, the fence
  length. Do not comment the obvious.

## Remote windows

`"extensionKind": ["ui", "workspace"]`: the extension runs on the user's
computer, remote windows (SSH, containers, WSL) included, so the page is
written and the browser opened there, and nothing is installed on the remote
machine. Only where there is no such computer, a codespace in a web browser,
does it run on the remote machine; `context.extension.extensionKind` is then
`Workspace` and printing shows an error instead. On this computer, in a remote
window:

- The built-in Markdown extension runs on the remote machine. Its
  `markdown.api.render` is reached all the same — commands cross between
  extension hosts, and the command activates it — but a `TextDocument` does
  not survive the crossing: the text is sent instead.
- Documents are `vscode-remote:` URIs, which the browser cannot load. Pictures
  in Markdown are read through `vscode.workspace.fs` and written into the page
  as `data:` URLs (`images.ts`); a PDF is copied to the temp directory first.
- Git's API is on the remote machine, out of reach: a multi-file diff prints
  without the files added or deleted that VS Code leaves out. Rainbow CSV
  installed only there is not seen by `csvRainbow: auto`.

## Stylesheets

Ship `media/print.css`:

- No `size` and no `margin` on `@page`: paper, orientation and margins are
  the print dialog's. A `size` in the CSS overrides the dialog's Paper size
  and Layout, a `margin` its Margins, while Edge keeps showing its own choice
  and leaves custom margins uneditable (verified on Edge, 2026-12).
- A footer in margin boxes, as `basicprint.footer` asks: the page number,
  `3 / 12` from `counter(page)` and `counter(pages)`, in `@bottom-center`;
  or, with `full`, the file in `@bottom-left` and the date and page number in
  `@bottom-right`, the middle left free so the file has room. Pure CSS, so it
  needs no markup: `media/footer.css` styles the boxes, `footer.ts` writes
  their `content`, the file as a CSS string, cut at the start to 70
  characters (`…/docs/guida.md`), and the date as the Mac's region writes it,
  read from `defaults read -g AppleLocale` (`en_US@rg=itzzzz` is English with
  Italian dates, 10/12/2026), since Node sees only the language; on
  Windows, as the *Regional format* does, `LocaleName` under `HKCU\Control
  Panel\International`. The right
  box does not wrap; the file does, on narrow paper. Both go before the
  stylesheet, so a custom one can restyle them, and nothing at all with
  `none`: any margin box, even an empty one, makes Edge's dialog keep custom
  right and bottom margins at zero and leave the footer out of the preview
  (verified on Edge, 2026-12).
  With a footer goes an empty `@top-center`: with the dialog's *Headers and
  footers* on, the browser prints its header, the date and the title, unless the
  page has a margin box at the top, and its footer, the temp file's URL, unless
  it has one at the bottom (Edge 159). So neither ever prints beside ours, and
  the dialog, with nothing to add, does not show the option (Edge 159 on macOS,
  Edge and Chrome on Windows 11). With *Minimum* margins it does, ticked, and
  still adds nothing.
  The boxes are aligned to the top of the margin: in its middle, where Chromium
  puts them, the line was 8 to 18 pt from the edge of the paper with the
  dialog's default margins, and a printer that stops at 12.5 pt cut it in half
  (Samsung M2020, 2026-12-30). With it goes `padding: 5mm 0` on `@page`, for
  room between text and footer, and as much at the top: unlike a `margin`, it
  adds to the dialog's own, *Default* or *Minimum*, which in Edge differ at the
  sides more than at the top and bottom (9.8 and 3.9 mm against 10 and 9; Edge
  159). `100vh` leaves the padding out, so what is fitted to a page still fits.
  Chromium prints margin boxes (verified on Edge 154); Safari and Firefox
  ignore them, which leaves pages unnumbered, not broken. `var()` resolves
  inside the margin box, so it shares the sheet's muted colour and mono font.
- The five alert types: left border in the conventional colour, tinted
  background, bold title. Target `.markdown-alert`, `.markdown-alert-note`,
  `-tip`, `-important`, `-warning`, `-caution`, `.markdown-alert-title`.
- `break-inside: avoid` on `.markdown-alert`, short `pre`, `tr`, figures — on
  `tr`, never on `table`, which must break between rows (criterion 3), and the
  line-number table is one long table.
- `break-after: avoid` on `h1`–`h4`, so a heading never ends a page.
- Every `h1` but a file's first starts a page, and all print at the same height,
  1.5em below the margin, the first included: a first element is otherwise set
  at the very top. Mermaid's extension puts a hidden `<span>` before it, which
  had the same effect, but only while it is there.
- `<div class="page-break"></div>`, on a line of its own in the Markdown,
  starts a page too: the
  convention other Markdown printers follow, so
  documents written for them break where they meant to. An empty `div` shows
  nothing in the preview nor on GitHub, where a marker such as `\newpage`
  would show as text.
- `orphans: 3; widows: 3;` on `p`.
- `white-space: pre-wrap; word-break: break-word;` on `pre code` and on
  `td.code`, so long lines wrap instead of being clipped.
- `-webkit-print-color-adjust: exact; print-color-adjust: exact;` so alert
  background tints actually print.
- The line-number table: fixed narrow gutter, right-aligned, grey, no borders,
  `user-select: none`.
- Task lists: the same `1.9em` indent as any other list, with the checkbox taken
  out of flow and hung in the marker column. Out of flow, not pulled left with a
  negative margin: the renderer emits a real space between the input and the
  label, and in flow that space pushes the first line a quarter em past the
  wrapped ones. The box needs `font-size: inherit`, or its `em` measures against
  the form control's own font instead of the body's.

Ship `media/code.css`: the line-number table. It must override the table rules
in `print.css`, which are meant for content tables and would otherwise put a
border under every line of code and zebra-stripe every second one.

Ship `media/csv.css`: what a CSV table adds to the content-table rules in
`print.css` — tighter cells, right-aligned numbers, mid-word breaks for the
cells marked `long`.

Ship `media/notebook.css`: a notebook's code boxes, counts and outputs, after
`code.css`.

Ship `media/files.css`: the sections of several files in one printout, last,
over `print.css` and `katex.css`.

### Colours

`basicprint.colors` colours code and diagrams together. `github`, the default,
is `media/highlight-github.css`, GitHub's light palette for the `hljs-*`
classes, written for this extension rather than copied, so there is no `NOTICE`
to keep, and Mermaid's own `default` theme for diagrams.

`editor` takes both from a light colour theme: the one on screen if it is
light, else the one in `workbench.preferredLightColorTheme`, since paper is
white and a dark theme's colours are made for a dark ground. The kind on screen
comes from `window.activeColorTheme`; its name from `workbench.colorTheme`, or,
with `window.autoDetectColorScheme` on, from the preferred light theme, which is
then the one shown and `colorTheme` is not in use. A `colorTheme` that turns out
not to be light, or not to exist, gives way to the preferred light theme; a
preferred light theme that is dark prints in `github`. Legacy names of the
built-in themes (`Default Light Modern`) are read as VS Code reads them. Its file is found among every
extension's `contributes.themes`, built-in ones included, by `id`, or by
`label` when it has none, as the setting names it. `theme.ts`, pure and
unit-tested, reads it: JSON with comments and trailing commas, `include`
followed down the chain (Light Modern is three files deep), the including file
winning. A `tokenColors` that names a JSON file is read; a `.tmTheme` is not.
A theme that cannot be found or read prints in `github`, with a warning.

- **Code.** Each `hljs-*` class stands for a list of TextMate scopes, most
  telling first (`hljs-keyword`: `keyword.control`, `keyword`, `storage.type`),
  and takes the colour of the first one the theme has a rule for, matched as
  TextMate does: the selector covering more of the scope wins, a later rule at
  equal length. Selectors with a space describe nesting a lone class cannot
  express and are passed over. On Claude Light V2 this gives back, colour for
  colour, the hand-made palette it replaced, save attributes and variables.
  A colour too pale for white paper — Solarized Light's comments, made for a
  cream background — is darkened to a contrast of 4.5:1.
- **Diagrams.** The workbench colours map onto Mermaid's theme variables exactly
  as VS Code's preview maps them for its `vscode` Mermaid theme, each variable
  taking the first colour of its list the theme sets (`primaryBorderColor`:
  `chart.line`, `editorWidget.border`, `focusBorder`; pie slices: the six
  `charts.*` colours). The preview reads the colours VS Code has already
  completed with its defaults; a theme file lacks those, and Mermaid derives
  what is missing from the rest. Translucent colours are laid on white. Two
  departures from the preview. Lines, borders and arrows too pale for paper are
  darkened to 3:1: with Light 2026, VS Code's default, borders are `#e4e5e6` and
  boxes `#fafafd`, and on paper nothing but the text was left. A Gantt chart's
  active task takes the same border, where Mermaid gives it the boxes' own
  colour. And the text on the `charts.*` colours, in a mindmap or a timeline, is
  white where that reads better than the theme's: on Light 2026's red, `#ad0707`,
  its near black has a contrast of 2.2:1, white 7.5:1.

Colour alone is not enough on a monochrome printer: in both modes comments are
italic, keywords and function names bold, so the distinctions survive greyscale.

`monochrome` is black and white for the whole page, for printers without
colour or ink to spare: `media/highlight-mono.css`, in place of the palette,
after `print.css`.

- **Code**, `hljs-*` and `bp-tex-*` alike, in the text colour; comments grey
  and italic, keywords, function names and headings bold; inline code, quotes
  and fences grey. Terminal colours in a notebook's outputs are dropped, their
  bold and italics kept.
- **Page.** The alert colours and the link colour are the root variables'
  greys; diffs take two greys apart, the changed words bold, the signs, black,
  saying which is which. The paler is `#e9e9e9`: `#f3f3f3` all but vanished on a
  laser printer. Comments and line numbers are darker there than elsewhere, to
  stay readable on the four greys.
- **Diagrams** in Mermaid's `neutral` theme. Two kinds ignore themes: C4 takes
  its element colours from its own `c4` settings, given greys dark enough for
  its white labels; Sankey colours nodes and flows from a palette of its own,
  greyed over in the stylesheet. A diagram that names its own theme keeps it,
  as in the other modes.
- **CSV source** prints as with `basicprint.csvRainbow` off.
- Pictures, and colours a formula asks for (`\color`), are the author's, and
  stay.

## Acceptance criteria

Build test files exercising all of these and confirm each in the browser's print
preview:

**Markdown** (`samples/markdown.md`)

1. All five GitHub alert types render as styled boxes, not plain blockquotes,
   and none is split across a page break.
2. An image referenced by a relative path (`images/foo.png`) loads. The list at
   the end has tick boxes, with Markdown All in One disabled too.
3. A table longer than a page breaks between rows.
4. A heading immediately before a page break moves to the next page with its
   paragraph. The section after `<div class="page-break"></div>` starts a new
   page.
5. Accented text renders correctly — confirms the charset declaration.
   With three lines selected, the right-click menu and the Command Palette offer
   `Print Selection` and `Print Selection Source` in place of `Print` and
   `Print Source`; the preview, to the side too, offers the latter two and prints whole.

**Code** (`samples/code.ts`, `samples/unknown.zzz`)

6. A TypeScript file prints highlighted, with line numbers matching the editor.
7. A file containing a multi-line block comment and a multi-line template
   literal prints with unbroken markup and correct highlighting across the line
   boundaries.
8. A line wider than the page wraps, and its number stays aligned with the
   first visual row.
9. A selection starting at editor line 300 prints numbered from 300.
10. A file in an unrecognised language prints as plain monospace, without error.
11. A file containing a line of three backticks prints in full, without the
    block terminating early.

**Mermaid** (`samples/mermaid.md`)

12. Every diagram is drawn, in the colours of `basicprint.colors`, none split
    across pages nor showing its source — but the last, wrong on purpose,
    which prints as source with no error drawing left at the end of the page.
    A `Note over A,B` longer than the gap between A and B overflows its box:
    Mermaid's doing, the preview shows it too.

**Formulas** (`samples/math.md`)

13. Formulas print as in the preview: in KaTeX's fonts, ℕ ℤ ℝ double-struck,
    equation numbers on the right counting (1), (2), (3) after a `\tag{P}`,
    matrices with their brackets, the box of `\boxed`, the arrow of `\vec`,
    the yellow of `\colorbox`; each once, not twice. The two wrong ones print
    their error in red. The two wider than the page shrink to fit it, in
    portrait and in landscape, the numbered one keeping its (4).
    `Print Source` colours the formulas as the editor does, with
    `basicprint.colors` set to `editor`: the same colour for every character,
    but those darkened for paper; none in the table, and no line in italics
    after an `_`. `[!NOTE]` is coloured as a link's text, as in the editor.

**CSV** (`samples/data.csv`)

14. `Print` gives a table, numbers right-aligned, the header repeated on each
    page; one too wide for portrait turns landscape. `Print Source` gives the
    text, numbered, its columns coloured when Rainbow CSV is installed.

**Diffs**

15. A file changed under Git, printed from its diff: removed lines red, added
    green, the changed words darker, both line numbers, "⋯ n unchanged lines"
    between the changes. From a multi-file diff (a commit, "View All
    Changes"), every file under its path, added and deleted ones marked.

**PDFs and the Explorer**

16. A PDF, from its preview or from the Explorer, opens in the browser as it is.
17. In the Explorer, `Print` and `Print Source` sit last in the menu, under a
    separator; not on folders. A file prints without opening in the editor;
    a selection of several opens one browser tab each; an image among them
    prints on a page of its own, a screenshot on landscape paper, `foo.png`
    upright at its own size, one from the Desktop with no request for access; an archive gives an error naming it, and the others print.
    With several files selected, `Print Together` is there too, below `Print`:
    `markdown.md`, a wide CSV, a screenshot, `math.md`, `code.ts` and a PDF,
    clicked with Cmd, or Ctrl, in another order than the Explorer's, open one tab, in
    the order of the clicks, and the PDF on its own, a notification saying so.
    In the print dialog each file starts a page under its path, nothing is
    squeezed, the CSV's pages are turned to the left whole and the screenshot
    by itself, over an upright footer, the page numbers run on, equations
    start from (1), and with `basicprint.footer` `full` each page names its own file. On a folder,
    `Print Together` is there alone, and prints its files in the order they
    show in, not those of the folders inside it; past ten it asks first, and a
    notification names what was left out.

**Notebooks** (`samples/notebook.ipynb`)

18. `Print` gives the Markdown cells as text, an alert, the pasted picture and
    the one beside the notebook, the diagram drawn; each code cell highlighted
    in a box, `[n]` to its left, and below it its output: text, a pandas table
    ruled as a Markdown one, pictures, the traceback in colour, the LaTeX
    formula, "Interactive output, not printable." for the slider, a progress
    bar at 100% only; no "A script added this line" under
    the table, which VS Code shows. `Print Source`
    leaves the outputs out; several cells selected print alone, the menu saying
    `Print Selection` and `Print Selection Source`. The toolbar
    button is there on the notebook; from the Explorer the `.ipynb` prints the
    same, not as JSON.

**Page and print dialog**

19. In Edge's print dialog, Paper size, Layout and Margins all change the
    preview — custom margins only with `basicprint.footer` set to `none` — and
    a wide CSV table stays landscape whatever Layout says.
20. `basicprint.footer`: `pageNumber` prints `3 / 12` in the middle; `full`
    the file on the left, the date as the system's region writes it and the page
    on the right; `none` nothing. The dialog has *Headers and footers* with
    `none`, or with *Minimum* margins, where it adds nothing.

**Where it runs**

21. In the Agents window, printing works as in an ordinary window, with no
    `extensions.supportAgentsWindow` in the settings.
22. In a remote window over SSH, with the extension installed on this computer only:
    source, Markdown with a picture and a diagram, CSV, a diff, a notebook and
    a PDF on the remote machine all print.
23. Safari as the default browser (System Settings > Desktop & Dock), and
    `basicprint.browserPath` empty: a printout opens in Chrome or Edge, and
    the notification naming it shows the first time only. With
    `basicprint.browserPath` set to `Safari`, it opens in Safari, with no
    notification.
    On Windows, `browserPath` empty opens the default browser, `Microsoft
    Edge` Edge, and the path of an `.exe` that browser; a name that is not a
    browser's is an error that says what to write. A WSL window prints as an
    SSH one does (22).

**Black and white**

24. With `basicprint.colors` set to `monochrome`: `samples/markdown.md`,
    `samples/mermaid.md`, `samples/code.ts`, a diff and the notebook print
    without colour but in the pictures: grey callouts, grey diagrams, C4 and
    Sankey included, comments in grey italics and keywords bold, a traceback
    in black.

**Line spacing**

25. With `basicprint.lineSpacing` set to `double`, then `triple`,
    `samples/code.ts` prints with one, then two, empty lines' room below each
    line, each number level with its line, the rows of the wrapped line 31
    together; the same without line numbers, and in a notebook's cells, `[n]`
    level with the first line. `samples/markdown.md` printed with `Print`
    keeps its spacing.

## Development workflow

Build, install, the Extension Development Host, checking printouts and the
rules for versions, changelog and commits: see [`CONTRIBUTING.md`](CONTRIBUTING.md).
