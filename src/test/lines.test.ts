import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { splitHighlightedLines, extractCodeInner, fenceFor, indentWidth } from '../lines';

/** Verbatim output of markdown.api.render for a TypeScript fence (VS Code 1.134). */
const REAL_OUTPUT = `<pre><code data-line="0" class="code-line language-typescript" dir="auto"><span class="hljs-comment">/**
 * A comment over
 * several lines.
 */</span>
<span class="hljs-keyword">const</span> tpl = <span class="hljs-string">\`line one &lt;a&gt; &amp; b
line two <span class="hljs-subst">\${x &gt; <span class="hljs-number">1</span> ? <span class="hljs-string">&quot;yes&quot;</span> : <span class="hljs-string">&quot;no&quot;</span>}</span>
line three\`</span>;
<span class="hljs-keyword">function</span> <span class="hljs-title function_">f</span>(<span class="hljs-params">a: <span class="hljs-built_in">string</span></span>) { <span class="hljs-keyword">return</span> a; }
</code></pre>`;

/** Every tag opened in a line must be closed in that same line. */
const VOID = new Set(['br', 'img', 'hr', 'input', 'wbr']);

function assertBalanced(line: string, context: string) {
	const stack: string[] = [];
	for (const m of line.matchAll(/<\/([A-Za-z][\w-]*)\s*>|<([A-Za-z][\w-]*)[^>]*>/g)) {
		if (m[1]) {
			assert.equal(stack.pop(), m[1], `unbalanced close in ${context}: ${line}`);
		} else if (!VOID.has(m[2].toLowerCase())) {
			stack.push(m[2]);
		}
	}
	assert.deepEqual(stack, [], `unclosed tags in ${context}: ${line}`);
}

const textOf = (html: string) => html.replace(/<[^>]*>/g, '');

test('splits a real highlighted block into one line per source line', () => {
	const lines = splitHighlightedLines(extractCodeInner(REAL_OUTPUT));
	assert.equal(lines.length, 8);
	lines.forEach((line, i) => assertBalanced(line, `line ${i + 1}`));
});

test('keeps text intact across the split', () => {
	const inner = extractCodeInner(REAL_OUTPUT);
	const lines = splitHighlightedLines(inner);
	assert.equal(lines.map(textOf).join('\n'), textOf(inner).replace(/\n$/, ''));
});

test('re-opens a span that crosses a line boundary', () => {
	const lines = splitHighlightedLines(extractCodeInner(REAL_OUTPUT));
	// The block comment spans four lines: each one carries its own span.
	for (let i = 0; i < 4; i++) {
		assert.match(lines[i], /^<span class="hljs-comment">/, `comment line ${i + 1}`);
		assert.match(lines[i], /<\/span>$/, `comment line ${i + 1}`);
	}
});

test('re-opens nested spans in order, outermost first', () => {
	const lines = splitHighlightedLines(extractCodeInner(REAL_OUTPUT));
	// Line 6 sits inside hljs-string and inside the hljs-subst of line 6's start.
	assert.match(lines[6], /^<span class="hljs-string">/);
	assert.equal(lines[5].startsWith('<span class="hljs-string">'), true);
});

test('preserves escaped entities in a template literal', () => {
	const lines = splitHighlightedLines(extractCodeInner(REAL_OUTPUT));
	assert.match(lines[4], /&lt;a&gt; &amp; b/);
	assert.doesNotMatch(lines.join('\n'), /<a>/);
});

test('handles a block with no highlighting at all', () => {
	const lines = splitHighlightedLines('anything at all &lt;&amp;&gt;\nsecond line\n');
	assert.deepEqual(lines, ['anything at all &lt;&amp;&gt;', 'second line']);
});

test('treats CRLF as a single break', () => {
	const lines = splitHighlightedLines('<span class="hljs-comment">one\r\ntwo</span>\r\n');
	assert.equal(lines.length, 2);
	assert.equal(lines[0], '<span class="hljs-comment">one</span>');
	assert.equal(lines[1], '<span class="hljs-comment">two</span>');
});

test('a trailing newline does not add a line', () => {
	assert.deepEqual(splitHighlightedLines('a\nb\n'), ['a', 'b']);
	assert.deepEqual(splitHighlightedLines('a\nb'), ['a', 'b']);
});

test('an intentional blank line survives', () => {
	assert.deepEqual(splitHighlightedLines('a\n\nb\n'), ['a', '', 'b']);
});

test('empty input is one empty line', () => {
	assert.deepEqual(splitHighlightedLines(''), ['']);
});

test('void elements do not stay on the stack', () => {
	const lines = splitHighlightedLines('<span class="x">one<br>\ntwo</span>\n');
	lines.forEach((line, i) => assertBalanced(line, `line ${i + 1}`));
});

test('extractCodeInner takes the code element contents', () => {
	assert.equal(extractCodeInner('<pre><code class="a">x &lt; y</code></pre>'), 'x &lt; y');
	assert.equal(extractCodeInner('nothing here'), 'nothing here');
});

test('extractCodeInner drops the line break the fence adds, inside a span or not, and no other', () => {
	assert.equal(extractCodeInner('<pre><code>a\n</code></pre>'), 'a');
	assert.equal(extractCodeInner('<pre><code>a\n\n</code></pre>'), 'a\n');
	assert.equal(extractCodeInner('<pre><code><span class="x">/* a\n</span></code></pre>'), '<span class="x">/* a</span>');
});

test('fenceFor outgrows the longest backtick run', () => {
	assert.equal(fenceFor('const a = 1;'), '```');
	assert.equal(fenceFor('```\nnested\n```'), '````');
	assert.equal(fenceFor('````ts\nx\n````'), '`````');
	assert.equal(fenceFor('inline `code` here'), '```');
});

test('indentWidth counts spaces one by one', () => {
	assert.equal(indentWidth('    const x = 1;', 4), 4);
	assert.equal(indentWidth('const x = 1;', 4), 0);
});

test('indentWidth advances a tab to the next stop', () => {
	assert.equal(indentWidth('\tx', 4), 4);
	assert.equal(indentWidth('\t\tx', 4), 8);
	assert.equal(indentWidth('\tx', 8), 8);
	// Two spaces then a tab still lands on the first stop, not past it.
	assert.equal(indentWidth('  \tx', 4), 4);
	assert.equal(indentWidth('     \tx', 4), 8);
});

test('indentWidth looks past the tags around the indent', () => {
	// Two tabs plus the space before the asterisk: nine columns.
	assert.equal(indentWidth('<span class="hljs-comment">\t\t * line</span>', 4), 9);
	assert.equal(indentWidth('<span class="hljs-keyword">const</span> x;', 4), 0);
});

test('indentWidth handles an empty and an all-whitespace line', () => {
	assert.equal(indentWidth('', 4), 0);
	assert.equal(indentWidth('\t\t', 4), 8);
});
