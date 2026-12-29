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

The port is on the `windows` branch, checked by its *Windows* workflow
(`tools/windows/`). Left to do before it is merged:

- By hand, on a real PC: the print dialog and the paper, the default browser,
  `basicprint.browserPath`, the menus, a WSL window.
- Decide the packages: `win32-x64` and `win32-arm64` beside the Macs' two in
  `publish.yml`, and the texts that name them (CONTRIBUTING, Publishing a
  version; `tools/release-notes.js`).
- Keep or drop the *Windows* workflow, which runs on this branch only; at least
  `npm test` on Windows in `test.yml`.

- After the checks by hand, new defaults: `basicprint.footer` `full` and
  `basicprint.filePathHeading` `false`, the footer naming the file on every
  page already. A diff keeps its line at the top even so, as a selection does:
  it says what is compared, `changes (Working Tree)`, and the footer does not.
  Then the fallbacks in the code, README, SPEC, CHANGELOG (under `Changed`), and
  the README's pictures, which show the path at the top.
- Last, read README and SPEC through for what is still written for the Mac
  only, and settle "10 and 11" in the CHANGELOG: Windows 10 is untried.

## Later: Linux

- Opening a browser: `open -a` is macOS only. Launch the executable itself, as
  on Windows.
- The footer's date: `LC_TIME` or `LANG`.
- Firefox as a snap (Ubuntu's default) and Flatpak browsers have a private
  `/tmp` and cannot see the printout, nor hidden folders in the home. Write it
  to a visible folder in the home instead.
- One package for every system then: no native dependencies. The font stacks
  in `print.css` already name Noto Sans.
- Checking needs a virtual machine with a desktop, UTM with Ubuntu ARM and its
  Firefox snap. An OrbStack machine has no desktop: good for `npm test` and
  Playwright on Linux, not for the browser and the print dialog.
