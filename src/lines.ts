const VOID_ELEMENTS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img',
	'input', 'link', 'meta', 'source', 'track', 'wbr']);

// A tag, a line break, or nothing else worth stopping for. Attribute values are
// matched as units so that a `>` inside one does not end the tag early.
const TOKEN = /\r\n|\n|<\/([A-Za-z][\w-]*)\s*>|<([A-Za-z][\w-]*)((?:"[^"]*"|'[^']*'|[^>])*)>/g;

interface OpenTag {
	name: string;
	verbatim: string;
}

/**
 * Splits highlighted HTML into one HTML string per source line.
 *
 * Highlighters emit spans that freely cross newlines — a block comment or a
 * template literal is one span covering several lines — so splitting on `\n`
 * alone yields broken markup. Every tag still open at a line break is closed
 * there and re-opened, verbatim, at the start of the next line.
 */
export function splitHighlightedLines(html: string): string[] {
	const lines: string[] = [];
	const open: OpenTag[] = [];
	let current = '';
	let last = 0;
	let match: RegExpExecArray | null;

	TOKEN.lastIndex = 0;
	while ((match = TOKEN.exec(html)) !== null) {
		current += html.slice(last, match.index);
		last = TOKEN.lastIndex;
		const token = match[0];

		if (token === '\n' || token === '\r\n') {
			for (let i = open.length - 1; i >= 0; i--) {
				current += `</${open[i].name}>`;
			}
			lines.push(current);
			current = open.map(t => t.verbatim).join('');
		} else if (match[1] !== undefined) {
			if (open.length > 0 && open[open.length - 1].name === match[1]) {
				open.pop();
			}
			current += token;
		} else {
			const name = match[2];
			const selfClosing = /\/\s*$/.test(match[3] ?? '');
			if (!selfClosing && !VOID_ELEMENTS.has(name.toLowerCase())) {
				open.push({ name, verbatim: token });
			}
			current += token;
		}
	}
	current += html.slice(last);
	lines.push(current);

	// A block that ends with a newline yields one empty trailing line, which is
	// an artefact of the fence, not a line of the file.
	if (lines.length > 1 && lines[lines.length - 1] === '') {
		lines.pop();
	}
	return lines;
}

/**
 * Returns the contents of the `<code>` element in a rendered fenced block,
 * without the line break the fence ends it with, which is not the source's:
 * put back among other lines, it would print as an empty one. A span running
 * to the end, an open comment's or a YAML block's, holds that break inside.
 */
export function extractCodeInner(rendered: string): string {
	const open = rendered.indexOf('<code');
	const close = rendered.lastIndexOf('</code>');
	if (open === -1 || close === -1) {
		return rendered;
	}
	const contentStart = rendered.indexOf('>', open);
	if (contentStart === -1 || contentStart > close) {
		return rendered;
	}
	return rendered.slice(contentStart + 1, close).replace(/\r?\n((?:<\/[^<>]+>)*)$/, '$1');
}

/**
 * Visual width of a line's leading whitespace, in columns. A tab is not one
 * column: it runs to the next multiple of the tab size, so it has to be
 * measured against the columns already consumed.
 */
export function indentWidth(lineHtml: string, tabSize: number): number {
	const text = lineHtml.replace(/<[^>]*>/g, '');
	let width = 0;
	for (const character of text) {
		if (character === ' ') {
			width += 1;
		} else if (character === '\t') {
			width += tabSize - (width % tabSize);
		} else {
			break;
		}
	}
	return width;
}

/** The fence must outlast the longest backtick run in the source itself. */
export function fenceFor(source: string): string {
	let longest = 0;
	for (const run of source.matchAll(/`+/g)) {
		longest = Math.max(longest, run[0].length);
	}
	return '`'.repeat(Math.max(3, longest + 1));
}
