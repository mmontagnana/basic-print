import * as vscode from 'vscode';
import { transformAlerts } from './alerts';
import { escapeHtml } from './html';
import { extractCodeInner, fenceFor, indentWidth, splitHighlightedLines } from './lines';
import { highlightMarkdownSource } from './markdownSource';
import { transformTaskLists } from './taskLists';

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

// The command activates the extension, wherever it runs: on the remote machine,
// in a remote window, where this extension cannot see it.
async function render(input: vscode.TextDocument | string): Promise<string> {
	const html = await vscode.commands.executeCommand<string>(RENDER_COMMAND, input);
	if (typeof html !== 'string') {
		throw new Error(`${RENDER_COMMAND} did not return HTML.`);
	}
	return html;
}

export async function renderMarkdown(input: vscode.TextDocument | string): Promise<string> {
	return transformTaskLists(transformAlerts(await render(input)));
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
	// Windows' line ends made plain: the colours of formulas in Markdown look for `\n`.
	const text = source.replace(/\r\n/g, '\n').replace(/\n$/, '');
	// Markdown source carries code and formulas of its own, which highlight.js
	// does not tell apart.
	const html = languageId === 'markdown'
		? await highlightMarkdownSource(text, highlight)
		: await highlight(text, INFO_STRINGS[languageId] ?? languageId);
	// Ended with a line break, which the splitter drops: without one it would
	// drop the source's own last line when that is empty.
	return splitHighlightedLines(`${html}\n`);
}

/** Lines of highlighted code, numbered from `firstLine` or not numbered at all. */
export function codeTable(lines: string[], firstLine: number, lineNumbers: boolean, tabSize: number): string {
	if (!lineNumbers) {
		// Blocks, not text joined by newlines: a newline between two blocks
		// would print as a line of its own.
		// A line with no text, bare or a comment's empty span, keeps its height.
		const blocks = lines.map(line => `<span class="line">${line}${line.replace(/<[^>]*>/g, '') === '' ? '&#8203;' : ''}</span>`);
		return `<pre class="basicprint-plain"><code>${blocks.join('')}</code></pre>`;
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
