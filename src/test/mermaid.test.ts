import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { mermaidScripts, OWN_THEME, transformMermaid } from '../mermaid';

test('rewrites the built-in mermaid plugin output', () => {
	const { html, diagrams } = transformMermaid(
		'<p>Before</p>\n<pre class="mermaid" style="all: unset;">flowchart TD\n    A --&gt; B</pre>\n<p>After</p>');
	assert.equal(diagrams, 1);
	assert.equal(html, '<p>Before</p>\n<div class="mermaid">flowchart TD\n    A --&gt; B</div>\n<p>After</p>');
});

test('rewrites a plain mermaid code block, when the plugin is missing', () => {
	const { html, diagrams } = transformMermaid(
		'<pre><code data-line="3" class="code-line language-mermaid" dir="auto">graph LR\nA --&gt; B\n</code></pre>');
	assert.equal(diagrams, 1);
	assert.equal(html, '<div class="mermaid">graph LR\nA --&gt; B</div>');
});

test('counts a ::: mermaid container, already in shape', () => {
	const input = '<p>Before</p>\n<div class="mermaid">graph LR\nA --&gt; B</div>\n<p>After</p>';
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
	const input = '<p>No <code>mermaid</code> here.</p>';
	assert.deepEqual(transformMermaid(input), { html: input, diagrams: 0 });
});

test('draws on Mermaid\'s default theme, or on its base one with a colour theme\'s variables', () => {
	assert.match(mermaidScripts('file:///m.js', 9), /const coloured = \{[^\n]*"theme":"default"/);
	const coloured = mermaidScripts('file:///m.js', 9, { primaryColor: '#ffffff' });
	assert.match(coloured, /const coloured = \{[^\n]*"theme":"base"[^\n]*"primaryColor":"#ffffff"[^\n]*"fontSize":"9pt"/);
	assert.match(coloured, /const own = \{[^\n]*"theme":"default"/);
	assert.doesNotMatch(coloured.match(/const own = .*/)![0], /primaryColor/);
});

test('tells a diagram that names its own theme', () => {
	assert.ok(OWN_THEME.test("---\nconfig:\n    logLevel: 'debug'\n    theme: 'neutral'\n---\ngitGraph\n    commit"));
	assert.ok(OWN_THEME.test("%%{init: {'theme': 'forest'}}%%\nflowchart LR\n    A --> B"));
	assert.ok(OWN_THEME.test('%%{ init: { "theme": "dark" } }%%\npie\n    "A" : 1'));
	assert.ok(!OWN_THEME.test("---\nconfig:\n    themeVariables:\n        primaryColor: '#ff0000'\n---\nflowchart LR\n    A --> B"));
	assert.ok(!OWN_THEME.test('---\nconfig:\n    sankey:\n        showValues: false\n---\nsankey\n\nA,B,1'));
	assert.ok(!OWN_THEME.test('flowchart LR\n    A[theme: none] --> B'));
});

test('draws in Mermaid\'s grey neutral theme in black and white', () => {
	const scripts = mermaidScripts('file:///m.js', 9, 'monochrome');
	assert.match(scripts, /const coloured = \{[^\n]*"theme":"neutral"/);
	assert.doesNotMatch(scripts, /const coloured = \{[^\n]*"primaryColor"/);
});

test('names the fonts without quotes, for which Mermaid would discard the whole theme', () => {
	const [, family] = /"fontFamily":"(.*?)(?<!\\)"/.exec(mermaidScripts('file:///m.js', 9))!;
	assert.match(family, /Segoe UI/);
	assert.doesNotMatch(family, /["'\\]/);
});
