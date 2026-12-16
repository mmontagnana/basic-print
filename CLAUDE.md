# Basic Print — working on it

A VS Code extension that prints Markdown, Mermaid, Jupyter notebooks, CSV,
source code, diffs and PDFs through the browser. [`SPEC.md`](SPEC.md) is the
design and the reasons behind it: read the part you are about to touch before
changing it, and keep it true afterwards. [`TODO.md`](TODO.md) lists what is
left before publishing, and ideas.

Printouts are judged by eye: before saying something works, look at it (see
Checking a printout), do not assume it from a passing build.

## Build, test, install

```sh
npm run compile                     # tsc, and Mermaid copied into media/
npm test                            # unit tests, node:test, no VS Code needed
npx vsce package                    # basic-print-<version>.vsix, not committed
code --install-extension basic-print-<version>.vsix --force
```

An installed version reaches a window only when that window reloads
(Developer: Reload Window), remote (SSH) windows included.

To try a change without installing it, open an Extension Development Host, a
window of its own running the compiled code from `out/`:

```sh
code --extensionDevelopmentPath="$PWD" "$PWD/samples"
```

After each `npm run compile`, only that window needs Developer: Reload Window.
A change to `package.json` (menus, settings) needs the reload too.

## Checking a printout

Every printout is an HTML file in the macOS temp directory,
`$(node -e 'console.log(require("os").tmpdir())')/basicprint-<file>-<time>.html`
(PDFs from a remote machine: `.pdf`). Whatever is open in the browser can be
read from there.

To see a page, drive an installed Edge or Chrome with Playwright
(`p.chromium.launch(channel="msedge", headless=True)`); Playwright's own
browsers are not needed. Wait for `networkidle` and 2 s more before a
screenshot, so Mermaid has drawn. `page.pdf(format=..., landscape=...,
margin=...)` stands in for choices in the print dialog, with one known
difference: the dialog's custom margins break with a margin box (SPEC,
Stylesheets), `page.pdf` does not show it.

The print dialog itself, VS Code's menus and notifications, and remote windows
can only be checked by hand. The manual checks are in SPEC, Acceptance
criteria; `samples/` holds the files they use.

## Every change

- **Version.** Bump in `package.json` (`npm version <x.y.z> --no-git-tag-version`,
  which updates `package-lock.json` too) for any change a user would notice: minor
  for a feature or setting, patch for a fix. Not for documentation or manifest
  metadata only.
- **CHANGELOG.md.** A new section on top for that version, one bullet per change,
  for the user: what it does now, then, in a sentence, what it did before
  ("It printed …"). Settings and commands by their names, in backticks.
- **README.md, SPEC.md, TODO.md.** Update what the change touches: settings
  tables in both, commands, Not supported / Non-goals; done items off the to-do
  list.
- **English** in everything in the repo: code, comments, docs, messages,
  setting descriptions.
- **Commit subjects** in the imperative, what changed for the user, ending with
  the bump when there is one: `Add a footer with the file and the date, and
  bump to 0.14.0`.
- **Comments** for the non-obvious only, and for anything verified by hand
  (a VS Code or Edge behaviour): say what was verified and on which version.
