import { escapeHtml } from './html';

/** Where a formula sits in Markdown source, its `$` signs included. */
export interface MathRange {
	start: number;
	end: number;
	/** A `$$` block of lines of its own, not a formula in the text. */
	block?: boolean;
}

/**
 * The formulas in Markdown source, found as the built-in markdown-math finds
 * them (its markdown-it-katex, read in VS Code 1.151): `$$` blocks, opened at
 * the start of a line and closed at the end of one, and `$…$` and `$$…$$` in
 * the text of a paragraph or heading. Not in code: fenced blocks and code in
 * backticks are passed over.
 */
export function mathRanges(source: string): MathRange[] {
	const ranges: MathRange[] = [];
	const lines = source.split('\n');
	const starts: number[] = [];
	let offset = 0;
	for (const line of lines) {
		starts.push(offset);
		offset += line.length + 1;
	}
	let paragraph: number | undefined;
	const flush = (end: number) => {
		if (paragraph !== undefined) {
			inlineMath(source.slice(paragraph, end), paragraph, ranges);
			paragraph = undefined;
		}
	};
	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];
		const fence = line.match(/^ {0,3}(`{3,}|~{3,})/);
		if (fence) {
			flush(starts[i]);
			const char = fence[1][0];
			const closing = new RegExp(`^ {0,3}\\${char}{${fence[1].length},}\\s*$`);
			let j = i + 1;
			while (j < lines.length && !closing.test(lines[j])) {
				j++;
			}
			i = j;
			continue;
		}
		const block = line.match(/^ {0,3}\$\$/);
		if (block) {
			const rest = line.slice(block[0].length);
			const more = rest.match(/\$\$/g)?.length ?? 0;
			const start = starts[i] + block[0].length - 2;
			if (more === 1 && rest.trimEnd().endsWith('$$')) {
				flush(starts[i]);
				ranges.push({ start, end: starts[i] + line.trimEnd().length, block: true });
				continue;
			}
			if (more === 0) {
				let j = i + 1;
				while (j < lines.length && !lines[j].trimEnd().endsWith('$$')) {
					j++;
				}
				if (j < lines.length) {
					flush(starts[i]);
					ranges.push({ start, end: starts[j] + lines[j].trimEnd().length, block: true });
					i = j;
					continue;
				}
			}
		}
		if (line.trim() === '') {
			flush(starts[i]);
		} else if (/^ {0,3}#{1,6}(\s|$)/.test(line)) {
			flush(starts[i]);
			inlineMath(line, starts[i], ranges);
		} else if (paragraph === undefined) {
			paragraph = starts[i];
		}
	}
	flush(source.length);
	return ranges;
}

const SPACE = /^\s$/u;
const WORD = /^[\w\d]$/u;

function inlineMath(text: string, base: number, ranges: MathRange[]): void {
	// A `$` opens after a space, a sign or nothing, and closes before one: so
	// "a$b" and "5$" are no formulas, but "costa 5 $ e 10 $" is one.
	const canOpen = (at: number) => text[at - 1] !== '$' && text[at - 1] !== '\\'
		&& (at === 0 || SPACE.test(text[at - 1]) || !WORD.test(text[at - 1]));
	const canClose = (at: number) => text[at + 1] !== '$'
		&& (at + 1 >= text.length || SPACE.test(text[at + 1]) || !WORD.test(text[at + 1]));
	const unescaped = (from: number, sign: string) => {
		for (let at = text.indexOf(sign, from); at !== -1; at = text.indexOf(sign, at + 1)) {
			let backslashes = 0;
			while (text[at - 1 - backslashes] === '\\') {
				backslashes++;
			}
			if (backslashes % 2 === 0) {
				return at;
			}
		}
		return -1;
	};
	let p = 0;
	while (p < text.length) {
		const c = text[p];
		if (c === '\\') {
			p += 2;
		} else if (c === '`') {
			const run = text.slice(p).match(/^`+/)![0];
			const close = text.slice(p + run.length).search(new RegExp(`(?<!\`)${run}(?!\`)`));
			p += run.length + (close === -1 ? 0 : close + run.length);
		} else if (c !== '$') {
			p++;
		} else if (text[p + 1] === '$') {
			const opens = text[p - 1] !== '$' && text[p - 1] !== '\\' && text[p + 2] !== '$';
			const close = opens ? unescaped(p + 2, '$$') : -1;
			if (close > p + 2 && text[close + 2] !== '$') {
				ranges.push({ start: base + p, end: base + close + 2 });
				p = close + 2;
			} else {
				p += close === p + 2 ? 4 : 2;
			}
		} else if (!canOpen(p)) {
			p++;
		} else {
			const close = unescaped(p + 1, '$');
			if (close === p + 1) {
				p += 2;
			} else if (close !== -1 && canClose(close)) {
				ranges.push({ start: base + p, end: base + close + 1 });
				p = close + 1;
			} else {
				p++;
			}
		}
	}
}

/**
 * Whether the editor colours a formula: always a block, but a formula in the
 * text only within one line of a paragraph, a list item or a quote, not in a
 * heading nor in a table row, where markdown-math's grammar does not reach.
 */
export function editorColours(source: string, range: MathRange): boolean {
	if (range.block) {
		return true;
	}
	const line = source.slice(source.lastIndexOf('\n', range.start - 1) + 1);
	return !source.slice(range.start, range.end).includes('\n')
		&& !/^ {0,3}#{1,6}(\s|$)/.test(line) && !line.startsWith('|');
}

/**
 * A formula of Markdown source, or the body of a ```math block, coloured as
 * the editor colours it: by the rules of markdown-math's grammar
 * (`md-math.tmLanguage.json`, VS Code 1.151), each token in a `bp-tex-*`
 * class that theme.ts maps onto that grammar's scopes. Between two `$` or two
 * `$$` the delimiters are marked too.
 */
export function highlightMath(source: string): string {
	const delimiter = source.match(/^\$\$?/)?.[0];
	if (delimiter && source.length >= 2 * delimiter.length && source.endsWith(delimiter)) {
		const mark = `<span class="bp-tex-delimiter">${delimiter}</span>`;
		return mark + embedded(source.slice(delimiter.length, -delimiter.length)) + mark;
	}
	return embedded(source);
}

/**
 * The formula inside its delimiters is embedded LaTeX: many themes give
 * embedded code the text colour, so a formula in a quote is not the quote's.
 */
function embedded(source: string): string {
	return source ? `<span class="bp-tex">${tex(source)}</span>` : '';
}

/** The grammar's rules, tried in its order where no earlier one matches. */
const RULES: { pattern: RegExp; classes: string[] }[] = [
	// % to the end of the line, the sign apart.
	{ pattern: /(?<!\\)(%)(.+)/y, classes: ['bp-tex-comment-sign', 'bp-tex-comment'] },
	// \\ ending a line.
	{ pattern: /(\\\\)(?=\n|$)/y, classes: ['bp-tex-separator'] },
	// \name{ opens a function, closed by the next }.
	{ pattern: /(\\)([a-zA-Z_]+)([^\S\n]*)(\{)/y, classes: ['bp-tex-function-sign', 'bp-tex-function', '', 'bp-tex-arguments'] },
	{ pattern: /(\\)([a-zA-Z_]+)\b/y, classes: ['bp-tex-constant-sign', 'bp-tex-constant'] },
	{ pattern: /(\\)(?!begin\*\{|verb)([A-Za-z]+)/y, classes: ['bp-tex-other-sign', 'bp-tex-other'] },
	{ pattern: /(?<!\\)([{}])/y, classes: ['bp-tex-brace'] },
	{ pattern: /([()])/y, classes: ['bp-tex-paren'] },
	{ pattern: /([0-9]*\.[0-9]+|[0-9]+)/y, classes: ['bp-tex-number'] },
	{ pattern: /([+*/_^-])/y, classes: ['bp-tex-operator'] },
];

function tex(source: string): string {
	let out = '';
	let depth = 0;
	let p = 0;
	const span = (cls: string, text: string) => cls && text ? `<span class="${cls}">${escapeHtml(text)}</span>` : escapeHtml(text);
	while (p < source.length) {
		// Inside a function's arguments its end comes first, whatever precedes it.
		if (depth > 0 && source[p] === '}') {
			out += span('bp-tex-arguments', '}');
			depth--;
			p++;
			continue;
		}
		let matched = false;
		for (const { pattern, classes } of RULES) {
			pattern.lastIndex = p;
			const match = pattern.exec(source);
			if (!match) {
				continue;
			}
			// Lookbehinds see the text before p; a match anchored at p is the one.
			out += classes.map((cls, i) => span(cls, match[i + 1] ?? '')).join('');
			if (classes[3] === 'bp-tex-arguments') {
				depth++;
			}
			p += match[0].length;
			matched = true;
			break;
		}
		if (!matched) {
			out += escapeHtml(source[p]);
			p++;
		}
	}
	return out;
}
