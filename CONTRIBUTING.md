# Working on Basic Print

[`SPEC.md`](SPEC.md) is the design and the reasons behind it: read the part
you are about to touch before changing it, and keep it true afterwards.
[`TODO.md`](TODO.md) lists what is left to do, and ideas.

Printouts are judged by eye: before saying something works, look at it (see
Checking a printout), do not assume it from a passing build.

## How it works

There is no web server and no webview: a webview cannot open a print dialog.
Three steps instead, for every kind of document:

1. The document becomes an HTML fragment. Markdown is rendered by VS Code's
   own `markdown.api.render`; source code takes the same path, wrapped in a
   fenced block, and the highlighted result is split into one row per line.
   CSV, diffs, notebooks and pictures have paths of their own.
2. The fragment, or one for each file printed together, is wrapped in a
   standalone HTML document, the print stylesheets inlined and a `<base>` tag
   added, so that relative pictures still resolve.
3. The page is written to the temp directory and opened in a browser, whose
   print dialog does the rest.

## Build, test, install

```sh
npm install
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

Every printout is an HTML file in the system's temp directory,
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

The dialog's preview is not the printout: it gives every page the shape of the
first (SPEC, Several files as one printout). To see it, start Edge from
Playwright with a window, `--remote-debugging-port` and without its
`--disable-print-preview`, call `print()`, and take a screenshot of the
`edge://print` target over the DevTools protocol. Never with
`--kiosk-printing`, which may send the page to a printer.

What comes out of a printer, VS Code's menus and notifications, and remote windows
can only be checked by hand. The manual checks are in SPEC, Acceptance
criteria; `samples/` holds the files they use.

On Windows, the *Windows* workflow, on every push to `main` and on every pull
request, runs the tests, then installs the package in a VS Code of its own,
prints the samples with `tools/windows/`, and keeps the pages, their PDFs and
the package as the run's artifacts.

## Tests

`npm test`, which GitHub also runs on every push to `main` and on every pull
request, covers the pieces with real edge cases: the line splitter
(highlight spans that cross newlines, nested spans, CRLF, no trailing newline)
and the alert rewrite, whose fixtures are verbatim renderer output, not
invented markup; then the CSV reader and table, CSV and Markdown source,
formulas in it as the editor finds and colours them, the KaTeX stylesheet, the
Mermaid block rewrite, the notebook layout and its outputs, terminal colours,
the line and word diff, the colour theme reader, the footer and its date,
several files put together, the Explorer's order, the pictures written into the
page for remote documents, and which scripts the page lets run.

## Stylesheets

Everything visual lives in [`media/`](media) and is inlined into the printed
page: edit it and the next printout picks it up, no reload needed.
`print.css` covers Markdown and the page, `code.css` the line-number table,
`csv.css` what CSV tables add to Markdown ones, `diff.css` diffs,
`mermaid.css` the diagrams, `katex.css` the formulas, over VS Code's KaTeX
stylesheet, `notebook.css` a notebook's cells and outputs, `image.css` a
picture's page, `files.css` several files in one printout, `footer.css` the
footer, `highlight-github.css` GitHub's syntax colours and `highlight-mono.css`
the black and greys of `basicprint.colors: monochrome`.

```sh
npm run preview
npm run preview -- path/to/theme.json
```

builds `preview.html` from captured renderer output and opens it, so the print
styles can be worked on in a browser without a development window. The alert
rewrite, the line splitter and the stylesheets in it are the real ones; only
the renderer's output is canned. Given a colour theme's file, the code takes
that theme's colours, as with `basicprint.colors` set to `editor`.

## The README's pictures

```sh
tools/readme/pictures.sh ~/.venvs/playwright/bin/python
```

remakes `images/`: it prints the files in `tools/readme/` and two of the
extension's own in a VS Code window of its own, which closes by itself, then
turns the first page of each printout into a PNG through Edge. It needs `code`
on the PATH, a Python with Playwright, and `pdftoppm` (Poppler). Run it when
a change shows on those pages.

## Mermaid and its licences

Mermaid is a devDependency, copied into `media/` by `npm run compile`; its
version follows the one VS Code's Markdown preview ships. After updating it,
run `node tools/third-party-notices.js`, which rewrites
`ThirdPartyNotices.txt` with the licences of Mermaid and of the packages its
bundle includes.

## Publishing a version

Basic Print is published for macOS and Windows, a package for each kind of
processor, so the Marketplace offers it nowhere else. GitHub Actions does it,
from a tag:

1. The version's commit is on `main`, with its CHANGELOG entry, and the *Test*
   and *Windows* runs on it are green.
2. Tag it and push the tag:
   `git tag -a v<version> -m "Basic Print <version>"`, `git push origin v<version>`.
3. The *Publish* run (`.github/workflows/publish.yml`) checks that the tag is
   `package.json`'s version and on `main`, runs the tests and makes the
   packages, `darwin-arm64`, `darwin-x64`, `win32-x64` and `win32-arm64`: the
   same files in each, the last never tried on such a PC. Then it waits:
   **Review deployments > Approve**, on the run's page.
4. Once approved it publishes the packages one at a time, each waited for until
   the Marketplace has verified it (`tools/publish.js`), then creates the
   GitHub Release, its notes the CHANGELOG entry (`tools/release-notes.js`),
   the packages attached.

No token is stored: the Marketplace trusts this repo, that workflow file and its
environment, `marketplace`, by the policy under *Trusted Publishing* on the
[publisher's page](https://marketplace.visualstudio.com/manage/publishers/mmontagnana).
It takes vsce 4.1 or later: 4.0's token exchange is refused. The environment, in
the repo's settings, holds the approval, and takes `v*` tags only. A run that
failed can be run again: a package already published is passed over.

By hand, if need be: `npx vsce package --target darwin-arm64`, the same with
the other three, and **⋮ > Update** next to Basic Print on the publisher's page,
each package only once the one before is no longer *Verifying*: before then the
Marketplace answers that the extension does not exist (2026-12-21).

The Marketplace shows the README as its page, in a column narrower than
GitHub's: a table of three columns is cut off there, so the README keeps to
two at most. Its pictures and links point at the repo on GitHub, `HEAD`.

The publisher belongs to a personal Microsoft account. Members of another
directory are added by their User ID, not by email (TF14045 otherwise): the
`id` at `https://app.vssps.visualstudio.com/_apis/profile/profiles/me?api-version=7.1`,
signed in as them. Never *Remove* the extension: its name could not be used
again, even by this publisher.

## Every change

- **Version.** Bump in `package.json` (`npm version <x.y.z> --no-git-tag-version`,
  which updates `package-lock.json` too) for any change a user would notice: minor
  for a feature or setting, patch for a fix. Not for documentation or manifest
  metadata only.
- **CHANGELOG.md.** A new section on top for that version, one bullet per change,
  for the user, under `### New` (features and settings), `### Changed` (what
  was there and now behaves differently) and `### Fixed`, in this order, only
  those with something in them. A change says what it does now, then what it did
  before; a fix says what was wrong. Settings and commands by their names, in
  backticks. Nothing on documentation or the code: that is in the commits.
- **README.md, SPEC.md, TODO.md.** Update what the change touches: settings
  tables in both, commands, Not supported / Non-goals; done items off the to-do
  list. The README is the Marketplace page: written for users, nothing about
  the internals.
- **English** in everything in the repo: code, comments, docs, messages,
  setting descriptions.
- **Commit subjects** in the imperative, what changed for the user, ending with
  the bump when there is one: `Add a footer with the file and the date, and
  bump to 0.14.0`.
- **Comments** for the non-obvious only, and for anything verified by hand
  (a VS Code or Edge behaviour): say what was verified and on which version.
