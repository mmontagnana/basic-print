import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { hasMath, katexStylesheet, mathStyles } from '../katex';

test('tells a page with formulas from one without', () => {
	assert.equal(hasMath('<p>Area <span class="katex"><span class="katex-mathml">…</span></span></p>'), true);
	assert.equal(hasMath('<p class="katex-display"><span class="katex">…</span></p>'), true);
	assert.equal(hasMath('<span class="katex-error" title="\\frac{1}{">…</span>'), false);
	assert.equal(hasMath('<p>It costs 5 $ and 10 $.</p>'), false);
	assert.equal(hasMath('<pre><code>class=&quot;katex&quot;</code></pre>'), false);
});

test('finds KaTeX\'s stylesheet among the preview styles', () => {
	assert.equal(katexStylesheet({
		contributes: { 'markdown.previewStyles': ['./notebook-out/katex.min.css', './preview-styles/index.css'] },
	}), './notebook-out/katex.min.css');
	assert.equal(katexStylesheet({ contributes: { 'markdown.previewStyles': ['./preview-styles/index.css'] } }), undefined);
	assert.equal(katexStylesheet({ contributes: {} }), undefined);
	assert.equal(katexStylesheet(undefined), undefined);
});

test('links KaTeX\'s stylesheet, or hides the HTML when there is none', () => {
	const url = 'file:///Applications/Visual%20Studio%20Code.app/Contents/Resources/app/extensions/markdown-math/notebook-out/katex.min.css';
	assert.deepEqual(mathStyles(url, '.own {}'), [`@import url("${url}");`, '.own {}']);
	assert.deepEqual(mathStyles(undefined, '.own {}'), ['.katex-html { display: none; }']);
});
