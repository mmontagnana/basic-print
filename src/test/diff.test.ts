import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { changedWords, diffRows, diffTable, DiffRow, markRanges, pairLines } from '../diff';

const ALL = { ignoreTrimWhitespace: false, context: 1000, minimumHidden: 3 };

/** Rows as a unified diff, `-old`, `+new`, ` shared`, `~3`: easy to read in a failure. */
function unified(rows: DiffRow[], a: string[], b: string[]): string[] {
	return rows.map(r => r.kind === 'equal' ? ` ${b[r.new]}`
		: r.kind === 'delete' ? `-${a[r.old]}`
			: r.kind === 'insert' ? `+${b[r.new]}` : `~${r.count}`);
}

test('identical versions are all shared lines', () => {
	const a = ['one', 'two'];
	assert.deepEqual(unified(diffRows(a, a, ALL), a, a), [' one', ' two']);
});

test('an empty version: everything added, or everything removed', () => {
	assert.deepEqual(unified(diffRows([], ['a', 'b'], ALL), [], ['a', 'b']), ['+a', '+b']);
	assert.deepEqual(unified(diffRows(['a', 'b'], [], ALL), ['a', 'b'], []), ['-a', '-b']);
	assert.deepEqual(diffRows([], [], ALL), []);
});

test('a changed line: the old one first, then the new one, in place', () => {
	const a = ['a', 'b', 'c', 'd'];
	const b = ['a', 'B', 'c', 'd', 'e'];
	assert.deepEqual(unified(diffRows(a, b, ALL), a, b), [' a', '-b', '+B', ' c', ' d', '+e']);
});

test('a block: all its old lines before all its new ones', () => {
	const a = ['x', 'one', 'two', 'y'];
	const b = ['x', 'first', 'second', 'third', 'y'];
	assert.deepEqual(unified(diffRows(a, b, ALL), a, b), [' x', '-one', '-two', '+first', '+second', '+third', ' y']);
});

test('the edit is the shortest: a line moved is one removal and one addition', () => {
	const a = ['a', 'b', 'c', 'd', 'e'];
	const b = ['b', 'c', 'd', 'e', 'a'];
	const rows = diffRows(a, b, ALL);
	assert.equal(rows.filter(r => r.kind !== 'equal').length, 2);
});

test('changes with only a blank line or a brace between them are one, when either is large', () => {
	const a = ['same', 'a1', 'a2', 'a3', '', 'a4', '}', 'a5', 'the end'];
	const b = ['same', 'b1', 'b2', 'b3', '', 'b4', '}', 'b5', 'the end'];
	assert.deepEqual(unified(diffRows(a, b, ALL), a, b), [' same',
		'-a1', '-a2', '-a3', '-', '-a4', '-}', '-a5',
		'+b1', '+b2', '+b3', '+', '+b4', '+}', '+b5', ' the end']);
});

test('a large change takes in the small ones before it too', () => {
	const a = ['a1', '', 'a2', '', 'a3', 'a4', 'a5'];
	const b = ['b1', '', 'b2', '', 'b3', 'b4', 'b5'];
	const kinds = diffRows(a, b, ALL).map(r => r.kind);
	assert.deepEqual(kinds, [...Array(7).fill('delete'), ...Array(7).fill('insert')]);
});

test('small changes stay apart, and so do large ones with a real line between them', () => {
	const small = diffRows(['a1', '', 'a2'], ['b1', '', 'b2'], ALL);
	assert.deepEqual(small.map(r => r.kind), ['delete', 'insert', 'equal', 'delete', 'insert']);
	const large = diffRows(['a1', 'a2', 'a3', 'break', 'a4'], ['b1', 'b2', 'b3', 'break', 'b4'], ALL);
	assert.equal(large.filter(r => r.kind === 'equal').length, 1);
});

test('blanks at the ends of a line count or not, as the diff editor is set', () => {
	const a = ['if (x) {', 'f();', '}'];
	const b = ['if (x) {', '    f();', '}'];
	assert.deepEqual(unified(diffRows(a, b, { ...ALL, ignoreTrimWhitespace: true }), a, b),
		[' if (x) {', '     f();', ' }']);
	assert.deepEqual(unified(diffRows(a, b, ALL), a, b), [' if (x) {', '-f();', '+    f();', ' }']);
});

test('shared lines far from any change are left out, counted', () => {
	const a = Array.from({ length: 20 }, (_, i) => `line ${i + 1}`);
	const b = [...a];
	b[9] = 'changed';
	const rows = diffRows(a, b, { ignoreTrimWhitespace: false, context: 2, minimumHidden: 3 });
	assert.deepEqual(unified(rows, a, b),
		['~7', ' line 8', ' line 9', '-line 10', '+changed', ' line 11', ' line 12', '~8']);
});

test('a stretch too short to be worth a row is printed instead', () => {
	const a = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
	const b = ['A', 'b', 'c', 'd', 'e', 'f', 'G'];
	// Between the two changes one line, `d`, stands beyond the context: fewer than three.
	const rows = diffRows(a, b, { ignoreTrimWhitespace: false, context: 2, minimumHidden: 3 });
	assert.equal(rows.some(r => r.kind === 'skip'), false);
	const hidden = diffRows(a, b, { ignoreTrimWhitespace: false, context: 2, minimumHidden: 1 });
	assert.deepEqual(hidden.filter(r => r.kind === 'skip'), [{ kind: 'skip', count: 1 }]);
});

test('no change, nothing left out', () => {
	const a = Array.from({ length: 20 }, (_, i) => `${i}`);
	assert.equal(diffRows(a, a, { ignoreTrimWhitespace: false, context: 2, minimumHidden: 3 }).length, 20);
});

test('the words changed in a line replaced by another', () => {
	const words = changedWords('const total = price * 2;', 'const total = cost * 2;');
	assert.deepEqual(words.old, [{ start: 14, end: 19 }]);
	assert.deepEqual(words.new, [{ start: 14, end: 18 }]);
});

test('changes a blank or a character apart are one', () => {
	const words = changedWords('return a.b.c;', 'return x.y.z;');
	assert.deepEqual(words.old, [{ start: 7, end: 12 }]);
	assert.deepEqual(words.new, [{ start: 7, end: 12 }]);
});

test('lines with no word in common: no words marked, the line says it all', () => {
	assert.deepEqual(changedWords('alpha beta', 'gamma delta'), { old: [], new: [] });
});

test('the words of the paired lines reach their rows', () => {
	const a = ['let x = 1;'];
	const b = ['let x = 2;'];
	const rows = diffRows(a, b, ALL);
	assert.deepEqual(rows, [
		{ kind: 'delete', old: 0, words: [{ start: 8, end: 9 }] },
		{ kind: 'insert', new: 0, words: [{ start: 8, end: 9 }] },
	]);
});

test('an old line is paired with the new line most like it, not the one in its place', () => {
	const old = ["import { buildDocument } from './html';"];
	const neu = ["import { diffRows, diffTable } from './diff';", "import { buildDocument, escapeHtml } from './html';"];
	assert.deepEqual(pairLines(old, neu), [1]);
	const rows = diffRows(old, neu, ALL);
	// Nothing was taken out of the old line: only `, escapeHtml` is marked, in the new one.
	assert.deepEqual(rows[0], { kind: 'delete', old: 0 });
	assert.deepEqual(rows[1], { kind: 'insert', new: 0 });
	const words = rows[2].kind === 'insert' ? rows[2].words ?? [] : [];
	assert.deepEqual(words.map(r => neu[1].slice(r.start, r.end)), [', escapeHtml']);
});

test('pairs keep their order, and unlike lines stay unpaired', () => {
	assert.deepEqual(pairLines(['a = 1', 'b = 2', 'nothing alike'], ['a = 10', 'b = 20']), [0, 1, undefined]);
	assert.deepEqual(pairLines(['alpha beta gamma'], ['one two three']), [undefined]);
});

test('blank lines are no pair, whatever they would keep apart', () => {
	assert.deepEqual(pairLines(['', 'one two three'], ['one two four', '']), [undefined, 0]);
});

test('a block too large to weigh is paired in order, unlike lines left out', () => {
	const old = Array.from({ length: 200 }, (_, i) => `const a${i} = call(${i});`);
	const neu = old.map((line, i) => i === 7 ? 'nothing alike' : line.replace('call', 'run'));
	const partner = pairLines(old, neu);
	assert.equal(partner[7], undefined);
	assert.equal(partner.filter((j, i) => j === i).length, 199);
});

test('an added line with no counterpart has no words', () => {
	const rows = diffRows(['a'], ['a', 'b c'], ALL);
	assert.deepEqual(rows[1], { kind: 'insert', new: 1 });
});

test('indentation changed, with blanks at the ends not counting: not marked', () => {
	const words = changedWords('  foo(bar)', '    foo(baz)', true);
	assert.deepEqual(words.new, [{ start: 8, end: 11 }]);
});

test('marking ranges in highlighted HTML keeps the highlighter\'s tags whole', () => {
	const html = '<span class="hljs-keyword">const</span> x = <span class="hljs-string">&quot;ab&quot;</span>;';
	// const x = "ab";  — mark `x` and the string's `ab"`.
	assert.equal(markRanges(html, [{ start: 6, end: 7 }, { start: 11, end: 14 }], 'm'),
		'<span class="hljs-keyword">const</span> <span class="m">x</span> = '
		+ '<span class="hljs-string">&quot;<span class="m">ab&quot;</span></span>;');
});

test('a mark across a tag is closed before it and opened again after', () => {
	assert.equal(markRanges('a<b>b</b>c', [{ start: 0, end: 3 }], 'm'),
		'<span class="m">a</span><b><span class="m">b</span></b><span class="m">c</span>');
});

test('no ranges, no change', () => {
	assert.equal(markRanges('<i>x</i>', [], 'm'), '<i>x</i>');
});

test('the table: both numbers, the sign, the row\'s class, the gap', () => {
	const rows: DiffRow[] = [
		{ kind: 'skip', count: 4 },
		{ kind: 'equal', old: 4, new: 4 },
		{ kind: 'delete', old: 5, words: [{ start: 0, end: 1 }] },
		{ kind: 'insert', new: 5 },
	];
	const old = ['', '', '', '', 'same', 'xy'];
	const neu = ['', '', '', '', 'same', 'zy'];
	const html = diffTable(rows, old, neu, true, 4);
	assert.match(html, /<tr class="skip"><td colspan="4">⋯ 4 unchanged lines<\/td><\/tr>/);
	assert.match(html, /<tr><td class="ln">5<\/td><td class="ln">5<\/td><td class="sign"> <\/td><td class="code">same<\/td><\/tr>/);
	assert.match(html, /<tr class="del"><td class="ln">6<\/td><td class="ln"><\/td><td class="sign">-<\/td><td class="code"><span class="diff-del">x<\/span>y<\/td><\/tr>/);
	assert.match(html, /<tr class="ins"><td class="ln"><\/td><td class="ln">6<\/td><td class="sign">\+<\/td><td class="code">zy<\/td><\/tr>/);
	assert.match(diffTable(rows, old, neu, false, 4), /<td colspan="2">/);
});

test('a line with too many changed words is changed as a whole, without looking for them', () => {
	const line = (name: string) => Array.from({ length: 20000 }, (_, i) => `${name}${i}`).join(';');
	const [a, b] = [line('x'), line('y')];
	assert.deepEqual(changedWords(a, b), { old: [], new: [] });
	assert.deepEqual(diffRows([a], [b], ALL), [{ kind: 'delete', old: 0 }, { kind: 'insert', new: 0 }]);
	// A few changes in a line as long are still marked.
	const c = a.replace('x700;', 'z;');
	assert.deepEqual(changedWords(a, c).new, [{ start: a.indexOf('x700;'), end: a.indexOf('x700;') + 1 }]);
});
