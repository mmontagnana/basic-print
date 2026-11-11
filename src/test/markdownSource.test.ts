import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { refineMarkdownSource, unescapeHtml } from '../markdownSource';

// highlight.js's Markdown grammar puts code in backticks, an indented block and
// a fenced block, fences included, each in one `hljs-code` span; the fixtures
// below follow it. The stand-in highlighter shows what it was asked to do.
const fake = async (code: string, language: string) => `[${language}:${code}]`;

test('leaves code in backticks as it is', async () => {
	const html = 'la regola <span class="hljs-code">`break-after: avoid`</span> non sta funzionando.';
	assert.equal(await refineMarkdownSource(html, fake), html);
});

test('highlights a fenced block in its language, marking the fences', async () => {
	const html = '<span class="hljs-code">```ts\nconst saluto: string = `ciao ${nome}`;\n// commento &amp; &lt;b&gt;\n```</span>\n';
	assert.equal(await refineMarkdownSource(html, fake),
		'<span class="basicprint-fence">```</span>ts\n'
		+ '[ts:const saluto: string = `ciao ${nome}`;\n// commento & <b>]\n'
		+ '<span class="basicprint-fence">```</span>\n');
});

test('leaves the body of a fence with no language as text', async () => {
	const html = '<span class="hljs-code">~~~\nsolo testo &lt;qui&gt;\n~~~</span>';
	assert.equal(await refineMarkdownSource(html, fake),
		'<span class="basicprint-fence">~~~</span>\nsolo testo &lt;qui&gt;\n<span class="basicprint-fence">~~~</span>');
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
	const html = '<span class="hljs-bullet">-</span> [ ] Un check disattivo\n\n'
		+ '<span class="hljs-code">      Box di testo rientrato\n- [x] Un check attivo\n</span>\n';
	assert.equal(await refineMarkdownSource(html, fake),
		'<span class="hljs-bullet">-</span> [ ] Un check disattivo\n\n'
		+ '      Box di testo rientrato\n- [x] Un check attivo\n\n');
});

test('unescapes what highlight.js escapes, and only that', () => {
	assert.equal(unescapeHtml('&lt;a href=&quot;x&quot;&gt; &#x27;y&#x27; &amp;lt; &nbsp;'), '<a href="x"> \'y\' &lt; &nbsp;');
});
