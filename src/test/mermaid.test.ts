import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { transformMermaid } from '../mermaid';

test('rewrites the built-in mermaid plugin output', () => {
	const { html, diagrams } = transformMermaid(
		'<p>Prima</p>\n<pre class="mermaid" style="all: unset;">flowchart TD\n    A --&gt; B</pre>\n<p>Dopo</p>');
	assert.equal(diagrams, 1);
	assert.equal(html, '<p>Prima</p>\n<div class="mermaid">flowchart TD\n    A --&gt; B</div>\n<p>Dopo</p>');
});

test('rewrites a plain mermaid code block, when the plugin is missing', () => {
	const { html, diagrams } = transformMermaid(
		'<pre><code data-line="3" class="code-line language-mermaid" dir="auto">graph LR\nA --&gt; B\n</code></pre>');
	assert.equal(diagrams, 1);
	assert.equal(html, '<div class="mermaid">graph LR\nA --&gt; B</div>');
});

test('counts a ::: mermaid container, already in shape', () => {
	const input = '<p>Prima</p>\n<div class="mermaid">graph LR\nA --&gt; B</div>\n<p>Dopo</p>';
	assert.deepEqual(transformMermaid(input), { html: input, diagrams: 1 });
});

test('counts every diagram and leaves other code alone', () => {
	const code = '<pre><code class="code-line language-typescript">const a = 1;</code></pre>';
	const { html, diagrams } = transformMermaid(
		`<pre class="mermaid">graph TD\nA</pre>\n${code}\n<pre class="mermaid">graph LR\nB</pre>\n<div class="mermaid">pie\n"A" : 1</div>`);
	assert.equal(diagrams, 3);
	assert.ok(html.includes(code));
	assert.doesNotMatch(html, /<pre class="mermaid"/);
});

test('is a no-op without diagrams', () => {
	const input = '<p>Niente <code>mermaid</code> qui.</p>';
	assert.deepEqual(transformMermaid(input), { html: input, diagrams: 0 });
});
