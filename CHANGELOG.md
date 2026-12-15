# Changelog

## 0.17.0

- Jupyter notebooks print, as the notebook editor shows them: Markdown cells as text, code cells highlighted in a box with their `[3]` beside it, and each cell's outputs below it, pictures, tables, formulas and tracebacks in colour included. A widget prints as "Interactive output, not printable." `Print Source` leaves the outputs out; several cells selected print by themselves, and `Print Selection` prints the selected cells. The toolbar button is there on notebooks, `Print` and `Print Source` are in a cell's right-click menu, and the Explorer prints a `.ipynb` the same way. There was no button on a notebook, and the Explorer printed its raw JSON.

## 0.16.0

- Files print from the Explorer, without being opened: right-click one, or a selection, and choose `Print`, or `Print Source` on Markdown and CSV files. Each file opens in a browser tab of its own, printed whole, as from its editor; PDFs go to the browser as they are. Past ten files at once it asks first. Folders are passed over, and a file that is not text, such as an image, is named in an error while the others print.

## 0.15.0

- Remote windows print: over SSH, in a container or in WSL, with the extension installed on the Mac only. It runs on the Mac, where it writes the page and opens the browser, and reads what it prints from the remote machine through VS Code: Markdown with its pictures and diagrams, source, CSV, diffs, PDFs. It had to be installed on the remote machine, only to say it could not print there. That message is left for a codespace in a web browser, where there is no Mac to print from. A multi-file diff in a remote window leaves out the files added or deleted, which only Git there knows of.

## 0.14.0

- New setting `basicprint.footer`, for what prints in the bottom margin of every page: `pageNumber`, the default, the page number in the middle as before; `full`, the file on the left, and the date and the page number on the right, `10/12/2026  ·  3 / 12`, so loose pages still say where they come from; `none`, nothing. The date is written as the Mac's region has it, in System Settings > General > Language & Region. A long path is cut at the start, `…/docs/guida.md`. It replaces `basicprint.pageNumbers`: `false` there is `none` here.

## 0.13.1

- In a remote window, over SSH, in WSL, a container or a codespace, printing says it cannot print there, and why. It wrote the page on the remote machine and opened the browser there, or failed with an error about `open`.

## 0.13.0

- Paper size, orientation and margins are chosen in the browser's print dialog. The page asked for A4 portrait with its own margins, and Edge printed that whatever its dialog showed; custom margins could not be edited. A CSV table too wide for portrait still prints in landscape, now on the paper chosen in the dialog. Margins left at Default are now the browser's, narrower than the 16–20 mm of before. Custom margins need `basicprint.pageNumbers` off: with the page number in the margin, Edge keeps the right and bottom ones at zero.
- A tall Mermaid diagram is shrunk to fit the page, whatever the paper and orientation; it was sized for portrait A4.

## 0.12.0

- A PDF prints too: `Print`, on VS Code 1.149's new PDF preview or on another extension's, opens the file as it is in the browser of `basicprint.browserPath`, ready for `Cmd+P`. It warned that there was no active editor to print.
- A diff prints as a diff: removed lines in red, added lines in green, the words changed in them darker, inline, with the old and the new line numbers. Only the changes, with three lines around each, as the diff editor's `hideUnchangedRegions` settings have it; a stretch left out prints as "⋯ 120 unchanged lines". Changes in blanks at the ends of lines are left out, as `diffEditor.ignoreTrimWhitespace` asks by default. The colours follow `basicprint.colors`. It printed the side that had the focus, usually the new version.
- The multi-file diff editor, a commit's changes or "View All Changes", prints all its files in one printout, each under its path, marked *added* or *deleted* when it is: those two VS Code leaves out of what it tells extensions, so they are asked of Git.
- The toolbar button shows only where there is something it can print: text files, Markdown previews, PDFs. On images, Settings, extension pages, notebooks and chats it is gone.

## 0.11.0

- **Print Source** of a CSV colours each column as Rainbow CSV does, in the colours of `basicprint.colors`: the theme's, or GitHub's. A quoted field running across lines keeps its column's colour throughout. New setting `basicprint.csvRainbow`: `auto`, the default, colours when Rainbow CSV is installed, as the editor then shows the columns; `on` and `off` whatever is installed. The table printout is unchanged.

## 0.10.2

- Printed Markdown source: a fenced block, such as ` ```ts `, has its code highlighted in its language, as in the editor, instead of all in one colour, and its fences in the colour of Markdown punctuation. The indented continuation of a list item prints as text: highlight.js took it, and the lines after it, for a code block. List markers take the theme's colour for them.

## 0.10.1

- Printed Markdown source: a `>` quote is no longer grey and italic like a comment. With `basicprint.colors` set to `editor` it takes the theme's colour for quotes; with `github`, GitHub's green. Code in backticks takes the theme's colour for inline code, or GitHub's grey; it was the colour of the text. Inside a quote it stays the quote's colour: highlight.js does not pick it out there.

## 0.10.0

- New setting `basicprint.colors`, in place of `basicprint.syntaxTheme`, for the colours of code and of Mermaid diagrams together. `github`, the default, prints as before: GitHub's colours for code, Mermaid's own for diagrams. `editor` takes both from your colour theme, any theme, built-in or from an extension: code in the theme's syntax colours, those too pale for white paper darkened, and diagrams as VS Code's Markdown preview colours them. The theme on screen if it is a light one; when the editor shows a dark one, the light theme set in `workbench.preferredLightColorTheme`: paper is white. `syntaxTheme: claude` is gone: `editor` with Claude Light V2 gives the same colours.
- A diagram that asks for its own theme, such as `theme: 'neutral'` in its front matter, prints in that theme alone. The page's colours were laid over it.
- A diagram Mermaid cannot read prints as its source, set as code.

## 0.9.0

- Mermaid 12.2.0, the version VS Code 1.146's preview bundles, instead of 11.17.2, with the same options the preview gives it: the classic look, not Mermaid 12's new one with shadows and rounded corners. Flowchart arrows now turn at right angles and decision diamonds are larger, as in the preview. The extension grows by about 2 MB.
- Several diagrams in one file no longer risk being drawn on top of one another, leaving the others blank. Mermaid named each diagram after the current millisecond, and two drawn within the same one clashed: Mermaid 12, being faster, made it happen often.

## 0.8.2

- A Mermaid diagram written as a `::: mermaid` block, the other syntax VS Code's preview accepts, prints drawn too. It printed as its source.

## 0.8.1

- An image with only a `height` attribute, such as `<img src="logo.svg" height="150">`, prints at that height. The stylesheet's `height: auto`, there to keep pictures in proportion when shrunk to the page, overrode the attribute, and an SVG with no size of its own filled the page width.

## 0.8.0

- Mermaid diagrams print drawn: a ` ```mermaid ` block in Markdown comes out as the diagram, not its source. Mermaid is bundled, so it works offline. Labels are in the font of the text, at the size of tables. A diagram is never enlarged: it is scaled down to fit the page width, and one taller than a page to fit one page, so no page break cuts it in two. With `basicprint.autoPrint` the print dialog waits for the diagrams.

## 0.7.0

- CSV files print as a table: `.csv`, `.tsv`, `.tab` and `.psv`, and files a CSV extension has given a `csv` or `tsv` language. The first line is the header, repeated on every page, unless it looks like a row of data; the separator of a `.csv` (comma, semicolon, tab or pipe) is guessed from the content; columns of numbers are right-aligned, codes such as CAPs and phone prefixes are not; a table too wide for portrait prints in landscape. **Print Source** prints the CSV as text instead, and is in the context menu of CSV files.
- The icon matches Basic Theme's: the printer in cream on a clay tile with rounded corners.

## 0.6.0

- New setting `basicprint.syntaxTheme` for the colours of highlighted code, in source printouts and in Markdown code blocks: `github` (the default, as before) or `claude`, the Claude Light palette of the Basic Theme extension. Both keep comments italic and keywords and function names bold, so they survive a black-and-white printer.
- The extension is renamed from `basic-vscode-print` to `basic-print`, and its publisher from `local` to `marcom`, so its identifier is now `marcom.basic-print`. Settings that name the extension by identifier, such as `extensions.supportAgentsWindow`, need the new one. The `basicprint.*` settings are unchanged.

## 0.5.1

- Quotes and callouts are drawn as a left bar only, with no frame, curled at the ends as on GitHub Docs.
- Warning callouts are orange (`#c75c00`) instead of GitHub's ochre, so they stand apart from Important and Caution on paper.

## 0.5.0

- New setting `basicprint.markdownFontSize` (default 11 pt): the point size of printed Markdown text. Code in it, inline and in blocks, is printed two points smaller; headings and tables scale along.
- `npm run package` builds the `.vsix`, with `vsce` as a devDependency.

## 0.4.0

- New setting `basicprint.pageNumbers` (on by default) to print without the page numbers.
- Added the MIT license text.

## 0.3.0

- Every printed page carries its number in the bottom margin, `3 / 12`, for Markdown and source code alike. Edge and Chrome print it; Safari and Firefox leave it out.

## 0.2.0

- Task lists are indented like every other list, with the checkbox hanging in the marker column, in tight and loose lists alike.
- The print entries in the editor context menu have a group of their own, with a separator from Paste.

## 0.1.4

- New command **Print Source**: Markdown printed as the source it is, highlighted and with line numbers, instead of rendered. In the context menu of `.md` files.
- Printing works from the Markdown preview too, both the `Open Preview` one and a `.md` reopened with the Markdown Preview or Markdown Editor editors; `Print` and `Print Source` are in the preview's right-click menu.
- Messages, the selection heading and the default stylesheet's comments are in English.

## 0.1.3

- New setting `basicprint.autoPrint` (off by default): open the browser's print dialog as soon as the page has loaded.

## 0.1.2

- A code line that wraps keeps its indent, so the continuation lands under the code it belongs to.

## 0.1.1

- Tabs print at the editor's tab size instead of the browser's eight columns.

## 0.1.0

- First version: prints Markdown through VS Code's own renderer, so the printout matches the preview, and source code highlighted with line numbers that match the editor, selections included.
- GitHub alerts (`> [!NOTE]` and the others) printed as callouts with their own icons, without depending on other extensions.
