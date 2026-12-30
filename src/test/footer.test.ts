import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { bothFiles, cssString, footerCss, localeOfAppleLocale, shortenPath } from '../footer';

test('puts the page number in the middle, or the file left and date and page right', () => {
	assert.equal(footerCss('pageNumber', 'a.md', ''), '@page { @top-center { content: ""; } @bottom-center { content: counter(page) " / " counter(pages); } }');
	const full = footerCss('full', 'docs/a.md', '10/12/2026');
	assert.match(full, /@top-center \{ content: ""; \}/, 'keeps the browser\'s own header out');
	assert.match(full, /@bottom-left \{ content: "docs\/a\.md"; \}/);
	assert.match(full, /@bottom-right \{ content: "10\/12\/2026  ·  " counter\(page\) " \/ " counter\(pages\); \}/);
	assert.doesNotMatch(full, /bottom-center/);
	assert.equal(footerCss('none', 'a.md', ''), '');
});

test('escapes what would end or break a CSS string', () => {
	assert.equal(cssString('a "b" \\c'), '"a \\"b\\" \\\\c"');
	assert.equal(cssString('a\nb'), '"a\\A b"');
});

test('cuts a long path at the start, at a folder when it can', () => {
	assert.equal(shortenPath('src/a.ts'), 'src/a.ts');
	assert.equal(shortenPath('projects/clients/rossi/docs/guide/installation.md', 30), '…/docs/guide/installation.md');
	assert.equal(shortenPath('x'.repeat(40) + '.md', 10), '…' + 'x'.repeat(6) + '.md');
	assert.equal(shortenPath('C:\\Users\\rossi\\Documents\\guide\\installation.md', 30), '…\\guide\\installation.md');
	assert.ok(shortenPath('a/'.repeat(60) + 'b.md').length <= 70);
});

test('names both files of a diff, each cut only when the two do not fit', () => {
	assert.equal(bothFiles('markdown.md', 'math.md'), 'markdown.md ↔ math.md');
	const long = 'projects/clients/rossi/docs/guide/installation.md';
	assert.equal(bothFiles('a.md', long), `a.md ↔ ${long}`);
	assert.equal(bothFiles(long, 'a.md'), `${long} ↔ a.md`);
	assert.equal(bothFiles(long, long), '…/docs/guide/installation.md ↔ …/rossi/docs/guide/installation.md', 'the second takes the room the first leaves');
	assert.ok(bothFiles('a/'.repeat(60) + 'b.md', 'c/'.repeat(60) + 'd.md').length <= 70);
});

test('reads the date region from macOS\'s AppleLocale, rg first', () => {
	assert.equal(localeOfAppleLocale('en_US@rg=itzzzz\n'), 'en-IT');
	assert.equal(localeOfAppleLocale('it_IT'), 'it-IT');
	assert.equal(localeOfAppleLocale('de_DE@calendar=gregorian'), 'de-DE');
	assert.equal(localeOfAppleLocale('zh-Hans_CN'), 'zh-Hans-CN');
	assert.equal(localeOfAppleLocale('en'), 'en');
	assert.equal(new Date(2026, 11, 10).toLocaleDateString(localeOfAppleLocale('en_US@rg=itzzzz')), '10/12/2026');
	assert.equal(localeOfAppleLocale('!!'), undefined);
});

test('a </style> in the text cannot end the inline stylesheet', () => {
	assert.equal(cssString('Fix </style> tag'), '"Fix \\3c /style> tag"');
});
