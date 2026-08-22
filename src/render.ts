import * as vscode from 'vscode';
import { transformAlerts } from './alerts';
import { extractCodeInner, fenceFor, indentWidth, splitHighlightedLines } from './lines';

/** languageId values the highlighter knows under another name. */
const INFO_STRINGS: Record<string, string> = {
	shellscript: 'bash',
	typescriptreact: 'tsx',
	javascriptreact: 'jsx',
	jsonc: 'json',
	dockerfile: 'docker',
	plaintext: '',
};

// Contributed by the built-in markdown-language-features extension, not part of
// the stable API: it can change between VS Code releases. Verified on 1.134.
const RENDER_COMMAND = 'markdown.api.render';

async function render(input: vscode.TextDocument | string): Promise<string> {
	const markdown = vscode.extensions.getExtension('vscode.markdown-language-features');
	if (!markdown) {
		throw new Error('The built-in Markdown extension is not available.');
	}
	if (!markdown.isActive) {
		await markdown.activate();
	}
	const html = await vscode.commands.executeCommand<string>(RENDER_COMMAND, input);
	if (typeof html !== 'string') {
		throw new Error(`${RENDER_COMMAND} did not return HTML.`);
	}
	return html;
}

export async function renderMarkdown(input: vscode.TextDocument | string): Promise<string> {
	return transformAlerts(await render(input));
}

export async function renderCode(
	source: string,
	languageId: string,
	firstLine: number,
	lineNumbers: boolean,
	tabSize: number,
): Promise<string> {
	const info = INFO_STRINGS[languageId] ?? languageId;
	const text = source.replace(/\r?\n$/, '');
	const fence = fenceFor(text);
	const html = await render(`${fence}${info}\n${text}\n${fence}`);
	const lines = splitHighlightedLines(extractCodeInner(html));

	if (!lineNumbers) {
		return `<pre class="basicprint-plain"><code>${lines.join('\n')}</code></pre>`;
	}
	// A table, not CSS counters: it keeps the number level with the first visual
	// row of a wrapped line, and rows break cleanly across pages.
	const rows = lines.map((line, i) => {
		// Carries the line's own indent, so that when it wraps the continuation
		// lands under the code rather than back at the margin.
		const indent = indentWidth(line, tabSize);
		const style = indent > 0 ? ` style="--wrap-indent: ${indent}ch"` : '';
		return `<tr><td class="ln">${firstLine + i}</td>`
			+ `<td class="code"${style}>${line === '' ? '&#8203;' : line}</td></tr>`;
	});
	return `<table class="basicprint-code"><tbody>\n${rows.join('\n')}\n</tbody></table>`;
}
