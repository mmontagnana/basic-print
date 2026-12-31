# To do

What is left to do on Basic Print, and the ideas worth doing for its users.
Strike an item off by deleting it once done; what it changed belongs in
CHANGELOG.md, how it works in SPEC.md.

## Next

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

## Windows

Checked by hand on Windows 11 on 2026-12-29 and 30, in Chrome and Edge, from a
WSL window too. Not tried: Windows 10, a PC with an ARM processor, and paper.

## Later: Linux

- Opening a browser: `open -a` is macOS only. Launch the executable itself, as
  on Windows.
- The footer's date: `LC_TIME` or `LANG`.
- Firefox as a snap (Ubuntu's default) and Flatpak browsers have a private
  `/tmp` and cannot see the printout, nor hidden folders in the home. Write it
  to a visible folder in the home instead.
- One package for every system then: no native dependencies. The font stacks
  in `print.css` already name Noto Sans.

Checking it without a Linux computer, in this order:

1. A *Linux* workflow on GitHub Actions, like the *Windows* one: the tests, and
   the samples printed by the packaged extension in a VS Code of its own.
2. By hand, a virtual machine with a desktop: UTM on a Mac, with Ubuntu. For
   Apple silicon there are ARM versions of Ubuntu Desktop (26.04.1, a 4 GB
   download), VS Code, Chrome, and the Firefox and Chromium snaps (checked on
   2026-12-31); allow some 30 GB of disk. For the browser that opens, Firefox's
   snap first of all, the print dialog, the menus and the look of the pages.
3. If a doubt is left, Ubuntu started from a USB stick on a PC, without
   installing it.

A Docker container or an OrbStack machine has no desktop: good for `npm test`
and Playwright on Linux, not for the browser and the print dialog. Left out by
all this: paper, unless a printer is connected to the virtual machine, and
distributions other than Ubuntu.
