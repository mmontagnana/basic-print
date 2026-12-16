# To do

What is left before Basic Print goes on the Marketplace, and the ideas worth
doing for its users. Strike an item off by deleting it once done; what it
changed belongs in CHANGELOG.md, how it works in SPEC.md.

## Before publishing

- **Safari as the default browser.** Many Macs have it, and it prints `file:`
  pages poorly and leaves the footer out: a first try that looks bad loses the
  user. Options: use Edge or Chrome on its own when Safari is the default and
  one of them is installed; a first-use notification suggesting
  `basicprint.browserPath`; a line in the README. Proposed: the first, with the
  notification as a fallback. Not decided.
- **macOS only, at first.** A platform-specific package (`vsce package
  --target darwin-arm64`, `darwin-x64`), so the Marketplace does not offer it
  on Windows and Linux. Porting comes after (below).
- **README for the public.** It opens with "Personal project, one user, not on
  the Marketplace" and explains the internals. It needs pictures of a printout
  (Markdown with a diagram, source with line numbers, a CSV), how to use it,
  the settings; the design stays in SPEC.
- **Lowest VS Code version.** `engines.vscode` says `^1.90.0`, but nothing
  older than 1.141 has been tried. Raise it to a version actually tried.
- **Manifest.** Categories better than `Other` (`Notebooks`, `Visualization`);
  `homepage` and `bugs` once the repo is public.
- **Third-party notice** for the bundled Mermaid (MIT).
- **CI.** A GitHub Actions workflow running `npm test` on every push.
- **Repo made public.** Nothing private found in the history (checked on
  2026-12-16): an old stylesheet, since removed, holds a path to a home folder,
  and commits carry a personal email. Both harmless.
- **Version 1.0.0** at the release, or a 0.x: not decided.
- **Publisher account.** A personal Microsoft account, the `mmontagnana`
  publisher on the Marketplace, a token for `vsce publish`. Optionally Open
  VSX too, for Cursor and VSCodium.
- **CHANGELOG.** Until now superseded entries are deleted; once public, decide
  whether they stay.

## Ideas

Roughly by usefulness. Gathered on 2026-12-16 from what users ask of
`pdconsec.vscode-print`, the main competitor.

- **Black and white.** A `monochrome` choice for `basicprint.colors`: code in
  black, with italics and bold in place of colours, for office and school
  printers.
- **Wide line spacing** for source code, leaving room to annotate by hand.
- **Bracket pair colours.** The editor colours `()`, `[]` and `{}` by depth
  (`editor.bracketPairColorization`, on by default, in the theme's
  `editorBracketHighlight.foreground1`–`6`); printed source has them in one
  colour, in every language.
- **Several files as one printout**, from a selection in the Explorer. A
  Non-goal today (SPEC): reopening it is a decision to make.
- **Images from the Explorer**, PNG or SVG fitted to the page.
- **A table of contents** at the top of long Markdown documents.

Not worth it: `.tex` files typeset (needs a LaTeX install; its users already
have a PDF, which prints), diagrams other than Mermaid (Non-goals),
translations of commands and settings until someone asks.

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
