import { splitHighlightedLines } from './lines';
import { editorColours, highlightMath, mathRanges } from './mathSource';

// highlight.js marks three different things in Markdown with the same
// `hljs-code` span: code in backticks, an indented block, and a fenced block,
// fences and all. The editor's grammar tells them apart, and so must a printed
// Markdown source that is to look like it.
const CODE_SPAN = /<span class="hljs-code">([^<]*)<\/span>/g;

/**
 * Rewrites the `hljs-code` spans of highlighted Markdown source. Code in
 * backticks keeps its span. An indented block after a blank line loses it,
 * printed as plain text; one straight after a line of text is a list item's
 * continuation, which highlight.js takes for code down to the next blank line,
 * and is highlighted as Markdown. A fenced block has its body highlighted in the language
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
			// Straight after a line of text, not a blank one, it is no block at all.
			const continues = match.index > 0 && !/\n[ \t]*\n$/.test(html.slice(0, match.index));
			pieces.push(continues ? continuation(content, highlight) : content);
		} else if (content.includes('\n')) {
			pieces.push(fenced(content, highlight) ?? match[0]);
		} else {
			pieces.push(match[0]);
		}
	}
	pieces.push(html.slice(last));
	return (await Promise.all(pieces)).join('');
}

/**
 * Lines highlight.js took for an indented block, though they follow a line of
 * text: a list item's continuation, indented as deep as the item's text, as
 * in a nested list. They are highlighted as the Markdown they are, each out
 * of its indentation, which put highlight.js off; seen on a `TODO.md`
 * whose bold and code ran plain from such a line to the next blank one.
 */
async function continuation(
	content: string,
	highlight: (code: string, language: string) => Promise<string>,
): Promise<string> {
	const lines = unescapeHtml(content).split('\n');
	const indents = lines.map(line => line.match(/^[ \t]*/)![0]);
	const markdown = await highlight(lines.map((line, i) => line.slice(indents[i].length)).join('\n'), 'markdown');
	const html = markShortcutReferences(await refineMarkdownSource(markdown, highlight));
	return html.split('\n').map((line, i) => (indents[i] ?? '') + line).join('\n');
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
	// A ```math block is drawn as a formula, and coloured as one.
	const highlighted = language === 'math' ? Promise.resolve(highlightMath(unescapeHtml(body)))
		: language ? highlight(unescapeHtml(body), language) : Promise.resolve(body);
	return highlighted.then(inner => `${opening}\n${inner}${closing}`);
}

// Where text is Markdown's own, and a reference can sit: not code, nor a link.
const TEXT_SPANS = new Set(['hljs-quote', 'hljs-section', 'hljs-emphasis', 'hljs-strong']);
const SHORTCUT = /(?<![\]\\])\[((?:[^\s[\]\\<]|\\[[\]])+?)(?<!\\)\](?![[(])/g;

/**
 * Marks shortcut references, `[note]` alone, as the editor's grammar does,
 * a GitHub alert's `[!NOTE]` among them: highlight.js colours a link's text
 * only before `(…)` or `[…]`. The text takes the colour highlight.js gives
 * that of a full link, the brackets stay bare as there. No spaces inside, as
 * the grammar has it: a task's `[ ]` is no reference.
 */
export function markShortcutReferences(html: string): string {
	const open: string[] = [];
	return html.replace(/(<span class="([^"]*)">|<\/span>)|[^<]+/g, (piece, tag: string | undefined, cls: string | undefined) => {
		if (tag) {
			cls === undefined ? open.pop() : open.push(cls);
			return piece;
		}
		return open.every(c => TEXT_SPANS.has(c))
			? piece.replace(SHORTCUT, (_, title: string) => `[<span class="hljs-string">${title}</span>]`)
			: piece;
	});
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

// Private-use characters: no Markdown meaning, and nothing highlight.js escapes.
// The numbers in a mask too: as digits, a language's highlighting would put them
// in spans of their own, and the formula would not be found again. From a
// stretch no icon font is known to use, unlike U+E000.
const MASK_OPEN = '\uE400';
const MASK_CLOSE = '\uE401';
const MASK_SEPARATOR = '\uE402';
const EMPHASIS: Record<string, string> = { _: '\uE403', '*': '\uE404' };
const UNMASK_EMPHASIS = /[\uE403\uE404]/g;
const MASK_ZERO = 0xE410;
const MASK = /\uE400([\uE410-\uE419]+)\uE402([\uE410-\uE419]+)\uE401/g;

const maskNumber = (n: number) => String(n).replace(/\d/g, d => String.fromCharCode(MASK_ZERO + Number(d)));
const unmaskNumber = (s: string) => Number([...s].map(c => c.charCodeAt(0) - MASK_ZERO).join(''));

/** Text with its masks replaced, each by what `formula` gives for line `k` of formula `i`. */
function unmask(text: string, formula: (i: number, k: number) => string): string {
	return text
		.replace(MASK, (_, i: string, k: string) => formula(unmaskNumber(i), unmaskNumber(k)))
		.replace(UNMASK_EMPHASIS, c => c === EMPHASIS._ ? '_' : '*');
}

/**
 * Markdown source highlighted as the editor colours it, formulas in LaTeX.
 * highlight.js knows no formulas in Markdown, and takes an `_` in one for the
 * start of an emphasis that runs on for lines, headings included. So a formula
 * the editor colours is masked while the Markdown is highlighted, then put
 * back coloured in its place: a mask per line, as one across lines could be
 * cut by a span highlight.js closes at a line end. A formula the editor leaves
 * to the Markdown around it, in a heading, a table or across lines, only has
 * its `_` and `*` masked, and takes the colours of what surrounds it. What
 * looked like a formula and turns out to be code, `$(a) $(b)` in a fenced block
 * deep in a list, goes to its language's highlighting as it was written.
 */
export async function highlightMarkdownSource(
	text: string,
	highlight: (code: string, language: string) => Promise<string>,
): Promise<string> {
	const ranges = mathRanges(text);
	let masked = '';
	let last = 0;
	const formulas = ranges.map((range, i) => {
		const formula = text.slice(range.start, range.end);
		masked += text.slice(last, range.start);
		last = range.end;
		if (!editorColours(text, range)) {
			masked += formula.replace(/[_*]/g, c => EMPHASIS[c]);
			return [];
		}
		masked += formula.split('\n').map((_, k) => `${MASK_OPEN}${maskNumber(i)}${MASK_SEPARATOR}${maskNumber(k)}${MASK_CLOSE}`).join('\n');
		return splitHighlightedLines(highlightMath(formula));
	});
	masked += text.slice(last);
	const written = (i: number, k: number) => text.slice(ranges[i].start, ranges[i].end).split('\n')[k];
	const html = await refineMarkdownSource(markShortcutReferences(await highlight(masked, 'markdown')),
		(code, language) => highlight(language === 'markdown' ? code : unmask(code, written), language));
	return unmask(html, (i, k) => formulas[i][k]);
}
