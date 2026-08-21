import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { transformAlerts } from '../alerts';

/** Verbatim output of markdown.api.render without any alert plugin installed. */
const RENDERED = `<blockquote data-line="2" class="code-line" dir="auto">
<p data-line="2" class="code-line" dir="auto">[!NOTE]
Nota.</p>
</blockquote>`;

test('rewrites a rendered blockquote into alert markup', () => {
	const html = transformAlerts(RENDERED);
	assert.match(html, /<div class="markdown-alert markdown-alert-note">/);
	assert.match(html, /<p class="markdown-alert-title"><svg[^>]*>.*<\/svg>Note<\/p>/);
	assert.match(html, /<p data-line="2" class="code-line" dir="auto">Nota\.<\/p>/);
	assert.doesNotMatch(html, /blockquote/);
	assert.doesNotMatch(html, /\[!NOTE\]/);
});

test('handles all five kinds', () => {
	for (const kind of ['NOTE', 'TIP', 'IMPORTANT', 'WARNING', 'CAUTION']) {
		const html = transformAlerts(`<blockquote>\n<p>[!${kind}]\nTesto.</p>\n</blockquote>`);
		assert.match(html, new RegExp(`markdown-alert-${kind.toLowerCase()}"`), kind);
		assert.match(html, /markdown-alert-title/, kind);
	}
});

test('drops the paragraph when the marker stands alone', () => {
	const html = transformAlerts('<blockquote>\n<p>[!TIP]</p>\n<p>Corpo.</p>\n</blockquote>');
	assert.match(html, /<p class="markdown-alert-title"><svg[^>]*>.*<\/svg>Tip<\/p>/);
	assert.match(html, /<p>Corpo\.<\/p>/);
	assert.doesNotMatch(html, /<p><\/p>/);
});

test('leaves an ordinary blockquote alone', () => {
	const quote = '<blockquote>\n<p>Solo una citazione.</p>\n</blockquote>';
	assert.equal(transformAlerts(quote), quote);
});

test('is a no-op when the plugin already produced the markup', () => {
	const already = '<div class="markdown-alert markdown-alert-tip">\n'
		+ '<p class="markdown-alert-title">Tip</p>\n<p>Testo.</p>\n</div>';
	assert.equal(transformAlerts(already), already);
});

test('keeps inline markup and entities in the body', () => {
	const html = transformAlerts(
		'<blockquote>\n<p>[!WARNING]\nUsa <code>a &lt; b</code> e <strong>grassetto</strong>.</p>\n</blockquote>');
	assert.match(html, /<code>a &lt; b<\/code>/);
	assert.match(html, /<strong>grassetto<\/strong>/);
});

test('transforms several alerts in one document', () => {
	const html = transformAlerts(
		'<h1>T</h1>\n<blockquote>\n<p>[!NOTE]\nUno.</p>\n</blockquote>\n<p>mezzo</p>\n'
		+ '<blockquote>\n<p>[!CAUTION]\nDue.</p>\n</blockquote>');
	assert.equal((html.match(/<div class="markdown-alert markdown-alert-/g) ?? []).length, 2);
	assert.match(html, /<p>mezzo<\/p>/);
	assert.doesNotMatch(html, /blockquote/);
});

test('handles a quote nested inside an alert', () => {
	const html = transformAlerts(
		'<blockquote>\n<p>[!TIP]\nSuggerimento.</p>\n<blockquote>\n<p>interna</p>\n</blockquote>\n</blockquote>');
	assert.match(html, /markdown-alert-tip/);
	assert.match(html, /<blockquote>\n<p>interna<\/p>\n<\/blockquote>/);
	assert.match(html, /<\/div>$/);
});

test('handles an alert nested inside a quote', () => {
	const html = transformAlerts(
		'<blockquote>\n<p>fuori</p>\n<blockquote>\n<p>[!NOTE]\ndentro</p>\n</blockquote>\n</blockquote>');
	assert.match(html, /^<blockquote>/);
	assert.match(html, /markdown-alert-note/);
});

test('ignores an unknown marker', () => {
	const quote = '<blockquote>\n<p>[!ATTENZIONE]\nTesto.</p>\n</blockquote>';
	assert.equal(transformAlerts(quote), quote);
});

test('each kind gets its own icon, in the title colour', () => {
	const shapes = new Set<string>();
	for (const kind of ['NOTE', 'TIP', 'IMPORTANT', 'WARNING', 'CAUTION']) {
		const html = transformAlerts(`<blockquote>\n<p>[!${kind}]\nTesto.</p>\n</blockquote>`);
		const svg = /<svg[\s\S]*?<\/svg>/.exec(html);
		assert.ok(svg, `nessuna icona per ${kind}`);
		// fill="none" must sit on the group, or the stylesheet's `fill:
		// currentColor` on the svg turns the outline into a solid blob.
		assert.match(svg[0], /<g fill="none" stroke="currentColor"/, kind);
		assert.match(svg[0], /viewBox="0 0 16 16"/, kind);
		assert.match(svg[0], /aria-hidden="true"/, kind);
		shapes.add(svg[0]);
	}
	assert.equal(shapes.size, 5, 'due tipi condividono la stessa icona');
});

test('the icon does not disturb the body of the alert', () => {
	const html = transformAlerts('<blockquote>\n<p>[!NOTE]\nCorpo.</p>\n</blockquote>');
	assert.equal((html.match(/<svg/g) ?? []).length, 1);
	assert.match(html, /<\/svg>Note<\/p>\n<p>Corpo\.<\/p>/);
});
