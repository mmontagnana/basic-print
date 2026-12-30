import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';
import { csvKind, csvTable, hasHeader, parseCsv, sniffDelimiter } from './csv';
import { rainbowCsv } from './csvSource';
import { diffRows, diffTable } from './diff';
import { bothFiles, footerCss, printDate } from './footer';
import { IMAGE_SCRIPT, imageBody } from './image';
import { dataUrl, imageType, inlineImages } from './images';
import { FIT_SCRIPT, hasMath, katexStylesheet, mathStyles } from './katex';
import { completeFromGit, DiffFile } from './git';
import { inExplorerOrder } from './explorerOrder';
import { buildDocument, escapeHtml } from './html';
import { mermaidScripts, transformMermaid } from './mermaid';
import { NotebookCell, notebookHtml } from './notebook';
import { cleanOldTempFiles, openForPrinting, openInBrowser, openPdfCopy, rememberNoticesIn } from './open';
import { codeTable, highlightLines, renderCode, renderMarkdown } from './render';
import { splitHighlightedLines } from './lines';
import { closeOpenTags, FILES_SCRIPT, pageName, PrintPart, TEXT_SIZE, togetherBody, togetherTitle, TURN_SCRIPT } from './together';
import { diffColorsCss, highlightCss, loadTheme, mermaidThemeVariables } from './theme';
import { capitalDrive, plainDrive } from './windows';

/** What is to be printed: a document, and optionally one range of it. */
interface Target {
	doc: vscode.TextDocument;
	range?: vscode.Range;
	tabSize: number;
}

/**
 * What a diff editor compares: one file's two versions, or many files' in the
 * multi-file diff editor, a side missing for a file added or deleted. And the
 * tab's label, which says what they are.
 */
interface DiffTarget {
	files: DiffFile[];
	label: string;
	multi: boolean;
}

/** A notebook, and the cells of it to print, by index: all of them when there is no list. */
interface NotebookTarget {
	notebook: vscode.NotebookDocument;
	cells?: number[];
}

/** One file of a diff, ready to print. */
interface DiffSection {
	uri: vscode.Uri;
	file: string;
	/** The file on the left, when it is another one and not an earlier version. */
	comparedWith?: string;
	status?: 'added' | 'deleted';
	html: string;
	tabSize: number;
}

export function activate(context: vscode.ExtensionContext) {
	void cleanOldTempFiles();
	rememberNoticesIn(context.globalState);

	// The commands with "Selection" in their name print a selection or nothing;
	// the others the whole document, or several lines or cells when selected.
	const print = (selectionOnly: boolean, asSource = false, cellMenu = false) => async () => {
		if (runsRemotely(context)) {
			return;
		}
		try {
			if (selectionOnly && !selectionKnown()) {
				vscode.window.showWarningMessage('Nothing printed: only a selection in a text editor or a notebook can be printed.');
				return;
			}
			// A PDF is printable already: it goes to the browser as it is.
			const pdf = activePdf();
			if (pdf) {
				await openPdf(pdf);
				return;
			}
			const image = activeImage();
			if (image) {
				await openPrintout(context, [await imagePart(context, image)]);
				return;
			}
			// A diff prints as a diff, whichever side has the focus.
			const diff = await activeDiff();
			if (diff) {
				await printDiff(context, diff);
				return;
			}
			// A notebook prints whole, cells and outputs, even from inside one of its cells.
			const notebook = await activeNotebook(selectionOnly, cellMenu);
			if (notebook) {
				if (selectionOnly && !notebook.cells) {
					vscode.window.showWarningMessage(NOTHING_SELECTED);
					return;
				}
				await openPrintout(context, [await notebookPart(context, notebook, asSource)]);
				return;
			}
			const editor = vscode.window.activeTextEditor;
			const target = editor ? targetOfEditor(editor, selectionOnly) : await targetOfActiveMarkdownPreview();
			if (!target) {
				vscode.window.showWarningMessage(`No active editor to print.${activeTabHint()}`);
				return;
			}
			if (selectionOnly && !target.range) {
				vscode.window.showWarningMessage(NOTHING_SELECTED);
				return;
			}
			await openPrintout(context, [await documentPart(context, target, asSource)]);
		} catch (error) {
			vscode.window.showErrorMessage(`Printing failed: ${error instanceof Error ? error.message : error}`);
		}
	};

	/**
	 * The Explorer's: the files right-clicked, without opening them, each in a
	 * browser tab of its own.
	 */
	const printFiles = (asSource: boolean) => async (clicked?: vscode.Uri, selected?: vscode.Uri[]) => {
		if (runsRemotely(context)) {
			return;
		}
		const uris = filesToPrint(clicked, selected);
		if (uris.length > MANY_FILES) {
			const answer = await vscode.window.showWarningMessage(`Print ${uris.length} files? Each opens in a browser tab of its own.`,
				{ modal: true }, 'Print');
			if (answer !== 'Print') {
				return;
			}
		}
		for (const uri of uris) {
			await reportingFailure(uri, async () => {
				if (await isFolder(uri)) {
					return;
				}
				if (isPdf(uri)) {
					await openPdf(uri);
					return;
				}
				await openPrintout(context, [await filePart(context, uri, asSource)]);
			});
		}
	};

	/**
	 * The Explorer's too: the files as one printout, in the order they were
	 * selected, a folder standing for the files in it, those in its own folders
	 * left out. What of a folder does not print is named at the end, all at
	 * once: nobody picked those files one by one.
	 */
	const printFilesTogether = async (clicked?: vscode.Uri, selected?: vscode.Uri[]) => {
		if (runsRemotely(context)) {
			return;
		}
		const picked = filesToPrint(clicked, selected);
		if (picked.length === 0) {
			vscode.window.showWarningMessage(NOTHING_SELECTED);
			return;
		}
		// By URI: a file selected with its folder prints once, at the first of its two places.
		const files = new Map<string, { uri: vscode.Uri; inFolder: boolean }>();
		const folders: string[] = [];
		for (const uri of picked) {
			await reportingFailure(uri, async () => {
				const folder = await isFolder(uri);
				if (folder) {
					folders.push(path.basename(uri.path));
				}
				for (const file of folder ? await filesOfFolder(uri) : [uri]) {
					if (!files.has(file.toString())) {
						files.set(file.toString(), { uri: file, inFolder: folder });
					}
				}
			});
		}
		const pdfs = [...files.values()].filter(file => isPdf(file.uri));
		const toPrint = [...files.values()].filter(file => !isPdf(file.uri));
		const notPrinted = pdfs.filter(file => file.inFolder).map(file => path.basename(file.uri.path));
		const from = folders.length === 1 && picked.length === 1 ? ` from ${folders[0]}` : '';
		if (toPrint.length > MANY_FILES) {
			const answer = await vscode.window.showWarningMessage(`Print ${toPrint.length} files${from} as one printout?`, { modal: true }, 'Print');
			if (answer !== 'Print') {
				return;
			}
		}

		const parts: PrintPart[] = [];
		const prepare = async (cancelled?: vscode.CancellationToken) => {
			for (const { uri, inFolder } of toPrint) {
				if (cancelled?.isCancellationRequested) {
					return false;
				}
				if (!inFolder) {
					await reportingFailure(uri, async () => void parts.push(await filePart(context, uri, false)));
					continue;
				}
				try {
					parts.push(await filePart(context, uri, false));
				} catch {
					notPrinted.push(path.basename(uri.path));
				}
			}
			return true;
		};
		const ready = toPrint.length > MANY_FILES
			? await vscode.window.withProgress({
				location: vscode.ProgressLocation.Notification, title: `Preparing ${toPrint.length} files to print…`, cancellable: true,
			}, (_, cancelled) => prepare(cancelled))
			: await prepare();
		if (!ready) {
			return;
		}

		if (parts.length > 0) {
			try {
				await openPrintout(context, parts, from ? folders[0] : undefined);
			} catch (error) {
				vscode.window.showErrorMessage(`Printing failed: ${error instanceof Error ? error.message : error}`);
			}
		}
		if (folders.length > 0 && files.size === 0) {
			vscode.window.showWarningMessage(`No files to print in ${folders.join(', ')}. Folders inside a folder are not printed.`);
		}
		if (notPrinted.length > 0) {
			const named = notPrinted.slice(0, MANY_FILES).join(', ');
			const others = notPrinted.length - MANY_FILES;
			vscode.window.showWarningMessage(`Not printed${from}: ${named}${others > 0 ? ` and ${others} more` : ''}.`
				+ (notPrinted.some(name => /\.pdf$/i.test(name)) ? ' A PDF prints on its own, with Print.' : ''));
		}
		const ownPdfs = pdfs.filter(file => !file.inFolder).map(file => file.uri);
		if (ownPdfs.length > 0) {
			vscode.window.showWarningMessage(`A PDF cannot be printed together with other files. Opened on its own: ${ownPdfs.map(uri => path.basename(uri.path)).join(', ')}.`);
		}
		for (const uri of ownPdfs) {
			await reportingFailure(uri, () => openPdf(uri));
		}
	};

	context.subscriptions.push(
		vscode.commands.registerCommand('basicprint.print', print(false)),
		vscode.commands.registerCommand('basicprint.printSelection', print(true)),
		vscode.commands.registerCommand('basicprint.printSource', print(false, true)),
		vscode.commands.registerCommand('basicprint.printSelectionSource', print(true, true)),
		vscode.commands.registerCommand('basicprint.printCells', print(true, false, true)),
		vscode.commands.registerCommand('basicprint.printCellsSource', print(true, true, true)),
		vscode.commands.registerCommand('basicprint.printFiles', printFiles(false)),
		vscode.commands.registerCommand('basicprint.printFilesSource', printFiles(true)),
		vscode.commands.registerCommand('basicprint.printFilesTogether', printFilesTogether),
		vscode.window.onDidChangeActiveNotebookEditor(noteSeveralCells),
		vscode.window.onDidChangeNotebookEditorSelection(noteSeveralCells),
	);
	noteSeveralCells();
}

const NOTHING_SELECTED = 'Nothing is selected.';

/** The last selection of several cells, and the timer that will tell the menus it is gone. */
let severalCells: { notebook: vscode.NotebookDocument; cells: number[] } | undefined;
let severalCellsGone: NodeJS.Timeout | undefined;

/**
 * Tells the menus whether several cells of the notebook are selected, which VS
 * Code has no context key for: `Print` is then `Print Selection`. One cell
 * always is. For this the extension starts with a notebook, not with its
 * first printout.
 *
 * A right click on a cell's code or on its Markdown text selects that cell
 * alone just before the menu opens (VS Code 1.151; beside them it does not).
 * The selection is remembered for the menu's commands, `basicprint.printCells`
 * and `printCellsSource`, and the menus told a moment later, for this one
 * still to offer them.
 */
function noteSeveralCells(): void {
	const editor = vscode.window.activeNotebookEditor;
	const cells = editor ? selectedCells(editor) : [];
	const tellMenus = (several: boolean) => void vscode.commands.executeCommand('setContext', 'basicprint.severalCells', several);
	clearTimeout(severalCellsGone);
	if (editor && cells.length > 1) {
		severalCells = { notebook: editor.notebook, cells };
		tellMenus(true);
	} else {
		severalCellsGone = setTimeout(() => tellMenus(false), 250);
	}
}

/** Files printed at one go past which the Explorer's commands ask first: a browser tab each, or a long printout. */
const MANY_FILES = 10;

/**
 * The manifest asks for this computer, remote windows included; the remote
 * machine only when there is no other, as in a codespace in a web browser.
 * There the page would be written, and the browser opened, out of sight:
 * printing says so instead.
 */
function runsRemotely(context: vscode.ExtensionContext): boolean {
	if (vscode.env.remoteName && context.extension.extensionKind === vscode.ExtensionKind.Workspace) {
		vscode.window.showErrorMessage(`Basic Print cannot print here: it is running on the remote machine (${vscode.env.remoteName}), `
			+ 'where it cannot open your browser. It prints from VS Code on your computer, installed there.');
		return true;
	}
	return false;
}

/** A PDF goes to the browser as it is, copied here first from a remote machine. */
async function openPdf(pdf: vscode.Uri): Promise<void> {
	const browserPath = vscode.workspace.getConfiguration('basicprint').get<string>('browserPath', '');
	await (pdf.scheme === 'file' ? openInBrowser(pdf.fsPath, browserPath)
		: openPdfCopy(await vscode.workspace.fs.readFile(pdf), path.basename(pdf.path), browserPath));
}

/**
 * What the Explorer passes a command: the file clicked and, when there is one,
 * the whole selection, which includes it. In the order of the clicks when made
 * with Cmd, from the top down with Shift; the two mixed can name a file twice
 * (VS Code 1.151).
 */
function filesToPrint(clicked: vscode.Uri | undefined, selected: vscode.Uri[] | undefined): vscode.Uri[] {
	// Below the files, in a workspace of several folders, what is clicked is an empty object.
	const uris = (selected && selected.length > 0 ? selected : [clicked]).filter(uri => uri instanceof vscode.Uri);
	return [...new Map(uris.map(uri => [uri.toString(), uri])).values()];
}

async function isFolder(uri: vscode.Uri): Promise<boolean> {
	return ((await vscode.workspace.fs.stat(uri)).type & vscode.FileType.Directory) !== 0;
}

/**
 * The files in a folder that the Explorer shows, in its order; not those in
 * the folders inside it. `findFiles` leaves out what `files.exclude` hides;
 * what `explorer.excludeGitIgnore` hides, it does not.
 */
async function filesOfFolder(folder: vscode.Uri): Promise<vscode.Uri[]> {
	const explorer = vscode.workspace.getConfiguration('explorer', folder);
	const sortOrder = explorer.get<string>('sortOrder', 'default');
	const files = await Promise.all((await vscode.workspace.findFiles(new vscode.RelativePattern(folder, '*'))).map(async uri => ({
		uri,
		name: path.basename(uri.path),
		mtime: sortOrder === 'modified' ? (await vscode.workspace.fs.stat(uri)).mtime : undefined,
	})));
	return inExplorerOrder(files, {
		sortOrder,
		lexicographic: explorer.get<string>('sortOrderLexicographicOptions', 'default'),
		reverse: explorer.get<boolean>('sortOrderReverse', false),
	}).map(file => file.uri);
}

function isPdf(uri: vscode.Uri): boolean {
	return /\.pdf$/i.test(uri.path);
}

/** One of several files that will not print is named, and does not stop the others. */
async function reportingFailure(uri: vscode.Uri, print: () => Promise<void>): Promise<void> {
	try {
		await print();
	} catch (error) {
		// VS Code will not open a binary file as text: an archive, a video. Its
		// message repeats the file's whole URI, already named here.
		const reason = (error instanceof Error ? error.message : String(error)).replace(/^cannot open \S+\. Detail: /i, '');
		vscode.window.showErrorMessage(`Cannot print ${path.basename(uri.path)}: ${reason}`);
	}
}

/** One file from the Explorer, whole, as it would print from its editor. Not a PDF, which prints as it is. */
async function filePart(context: vscode.ExtensionContext, uri: vscode.Uri, asSource: boolean): Promise<PrintPart> {
	if (/\.ipynb$/i.test(uri.path)) {
		return notebookPart(context, { notebook: await vscode.workspace.openNotebookDocument(uri) }, asSource);
	}
	// An SVG is text too: Print Source prints what it is written in.
	if (imageType(uri.path) && !(asSource && /\.svg$/i.test(uri.path))) {
		return imagePart(context, uri);
	}
	const doc = await vscode.workspace.openTextDocument(uri);
	return documentPart(context, { doc, tabSize: configuredTabSize(doc) }, asSource);
}

/**
 * The page, written and opened in the browser: one file, or several in one
 * printout, each starting on a page of its own. The stylesheet, the colours
 * and the scripts are the page's, once whatever the files; a stylesheet of the
 * user's, for Markdown and notebooks, is then the other files' too. `folder`:
 * the one the files are from, whose name the printout then has.
 */
async function openPrintout(context: vscode.ExtensionContext, parts: PrintPart[], folder?: string): Promise<void> {
	const config = vscode.workspace.getConfiguration('basicprint');
	const together = parts.length > 1;
	// Pictures have no colours to print: the theme is not read, nor warned about.
	const colors = parts.every(part => part.picture) ? { css: '' } : printColors(context, config);
	const pages = parts.map((part, i) => ({ file: part.file, name: together ? pageName(i) : undefined }));
	const styles = await pageStyles(context, config, colors.css, parts.some(part => part.markdown), pages);
	styles.push(...new Set(parts.flatMap(part => part.styles)));
	const variables = together
		? Object.fromEntries(parts.flatMap(part => Object.entries(part.variables)).filter(([name]) => name === TEXT_SIZE))
		: parts[0].variables;
	styles.push(`:root { ${Object.entries(variables).map(([name, value]) => `${name}: ${value};`).join(' ')} }`);
	// Turned without being sized: the paper stays the print dialog's choice,
	// the orientation is the table's, whatever the dialog shows.
	if (!together && parts[0].landscape) {
		styles.push('@page { size: landscape; }');
	}

	// Alone too, a comment never closed would take our scripts with it.
	const body = together ? togetherBody(parts) : parts[0].markdown ? closeOpenTags(parts[0].body) : parts[0].body;
	let scripts = together ? TURN_SCRIPT : parts[0].picture ? IMAGE_SCRIPT : undefined;
	if (parts.some(part => part.diagrams)) {
		styles.push(readMedia(context, 'mermaid.css'));
		scripts = [scripts, mermaidPageScripts(context, markdownSize(config), colors.mermaid)].filter(Boolean).join('\n');
	}
	scripts = addMath(context, body, styles, scripts);
	if (together) {
		styles.push(readMedia(context, 'files.css'));
		scripts = [scripts, FILES_SCRIPT].filter(Boolean).join('\n');
	}

	const title = folder ?? togetherTitle(parts);
	const html = buildDocument({
		title,
		baseHref: parts[0].baseHref,
		styles,
		heading: together ? undefined : parts[0].heading,
		body,
		scripts,
		autoPrint: config.get<boolean>('autoPrint', false),
	});
	await openForPrinting(html, title, config.get<string>('browserPath', ''));
}

function markdownSize(config: vscode.WorkspaceConfiguration): number {
	return config.get<number>('markdownFontSize', 11);
}

/** The sizes of Markdown, and of a notebook: code runs two points under the text, as in the stylesheet's own defaults. */
function markdownSizes(config: vscode.WorkspaceConfiguration): Record<string, string> {
	const size = markdownSize(config);
	return { [TEXT_SIZE]: `${size}pt`, '--md-size-code': `${size - 2}pt` };
}

async function documentPart(
	context: vscode.ExtensionContext,
	{ doc, range, tabSize }: Target,
	asSource: boolean,
): Promise<PrintPart> {
	const config = vscode.workspace.getConfiguration('basicprint');

	// `asSource` sends Markdown and CSV down the code path instead: the file
	// printed as what it is written in, highlighted and numbered like any other source.
	const isMarkdown = doc.languageId === 'markdown' && !asSource;
	const csvFile = csvKind(doc.uri.path, doc.languageId);
	const csv = asSource ? undefined : csvFile;
	const source = range ? doc.getText(range) : doc.getText();
	const label = doc.isUntitled ? doc.uri.path : pathLabel(doc.uri);
	const part = {
		title: path.basename(doc.uri.path),
		baseHref: baseHrefFor(doc.uri),
		file: label,
		heading: heading(config, label, range && `lines ${range.start.line + 1}–${lastLineOf(range) + 1} of ${printedLineCount(doc)}`),
		variables: { '--md-tab-size': String(tabSize) },
		markdown: isMarkdown,
	};

	if (isMarkdown) {
		// In a remote window the renderer runs on the remote machine, and a document
		// does not travel there: its text does.
		const mermaid = transformMermaid(await renderMarkdown(range || vscode.env.remoteName ? source : doc));
		return {
			...part,
			body: isLocal(doc.uri) ? mermaid.html : await inlineImages(mermaid.html, src => readImage(doc.uri, src)),
			styles: [],
			variables: { ...part.variables, ...markdownSizes(config) },
			diagrams: mermaid.diagrams > 0,
		};
	}
	if (csv) {
		// Separator and header are judged on the whole file, not on a selection
		// that may be a couple of lines; a selection prints under the file's header.
		const all = doc.getText();
		const delimiter = csv.delimiter ?? sniffDelimiter(all);
		const records = parseCsv(all, delimiter);
		const header = hasHeader(records) ? records[0] : undefined;
		const rows = range ? parseCsv(source, delimiter) : records.slice(header ? 1 : 0);
		if (range && header && range.start.line === 0) {
			rows.shift();
		}
		const table = csvTable(header, rows);
		return {
			...part,
			body: table.html,
			styles: [readMedia(context, 'csv.css')],
			// Tables are set as in Markdown, at 0.85 of the text size.
			variables: { ...part.variables, [TEXT_SIZE]: `${markdownSize(config)}pt` },
			landscape: table.landscape,
		};
	}
	const firstLine = range ? range.start.line : 0;
	const lineNumbers = config.get<boolean>('lineNumbers', true);
	let body: string;
	if (csvFile && rainbow(config)) {
		// Columns are counted from the start of the file, so the whole of it is
		// coloured and the selected lines cut out after: a selection starting
		// halfway through a row, or inside a quoted field, still lines up.
		const all = doc.getText();
		const lines = splitHighlightedLines(rainbowCsv(all, csvFile.delimiter ?? sniffDelimiter(all)));
		const last = range ? lastLineOf(range) : lines.length - 1;
		body = codeTable(lines.slice(firstLine, last + 1), firstLine + 1, lineNumbers, tabSize);
	} else {
		body = await renderCode(source, doc.languageId, firstLine + 1, lineNumbers, tabSize);
	}
	return {
		...part,
		body,
		styles: [readMedia(context, 'code.css'), codeLineGap(config)],
		variables: { ...part.variables, '--md-size-code': codeSize(config) },
	};
}

/**
 * A notebook as the notebook editor shows it, unsaved edits included: Markdown
 * cells printed as Markdown, code cells highlighted in a box with their `[n]`,
 * each cell's outputs below it. Without them for `asSource`. Code is numbered
 * as the editor numbers it, by `notebook.lineNumbers`, each cell from 1.
 */
async function notebookPart(context: vscode.ExtensionContext, { notebook, cells }: NotebookTarget, asSource: boolean): Promise<PrintPart> {
	const config = vscode.workspace.getConfiguration('basicprint');
	const label = notebook.isUntitled ? notebook.uri.path : pathLabel(notebook.uri);
	const code = notebook.getCells().find(cell => cell.kind === vscode.NotebookCellKind.Code);
	const tabSize = configuredTabSize({ uri: notebook.uri, languageId: code?.document.languageId ?? 'markdown' });
	const lineNumbers = vscode.workspace.getConfiguration('notebook', notebook.uri).get<string>('lineNumbers', 'off') === 'on';

	const chosen = cells ? cells.map(i => notebook.cellAt(i)) : notebook.getCells();
	const data: NotebookCell[] = chosen.map(cell => ({
		kind: cell.kind === vscode.NotebookCellKind.Markup ? 'markup' : 'code',
		source: cell.document.getText(),
		language: cell.document.languageId,
		executionOrder: cell.executionSummary?.executionOrder,
		// The ipynb extension keeps Jupyter's own output metadata one level down.
		outputs: cell.outputs.map(output => ({
			items: output.items.map(({ mime, data }) => ({ mime, data })),
			metadata: output.metadata?.metadata ?? output.metadata,
		})),
		attachments: cell.metadata?.attachments ?? cell.metadata?.custom?.attachments,
	}));
	const page = await notebookHtml(data, !asSource, {
		markdown: text => renderMarkdown(text),
		code: (text, language) => highlightLines(text, language),
		codeBlock: lines => codeTable(lines, 1, lineNumbers, tabSize),
	});
	return {
		title: path.basename(notebook.uri.path),
		baseHref: baseHrefFor(notebook.uri),
		file: label,
		heading: heading(config, label, [asSource ? 'without outputs' : '', cells ? `${cells.length} of ${notebook.cellCount} cells` : '']
			.filter(Boolean).join('  ·  ') || undefined),
		body: isLocal(notebook.uri) ? page.html : await inlineImages(page.html, src => readImage(notebook.uri, src)),
		styles: [readMedia(context, 'code.css'), readMedia(context, 'notebook.css'), codeLineGap(config)],
		variables: { '--md-tab-size': String(tabSize), ...markdownSizes(config) },
		markdown: true,
		diagrams: page.diagrams > 0,
	};
}

/**
 * A page with formulas gets KaTeX's stylesheet, linked from VS Code's own
 * markdown-math as Mermaid is from this extension, and the script fitting wide
 * ones to the page. The local copy is the one: in a remote window this
 * extension runs here, and the server is the same VS Code version.
 */
function addMath(context: vscode.ExtensionContext, body: string, styles: string[], scripts: string | undefined): string | undefined {
	if (!hasMath(body)) {
		return scripts;
	}
	const css = katexCssUrl();
	styles.push(...mathStyles(css, readMedia(context, 'katex.css')));
	return css ? [scripts, FIT_SCRIPT].filter(Boolean).join('\n') : scripts;
}

function katexCssUrl(): string | undefined {
	const folder = path.join(vscode.env.appRoot, 'extensions', 'markdown-math');
	try {
		const stylesheet = katexStylesheet(JSON.parse(fs.readFileSync(path.join(folder, 'package.json'), 'utf8')));
		const file = stylesheet && path.join(folder, stylesheet);
		return file && fs.existsSync(file) ? urlOf(vscode.Uri.file(file)) : undefined;
	} catch {
		return undefined;
	}
}

/** Mermaid is 5 MB: linked from the extension, not copied into every printout. */
function mermaidPageScripts(context: vscode.ExtensionContext, textSize: number, colors?: Record<string, string> | 'monochrome'): string {
	return mermaidScripts(urlOf(vscode.Uri.file(path.join(context.extensionPath, 'media', 'mermaid.min.js'))),
		textSize * 0.85, colors);
}

/**
 * A diff, inline: the changes with the lines around them, the old lines red
 * and the new green, the words that changed in them darker, numbered on both
 * sides as VS Code's inline view numbers them. It honours the diff editor's own
 * settings, so it leaves out what the screen leaves out. Markdown and CSV
 * print as source: a diff is a diff of the text. The multi-file diff editor's
 * files print one after the other, under the tab's label.
 */
async function printDiff(context: vscode.ExtensionContext, { files, label, multi }: DiffTarget): Promise<void> {
	const config = vscode.workspace.getConfiguration('basicprint');
	// The focused side's editor knows the tab size; in the multi-file editor it is just one of many files.
	const editor = multi ? undefined : vscode.window.activeTextEditor;
	const sections: DiffSection[] = [];
	for (const file of files) {
		sections.push(await diffSection(config, file, editor));
	}
	if (sections.length === 0) {
		// Without a file that has both versions there is no `git:` URI to ask Git from.
		vscode.window.showWarningMessage('This diff cannot be printed: its files are all added or deleted, '
			+ 'and VS Code does not say which they are. Open one to print it.');
		return;
	}
	const colors = printColors(context, config);
	// Each section sets its own tab size.
	const { file, comparedWith } = sections[0];
	const footerFile = multi ? label : comparedWith ? bothFiles(comparedWith, file) : file;
	const styles = [...await pageStyles(context, config, colors.css, false, [{ file: footerFile }]),
		readMedia(context, 'code.css'), `:root { --md-size-code: ${codeSize(config)}; }`, codeLineGap(config), readMedia(context, 'diff.css')];

	let title: string;
	let top: string | undefined;
	let body: string;
	if (multi) {
		title = label;
		top = label;
		body = sections.map(section => `<h2 class="basicprint-diff-file">${escapeHtml(section.file)}`
			+ `${section.status ? ` <span>${section.status}</span>` : ''}</h2>\n${section.html}`).join('\n');
	} else if (comparedWith) {
		// The label names both files, `a.md ↔ b.md`, without their folders.
		title = `${path.basename(comparedWith)} ↔ ${path.basename(file)}`;
		top = `changes ${config.get<boolean>('filePathHeading', false) ? `${comparedWith} ↔ ${file}` : label}`;
		body = sections[0].html;
	} else {
		// The tab's label is the file name and what is compared, `extension.ts (Working Tree)`.
		const [section] = sections;
		title = path.basename(section.uri.path);
		const versions = label.startsWith(title) ? label.slice(title.length).trim() : label;
		top = heading(config, section.file, `changes${versions ? ` ${versions}` : ''}`);
		body = section.html;
	}
	const folder = vscode.workspace.workspaceFolders?.[0]?.uri;
	const html = buildDocument({
		title,
		baseHref: folder ? `${urlOf(folder)}/` : 'file:///',
		styles,
		heading: top,
		body,
		autoPrint: config.get<boolean>('autoPrint', false),
	});
	await openForPrinting(html, multi ? 'changes' : title, config.get<string>('browserPath', ''));
}

async function diffSection(
	config: vscode.WorkspaceConfiguration,
	{ original, modified }: DiffFile,
	editor: vscode.TextEditor | undefined,
): Promise<DiffSection> {
	const uri = (modified ?? original)!;
	const file = fileLabel(uri);
	const comparedWith = original && modified && otherFile(original, modified) ? fileLabel(original) : undefined;
	const status = !original ? 'added' : !modified ? 'deleted' : undefined;
	let oldDoc: vscode.TextDocument | undefined;
	let newDoc: vscode.TextDocument | undefined;
	try {
		[oldDoc, newDoc] = await Promise.all([original, modified].map(u => u && vscode.workspace.openTextDocument(u)));
	} catch (error) {
		// An image, a PDF: VS Code will not open a binary file as text.
		const reason = error instanceof Error ? error.message : String(error);
		return { uri, file, comparedWith, status, tabSize: 4, html: `<p class="basicprint-diff-note">Not shown: ${escapeHtml(reason)}</p>` };
	}
	const doc = (newDoc ?? oldDoc)!;
	const tabSize = editor ? tabSizeOf(editor) : configuredTabSize(doc);

	const settings = vscode.workspace.getConfiguration('diffEditor', uri);
	const options = {
		ignoreTrimWhitespace: settings.get<boolean>('ignoreTrimWhitespace', true),
		context: settings.get<number>('hideUnchangedRegions.contextLineCount', 3),
		minimumHidden: settings.get<number>('hideUnchangedRegions.minimumLineCount', 3),
	};
	const oldText = oldDoc?.getText() ?? '';
	const newText = newDoc?.getText() ?? '';
	const oldLines = textLines(oldText);
	const newLines = textLines(newText);
	const rows = diffRows(oldLines, newLines, options);

	let html: string;
	if (rows.every(row => row.kind === 'equal')) {
		html = `<p class="basicprint-diff-note">No changes${options.ignoreTrimWhitespace && oldText !== newText ? ', blanks at the ends of lines aside' : ''}.</p>`;
	} else {
		// Each version is highlighted whole, so a comment or string running
		// across lines keeps its colour, and the lines are taken from there.
		const csvFile = csvKind(doc.uri.path, doc.languageId);
		const highlight = async (text: string, lines: string[]) => {
			if (lines.length === 0) {
				return [];
			}
			const highlighted = csvFile && rainbow(config)
				? splitHighlightedLines(rainbowCsv(text, csvFile.delimiter ?? sniffDelimiter(text)))
				: await highlightLines(text, doc.languageId);
			// The highlighter drops a last empty line; anything else amiss, and the lines go plain.
			return highlighted.length > lines.length ? lines.map(escapeHtml)
				: [...highlighted, ...new Array<string>(lines.length - highlighted.length).fill('')];
		};
		const [oldHtml, newHtml] = await Promise.all([highlight(oldText, oldLines), highlight(newText, newLines)]);
		html = diffTable(rows, oldHtml, newHtml, config.get<boolean>('lineNumbers', true), tabSize);
	}
	// Files in one printout may be indented differently.
	return { uri, file, comparedWith, status, tabSize, html: `<div style="--md-tab-size: ${tabSize}">${html}</div>` };
}

/** The lines of a text, without the empty one a final line break would add. */
function textLines(text: string): string[] {
	return text === '' ? [] : text.replace(/\r?\n$/, '').split(/\r?\n/);
}

/** The footer, the stylesheet and the colours: what every printout has. `pages`: each file, and the name of its pages if there are several. */
async function pageStyles(
	context: vscode.ExtensionContext,
	config: vscode.WorkspaceConfiguration,
	colorsCss: string,
	isMarkdown: boolean,
	pages: { file: string; name?: string }[],
): Promise<string[]> {
	// The footer first, so that a custom stylesheet can restyle it.
	const footer = config.get<string>('footer', 'full');
	const styles: string[] = [];
	if (footer !== 'none') {
		const date = footer === 'full' ? await printDate() : '';
		styles.push(readMedia(context, 'footer.css'), pages.map(page => footerCss(footer, page.file, date, page.name)).join('\n'));
	}
	styles.push(readStylesheet(context, config, isMarkdown), colorsCss);
	return styles;
}

function codeSize(config: vscode.WorkspaceConfiguration): string {
	return `${config.get<number>('fontSize', 9)}pt`;
}

/**
 * Room to write below each line of printed code, by `basicprint.lineSpacing`:
 * one empty line's height with `double`, two with `triple`, the code's line
 * height being 1.45. A line that wraps keeps its rows together.
 */
function codeLineGap(config: vscode.WorkspaceConfiguration): string {
	const lines = { double: 1, triple: 2 }[config.get<string>('lineSpacing', 'normal')];
	return lines ? `:root { --md-code-line-gap: ${lines * 1.45}em; }` : '';
}

/** The selection when it spans several lines, or, with `selectionOnly`, whatever it spans; else the whole document. */
function targetOfEditor(editor: vscode.TextEditor, selectionOnly: boolean): Target {
	const selection = editor.selection;
	const wanted = selectionOnly || (!selection.isEmpty && !selection.isSingleLine);
	return {
		doc: editor.document,
		range: wanted && !selection.isEmpty ? selection : undefined,
		tabSize: tabSizeOf(editor),
	};
}

/** Whether the active tab prints by selection: not a preview, a picture, a PDF, nor a diff, which prints whole. */
function selectionKnown(): boolean {
	const input = vscode.window.tabGroups.activeTabGroup.activeTab?.input;
	return !(input instanceof vscode.TabInputCustom || input instanceof vscode.TabInputWebview
		|| input instanceof vscode.TabInputTextDiff || isMultiDiff(input) || activeImage() || activePdf());
}

/**
 * A Markdown preview is not a text editor, so there is no active one to print
 * while it has focus. It comes in two shapes, and they have to be told apart.
 * Whole either way: what is selected in a preview VS Code tells no extension.
 */
async function targetOfActiveMarkdownPreview(): Promise<Target | undefined> {
	const input = vscode.window.tabGroups.activeTabGroup.activeTab?.input;
	// Reopening a .md with the "Markdown Preview" editor keeps the file's own URI
	// on the tab, so the document can be read without touching the layout.
	if (input instanceof vscode.TabInputCustom && /markdown/i.test(input.viewType)) {
		const doc = await vscode.workspace.openTextDocument(input.uri);
		return { doc, tabSize: configuredTabSize(doc) };
	}
	// A preview opened from the command is a webview panel instead, and a webview
	// tab carries no URI. The built-in `markdown.showSource` is then the only
	// handle on the file behind it: it opens that file, making it the active
	// editor. Webview panels are reported as `mainThreadWebview-<viewType>`, and a
	// preview need not be the built-in one, so match the family, not one name.
	if (input instanceof vscode.TabInputWebview && /markdown/i.test(input.viewType)) {
		await vscode.commands.executeCommand('markdown.showSource');
		// The command resolves as the editor opens; the active-editor state can lag a tick behind.
		for (let i = 0; i < 20 && !vscode.window.activeTextEditor; i++) {
			await new Promise(resolve => setTimeout(resolve, 25));
		}
		const editor = vscode.window.activeTextEditor;
		// Not what may be selected in that editor, out of sight until now.
		return editor && { doc: editor.document, tabSize: tabSizeOf(editor) };
	}
	return undefined;
}

/**
 * The PDF on disk behind the active tab: VS Code's own preview, since 1.149,
 * another extension's, or the notice that the file is binary. All of them keep
 * the file's URI on the tab. Of two versions side by side, the newer one.
 */
function activePdf(): vscode.Uri | undefined {
	const input = vscode.window.tabGroups.activeTabGroup.activeTab?.input;
	const uri = input instanceof vscode.TabInputCustom || input instanceof vscode.TabInputText ? input.uri
		: input instanceof vscode.TabInputTextDiff ? input.modified : undefined;
	return uri && uri.scheme !== 'untitled' && /\.pdf$/i.test(uri.path) ? uri : undefined;
}

/**
 * The line at the top of the page: the file's path, and what of the file is
 * printed when it is not the whole of it as it stands: the part a selection is,
 * the versions a diff compares, a notebook without its outputs. With
 * `basicprint.filePathHeading` off, only the latter, so that the page is not
 * taken for the whole file.
 */
function heading(config: vscode.WorkspaceConfiguration, file: string, part: string | undefined): string | undefined {
	if (config.get<boolean>('filePathHeading', false)) {
		return part ? `${file}  ·  ${part}` : file;
	}
	return part;
}

/** The lines a whole file prints: the empty one after a final line break is not one. */
function printedLineCount(doc: vscode.TextDocument): number {
	return doc.lineCount > 1 && doc.lineAt(doc.lineCount - 1).text === '' ? doc.lineCount - 1 : doc.lineCount;
}

/**
 * The last line a selection prints: not the one it ends at the start of, as a
 * selection made with Shift+Down does, whose text stops at the line break before.
 */
function lastLineOf(range: vscode.Range): number {
	return range.end.character === 0 && range.end.line > range.start.line ? range.end.line - 1 : range.end.line;
}

/**
 * The picture in VS Code's image preview, the active tab. Not an SVG open as
 * text: that prints as the source it is.
 */
function activeImage(): vscode.Uri | undefined {
	const input = vscode.window.tabGroups.activeTabGroup.activeTab?.input;
	// The image preview became part of VS Code itself in 1.151, its tab no
	// longer a custom editor's: its input is read for a uri, whatever its class.
	const uri = input instanceof vscode.TabInputText ? undefined : (input as { uri?: unknown } | undefined)?.uri;
	return uri instanceof vscode.Uri && imageType(uri.path) ? uri : undefined;
}

/**
 * A picture, on a page of its own, as from any other printout: heading,
 * footer, the browser of the rest. Read through VS Code and written into the
 * page, wherever it is: from a remote machine the browser cannot reach it,
 * and from a folder macOS guards, the Desktop or Downloads, the browser would
 * have to ask for access first (Edge 159 did, on macOS 27.2).
 */
async function imagePart(context: vscode.ExtensionContext, uri: vscode.Uri): Promise<PrintPart> {
	const config = vscode.workspace.getConfiguration('basicprint');
	const name = path.basename(uri.path);
	const label = pathLabel(uri);
	const src = dataUrl(imageType(uri.path) ?? 'image/png', await vscode.workspace.fs.readFile(uri));
	return {
		title: name,
		baseHref: baseHrefFor(uri),
		file: label,
		heading: heading(config, label, undefined),
		body: imageBody(src, name),
		styles: [readMedia(context, 'image.css')],
		variables: {},
		markdown: false,
		picture: true,
	};
}

/**
 * The notebook in the active tab. Inside a cell the active text editor is that
 * cell's, and would print it alone. Several cells selected print by
 * themselves, as several lines do in a text editor; with `selectionOnly`, even
 * one does. `cellMenu`: the menu of a cell offers that for several cells only,
 * so when the right click has just left one of them selected, all of them print.
 */
async function activeNotebook(selectionOnly: boolean, cellMenu: boolean): Promise<NotebookTarget | undefined> {
	const input = vscode.window.tabGroups.activeTabGroup.activeTab?.input;
	if (!(input instanceof vscode.TabInputNotebook)) {
		return undefined;
	}
	const editor = vscode.window.activeNotebookEditor;
	if (!editor || editor.notebook.uri.toString() !== input.uri.toString()) {
		return { notebook: await vscode.workspace.openNotebookDocument(input.uri) };
	}
	let selected = selectedCells(editor);
	if (cellMenu && selected.length === 1
		&& severalCells?.notebook === editor.notebook && severalCells.cells.includes(selected[0])) {
		selected = severalCells.cells;
	}
	const wanted = selectionOnly ? selected.length > 0 : selected.length > 1;
	return { notebook: editor.notebook, cells: wanted ? selected : undefined };
}

/** The cells selected, by index, in the order of the notebook. */
function selectedCells(editor: vscode.NotebookEditor): number[] {
	return [...new Set(editor.selections.flatMap(range =>
		Array.from({ length: range.end - range.start }, (_, i) => range.start + i)))].sort((a, b) => a - b);
}

async function activeDiff(): Promise<DiffTarget | undefined> {
	const tab = vscode.window.tabGroups.activeTabGroup.activeTab;
	const input = tab?.input;
	if (!tab) {
		return undefined;
	}
	if (input instanceof vscode.TabInputTextDiff) {
		return { files: [{ original: input.original, modified: input.modified }], label: tab.label, multi: false };
	}
	// The multi-file diff editor's input, `TabInputTextMultiDiff`, is a proposed
	// API, but the extension host hands it to every extension all the same: a
	// list of text diffs. Without the files added or deleted, though, which
	// Git is asked for. Verified on VS Code 1.149.
	if (isMultiDiff(input)) {
		const files: DiffFile[] = input.textDiffs
			.map(d => ({ original: d?.original, modified: d?.modified }))
			.filter(d => d.original || d.modified);
		return { files: await completeFromGit(files), label: tab.label, multi: true };
	}
	return undefined;
}

function isMultiDiff(input: unknown): input is { textDiffs: DiffFile[] } {
	return Array.isArray((input as { textDiffs?: unknown } | undefined)?.textDiffs);
}

/**
 * Names the view standing in the way, so that a preview this code does not know
 * how to reach can be identified from the warning alone rather than guessed at.
 */
function activeTabHint(): string {
	const input = vscode.window.tabGroups.activeTabGroup.activeTab?.input;
	const view = input instanceof vscode.TabInputWebview || input instanceof vscode.TabInputCustom
		? input.viewType
		: undefined;
	return view ? ` The active tab is a "${view}" view.` : '';
}

/**
 * A browser renders a tab as eight columns; the editor rarely does. Taken from
 * the editor rather than from the setting, so a file whose indentation was
 * detected rather than configured still prints the way it looks on screen.
 */
function tabSizeOf(editor: vscode.TextEditor): number {
	const size = Number(editor.options.tabSize);
	return Number.isFinite(size) && size > 0 ? Math.round(size) : 4;
}

/**
 * Printing from a preview or the Explorer leaves no editor to ask, so the
 * setting has to do: the language's own, `"[typescript]"`, before the general one.
 */
function configuredTabSize(scope: { uri: vscode.Uri; languageId: string }): number {
	const size = Number(vscode.workspace.getConfiguration('editor', { uri: scope.uri, languageId: scope.languageId }).get('tabSize'));
	return Number.isFinite(size) && size > 0 ? Math.round(size) : 4;
}

/**
 * The file a diff side is a version of. A `git:` URI carries the file's path;
 * the workspace folder gives the rest, `vscode-remote:` in a remote window.
 */
function fileOf(uri: vscode.Uri): vscode.Uri {
	if (uri.scheme !== 'git') {
		return uri;
	}
	const folder = vscode.workspace.workspaceFolders?.[0]?.uri;
	return folder ? folder.with({ path: uri.path, query: '', fragment: '' }) : vscode.Uri.file(uri.path);
}

/** A side of a diff by its file's path, whichever version of it it is. */
function fileLabel(uri: vscode.Uri): string {
	return uri.scheme === 'untitled' ? uri.path : pathLabel(fileOf(uri));
}

/**
 * Whether the sides of a diff are two files, and not two versions of one. An
 * extension's version of a file may have a path of its own: only another name
 * tells then.
 */
function otherFile(original: vscode.Uri, modified: vscode.Uri): boolean {
	const [a, b] = [fileOf(original), fileOf(modified)];
	return a.scheme === b.scheme ? a.path !== b.path : path.basename(a.path) !== path.basename(b.path);
}

/** Whether the browser can read the document's folder: a file on this computer, or none at all. */
function isLocal(uri: vscode.Uri): boolean {
	return uri.scheme === 'file' || uri.scheme === 'untitled';
}

/**
 * A picture of a document on a remote machine, as a `data:` URL: read through
 * VS Code, from the document's folder, or from the root of its machine for a
 * path starting with `/`.
 */
async function readImage(doc: vscode.Uri, src: string): Promise<string | undefined> {
	const [file] = src.split(/[?#]/);
	const type = imageType(file);
	if (!type) {
		return undefined;
	}
	const decoded = decodeURIComponent(file);
	const uri = decoded.startsWith('/') ? doc.with({ path: decoded, query: '', fragment: '' })
		: vscode.Uri.joinPath(doc, '..', decoded);
	return dataUrl(type, await vscode.workspace.fs.readFile(uri));
}

function baseHrefFor(uri: vscode.Uri): string {
	const folder = uri.scheme === 'file'
		? vscode.Uri.file(path.dirname(uri.fsPath))
		: vscode.workspace.workspaceFolders?.[0]?.uri;
	return folder ? `${urlOf(folder)}/` : 'file:///';
}

/** The URL the browser gets: percent-encoded, which folder names with spaces need, and with the drive, on Windows, as it wants it. */
function urlOf(uri: vscode.Uri): string {
	return plainDrive(uri.toString());
}

/** A file's path as printed: from the workspace folder, or the whole of it outside. */
function pathLabel(uri: vscode.Uri): string {
	return capitalDrive(vscode.workspace.asRelativePath(uri, false));
}

function readStylesheet(
	context: vscode.ExtensionContext,
	config: vscode.WorkspaceConfiguration,
	isMarkdown: boolean,
): string {
	const custom = config.get<string>('stylesheetPath', '').trim();
	if (isMarkdown && custom !== '') {
		try {
			return fs.readFileSync(custom, 'utf8');
		} catch {
			vscode.window.showWarningMessage(`Stylesheet not readable: ${custom}. Using the default one.`);
		}
	}
	return readMedia(context, 'print.css');
}

/**
 * Whether CSV source prints with its columns coloured, as Rainbow CSV colours
 * them: by default when that extension is installed, since the editor then
 * shows them so; `on` and `off` whatever is installed.
 */
function rainbow(config: vscode.WorkspaceConfiguration): boolean {
	if (config.get<string>('colors', 'github') === 'monochrome') {
		return false;
	}
	const setting = config.get<string>('csvRainbow', 'auto');
	if (setting === 'on' || setting === 'off') {
		return setting === 'on';
	}
	return vscode.extensions.getExtension('mechatroner.rainbow-csv') !== undefined;
}

/**
 * The colours of code and diagrams: GitHub's for code and Mermaid's own for
 * diagrams, or both from a light colour theme. The theme on screen if it is a
 * light one, else the light one VS Code switches to by day: paper is white,
 * and a dark theme's colours are made for a dark ground. A theme that cannot be
 * found or read prints in the default colours, with a word as to why. A
 * hand-edited value outside the enum is the default.
 */
function printColors(
	context: vscode.ExtensionContext,
	config: vscode.WorkspaceConfiguration,
): { css: string; mermaid?: Record<string, string> | 'monochrome' } {
	const fallback = { css: readMedia(context, 'highlight-github.css') };
	const colors = config.get<string>('colors', 'github');
	if (colors === 'monochrome') {
		return { css: readMedia(context, 'highlight-mono.css'), mermaid: 'monochrome' };
	}
	if (colors !== 'editor') {
		return fallback;
	}
	const workbench = vscode.workspace.getConfiguration('workbench');
	const setting = (key: string) => currentThemeName(workbench.get<string>(key, ''),
		workbench.inspect<string>('preferredLightColorTheme')?.defaultValue ?? '');
	const preferredLight = setting('preferredLightColorTheme');
	// With the scheme following the system, the theme on screen is a preferred
	// one, and `colorTheme` is not in use; without, `colorTheme` is the one shown.
	const kind = vscode.window.activeColorTheme.kind;
	const lightOnScreen = kind === vscode.ColorThemeKind.Light || kind === vscode.ColorThemeKind.HighContrastLight;
	const following = vscode.workspace.getConfiguration('window').get<boolean>('autoDetectColorScheme', false);
	let name = lightOnScreen && !following ? setting('colorTheme') : preferredLight;
	let found = themeFile(name);
	// The setting may lag behind the screen, or name a theme that is gone.
	if (name !== preferredLight && (!found || !found.light)) {
		name = preferredLight;
		found = themeFile(name);
	}
	if (!found) {
		vscode.window.showWarningMessage(`Colour theme "${name}" not found. Printing in GitHub's colours.`);
		return fallback;
	}
	if (!found.light) {
		vscode.window.showWarningMessage(`Colour theme "${name}" is a dark one. Printing in GitHub's colours.`);
		return fallback;
	}
	try {
		const theme = loadTheme(found.file, f => fs.readFileSync(f, 'utf8'));
		return { css: `${highlightCss(theme, name)}\n${diffColorsCss(theme.colors)}`, mermaid: mermaidThemeVariables(theme.colors) };
	} catch (error) {
		vscode.window.showWarningMessage(`Colour theme "${name}" not readable (${error instanceof Error ? error.message : error}). Printing in GitHub's colours.`);
		return fallback;
	}
}

/**
 * The name a built-in theme goes by now, for a setting written under an older
 * one: VS Code renamed its own themes and reads the old names the same way.
 */
function currentThemeName(name: string, defaultName: string): string {
	const renamed: Record<string, string> = {
		'Default Light Modern': 'Light Modern',
		'Default Light+': 'Light+',
		'Default Dark Modern': 'Dark Modern',
		'Default Dark+': 'Dark+',
		'Experimental Light': defaultName,
		'VS Code Light': defaultName,
	};
	return renamed[name] ?? name;
}

/**
 * The file of a colour theme, among every extension's, built-in ones included,
 * and whether it is light: `vs` or `hc-light`. The settings name a theme by
 * its `id`, or by its `label` when it has none.
 */
function themeFile(name: string): { file: string; light: boolean } | undefined {
	for (const extension of vscode.extensions.all) {
		const themes: { id?: string; label?: string; path?: string; uiTheme?: string }[] =
			extension.packageJSON?.contributes?.themes ?? [];
		const theme = themes.find(t => (t.id ?? t.label) === name || t.label === name);
		if (theme?.path) {
			return {
				file: path.join(extension.extensionPath, theme.path),
				light: theme.uiTheme === 'vs' || theme.uiTheme === 'hc-light',
			};
		}
	}
	return undefined;
}

function readMedia(context: vscode.ExtensionContext, name: string): string {
	return fs.readFileSync(path.join(context.extensionPath, 'media', name), 'utf8');
}

export function deactivate() { }
