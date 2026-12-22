# To do

What is left to do on Basic Print, and the ideas worth doing for its users.
Strike an item off by deleting it once done; what it changed belongs in
CHANGELOG.md, how it works in SPEC.md.

## Next

- **1.0.3**, from a review of all the code on 2026-12-22, each seen happening
  unless noted:
  - **Scripts in a Markdown file run in the browser.** Printing the README of a
    repo from anywhere runs its code; VS Code's preview does not. In notebooks,
    `withoutScripts` lets some through, `<svg/onload=…>` among them. A
    Content-Security-Policy in the page, allowing only our own scripts, would
    cover both.
  - **From the Markdown preview, only the editor's selection prints** when it
    spans several lines. The whole document should.
  - A very long line, rewritten, uses too much memory in a diff: the same
    `myers()` as in "A diff in linear memory", below, on the words of a line.
    Not a matter of file size: 130,000 lines of XML with 11,800 changed take
    3 s and 1 GB, one line of minified JavaScript, 450 KB, with every name
    changed 19 s and 5 GB; a 200 KB picture in a notebook's JSON 2 s and 0.6
    to 1.1 GB. With 2% of that JavaScript changed, 0.4 s and 0.2 GB. Past some
    number of words, mark the whole line as changed.
  - A multi-file diff of added files only says "No changes to print": VS Code
    passes none of them, and there is no `git:` URI to ask Git from. At least
    the message should say so.
  - The tab size set for one language, `"[typescript]"`, is ignored from the
    Explorer; by the code, from previews and in multi-file diffs too.
    `configuredTabSize` asks by URI, without the language.
  - With `basicprint.footer` on `full`, `</style>` in a commit's message breaks
    the page of its multi-file diff: `cssString` should escape `<`.
  - In notebook outputs, a carriage return counts colour codes as characters,
    and "erase line" is ignored: a progress bar can print as
    `DonemDownloading 100%`.
  - A picture pasted into a notebook with `&` in its name does not print; a
    `%` in a hand-written `<img src="attachment:…">` stops the whole printout.
  - A link to a heading, clicked in the page, opens the folder, because of the
    `<base>`. In a PDF it works.
  - `tools/__pycache__` is in the repo: remove it, and ignore it.
- **Open VSX**, for Cursor and VSCodium: an Eclipse account, its publisher
  agreement, a namespace `mmontagnana`, and `npx ovsx publish` with a token.

## Ideas

Roughly by usefulness. Gathered on 2026-12-16 from what people ask of printing
in VS Code.

- **Bracket pair colours.** The editor colours brackets by depth
  (`editor.bracketPairColorization.enabled`, on by default, and
  `independentColorPoolPerBracketType`), in the theme's
  `editorBracketHighlight.foreground1`–`6` (light defaults `#0431FA`,
  `#319331`, `#7B3814`, then three transparent; unmatched in
  `unexpectedBracket.foreground`, `#FF1212CC`); printed source has them in one
  colour. Found on 2026-12-16, VS Code 1.151:
  - the pairs are each language's, from its `language-configuration.json`:
    `colorizedBracketPairs`, else `brackets`. Markdown has none: only its
    formulas (LaTeX, embedded) and fenced code (its language) get colours;
  - LaTeX's pairs include multi-character ones, `\left(` … `\right)`,
    `\langle` … `\rangle`, and mixed ones, `[` … `)`;
  - brackets in strings, comments and regular expressions are skipped;
  - still to read: how depths past the third cycle, given the transparent
    `foreground4`–`6`.
  To check it, the editor's own colouring could be had from the
  `monaco-editor` package in a headless browser. Open question: with
  `basicprint.colors` set to `github` too, or only with `editor`.
- **Several files as one printout**, from a selection in the Explorer. A
  Non-goal today (SPEC): reopening it is a decision to make.
- **A diff in linear memory.** `myers()` in `diff.ts` keeps a trace that grows
  with the square of the changed lines. Measured on 2026-12-20, every line
  changed: 10,000 lines 0.5 GB, 20,000 1.8 GB, 30,000 3.9 GB; some 60,000
  would exhaust a 16 GB Mac. A real 32,000-line XML report with 12,600 changed
  lines printed fine (572 pages, VS Code at 1.8 GB while diffing). Left as it
  is: such diffs are thousands of pages nobody prints. The fix, if ever needed,
  is Myers' linear-space variant (the middle snake): same time, a few MB, a
  minimal diff that may pair changed lines slightly differently.

Not worth it:

- **`.tex` files typeset.** It needs a LaTeX install, and their users already
  have a PDF, which prints.
- **Diagrams other than Mermaid** (Non-goals).
- **Translations** of commands and settings, until someone asks.
- **A table of contents** at the top of long documents. No page numbers:
  `target-counter()` is ignored by Edge 159, and estimated numbers would be
  wrong as soon as the print dialog changes paper or margins; on paper, a list
  of headings is little use.
- **A PDF outline** from the headings. Edge's engine makes one when asked
  (`page.pdf` with `outline`), but its print dialog has no such option (Edge
  159), and the dialog is where the PDF is made.

## Later: Windows and Linux

Looked at again on 2026-12-20, 1.0.0: a day or two of code, the rest is
checking by eye on each system.

- Opening a browser: `open -a` is macOS only. Keep one `basicprint.browserPath`;
  elsewhere launch the executable itself.
- The Safari check (`osascript`, `open -b` in `open.ts`) is macOS only: skip it
  elsewhere, there is no Safari.
- The footer's date reads the Mac's region (`defaults read -g AppleLocale` in
  `footer.ts`): elsewhere `LC_TIME` or `LANG` on Linux, the region's format on
  Windows.
- Windows: `Uri.toString()` encodes `C:` as `c%3A` in the `<base>` href; check
  that relative images still show.
- Linux: Firefox as a snap (Ubuntu's default) and Flatpak browsers have a
  private `/tmp` and cannot see the printout, nor hidden folders in the home.
  Write it to a visible folder in the home instead.
- One package for every system then: no native dependencies. The font stacks
  in `print.css` already name Segoe UI, Noto Sans and Consolas.
- Texts saying macOS or `Cmd+P`: README, SPEC, the `basicprint.browserPath`
  description, the `macos` keyword.
- Checking needs real systems. Windows: a colleague's PC with the `.vsix`.
  Linux: a virtual machine with a desktop, UTM with Ubuntu ARM and its Firefox
  snap. An OrbStack machine has no desktop: good for `npm test` and Playwright
  on Linux, not for the browser and the print dialog.
