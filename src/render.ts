import * as vscode from 'vscode';
import { transformAlerts } from './alerts';
import { escapeHtml } from './html';
import { extractCodeInner, fenceFor, indentWidth, splitHighlightedLines } from './lines';
import { refineMarkdownSource } from './markdownSource';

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

/**
 * Code highlighted in a language, as the inner HTML of its `<code>`. A fence
 * some plugin claims, as the Mermaid one claims ```` ```mermaid ````, comes back
 * as something other than code, and the text is then printed as it is.
 */
async function highlight(text: string, info: string): Promise<string> {
	const fence = fenceFor(text);
	const rendered = await render(`${fence}${info}\n${text}\n${fence}`);
	return rendered.includes('<code') ? extractCodeInner(rendered) : escapeHtml(text);
}

export async function renderCode(
	source: string,
	languageId: string,
	firstLine: number,
	lineNumbers: boolean,
	tabSize: number,
): Promise<string> {
	return codeTable(await highlightLines(source, languageId), firstLine, lineNumbers, tabSize);
}

/** Source highlighted in its language, one HTML string per line. */
export async function highlightLines(source: string, languageId: string): Promise<string[]> {
	const text = source.replace(/\r?\n$/, '');
	let html = await highlight(text, INFO_STRINGS[languageId] ?? languageId);
	// Markdown source carries code of its own, which highlight.js lumps together.
	if (languageId === 'markdown') {
		html = await refineMarkdownSource(html, highlight);
	}
	return splitHighlightedLines(html);
}

/** Lines of highlighted code, numbered from `firstLine` or not numbered at all. */
export function codeTable(lines: string[], firstLine: number, lineNumbers: boolean, tabSize: number): string {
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
