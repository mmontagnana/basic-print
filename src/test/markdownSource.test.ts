import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { extractCodeInner, splitHighlightedLines } from '../lines';
import { highlightMarkdownSource, markShortcutReferences, refineMarkdownSource, unescapeHtml } from '../markdownSource';

// highlight.js's Markdown grammar puts code in backticks, an indented block and
// a fenced block, fences included, each in one `hljs-code` span; the fixtures
// below follow it. The stand-in highlighter shows what it was asked to do.
const fake = async (code: string, language: string) => `[${language}:${code}]`;

test('leaves code in backticks as it is', async () => {
	const html = 'the rule <span class="hljs-code">`break-after: avoid`</span> is not working.';
	assert.equal(await refineMarkdownSource(html, fake), html);
});

test('highlights a fenced block in its language, marking the fences', async () => {
	const html = '<span class="hljs-code">```ts\nconst greeting: string = `hello ${name}`;\n// comment &amp; &lt;b&gt;\n```</span>\n';
	assert.equal(await refineMarkdownSource(html, fake),
		'<span class="basicprint-fence">```</span>ts\n'
		+ '[ts:const greeting: string = `hello ${name}`;\n// comment & <b>]\n'
		+ '<span class="basicprint-fence">```</span>\n');
});

test('leaves the body of a fence with no language as text', async () => {
	const html = '<span class="hljs-code">~~~\njust text &lt;here&gt;\n~~~</span>';
	assert.equal(await refineMarkdownSource(html, fake),
		'<span class="basicprint-fence">~~~</span>\njust text &lt;here&gt;\n<span class="basicprint-fence">~~~</span>');
});

test('handles longer fences, empty blocks and blocks left open', async () => {
	assert.equal(await refineMarkdownSource('<span class="hljs-code">````md\n```\n````</span>', fake),
		'<span class="basicprint-fence">````</span>md\n[md:```]\n<span class="basicprint-fence">````</span>');
	assert.equal(await refineMarkdownSource('<span class="hljs-code">```js\n```</span>', fake),
		'<span class="basicprint-fence">```</span>js\n<span class="basicprint-fence">```</span>');
	assert.equal(await refineMarkdownSource('<span class="hljs-code">```js\nlet a;\nlet b;</span>', fake),
		'<span class="basicprint-fence">```</span>js\n[js:let a;\nlet b;]');
});

test('takes the span off an indented block, as highlight.js finds one in list items', async () => {
	const html = '<span class="hljs-bullet">-</span> [ ] An unchecked box\n\n'
		+ '<span class="hljs-code">      Indented text box\n- [x] A checked box\n</span>\n';
	assert.equal(await refineMarkdownSource(html, fake),
		'<span class="hljs-bullet">-</span> [ ] An unchecked box\n\n'
		+ '      Indented text box\n- [x] A checked box\n\n');
});

test('unescapes what highlight.js escapes, and only that', () => {
	assert.equal(unescapeHtml('&lt;a href=&quot;x&quot;&gt; &#x27;y&#x27; &amp;lt; &nbsp;'), '<a href="x"> \'y\' &lt; &nbsp;');
});

test('colours formulas as the editor does, keeping them out of the Markdown', async () => {
	const asked: string[] = [];
	const highlighter = async (code: string, language: string) => {
		asked.push(`${language}:${code}`);
		return code.replace(/_/g, '<em>_</em>');
	};
	const html = await highlightMarkdownSource('T $a_1$\n\n$$\nx\n$$\nfine_', highlighter);
	const sign = (s: string) => `<span class="bp-tex-delimiter">${s}</span>`;
	const tex = (s: string) => `<span class="bp-tex">${s}</span>`;
	assert.equal(html, `T ${sign('$')}${tex('a<span class="bp-tex-operator">_</span><span class="bp-tex-number">1</span>')}${sign('$')}`
		+ `\n\n${sign('$$')}${tex('')}\n${tex('x')}\n${tex('')}${sign('$$')}\nfine<em>_</em>`);
	assert.equal(asked.length, 1);
	assert.ok(!asked[0].includes('a_1'));
	assert.equal(asked[0].split('\n').length, 6);
});

test('leaves a formula plain where the editor does, still out of the Markdown', async () => {
	const italic = async (code: string) => code.replace(/_/g, '<em>_</em>');
	assert.equal(await highlightMarkdownSource('# T $a_1$\n| $b_2$ |\nc $d_1 +\ne_2$', italic),
		'# T $a_1$\n| $b_2$ |\nc $d_1 +\ne_2$');
	// A quote's span closes at each line end, and a formula across lines survives it.
	const quote = async (code: string) => code.split('\n').map(line => `<q>${line.replace(/>/g, '&gt;')}</q>`).join('\n');
	assert.equal(await highlightMarkdownSource('> $$\n> x_1\n> $$', quote), '<q>&gt; $$</q>\n<q>&gt; x_1</q>\n<q>&gt; $$</q>');
});

test('colours a ```math block as a formula', async () => {
	assert.equal(await refineMarkdownSource('<span class="hljs-code">```math\nx^2\n```</span>', fake),
		'<span class="basicprint-fence">```</span>math\n'
		+ '<span class="bp-tex">x<span class="bp-tex-operator">^</span><span class="bp-tex-number">2</span></span>\n'
		+ '<span class="basicprint-fence">```</span>');
});

test('marks shortcut references, an alert\'s among them, as the editor does', () => {
	const quote = (s: string) => `<span class="hljs-quote">${s}</span>`;
	assert.equal(markShortcutReferences(quote('&gt; [!NOTE]')), quote('&gt; [<span class="hljs-string">!NOTE</span>]'));
	assert.equal(markShortcutReferences('See [note] and [a&amp;b].'),
		'See [<span class="hljs-string">note</span>] and [<span class="hljs-string">a&amp;b</span>].');
	// No spaces inside, nothing escaped, not before a link's ( or [.
	assert.equal(markShortcutReferences('- [ ] task, [two words], \\[x], [x\\]'), '- [ ] task, [two words], \\[x], [x\\]');
	const link = '[<span class="hljs-string">link</span>](<span class="hljs-link">http://x</span>)';
	assert.equal(markShortcutReferences(link), link);
	// Not in code, nor in a formula's colours.
	const code = '<span class="hljs-code">`a[i]`</span> <span class="bp-tex">[x]</span>';
	assert.equal(markShortcutReferences(code), code);
});

test('highlights as Markdown the continuation of a list item that highlight.js took for code', async () => {
	// What highlight.js gives for a nested item's continuation, indented four spaces.
	const html = '<span class="hljs-bullet">  -</span> the pairs:\n'
		+ '<span class="hljs-code">    `pairs`, else **brackets**.\n  - next\n- **Several**</span>\n';
	const markdown = async (code: string) => code
		.replace(/`[^`]+`/g, m => `<span class="hljs-code">${m}</span>`)
		.replace(/\*\*[^*]+\*\*/g, m => `<span class="hljs-strong">${m}</span>`);
	assert.equal(await refineMarkdownSource(html, markdown),
		'<span class="hljs-bullet">  -</span> the pairs:\n'
		+ '    <span class="hljs-code">`pairs`</span>, else <span class="hljs-strong">**brackets**</span>.\n'
		+ '  - next\n- <span class="hljs-strong">**Several**</span>\n');
});

// A code block deep in a list with two `$` in it, a YAML block ending in a
// string, and a formula; and what markdown.api.render gave for each piece
// highlighted, verbatim (VS Code 1.151) but for the empty Mermaid span on top.
const SOURCE = '1. Run:\n    ```js\n    const a = $(\'x\').add($(\'y\'));\n\n    foo();\n    ```\n\n```yaml\na: |\n  text\n```\n\nThe end, $a_1$.';
const RENDERED = new Map([
	['markdown:1. Run:\n    ```js\n    const a = \uE400\uE410\uE402\uE410\uE401(\'y\'));\n\n    foo();\n    ```\n\n```yaml\na: |\n  text\n```\n\nThe end, \uE400\uE411\uE402\uE410\uE401.',
		'<pre><code data-line="0" class="code-line language-markdown" dir="auto"><span class="hljs-bullet">1.</span> Run:\n<span class="hljs-code">    ```js\n    const a = \uE400\uE410\uE402\uE410\uE401(&#x27;y&#x27;));\n</span>\n<span class="hljs-code">    foo();\n    ```\n</span>\n<span class="hljs-code">```yaml\na: |\n  text\n```</span>\n\nThe end, \uE400\uE411\uE402\uE410\uE401.\n</code></pre>\n'],
	['markdown:```js\nconst a = \uE400\uE410\uE402\uE410\uE401(\'y\'));\n',
		'<pre><code data-line="0" class="code-line language-markdown" dir="auto"><span class="hljs-code">```js\nconst a = \uE400\uE410\uE402\uE410\uE401(&#x27;y&#x27;));\n\n</span></code></pre>\n'],
	['markdown:foo();\n```\n',
		'<pre><code data-line="0" class="code-line language-markdown" dir="auto">foo();\n<span class="hljs-code">```\n\n</span></code></pre>\n'],
	['yaml:a: |\n  text',
		'<pre><code data-line="0" class="code-line language-yaml" dir="auto"><span class="hljs-attr">a:</span> <span class="hljs-string">|\n  text\n</span></code></pre>\n'],
	['js:const a = $(\'x\').add($(\'y\'));\n',
		'<pre><code data-line="0" class="code-line language-js" dir="auto"><span class="hljs-keyword">const</span> a = $(<span class="hljs-string">&#x27;x&#x27;</span>).<span class="hljs-title function_">add</span>($(<span class="hljs-string">&#x27;y&#x27;</span>));\n\n</code></pre>\n'],
]);

test('changes neither the lines nor a character of the source, with the renderer\'s own output', async () => {
	const html = await highlightMarkdownSource(SOURCE, async (code, language) => {
		const rendered = RENDERED.get(`${language}:${code}`);
		assert.ok(rendered, `not captured: ${language}:${code}`);
		return extractCodeInner(rendered);
	});
	const lines = splitHighlightedLines(`${html}\n`).map(line => unescapeHtml(line.replace(/<[^>]*>/g, '')));
	assert.deepEqual(lines, SOURCE.split('\n'));
	// The formula is coloured as one, the code is not.
	assert.equal(html.match(/bp-tex-delimiter/g)?.length, 2);
});
