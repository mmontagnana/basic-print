import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { NotebookCell, NotebookOutput, NotebookRender, notebookHtml, outputHtml, withAttachments, withoutScripts } from '../notebook';

const bytes = (text: string) => new TextEncoder().encode(text);
const out = (items: Record<string, string | Uint8Array>, metadata?: Record<string, unknown>): NotebookOutput => ({
	items: Object.entries(items).map(([mime, data]) => ({ mime, data: typeof data === 'string' ? bytes(data) : data })),
	metadata,
});
const markdown = async (text: string) => `<p>${text}</p>`;
const render: NotebookRender = {
	markdown,
	code: async (text, language) => text.split('\n').map(line => `<${language}>${line}`),
	codeBlock: lines => `<pre>${lines.join('\n')}</pre>`,
};

test('prints Markdown cells flat and code cells in a box, the count beside it', async () => {
	const cells: NotebookCell[] = [
		{ kind: 'markup', source: '# Title', language: 'markdown', outputs: [] },
		{ kind: 'code', source: 'x = 1\nx', language: 'python', executionOrder: 3, outputs: [out({ 'text/plain': '1' })] },
		{ kind: 'code', source: 'y', language: 'python', outputs: [] },
	];
	const { html, diagrams } = await notebookHtml(cells, true, render);
	assert.equal(diagrams, 0);
	assert.equal(html, '<div class="nb nb-counted">\n<p># Title</p>\n'
		+ '<div class="nb-cell"><div class="nb-count">[3]</div><div class="nb-source"><pre><python>x = 1\n<python>x</pre></div>\n'
		+ '<div class="nb-outputs">\n<pre class="nb-text">1</pre>\n</div></div>\n'
		+ '<div class="nb-cell"><div class="nb-source"><pre><python>y</pre></div></div>\n</div>');
});

test('leaves room for counts only when a cell has one, and outputs out when asked', async () => {
	const cells: NotebookCell[] = [{ kind: 'code', source: 'x', language: 'python', outputs: [out({ 'text/plain': '1' })] }];
	const { html } = await notebookHtml(cells, false, render);
	assert.equal(html, '<div class="nb">\n<div class="nb-cell"><div class="nb-source"><pre><python>x</pre></div></div>\n</div>');
});

test('counts the Mermaid diagrams of Markdown cells', async () => {
	const mermaid = { ...render, markdown: async () => '<pre class="mermaid" style="all: unset;">graph LR</pre>' };
	const { html, diagrams } = await notebookHtml([{ kind: 'markup', source: '', language: 'markdown', outputs: [] }], true, mermaid);
	assert.equal(diagrams, 1);
	assert.match(html, /<div class="mermaid">graph LR<\/div>/);
});

test('a widget is said to be interactive, whatever text comes with it', async () => {
	assert.equal(await outputHtml(out({ 'application/vnd.jupyter.widget-view+json': '{}', 'text/plain': 'IntSlider(value=7)' }), markdown),
		'<p class="nb-note">Interactive output, not printable.</p>');
	assert.equal(await outputHtml(out({ 'application/javascript': 'alert(1)' }), markdown),
		'<p class="nb-note">Interactive output, not printable.</p>');
});

test('prefers a picture to HTML, and gives it the size Jupyter asks for', async () => {
	const html = await outputHtml(out({ 'text/html': '<div id="plot"></div>', 'image/png': new Uint8Array([1, 2, 3]) },
		{ 'image/png': { width: 400.4, height: 300 } }), markdown);
	assert.equal(html, '<div class="nb-image"><img src="data:image/png;base64,AQID" alt="" width="400" height="300"></div>');
});

test('prints HTML without its scripts, or falls back when nothing is left', async () => {
	assert.equal(await outputHtml(out({ 'text/html': '<table class="dataframe"></table><script>x()</script>', 'text/plain': 'df' }), markdown),
		'<div class="nb-html"><table class="dataframe"></table></div>');
	assert.equal(await outputHtml(out({ 'text/html': '<div id="p"></div><script>plot()</script>', 'text/plain': '<Figure>' }), markdown),
		'<pre class="nb-text">&lt;Figure&gt;</pre>');
});

test('streams in their colours, joined, a final line break dropped', async () => {
	const stream = { items: [{ mime: 'application/vnd.code.notebook.stdout', data: bytes('a\n') },
		{ mime: 'application/vnd.code.notebook.stdout', data: bytes('\x1b[31mb\x1b[0m\n') }] };
	assert.equal(await outputHtml(stream, markdown), '<pre class="nb-text">a\n<span style="color: #cd3131">b</span></pre>');
	assert.equal(await outputHtml(out({ 'application/vnd.code.notebook.stderr': 'warn\n' }), markdown),
		'<pre class="nb-text nb-stderr">warn</pre>');
});

test('an error prints its traceback, or its name and message without one', async () => {
	const error = (value: object) => out({ 'application/vnd.code.notebook.error': JSON.stringify(value) });
	assert.equal(await outputHtml(error({ name: 'E', message: 'm', stack: '\x1b[0;31mE\x1b[0m: m' }), markdown),
		'<pre class="nb-text nb-error"><span style="color: #cd3131">E</span>: m</pre>');
	assert.equal(await outputHtml(error({ name: 'E', message: 'm' }), markdown), '<pre class="nb-text nb-error">E: m</pre>');
});

test('Markdown and LaTeX go through the Markdown renderer, LaTeX in dollars', async () => {
	assert.equal(await outputHtml(out({ 'text/markdown': '**b**', 'text/plain': 'x' }), markdown), '<div class="nb-markdown"><p>**b**</p></div>');
	assert.equal(await outputHtml(out({ 'text/latex': '$x^2$' }), markdown), '<div class="nb-markdown"><p>$x^2$</p></div>');
	assert.equal(await outputHtml(out({ 'text/latex': '\\begin{align}a\\end{align}' }), markdown),
		'<div class="nb-markdown"><p>$$\n\\begin{align}a\\end{align}\n$$</p></div>');
});

test('JSON is indented', async () => {
	assert.equal(await outputHtml(out({ 'application/json': '{"a":[1]}' }), markdown), '<pre class="nb-text">{\n  &quot;a&quot;: [\n    1\n  ]\n}</pre>');
});

test('scripts and event handlers go, text that looks like one stays', () => {
	assert.equal(withoutScripts('<p onclick="go()" class="x">phone = 3</p><script src="a.js"></script><SCRIPT>b()</SCRIPT><img src=a onerror=c()>'),
		'<p class="x">phone = 3</p><img src=a>');
});

test('pictures pasted into a cell are written into the page', () => {
	const attachments = { 'a b.png': { 'image/png': 'AAAA' } };
	assert.equal(withAttachments('<img src="attachment:a%20b.png" alt="x"><img src="attachment:gone.png">', attachments),
		'<img src="data:image/png;base64,AAAA" alt="x"><img src="attachment:gone.png">');
	assert.equal(withAttachments('<img src="attachment:a.png">', undefined), '<img src="attachment:a.png">');
});

test('a pasted picture is found whatever its name: `&` as an entity, `%` escaped or not', () => {
	const attachments = { 'a&b.png': { 'image/png': 'AAAA' }, '100%.png': { 'image/png': 'BBBB' } };
	assert.equal(withAttachments('<img src="attachment:a&amp;b.png">', attachments), '<img src="data:image/png;base64,AAAA">');
	assert.equal(withAttachments('<img src="attachment:100%25.png">', attachments), '<img src="data:image/png;base64,BBBB">');
	assert.equal(withAttachments('<img src="attachment:100%.png">', attachments), '<img src="data:image/png;base64,BBBB">');
});

test('a page in a frame is said to be interactive: the printout does not load it', async () => {
	assert.equal(await outputHtml(out({ 'text/html': '<div><iframe srcdoc="&lt;script&gt;map()&lt;/script&gt;"></iframe></div>', 'text/plain': '<folium.Map>' }), markdown),
		'<p class="nb-note">Interactive output, not printable.</p>');
});
