import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { transformAlerts } from '../alerts';

/** Verbatim output of markdown.api.render without any alert plugin installed. */
const RENDERED = `<blockquote data-line="2" class="code-line" dir="auto">
<p data-line="2" class="code-line" dir="auto">[!NOTE]
A note.</p>
</blockquote>`;

test('rewrites a rendered blockquote into alert markup', () => {
	const html = transformAlerts(RENDERED);
	assert.match(html, /<div class="markdown-alert markdown-alert-note">/);
	assert.match(html, /<p class="markdown-alert-title"><svg[^>]*>.*<\/svg>Note<\/p>/);
	assert.match(html, /<p data-line="2" class="code-line" dir="auto">A note\.<\/p>/);
	assert.doesNotMatch(html, /blockquote/);
	assert.doesNotMatch(html, /\[!NOTE\]/);
});

test('handles all five kinds', () => {
	for (const kind of ['NOTE', 'TIP', 'IMPORTANT', 'WARNING', 'CAUTION']) {
		const html = transformAlerts(`<blockquote>\n<p>[!${kind}]\nText.</p>\n</blockquote>`);
		assert.match(html, new RegExp(`markdown-alert-${kind.toLowerCase()}"`), kind);
		assert.match(html, /markdown-alert-title/, kind);
	}
});

test('drops the paragraph when the marker stands alone', () => {
	const html = transformAlerts('<blockquote>\n<p>[!TIP]</p>\n<p>Body.</p>\n</blockquote>');
	assert.match(html, /<p class="markdown-alert-title"><svg[^>]*>.*<\/svg>Tip<\/p>/);
	assert.match(html, /<p>Body\.<\/p>/);
	assert.doesNotMatch(html, /<p><\/p>/);
});

test('leaves an ordinary blockquote alone', () => {
	const quote = '<blockquote>\n<p>Just a quote.</p>\n</blockquote>';
	assert.equal(transformAlerts(quote), quote);
});

test('is a no-op when the plugin already produced the markup', () => {
	const already = '<div class="markdown-alert markdown-alert-tip">\n'
		+ '<p class="markdown-alert-title">Tip</p>\n<p>Text.</p>\n</div>';
	assert.equal(transformAlerts(already), already);
});

test('keeps inline markup and entities in the body', () => {
	const html = transformAlerts(
		'<blockquote>\n<p>[!WARNING]\nUse <code>a &lt; b</code> and <strong>bold</strong>.</p>\n</blockquote>');
	assert.match(html, /<code>a &lt; b<\/code>/);
	assert.match(html, /<strong>bold<\/strong>/);
});

test('transforms several alerts in one document', () => {
	const html = transformAlerts(
		'<h1>T</h1>\n<blockquote>\n<p>[!NOTE]\nOne.</p>\n</blockquote>\n<p>middle</p>\n'
		+ '<blockquote>\n<p>[!CAUTION]\nTwo.</p>\n</blockquote>');
	assert.equal((html.match(/<div class="markdown-alert markdown-alert-/g) ?? []).length, 2);
	assert.match(html, /<p>middle<\/p>/);
	assert.doesNotMatch(html, /blockquote/);
});

test('handles a quote nested inside an alert', () => {
	const html = transformAlerts(
		'<blockquote>\n<p>[!TIP]\nA tip.</p>\n<blockquote>\n<p>inner</p>\n</blockquote>\n</blockquote>');
	assert.match(html, /markdown-alert-tip/);
	assert.match(html, /<blockquote>\n<p>inner<\/p>\n<\/blockquote>/);
	assert.match(html, /<\/div>$/);
});

test('handles an alert nested inside a quote', () => {
	const html = transformAlerts(
		'<blockquote>\n<p>outside</p>\n<blockquote>\n<p>[!NOTE]\ninside</p>\n</blockquote>\n</blockquote>');
	assert.match(html, /^<blockquote>/);
	assert.match(html, /markdown-alert-note/);
});

test('ignores an unknown marker', () => {
	const quote = '<blockquote>\n<p>[!ATTENTION]\nText.</p>\n</blockquote>';
	assert.equal(transformAlerts(quote), quote);
});

test('each kind gets its own icon, in the title colour', () => {
	const shapes = new Set<string>();
	for (const kind of ['NOTE', 'TIP', 'IMPORTANT', 'WARNING', 'CAUTION']) {
		const html = transformAlerts(`<blockquote>\n<p>[!${kind}]\nText.</p>\n</blockquote>`);
		const svg = /<svg[\s\S]*?<\/svg>/.exec(html);
		assert.ok(svg, `no icon for ${kind}`);
		// fill="none" must sit on the group, or the stylesheet's `fill:
		// currentColor` on the svg turns the outline into a solid blob.
		assert.match(svg[0], /<g fill="none" stroke="currentColor"/, kind);
		assert.match(svg[0], /viewBox="0 0 16 16"/, kind);
		assert.match(svg[0], /aria-hidden="true"/, kind);
		shapes.add(svg[0]);
	}
	assert.equal(shapes.size, 5, 'two kinds share the same icon');
});

test('the icon does not disturb the body of the alert', () => {
	const html = transformAlerts('<blockquote>\n<p>[!NOTE]\nBody.</p>\n</blockquote>');
	assert.equal((html.match(/<svg/g) ?? []).length, 1);
	assert.match(html, /<\/svg>Note<\/p>\n<p>Body\.<\/p>/);
});
