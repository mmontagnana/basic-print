# To do

What is left before Basic Print goes on the Marketplace, and the ideas worth
doing for its users. Strike an item off by deleting it once done; what it
changed belongs in CHANGELOG.md, how it works in SPEC.md.

## Before publishing

- **macOS only, at first.** A platform-specific package (`vsce package
  --target darwin-arm64`, `darwin-x64`), so the Marketplace does not offer it
  on Windows and Linux. Porting comes after (below).
- **README for the public.** It opens with "Personal project, one user, not on
  the Marketplace" and explains the internals. It needs pictures of a printout
  (Markdown with a diagram, source with line numbers, a CSV), how to use it,
  the settings; the design stays in SPEC. And a few lines on privacy, since
  a printing extension reads everything it prints: the extension makes no
  network request (none in `src/`, checked on 2026-12-19) and Mermaid is
  bundled, so it works offline; but the browser fetches the remote images a
  Markdown file links to. `appliedmedia.print2paper4vscode` makes the point
  well in its README, with two greps anyone can run.
- **Lowest VS Code version.** `engines.vscode` says `^1.90.0`, but nothing
  older than 1.141 has been tried. Raise it to a version actually tried.
- **Manifest.** Categories better than `Other` (`Notebooks`, `Visualization`);
  `homepage` and `bugs` once the repo is public.
- **Third-party notice** for the bundled Mermaid (MIT).
- **CI.** A GitHub Actions workflow running `npm test` on every push.
- **Repo made public.** Nothing private found in the history (checked on
  2026-12-16): an old stylesheet, since removed, holds a path to a home folder,
  and commits carry a personal email. Both harmless.
- **Version 1.0.0** at the release, decided on 2026-12-16: bumped when the
  documentation is reviewed for the public.
- **Publisher account.** A personal Microsoft account, the `mmontagnana`
  publisher on the Marketplace, a token for `vsce publish`. Optionally Open
  VSX too, for Cursor and VSCodium.
- **CHANGELOG.** Until now superseded entries are deleted; once public, decide
  whether they stay.

## Ideas

Roughly by usefulness. Gathered on 2026-12-16 from what users ask of
`pdconsec.vscode-print`, the main competitor.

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

- Opening a browser: `open -a` is macOS only. Keep one `basicprint.browserPath`;
  elsewhere launch the executable itself.
- Windows: `Uri.toString()` encodes `C:` as `c%3A` in the `<base>` href; check
  that relative images still show.
- Linux: Firefox as a snap (Ubuntu's default) and Flatpak browsers have a
  private `/tmp` and cannot see the printout. Write it to a visible folder in
  the home instead.
- Texts saying macOS: the `basicprint.browserPath` description, `Cmd+P` in the
  README.
- Checking needs real systems: virtual machines (UTM: Windows 11 ARM, Ubuntu
  ARM with the Firefox snap) or a colleague with the `.vsix`.
