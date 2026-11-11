import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';
import { csvKind, csvTable, hasHeader, parseCsv, sniffDelimiter } from './csv';
import { rainbowCsv } from './csvSource';
import { buildDocument } from './html';
import { mermaidScripts, transformMermaid } from './mermaid';
import { cleanOldTempFiles, openForPrinting } from './open';
import { codeTable, renderCode, renderMarkdown } from './render';
import { splitHighlightedLines } from './lines';
import { highlightCss, loadTheme, mermaidThemeVariables } from './theme';

/** What is to be printed: a document, and optionally one range of it. */
interface Target {
	doc: vscode.TextDocument;
	range?: vscode.Range;
	tabSize: number;
}

export function activate(context: vscode.ExtensionContext) {
	void cleanOldTempFiles();

	const print = (useSelection: boolean, asSource = false) => async () => {
		const editor = vscode.window.activeTextEditor;
		const target = editor ? targetOfEditor(editor, useSelection) : await targetOfActiveMarkdownPreview();
		if (!target) {
			vscode.window.showWarningMessage(`No active editor to print.${activeTabHint()}`);
			return;
		}
		try {
			await printDocument(context, target, asSource);
		} catch (error) {
			vscode.window.showErrorMessage(`Printing failed: ${error instanceof Error ? error.message : error}`);
		}
	};

	context.subscriptions.push(
		vscode.commands.registerCommand('basicprint.print', print(false)),
		vscode.commands.registerCommand('basicprint.printSelection', print(true)),
		vscode.commands.registerCommand('basicprint.printSource', print(false, true)),
	);
}

async function printDocument(
	context: vscode.ExtensionContext,
	{ doc, range, tabSize }: Target,
	asSource: boolean,
): Promise<void> {
	const config = vscode.workspace.getConfiguration('basicprint');

	// `asSource` sends Markdown and CSV down the code path instead: the file
	// printed as what it is written in, highlighted and numbered like any other source.
	const isMarkdown = doc.languageId === 'markdown' && !asSource;
	const csvFile = csvKind(doc.uri.path, doc.languageId);
	const csv = asSource ? undefined : csvFile;
	const source = range ? doc.getText(range) : doc.getText();
	// Markdown needs the highlighting colours too: its fenced blocks come back
	// from the renderer already carrying hljs spans.
	const colors = printColors(context, config);
	const styles = [readStylesheet(context, config, isMarkdown), colors.css,
		`:root { --md-tab-size: ${tabSize}; }`];
	// The footer is a margin box in print.css; a later @page rule empties it.
	if (!config.get<boolean>('pageNumbers', true)) {
		styles.push('@page { @bottom-center { content: none; } }');
	}
	let body: string;
	let scripts: string | undefined;

	if (isMarkdown) {
		// Code runs two points under the text, as in the stylesheet's own defaults.
		const textSize = config.get<number>('markdownFontSize', 11);
		styles.push(`:root { --md-size-base: ${textSize}pt; --md-size-code: ${textSize - 2}pt; }`);
		const mermaid = transformMermaid(await renderMarkdown(range ? source : doc));
		body = mermaid.html;
		// Mermaid is 5 MB: linked from the extension, not copied into every printout.
		if (mermaid.diagrams > 0) {
			styles.push(readMedia(context, 'mermaid.css'));
			scripts = mermaidScripts(vscode.Uri.file(path.join(context.extensionPath, 'media', 'mermaid.min.js')).toString(),
				textSize * 0.85, colors.mermaid);
		}
	} else if (csv) {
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
		// Tables are set as in Markdown, at 0.85 of the text size.
		styles.push(readMedia(context, 'csv.css'),
			`:root { --md-size-base: ${config.get<number>('markdownFontSize', 11)}pt; }`);
		// A page size in the CSS takes the orientation away from the print
		// dialog, so a table too wide for portrait has to ask for landscape here.
		if (table.landscape) {
			styles.push('@page { size: A4 landscape; }');
		}
		body = table.html;
	} else {
		const fontSize = config.get<number>('fontSize', 9);
		styles.push(readMedia(context, 'code.css'), `:root { --md-size-code: ${fontSize}pt; }`);
		const firstLine = range ? range.start.line : 0;
		const lineNumbers = config.get<boolean>('lineNumbers', true);
		if (csvFile && rainbow(config)) {
			// Columns are counted from the start of the file, so the whole of it is
			// coloured and the selected lines cut out after: a selection starting
			// halfway through a row, or inside a quoted field, still lines up.
			const all = doc.getText();
			const lines = splitHighlightedLines(rainbowCsv(all, csvFile.delimiter ?? sniffDelimiter(all)));
			const last = range && !(range.end.character === 0 && range.end.line > range.start.line)
				? range.end.line : (range ? range.end.line - 1 : lines.length - 1);
			body = codeTable(lines.slice(firstLine, last + 1), firstLine + 1, lineNumbers, tabSize);
		} else {
			body = await renderCode(source, doc.languageId, firstLine + 1, lineNumbers, tabSize);
		}
	}

	const label = doc.isUntitled ? doc.uri.path : vscode.workspace.asRelativePath(doc.uri, false);
	const html = buildDocument({
		title: path.basename(doc.uri.path),
		baseHref: baseHrefFor(doc),
		styles,
		heading: config.get<boolean>('filePathHeading', true)
			? label + (range ? `  ·  lines ${range.start.line + 1}–${range.end.line + 1}` : '')
			: undefined,
		body,
		scripts,
		autoPrint: config.get<boolean>('autoPrint', false),
	});
	await openForPrinting(html, path.basename(doc.uri.path), config.get<string>('browserPath', ''));
}

function targetOfEditor(editor: vscode.TextEditor, useSelection: boolean): Target {
	const selection = editor.selection;
	const wanted = useSelection || (!selection.isEmpty && !selection.isSingleLine);
	return {
		doc: editor.document,
		range: wanted && !selection.isEmpty ? selection : undefined,
		tabSize: tabSizeOf(editor),
	};
}

/**
 * A Markdown preview is not a text editor, so there is no active one to print
 * while it has focus. It comes in two shapes, and they have to be told apart.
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
		return editor ? targetOfEditor(editor, false) : undefined;
	}
	return undefined;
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

/** Printing from a preview leaves no editor to ask, so the setting has to do. */
function configuredTabSize(doc: vscode.TextDocument): number {
	const size = Number(vscode.workspace.getConfiguration('editor', doc.uri).get('tabSize'));
	return Number.isFinite(size) && size > 0 ? Math.round(size) : 4;
}

function baseHrefFor(doc: vscode.TextDocument): string {
	const folder = doc.uri.scheme === 'file'
		? vscode.Uri.file(path.dirname(doc.uri.fsPath))
		: vscode.workspace.workspaceFolders?.[0]?.uri;
	// Uri.toString() percent-encodes the path, which folder names with spaces need.
	return folder ? `${folder.toString()}/` : 'file:///';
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
): { css: string; mermaid?: Record<string, string> } {
	const fallback = { css: readMedia(context, 'highlight-github.css') };
	if (config.get<string>('colors', 'github') !== 'editor') {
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
		return { css: highlightCss(theme, name), mermaid: mermaidThemeVariables(theme.colors) };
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
