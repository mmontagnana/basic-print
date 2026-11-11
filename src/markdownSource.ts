// highlight.js marks three different things in Markdown with the same
// `hljs-code` span: code in backticks, an indented block, and a fenced block,
// fences and all. The editor's grammar tells them apart, and so must a printed
// Markdown source that is to look like it.
const CODE_SPAN = /<span class="hljs-code">([^<]*)<\/span>/g;

/**
 * Rewrites the `hljs-code` spans of highlighted Markdown source. Code in
 * backticks keeps its span. An indented block loses it: highlight.js takes the
 * continuation of a list item for one, down to the next blank line, where the
 * editor sees text. A fenced block has its body highlighted in the language
 * its info string names, by `highlight`, as the editor embeds that language,
 * and its fences marked `basicprint-fence`; with no language, the body is text.
 */
export async function refineMarkdownSource(
	html: string,
	highlight: (code: string, language: string) => Promise<string>,
): Promise<string> {
	const pieces: (string | Promise<string>)[] = [];
	let last = 0;
	for (const match of html.matchAll(CODE_SPAN)) {
		pieces.push(html.slice(last, match.index));
		last = match.index + match[0].length;
		const content = match[1];
		if (/^( {4}|\t)/.test(content)) {
			pieces.push(content);
		} else if (content.includes('\n')) {
			pieces.push(fenced(content, highlight) ?? match[0]);
		} else {
			pieces.push(match[0]);
		}
	}
	pieces.push(html.slice(last));
	return (await Promise.all(pieces)).join('');
}

function fenced(
	content: string,
	highlight: (code: string, language: string) => Promise<string>,
): Promise<string> | undefined {
	const lines = content.split('\n');
	const open = lines[0].match(/^(`{3,}|~{3,})(.*)$/);
	if (!open) {
		return undefined;
	}
	const fence = open[1];
	// The closing fence is the same character, at least as long; a block left
	// open runs to the end of the file and has none.
	const lastLine = lines[lines.length - 1].trimEnd();
	const closed = lines.length > 1 && lastLine.startsWith(fence) && /^(`+|~+)$/.test(lastLine);
	const bodyLines = lines.slice(1, closed ? -1 : undefined);
	const language = unescapeHtml(open[2].trim().split(/\s+/)[0] ?? '');
	const mark = (text: string) => `<span class="basicprint-fence">${text}</span>`;
	const closing = closed ? `\n${mark(lines[lines.length - 1])}` : '';
	const opening = `${mark(fence)}${open[2]}`;
	if (bodyLines.length === 0) {
		return Promise.resolve(`${opening}${closing}`);
	}
	const body = bodyLines.join('\n');
	const highlighted = language ? highlight(unescapeHtml(body), language) : Promise.resolve(body);
	return highlighted.then(inner => `${opening}\n${inner}${closing}`);
}

/** The text highlight.js escaped: it escapes these five characters and no other. */
export function unescapeHtml(text: string): string {
	return text
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&quot;/g, '"')
		.replace(/&#x27;|&#39;/g, "'")
		.replace(/&amp;/g, '&');
}
