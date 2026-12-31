import { indentWidth } from './lines';

/** A stretch of a line, in characters: `start` included, `end` not. */
export interface Range {
	start: number;
	end: number;
}

/**
 * One row of an inline diff, as VS Code's inline view shows it: a line both
 * versions share, a line of the old one only, of the new one only, or a
 * stretch of shared lines left out. Lines are indices into their version.
 * `words` are the parts of a changed line that changed, when it has a
 * counterpart on the other side.
 */
export type DiffRow =
	| { kind: 'equal'; old: number; new: number }
	| { kind: 'delete'; old: number; words?: Range[] }
	| { kind: 'insert'; new: number; words?: Range[] }
	| { kind: 'skip'; count: number };

export interface DiffOptions {
	/** `diffEditor.ignoreTrimWhitespace`: lines differing only in leading or trailing blanks are the same line. */
	ignoreTrimWhitespace: boolean;
	/** Shared lines kept around each change. */
	context: number;
	/** A stretch of shared lines shorter than this is printed rather than left out. */
	minimumHidden: number;
}

type Edit = { kind: 'equal'; old: number; new: number } | { kind: 'delete'; old: number } | { kind: 'insert'; new: number };

/**
 * The rows of an inline diff between two versions of a file: every change,
 * with `context` lines around it, and the shared stretches between changes
 * reduced to a count. In each changed block the old lines come first, then the
 * new ones, and the two are paired line by line for their changed words.
 */
export function diffRows(oldLines: string[], newLines: string[], options: DiffOptions): DiffRow[] {
	const key = options.ignoreTrimWhitespace ? (line: string) => line.trim() : (line: string) => line;
	const ids = new Map<string, number>();
	const id = (line: string) => {
		const k = key(line);
		let n = ids.get(k);
		if (n === undefined) {
			n = ids.size;
			ids.set(k, n);
		}
		return n;
	};
	const edits = joinNearChanges(diffSequences(oldLines.map(id), newLines.map(id)), oldLines);

	// Rows of changed lines, each block's deletions before its insertions.
	const rows: DiffRow[] = [];
	for (let i = 0; i < edits.length;) {
		const edit = edits[i];
		if (edit.kind === 'equal') {
			rows.push(edit);
			i++;
			continue;
		}
		const deleted: number[] = [];
		const inserted: number[] = [];
		for (; i < edits.length && edits[i].kind !== 'equal'; i++) {
			const e = edits[i];
			e.kind === 'delete' ? deleted.push(e.old) : e.kind === 'insert' && inserted.push(e.new);
		}
		const partner = pairLines(deleted.map(i => oldLines[i]), inserted.map(i => newLines[i]));
		const oldWords: (Range[] | undefined)[] = [];
		const newWords: (Range[] | undefined)[] = [];
		partner.forEach((j, d) => {
			if (j !== undefined) {
				const words = changedWords(oldLines[deleted[d]], newLines[inserted[j]], options.ignoreTrimWhitespace);
				oldWords[d] = words.old;
				newWords[j] = words.new;
			}
		});
		deleted.forEach((old, d) => rows.push(withWords({ kind: 'delete', old }, oldWords[d])));
		inserted.forEach((line, j) => rows.push(withWords({ kind: 'insert', new: line }, newWords[j])));
	}
	return collapse(rows, options);
}

/**
 * The pairs of lines of a changed block past which they are not all weighed:
 * some 140 lines against as many, 0.1 to 0.2 s.
 */
const MAX_PAIRS = 20_000;

/**
 * Two changes with next to nothing shared between them, four characters at
 * most, blanks aside, become one when either is of more than five lines, old
 * and new together: what they share is then removed and added again. It is VS
 * Code's own rule (`removeVeryShortMatchingLinesBetweenDiffs`, monaco-editor
 * 0.58): without it, a stretch written anew is cut to pieces at every blank
 * line and closing brace the two versions happen to have in common.
 */
function joinNearChanges(edits: Edit[], oldLines: string[]): Edit[] {
	// Changes and the shared stretches between them, in turn.
	let runs: Edit[][] = [];
	for (const edit of edits) {
		const last = runs[runs.length - 1];
		if (last && (last[0].kind === 'equal') === (edit.kind === 'equal')) {
			last.push(edit);
		} else {
			runs.push([edit]);
		}
	}
	const shared = (run: Edit[]) => run[0].kind === 'equal';
	const large = (run: Edit[]) => run.length > 5;
	const short = (run: Edit[]) => {
		let characters = 0;
		for (const e of run) {
			characters += e.kind === 'equal' ? oldLines[e.old].replace(/\s/g, '').length : 0;
			if (characters > 4) {
				return false;
			}
		}
		return true;
	};
	// A change made larger by a join can take in the one before it, on the next
	// round. VS Code stops after eleven, and so must this to give the same blocks.
	let joined = true;
	for (let round = 0; joined && round < 11; round++) {
		joined = false;
		const out: Edit[][] = [];
		for (let i = 0; i < runs.length; i++) {
			const before = out[out.length - 1];
			const after = runs[i + 1];
			if (before && after && shared(runs[i]) && (large(before) || large(after)) && short(runs[i])) {
				for (const e of runs[i]) {
					if (e.kind === 'equal') {
						before.push({ kind: 'delete', old: e.old }, { kind: 'insert', new: e.new });
					}
				}
				for (const e of after) { before.push(e); }
				i++;
				joined = true;
			} else {
				out.push(runs[i]);
			}
		}
		runs = out;
	}
	return runs.flat();
}

/**
 * Which new line, if any, each old line of a changed block became: the pairs,
 * in order, that share the most words, as VS Code pairs them for its word
 * highlights. Two lines sharing less than a third of their words are not a
 * pair. A block too large to weigh every pair, by its lines or by their length,
 * is paired in order, unlike lines still left out.
 */
export function pairLines(oldLines: string[], newLines: string[]): (number | undefined)[] {
	const n = oldLines.length;
	const m = newLines.length;
	const length = (lines: string[]) => lines.reduce((sum, line) => sum + line.length, 0);
	const alike = (a: string, b: string) => {
		const s = similarity(a, b);
		return s >= 1 / 3 ? s : 0;
	};
	if (n * m > MAX_PAIRS || n * m > 1 && m * length(oldLines) + n * length(newLines) > 2_000_000) {
		return oldLines.map((line, i) => i < m && alike(line, newLines[i]) > 0 ? i : undefined);
	}
	const score = oldLines.map(a => newLines.map(b => alike(a, b)));
	// best[i][j]: the most similarity the old lines from i and the new from j can pair up.
	const best = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
	for (let i = n - 1; i >= 0; i--) {
		for (let j = m - 1; j >= 0; j--) {
			best[i][j] = Math.max(best[i + 1][j], best[i][j + 1], score[i][j] > 0 ? score[i][j] + best[i + 1][j + 1] : 0);
		}
	}
	const partner: (number | undefined)[] = new Array(n).fill(undefined);
	for (let i = 0, j = 0; i < n && j < m;) {
		if (score[i][j] > 0 && best[i][j] === score[i][j] + best[i + 1][j + 1]) {
			partner[i++] = j++;
		} else if (best[i][j] === best[i + 1][j]) {
			i++;
		} else {
			j++;
		}
	}
	return partner;
}

/** The share of their words, blanks aside, two lines have in common, from 0 to 1; a blank line is like no other. */
function similarity(a: string, b: string): number {
	const words = (line: string) => [...line.matchAll(TOKEN)].map(m => m[0]).filter(t => /\S/.test(t));
	const x = words(a);
	const y = words(b);
	if (x.length === 0 || y.length === 0) {
		return 0;
	}
	const ids = new Map<string, number>();
	const id = (token: string) => ids.get(token) ?? (ids.set(token, ids.size), ids.size - 1);
	const edits = diffSequences(x.map(id), y.map(id), MAX_WORD_EDITS);
	return edits ? 2 * edits.filter(e => e.kind === 'equal').length / (x.length + y.length) : 0;
}

function withWords<T extends DiffRow>(row: T, words: Range[] | undefined): T {
	return words && words.length > 0 ? { ...row, words } : row;
}

/** Shared lines further than `context` from any change become one `skip` row. */
function collapse(rows: DiffRow[], { context, minimumHidden }: DiffOptions): DiffRow[] {
	const changed = rows.map(row => row.kind !== 'equal');
	if (!changed.includes(true)) {
		return rows;
	}
	// Distance to the nearest change, before and after.
	const near = new Array<number>(rows.length).fill(Infinity);
	let last = -Infinity;
	for (let i = 0; i < rows.length; i++) {
		if (changed[i]) { last = i; }
		near[i] = i - last;
	}
	last = Infinity;
	for (let i = rows.length - 1; i >= 0; i--) {
		if (changed[i]) { last = i; }
		near[i] = Math.min(near[i], last - i);
	}
	const out: DiffRow[] = [];
	for (let i = 0; i < rows.length;) {
		if (near[i] <= context) {
			out.push(rows[i++]);
			continue;
		}
		let j = i;
		while (j < rows.length && near[j] > context) { j++; }
		if (j - i >= minimumHidden) {
			out.push({ kind: 'skip', count: j - i });
		} else {
			out.push(...rows.slice(i, j));
		}
		i = j;
	}
	return out;
}

// A word, a run of blanks, or any other single character.
const TOKEN = /[\p{L}\p{N}_]+|\s+|[^\p{L}\p{N}_\s]/gu;

/**
 * The words added and removed in a line past which they are not looked for:
 * the memory grows with their square, 64 MB here. Without it, a line of
 * minified JavaScript, 450 KB, with every name changed took 19 s and 5 GB.
 */
const MAX_WORD_EDITS = 4000;

/**
 * The words that changed between a line and the line that replaced it, as
 * ranges of each. Nothing when the two share no word, or differ in too many:
 * the whole line changed, and the line's own colour says so. Ranges a short gap apart are joined, so a
 * renamed `foo.bar` reads as one change, not three.
 */
export function changedWords(oldLine: string, newLine: string, ignoreTrimWhitespace = false): { old: Range[]; new: Range[] } {
	const a = [...oldLine.matchAll(TOKEN)];
	const b = [...newLine.matchAll(TOKEN)];
	const ids = new Map<string, number>();
	const id = (token: string) => {
		let n = ids.get(token);
		if (n === undefined) {
			n = ids.size;
			ids.set(token, n);
		}
		return n;
	};
	const edits = diffSequences(a.map(m => id(m[0])), b.map(m => id(m[0])), MAX_WORD_EDITS);
	const sharesWord = edits?.some(e => e.kind === 'equal' && /\S/.test(a[e.old][0]));
	if (!edits || !sharesWord) {
		return { old: [], new: [] };
	}
	const oldRanges: Range[] = [];
	const newRanges: Range[] = [];
	for (const e of edits) {
		if (e.kind === 'delete') {
			oldRanges.push({ start: a[e.old].index, end: a[e.old].index + a[e.old][0].length });
		} else if (e.kind === 'insert') {
			newRanges.push({ start: b[e.new].index, end: b[e.new].index + b[e.new][0].length });
		}
	}
	return {
		old: tidy(oldRanges, oldLine, ignoreTrimWhitespace),
		new: tidy(newRanges, newLine, ignoreTrimWhitespace),
	};
}

/** Joins ranges a blank or a single character apart; drops blanks at the ends when they do not count. */
function tidy(ranges: Range[], line: string, ignoreTrimWhitespace: boolean): Range[] {
	const out: Range[] = [];
	for (const range of ranges) {
		const previous = out[out.length - 1];
		const gap = previous ? line.slice(previous.end, range.start) : undefined;
		if (previous && gap !== undefined && (gap.length <= 1 || !/\S/.test(gap))) {
			previous.end = range.end;
		} else {
			out.push({ ...range });
		}
	}
	if (!ignoreTrimWhitespace) {
		return out;
	}
	const first = line.search(/\S/);
	const end = line.trimEnd().length;
	return out.filter(r => /\S/.test(line.slice(r.start, r.end)) || (r.start > first && r.end < end));
}

/**
 * The shortest edit script between two sequences, by Myers' algorithm — the
 * one `git diff` uses by default — after setting aside what they share at the
 * start and at the end. Undefined when it takes more than `maxEdits`.
 */
function diffSequences(a: number[], b: number[]): Edit[];
function diffSequences(a: number[], b: number[], maxEdits: number): Edit[] | undefined;
function diffSequences(a: number[], b: number[], maxEdits = Infinity): Edit[] | undefined {
	let start = 0;
	while (start < a.length && start < b.length && a[start] === b[start]) { start++; }
	let endA = a.length;
	let endB = b.length;
	while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) { endA--; endB--; }

	const middle = myers(a.slice(start, endA), b.slice(start, endB), maxEdits);
	if (!middle) {
		return undefined;
	}
	const edits: Edit[] = [];
	for (let i = 0; i < start; i++) { edits.push({ kind: 'equal', old: i, new: i }); }
	for (const e of middle) {
		edits.push(e.kind === 'equal' ? { kind: 'equal', old: e.old + start, new: e.new + start }
			: e.kind === 'delete' ? { kind: 'delete', old: e.old + start } : { kind: 'insert', new: e.new + start });
	}
	for (let i = 0; i < a.length - endA; i++) { edits.push({ kind: 'equal', old: endA + i, new: endB + i }); }
	return edits;
}

function myers(a: number[], b: number[], maxEdits: number): Edit[] | undefined {
	const n = a.length;
	const m = b.length;
	const max = n + m;
	const offset = max + 1;
	const v = new Int32Array(2 * max + 3);
	// Each round keeps only the diagonals it can have reached: -d-1 to d+1.
	const trace: Int32Array[] = [];
	let found = max === 0;
	for (let d = 0; d <= max && !found; d++) {
		if (d > maxEdits) {
			return undefined;
		}
		trace.push(v.slice(offset - d - 1, offset + d + 2));
		for (let k = -d; k <= d; k += 2) {
			let x = k === -d || (k !== d && v[offset + k - 1] < v[offset + k + 1])
				? v[offset + k + 1]
				: v[offset + k - 1] + 1;
			let y = x - k;
			while (x < n && y < m && a[x] === b[y]) { x++; y++; }
			v[offset + k] = x;
			if (x >= n && y >= m) {
				found = true;
				break;
			}
		}
	}

	const edits: Edit[] = [];
	let x = n;
	let y = m;
	for (let d = trace.length - 1; d >= 0; d--) {
		const at = (k: number) => trace[d][k + d + 1];
		const k = x - y;
		const previousK = k === -d || (k !== d && at(k - 1) < at(k + 1)) ? k + 1 : k - 1;
		const previousX = at(previousK);
		const previousY = previousX - previousK;
		while (x > previousX && y > previousY) {
			edits.push({ kind: 'equal', old: --x, new: --y });
		}
		if (d > 0) {
			edits.push(x === previousX ? { kind: 'insert', new: --y } : { kind: 'delete', old: --x });
		}
	}
	return edits.reverse();
}

/**
 * Wraps the characters of highlighted HTML that fall in `ranges` in spans of
 * `className`, counting an entity as the one character it stands for. A span
 * never crosses a tag of the highlighter's: it is closed before the tag and
 * opened again after.
 */
export function markRanges(html: string, ranges: Range[], className: string): string {
	if (ranges.length === 0) {
		return html;
	}
	let out = '';
	let open = false;
	let position = 0;
	let r = 0;
	for (let i = 0; i < html.length;) {
		if (html[i] === '<') {
			const end = html.indexOf('>', i);
			const close = end < 0 ? html.length : end + 1;
			if (open) {
				out += '</span>';
				open = false;
			}
			out += html.slice(i, close);
			i = close;
			continue;
		}
		const entity = html[i] === '&' ? /^&(?:#\d+|#x[0-9a-f]+|[a-z]\w*);/i.exec(html.slice(i, i + 12)) : null;
		const length = entity ? entity[0].length : 1;
		while (r < ranges.length && ranges[r].end <= position) { r++; }
		const inside = r < ranges.length && ranges[r].start <= position;
		if (inside !== open) {
			out += inside ? `<span class="${className}">` : '</span>';
			open = inside;
		}
		out += html.slice(i, i + length);
		i += length;
		position++;
	}
	return open ? out + '</span>' : out;
}

/**
 * The inline diff as a table: the old line number, the new one, the sign, and
 * the highlighted line. Shared lines are taken from the new version, which
 * they may differ from in blanks only.
 */
export function diffTable(rows: DiffRow[], oldHtml: string[], newHtml: string[], lineNumbers: boolean, tabSize: number): string {
	const columns = lineNumbers ? 4 : 2;
	const body = rows.map(row => {
		if (row.kind === 'skip') {
			return `<tr class="skip"><td colspan="${columns}">⋯ ${row.count} unchanged lines</td></tr>`;
		}
		const oldNumber = row.kind === 'insert' ? '' : String(row.old + 1);
		const newNumber = row.kind === 'delete' ? '' : String(row.new + 1);
		const [cls, sign, html] = row.kind === 'delete'
			? ['del', '-', markRanges(oldHtml[row.old], row.words ?? [], 'diff-del')]
			: row.kind === 'insert'
				? ['ins', '+', markRanges(newHtml[row.new], row.words ?? [], 'diff-ins')]
				: ['', ' ', newHtml[row.new]];
		const indent = indentWidth(html, tabSize);
		const style = indent > 0 ? ` style="--wrap-indent: ${indent}ch"` : '';
		const numbers = lineNumbers ? `<td class="ln">${oldNumber}</td><td class="ln">${newNumber}</td>` : '';
		return `<tr${cls ? ` class="${cls}"` : ''}>${numbers}<td class="sign">${sign}</td>`
			+ `<td class="code"${style}>${html === '' ? '&#8203;' : html}</td></tr>`;
	});
	return `<table class="basicprint-code basicprint-diff"><tbody>\n${body.join('\n')}\n</tbody></table>`;
}
