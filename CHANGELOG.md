# Changelog

## 0.22.1

- A printed selection says what part of the file it is, with how many lines the file has, `lines 1–10 of 345`, even with `basicprint.filePathHeading` off, alone at the top of the page; notebook cells say `3 of 17 cells` the same way. With the setting off it said nothing, and a selection ending at the start of a line, as Shift+Down makes one, was headed with one line more, `lines 1–11`.
- A tall picture under a path long enough for two lines prints on one page. It could slip to the next one, leaving the first with the heading alone.
- Pictures named `.jpe` print, as VS Code's image preview opens them. The toolbar button said there was nothing to print.
- An SVG printed from the Explorer with `Print Source` prints as its source. It printed as a picture.
- Printing a picture no longer warns about the colour theme, which it does not use. With `basicprint.colors` set to `editor` and a dark theme, it said the theme was a dark one.

## 0.22.0

- Pictures print, from VS Code's image preview, with the toolbar button, or from the Explorer: PNG, JPEG, GIF, WebP, AVIF, BMP, ICO and SVG, on a page of their own, under their path and over the footer, fitted to the page and never enlarged, on landscape paper when they print larger that way. There was no button on the image preview, and the Explorer named an image in an error.

## 0.21.0

- New setting `basicprint.lineSpacing`, to leave room for notes written by hand below each line of code: `normal`, as before, `double`, an empty line's height, or `triple`, two. A line too long for the page keeps its rows together. It spaces source files, Markdown and CSV printed with `Print Source`, diffs and notebook code cells; rendered Markdown and CSV tables keep their spacing. Code printed only with the editor's spacing.

## 0.20.0

- `basicprint.colors` has a third choice, `monochrome`: the whole page in black and greys, for printers without colour or ink to spare. Code in black, with comments in grey italics and keywords in bold; callouts, links and diffs in greys; diagrams in Mermaid's grey `neutral` theme; CSV columns uncoloured, as with `basicprint.csvRainbow` off; terminal colours in notebook outputs dropped. Pictures, and colours a formula asks for, stay as they are. There were only `github` and `editor`, both in colour.

## 0.19.2

- `Print Source` on Markdown keeps bold, code and the rest coloured after a list item's continuation line indented four spaces, as a nested item's is. From such a line to the next blank one it printed them plain.

## 0.19.1

- The default browser is the one macOS has at the moment of printing. A printout made just after switching from Safari to another browser could still go by Safari, and say so.

## 0.19.0

- With `basicprint.browserPath` empty and Safari as the default browser, printouts open in the first Chromium-based browser installed (Chrome, Edge, Brave, Arc, Dia, Vivaldi, Opera, Comet, Chromium), and a notification says so once. Safari leaves out the footer, splits diagrams across pages and misnumbers equations; without another browser it is still used, and a notification says what to expect. They opened in Safari, with nothing said.
- Basic Print runs in VS Code's Agents window as soon as it is installed. It was left out there unless `extensions.supportAgentsWindow` named it in the settings.

## 0.18.0

- Formulas in Markdown and notebooks print as the preview draws them, with VS Code's own KaTeX, fonts included: equation numbers, double-struck and calligraphic letters, matrices with their brackets, `\boxed`, `\cancel`, `\vec` and colours come out as on screen, and a formula KaTeX cannot read shows its error in red. A formula on its own line wider than the page is scaled down to fit it. They were left to the browser, which drew them without numbers, boxes or special letters, and cut wide ones at the edge of the page.
- `Print Source` on Markdown colours formulas as the editor does, ` ```math ` blocks included, in the colours of `basicprint.colors`. It left them uncoloured, and an `_` in a formula, as in `\sum_{k=1}`, set the lines after it in italics, headings included.
- `Print Source` on Markdown colours a bracketed word on its own, such as an alert's `[!NOTE]` or `[note]`, as the editor does, like the text of a link. It printed it in the colour of the text around it.

## 0.17.0

- Jupyter notebooks print, as the notebook editor shows them: Markdown cells as text, code cells highlighted in a box with their `[3]` beside it, and each cell's outputs below it, pictures, tables, formulas and tracebacks in colour included. A widget prints as "Interactive output, not printable." `Print Source` leaves the outputs out; several cells selected print by themselves, and `Print Selection` prints the selected cells. The toolbar button is there on notebooks, `Print` and `Print Source` are in a cell's right-click menu, and the Explorer prints a `.ipynb` the same way. There was no button on a notebook, and the Explorer printed its raw JSON.

## 0.16.0

- Files print from the Explorer, without being opened: right-click one, or a selection, and choose `Print`, or `Print Source` on Markdown and CSV files. Each file opens in a browser tab of its own, printed whole, as from its editor; PDFs go to the browser as they are. Past ten files at once it asks first. Folders are passed over, and a file that is not text, such as an image, is named in an error while the others print.

## 0.15.0

- Remote windows print: over SSH, in a container or in WSL, with the extension installed on the Mac only. It runs on the Mac, where it writes the page and opens the browser, and reads what it prints from the remote machine through VS Code: Markdown with its pictures and diagrams, source, CSV, diffs, PDFs. It had to be installed on the remote machine, only to say it could not print there. That message is left for a codespace in a web browser, where there is no Mac to print from. A multi-file diff in a remote window leaves out the files added or deleted, which only Git there knows of.

## 0.14.0

- New setting `basicprint.footer`, for what prints in the bottom margin of every page: `pageNumber`, the default, the page number in the middle as before; `full`, the file on the left, and the date and the page number on the right, `10/12/2026  ·  3 / 12`, so loose pages still say where they come from; `none`, nothing, which Edge's custom margins need: with a footer in the margin, its print dialog keeps the right and bottom ones at zero. The date is written as the Mac's region has it, in System Settings > General > Language & Region. A long path is cut at the start, `…/docs/guida.md`.

## 0.13.1

- In a codespace in a web browser, printing says it cannot print there, and why. It wrote the page on the remote machine and opened the browser there, or failed with an error about `open`.

## 0.13.0

- Paper size, orientation and margins are chosen in the browser's print dialog. The page asked for A4 portrait with its own margins, and Edge printed that whatever its dialog showed; custom margins could not be edited. A CSV table too wide for portrait still prints in landscape, now on the paper chosen in the dialog. Margins left at Default are now the browser's, narrower than the 16–20 mm of before.
- A tall Mermaid diagram is shrunk to fit the page, whatever the paper and orientation; it was sized for portrait A4.

## 0.12.0

- A PDF prints too: `Print`, on VS Code 1.149's new PDF preview or on another extension's, opens the file as it is in the browser of `basicprint.browserPath`, ready for `Cmd+P`. It warned that there was no active editor to print.
- A diff prints as a diff: removed lines in red, added lines in green, the words changed in them darker, inline, with the old and the new line numbers. Only the changes, with three lines around each, as the diff editor's `hideUnchangedRegions` settings have it; a stretch left out prints as "⋯ 120 unchanged lines". Changes in blanks at the ends of lines are left out, as `diffEditor.ignoreTrimWhitespace` asks by default. The colours follow `basicprint.colors`. It printed the side that had the focus, usually the new version.
- The multi-file diff editor, a commit's changes or "View All Changes", prints all its files in one printout, each under its path, marked *added* or *deleted* when it is: those two VS Code leaves out of what it tells extensions, so they are asked of Git.
- The toolbar button shows only where there is something it can print: text files, Markdown previews, PDFs. On images, Settings, extension pages and chats it is gone.

## 0.11.0

- **Print Source** of a CSV colours each column as Rainbow CSV does, in the colours of `basicprint.colors`: the theme's, or GitHub's. A quoted field running across lines keeps its column's colour throughout. New setting `basicprint.csvRainbow`: `auto`, the default, colours when Rainbow CSV is installed, as the editor then shows the columns; `on` and `off` whatever is installed. The table printout is unchanged.

## 0.10.2

- Printed Markdown source: a fenced block, such as ` ```ts `, has its code highlighted in its language, as in the editor, instead of all in one colour, and its fences in the colour of Markdown punctuation. The indented continuation of a list item prints as text: highlight.js took it, and the lines after it, for a code block. List markers take the theme's colour for them.

## 0.10.1

- Printed Markdown source: a `>` quote is no longer grey and italic like a comment. With `basicprint.colors` set to `editor` it takes the theme's colour for quotes; with `github`, GitHub's green. Code in backticks takes the theme's colour for inline code, or GitHub's grey; it was the colour of the text. Inside a quote it stays the quote's colour: highlight.js does not pick it out there.

## 0.10.0

- New setting `basicprint.colors`, for the colours of code and of Mermaid diagrams together. `github`, the default, prints as before: GitHub's colours for code, Mermaid's own for diagrams. `editor` takes both from your colour theme, any theme, built-in or from an extension: code in the theme's syntax colours, those too pale for white paper darkened, and diagrams as VS Code's Markdown preview colours them. The theme on screen if it is a light one; when the editor shows a dark one, the light theme set in `workbench.preferredLightColorTheme`: paper is white. Either way comments stay italic, and keywords and function names bold, so code survives a black-and-white printer.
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

## 0.5.1

- Quotes and callouts are drawn as a left bar only, with no frame, curled at the ends as on GitHub Docs.
- Warning callouts are orange (`#c75c00`) instead of GitHub's ochre, so they stand apart from Important and Caution on paper.

## 0.5.0

- New setting `basicprint.markdownFontSize` (default 11 pt): the point size of printed Markdown text. Code in it, inline and in blocks, is printed two points smaller; headings and tables scale along.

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
