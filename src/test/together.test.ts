import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { footerCss } from '../footer';
import { absoluteUrls, closeOpenTags, PrintPart, togetherBody, togetherTitle, TURN_SCRIPT, uniqueIds } from '../together';

const part = (title: string, body: string, more: Partial<PrintPart> = {}): PrintPart => ({
	title, body, baseHref: 'file:///docs/', file: title, heading: title, styles: [], variables: {}, markdown: true, ...more,
});

test('gives each file a section on pages of its own, under its path', () => {
	const html = togetherBody([
		part('a.md', '<p>a</p>', { variables: { '--md-size-base': '11pt', '--md-tab-size': '2' } }),
		part('b.ts', '<p>b</p>', { heading: undefined }),
	]);
	assert.equal(html, '<section class="basicprint-file" data-page="basicprint-1" style="page: basicprint-1; --md-tab-size: 2">\n'
		+ '<header class="basicprint-header">a.md</header>\n<p>a</p>\n</section>\n'
		+ '<section class="basicprint-file" data-page="basicprint-2" style="page: basicprint-2">\n<p>b</p>\n</section>');
	assert.match(footerCss('full', 'b.ts', '1/1/2027', 'basicprint-2'), /^@page basicprint-2 \{\n {2}@top-center \{ content: ""; \}\n {2}@bottom-left \{ content: "b\.ts"; \}/);
});

test('marks a landscape table, for the script to turn its pages', () => {
	const html = togetherBody([part('a.csv', '', { landscape: true }), part('b.csv', '', { landscape: false })]);
	assert.deepEqual([...html.matchAll(/data-page="([^"]+)" data-landscape /g)].map(match => match[1]), ['basicprint-1']);
	assert.match(TURN_SCRIPT, /\.join\('\\n'\)/);
});

test('names the printout after its first file', () => {
	assert.equal(togetherTitle([part('a.md', '')]), 'a.md');
	assert.equal(togetherTitle([part('a.md', ''), part('b.md', ''), part('c.md', '')]), 'a.md and 2 more');
});

test('resolves relative pictures and links from the file\'s own folder', () => {
	const base = 'file:///my%20docs/guide/';
	assert.equal(absoluteUrls('<img src="../a b.png" alt="src=x.png"><a href=\'b.md#c\'>b</a>', base),
		'<img src="file:///my%20docs/a%20b.png" alt="src=x.png"><a href=\'file:///my%20docs/guide/b.md#c\'>b</a>');
	assert.equal(absoluteUrls('<source srcset="a.png, b.png 2x"><img src=c.png>', base),
		'<source srcset="file:///my%20docs/guide/a.png, file:///my%20docs/guide/b.png 2x"><img src="file:///my%20docs/guide/c.png">');
	for (const html of ['<a href="#x">', '<a href="https://a.b/c">', '<img src="data:image/png;base64,AA">', '<p title="a > b src=c">src="d"</p>', '<img src="">']) {
		assert.equal(absoluteUrls(html, base), html);
	}
	assert.equal(absoluteUrls('<a href="a.md">', 'vscode-remote://ssh-remote%2Bhost/home/me/'), '<a href="vscode-remote://ssh-remote%2Bhost/home/me/a.md">');
});

test('renames an id an earlier file has used, with the links to it', () => {
	const taken = new Set<string>();
	const first = '<h2 id="setup">Setup</h2><a href="#setup">s</a>';
	assert.equal(uniqueIds(first, 'p1', taken), first);
	assert.equal(uniqueIds('<h2 id="setup">Setup</h2><h2 id="own">Own</h2><a href="#setup">s</a><a href="#own">o</a>', 'p2', taken),
		'<h2 id="p2-setup">Setup</h2><h2 id="own">Own</h2><a href="#p2-setup">s</a><a href="#own">o</a>');
	// The renderer writes an accent in a heading's id as it is, and escaped in a link.
	uniqueIds('<h2 id="perché">', 'p3', taken);
	assert.equal(uniqueIds('<h2 id="perché"><a href="#perch%C3%A9">', 'p4', taken), '<h2 id="p4-perché"><a href="#p4-perch%C3%A9">');
	assert.equal(uniqueIds('<g id="own"/><rect fill="url(#own)"/>', 'p5', taken), '<g id="p5-own"/><rect fill="url(#p5-own)"/>');
});

test('closes what would run on into the next file, a comment first of all', () => {
	assert.equal(closeOpenTags('<p>a</p>\n<!-- never closed'), '<p>a</p>\n<!-- never closed-->');
	assert.equal(closeOpenTags('<p><b>bold <i>both</i></p>'), '<p><b>bold <i>both</i></p></b>');
	assert.equal(closeOpenTags('<style>p {}'), '<style>p {}</style>');
	const balanced = '<!-- <b> --><p>a <b>b</b> &lt;!-- <br><base2></p><table><tr><td>1</td></tr></table>';
	assert.equal(closeOpenTags(balanced), balanced);
});

test('leaves alone the body of a file that is not Markdown', () => {
	const body = '<table><tr><td>a.png</td></tr></table><img src="a.png">';
	assert.ok(togetherBody([part('a.csv', body, { markdown: false })]).includes(body));
});
