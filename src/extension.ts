import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';
import { buildDocument } from './html';
import { cleanOldTempFiles, openForPrinting } from './open';
import { renderCode, renderMarkdown } from './render';

export function activate(context: vscode.ExtensionContext) {
	void cleanOldTempFiles();

	const print = (useSelection: boolean) => async () => {
		const editor = vscode.window.activeTextEditor;
		if (!editor) {
			vscode.window.showWarningMessage('Nessun editor attivo da stampare.');
			return;
		}
		try {
			await printDocument(context, editor, useSelection);
		} catch (error) {
			vscode.window.showErrorMessage(`Stampa non riuscita: ${error instanceof Error ? error.message : error}`);
		}
	};

	context.subscriptions.push(
		vscode.commands.registerCommand('basicprint.print', print(false)),
		vscode.commands.registerCommand('basicprint.printSelection', print(true)),
	);
}

async function printDocument(
	context: vscode.ExtensionContext,
	editor: vscode.TextEditor,
	useSelection: boolean,
): Promise<void> {
	const config = vscode.workspace.getConfiguration('basicprint');
	const doc = editor.document;
	const selection = editor.selection;
	const wanted = useSelection || (!selection.isEmpty && !selection.isSingleLine);
	const range = wanted && !selection.isEmpty ? selection : undefined;

	const isMarkdown = doc.languageId === 'markdown';
	const source = range ? doc.getText(range) : doc.getText();
	// Markdown needs the highlighting theme too: its fenced blocks come back
	// from the renderer already carrying hljs spans.
	const styles = [readStylesheet(context, config, isMarkdown), readMedia(context, 'highlight.css'),
		`:root { --md-tab-size: ${tabSizeOf(editor)}; }`];
	let body: string;

	if (isMarkdown) {
		body = await renderMarkdown(range ? source : doc);
	} else {
		const fontSize = config.get<number>('fontSize', 9);
		styles.push(readMedia(context, 'code.css'), `:root { --md-size-code: ${fontSize}pt; }`);
		body = await renderCode(source, doc.languageId,
			(range ? range.start.line : 0) + 1, config.get<boolean>('lineNumbers', true),
			tabSizeOf(editor));
	}

	const label = doc.isUntitled ? doc.uri.path : vscode.workspace.asRelativePath(doc.uri, false);
	const html = buildDocument({
		title: path.basename(doc.uri.path),
		baseHref: baseHrefFor(doc),
		styles,
		heading: config.get<boolean>('filePathHeading', true)
			? label + (range ? `  ·  righe ${range.start.line + 1}–${range.end.line + 1}` : '')
			: undefined,
		body,
		autoPrint: config.get<boolean>('autoPrint', false),
	});
	await openForPrinting(html, path.basename(doc.uri.path), config.get<string>('browserPath', ''));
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
			vscode.window.showWarningMessage(`Foglio di stile non leggibile: ${custom}. Uso quello predefinito.`);
		}
	}
	return readMedia(context, 'print.css');
}

function readMedia(context: vscode.ExtensionContext, name: string): string {
	return fs.readFileSync(path.join(context.extensionPath, 'media', name), 'utf8');
}

export function deactivate() { }
