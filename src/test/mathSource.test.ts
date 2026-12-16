import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { highlightMath, mathRanges } from '../mathSource';

const found = (source: string) => mathRanges(source).map(range => source.slice(range.start, range.end));

test('finds formulas in the text, as markdown-math does', () => {
	assert.deepEqual(found('Energy $E = mc^2$, and $$\\sum_k k$$ inline.'), ['$E = mc^2$', '$$\\sum_k k$$']);
	assert.deepEqual(found('On two lines: $a_1 +\nb_2$ end.'), ['$a_1 +\nb_2$']);
	assert.deepEqual(found('## Title with $x_1$'), ['$x_1$']);
	// markdown-math takes "5 $ and 10 $" for a formula: spaces inside do not stop it.
	assert.deepEqual(found('costs 5 $ and 10 $ in all'), ['$ and 10 $']);
});

test('passes over what is no formula', () => {
	assert.deepEqual(found('price 5$ and a$b$c, \\$x\\$, $$ empty'), []);
	assert.deepEqual(found('code `$x_1$` and ``a ` $y$ ``'), []);
	assert.deepEqual(found('One $ alone\n\nAnd another $'), []);
	assert.deepEqual(found('```bash\necho $HOME $PATH\n```\n$z$'), ['$z$']);
});

test('finds $$ blocks, on one line or several', () => {
	assert.deepEqual(found('Before\n\n$$\n\\int_0^1 x\\,dx\n$$\n\nafter $y$'), ['$$\n\\int_0^1 x\\,dx\n$$', '$y$']);
	assert.deepEqual(found('  $$ a^2 + b^2 $$  \ntext'), ['$$ a^2 + b^2 $$']);
	assert.deepEqual(found('$$\n\\begin{align}\na &= b \\\\\n\\end{align}\n$$'), ['$$\n\\begin{align}\na &= b \\\\\n\\end{align}\n$$']);
});

// Each token as the editor's grammar scopes it, read with Developer: Inspect
// Editor Tokens and Scopes and VS Code's TextMate engine, on VS Code 1.151.
const tokens = (html: string) => [...html
	// The embedded formula's own span, around all the others.
	.replace('<span class="bp-tex">', '').replace(/<\/span>(?=(<span class="bp-tex-delimiter">[^<]*<\/span>)?$)/, '')
	.matchAll(/<span class="([^"]+)">([^<]*)<\/span>|([^<]+)/g)]
	.map(m => m[1] ? `${m[1].replace('bp-tex-', '')}:${m[2]}` : m[3]);

test('colours a function, its arguments, constants and numbers', () => {
	assert.deepEqual(tokens(highlightMath('\\boxed{x = 42}')),
		['function-sign:\\', 'function:boxed', 'arguments:{', 'x = ', 'number:42', 'arguments:}']);
	assert.deepEqual(tokens(highlightMath('\\qquad \\frac{\\rho}{b}')),
		['constant-sign:\\', 'constant:qquad', ' ', 'function-sign:\\', 'function:frac', 'arguments:{',
			'constant-sign:\\', 'constant:rho', 'arguments:}', 'brace:{', 'b', 'brace:}']);
});

test('follows the grammar where it surprises', () => {
	// An underscore belongs to the name: \sum_{ opens a function.
	assert.deepEqual(tokens(highlightMath('\\sum_{k=1}')),
		['function-sign:\\', 'function:sum_', 'arguments:{', 'k=', 'number:1', 'arguments:}']);
	// \varepsilon_0 has no word boundary after the underscore: a general constant.
	assert.deepEqual(tokens(highlightMath('\\varepsilon_0')),
		['other-sign:\\', 'other:varepsilon', 'operator:_', 'number:0']);
	// The first } ends a function's arguments, even an inner one.
	assert.deepEqual(tokens(highlightMath('\\text{a{b}c}')),
		['function-sign:\\', 'function:text', 'arguments:{', 'a', 'brace:{', 'b', 'arguments:}', 'c', 'brace:}']);
});

test('colours comments, line ends and delimiters, and escapes', () => {
	assert.deepEqual(tokens(highlightMath('$$\na & b \\\\\nc % note <x>\n$$')),
		['delimiter:$$', '\na &amp; b ', 'separator:\\\\', '\nc ', 'comment-sign:%', 'comment: note &lt;x&gt;', '\n', 'delimiter:$$']);
	assert.deepEqual(tokens(highlightMath('$(a)$')), ['delimiter:$', 'paren:(', 'a', 'paren:)', 'delimiter:$']);
});
