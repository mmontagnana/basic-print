import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { imageType, inlineImages, isReachable } from '../images';

test('knows pictures by their extension', () => {
	assert.equal(imageType('img/a.PNG'), 'image/png');
	assert.equal(imageType('a.svg'), 'image/svg+xml');
	assert.equal(imageType('a.pdf'), undefined);
	assert.equal(imageType('README'), undefined);
});

test('leaves alone what the browser can already reach', () => {
	assert.ok(isReachable('https://example.com/a.png'));
	assert.ok(isReachable('data:image/png;base64,AAAA'));
	assert.ok(isReachable(''));
	assert.ok(!isReachable('img/a.png'));
	assert.ok(!isReachable('/home/marco/a.png'));
	assert.ok(!isReachable('../a.png'));
});

test('writes each picture it can read into the page, reading each once', async () => {
	const asked: string[] = [];
	const html = '<p><img src="img/a.png" alt="a"> <img alt="b" src=\'img/b&amp;c.png\'> '
		+ '<img src="img/a.png"> <img src="https://x/y.png"> <img src="gone.png"></p>';
	const out = await inlineImages(html, async src => {
		asked.push(src);
		if (src === 'gone.png') {
			throw new Error('not found');
		}
		return `data:image/png;base64,${src.length}`;
	});
	assert.deepEqual(asked, ['img/a.png', 'img/b&c.png', 'gone.png']);
	assert.equal(out, '<p><img src="data:image/png;base64,9" alt="a"> <img alt="b" src=\'data:image/png;base64,11\'> '
		+ '<img src="data:image/png;base64,9"> <img src="https://x/y.png"> <img src="gone.png"></p>');
});
