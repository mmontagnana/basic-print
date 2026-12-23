import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { buildDocument } from '../html';

const page = (body: string, scripts?: string) => buildDocument({
	title: 't', baseHref: 'file:///docs/', styles: ['p {}'], body, scripts, autoPrint: true,
});

test('only our scripts carry the number that lets them run, a new one each time', () => {
	const html = page('<script>theirs()</script><p onclick="theirs()">x</p>', '<script src="ours.js"></script>\n<script>\nours()</script>');
	const nonce = /script-src 'nonce-([^']+)'/.exec(html)![1];
	assert.ok(html.indexOf('Content-Security-Policy') < html.indexOf('<base'));
	assert.ok(html.includes('<script>theirs()</script>'));
	assert.ok(html.includes(`<script nonce="${nonce}" src="ours.js"></script>\n<script nonce="${nonce}">\nours()`));
	assert.equal(html.split(`<script nonce="${nonce}"`).length - 1, 3);
	assert.ok(!page('').includes(nonce));
});

test('links to headings are followed in the page, when there are any', () => {
	assert.match(page('<p><a data-href="#a" href="#a">A</a></p>'), /scrollIntoView/);
	assert.doesNotMatch(page('<p><a href="other.md#a">A</a></p>'), /scrollIntoView/);
});
